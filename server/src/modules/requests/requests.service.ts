import { randomUUID } from 'node:crypto';
import type { Prisma, RequestStatus, Role } from '@prisma/client';
import type { AppContext } from '../../core/context.js';
import { AppError } from '../../core/errors.js';
import type {
  AllocateRequestInput,
  CreateHospitalInput,
  CreateRequestInput,
  RequestFilter,
} from './requests.schemas.js';

const requestListInclude = {
  hospital: { select: { id: true, name: true, code: true } },
  requestedBy: { select: { id: true, name: true, email: true } },
  lines: { orderBy: { id: 'asc' } },
} satisfies Prisma.BloodRequestInclude;

const requestDetailInclude = {
  hospital: { select: { id: true, name: true, code: true } },
  requestedBy: { select: { id: true, name: true, email: true } },
  lines: {
    orderBy: { id: 'asc' },
    include: {
      components: {
        select: { id: true, code: true, status: true, expiresAt: true },
      },
    },
  },
} satisfies Prisma.BloodRequestInclude;

function generateRequestCode(): string {
  return `REQ-${Date.now().toString(36).toUpperCase()}-${randomUUID().slice(0, 4).toUpperCase()}`;
}

function assertLineTypesAllowed(ctx: AppContext, input: CreateRequestInput): void {
  const unavailable = input.lines.find(
    (line) => !ctx.componentTypes.includes(line.componentType),
  );
  if (unavailable) {
    throw new AppError(
      400,
      'COMPONENT_TYPE_NOT_AVAILABLE',
      `Jenis komponen ${unavailable.componentType} tidak tersedia pada produk ini`,
    );
  }
}

export async function listHospitals(ctx: AppContext) {
  return ctx.prisma.hospital.findMany({ orderBy: { name: 'asc' } });
}

export async function createHospital(ctx: AppContext, input: CreateHospitalInput) {
  return ctx.prisma.hospital.create({
    data: {
      name: input.name,
      code: input.code ?? null,
      address: input.address ?? null,
      phone: input.phone ?? null,
    },
  });
}

export async function listRequests(
  ctx: AppContext,
  filter: RequestFilter,
  pagination: { page: number; pageSize: number },
) {
  const where: Prisma.BloodRequestWhereInput = filter.status ? { status: filter.status } : {};
  const skip = (pagination.page - 1) * pagination.pageSize;
  const [total, requests] = await Promise.all([
    ctx.prisma.bloodRequest.count({ where }),
    ctx.prisma.bloodRequest.findMany({
      where,
      include: requestListInclude,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      skip,
      take: pagination.pageSize,
    }),
  ]);
  return { data: requests, page: pagination.page, pageSize: pagination.pageSize, total };
}

export async function getRequestDetail(ctx: AppContext, id: number) {
  const request = await ctx.prisma.bloodRequest.findUnique({
    where: { id },
    include: requestDetailInclude,
  });
  if (!request) {
    throw new AppError(404, 'NOT_FOUND', 'Permintaan tidak ditemukan');
  }
  return request;
}

export async function createRequest(
  ctx: AppContext,
  input: CreateRequestInput,
  actorUserId: number,
) {
  assertLineTypesAllowed(ctx, input);
  const hospital = await ctx.prisma.hospital.findUnique({ where: { id: input.hospitalId } });
  if (!hospital) {
    throw new AppError(404, 'HOSPITAL_NOT_FOUND', 'Rumah sakit tidak ditemukan');
  }
  return ctx.prisma.bloodRequest.create({
    data: {
      code: generateRequestCode(),
      hospitalId: input.hospitalId,
      requestedById: actorUserId,
      urgency: input.urgency,
      note: input.note ?? null,
      status: 'NEW',
      lines: {
        create: input.lines.map((line) => ({
          componentType: line.componentType,
          bloodGroup: line.bloodGroup,
          rhesus: line.rhesus,
          quantity: line.quantity,
        })),
      },
    },
    include: requestDetailInclude,
  });
}

async function refreshRequestStatus(ctx: AppContext, requestId: number): Promise<void> {
  const request = await ctx.prisma.bloodRequest.findUnique({
    where: { id: requestId },
    include: { lines: { select: { quantity: true, fulfilledQuantity: true } } },
  });
  if (!request || request.status === 'CANCELLED') return;

  const allFulfilled =
    request.lines.length > 0 &&
    request.lines.every((line) => line.fulfilledQuantity >= line.quantity);
  const anyFulfilled = request.lines.some((line) => line.fulfilledQuantity > 0);
  const status: RequestStatus = allFulfilled
    ? 'FULFILLED'
    : anyFulfilled
      ? 'PARTIALLY_FULFILLED'
      : 'NEW';
  if (status !== request.status) {
    await ctx.prisma.bloodRequest.update({ where: { id: requestId }, data: { status } });
  }
}

export async function allocateRequestLine(
  ctx: AppContext,
  requestId: number,
  input: AllocateRequestInput,
  actorUserId: number,
) {
  const request = await ctx.prisma.bloodRequest.findUnique({
    where: { id: requestId },
    include: { lines: { where: { id: input.requestLineId } } },
  });
  if (!request) {
    throw new AppError(404, 'NOT_FOUND', 'Permintaan tidak ditemukan');
  }
  if (request.status === 'CANCELLED') {
    throw new AppError(409, 'REQUEST_CANCELLED', 'Permintaan sudah dibatalkan');
  }
  if (request.status === 'FULFILLED') {
    throw new AppError(409, 'REQUEST_ALREADY_FULFILLED', 'Permintaan sudah dipenuhi');
  }
  const line = request.lines[0];
  if (!line) {
    throw new AppError(404, 'REQUEST_LINE_NOT_FOUND', 'Baris permintaan tidak ditemukan');
  }
  if (line.fulfilledQuantity >= line.quantity) {
    throw new AppError(409, 'LINE_ALREADY_FULFILLED', 'Baris permintaan sudah dipenuhi');
  }

  await ctx.events.emit('request.allocate', {
    requestId,
    requestLineId: line.id,
    actorUserId,
    ...(input.componentIds ? { componentIds: input.componentIds } : {}),
    occurredAt: ctx.clock.now().toISOString(),
  });
  await refreshRequestStatus(ctx, requestId);
  return getRequestDetail(ctx, requestId);
}

export async function cancelRequest(
  ctx: AppContext,
  requestId: number,
  actor: { id: number; roles: Role[] },
) {
  const request = await ctx.prisma.bloodRequest.findUnique({
    where: { id: requestId },
    include: { lines: { select: { id: true, fulfilledQuantity: true } } },
  });
  if (!request) {
    throw new AppError(404, 'NOT_FOUND', 'Permintaan tidak ditemukan');
  }
  if (request.status === 'CANCELLED') {
    return getRequestDetail(ctx, requestId);
  }
  if (request.status === 'FULFILLED') {
    throw new AppError(409, 'REQUEST_ALREADY_FULFILLED', 'Permintaan sudah dipenuhi');
  }
  const isAdmin = actor.roles.includes('ADMIN');
  if (!isAdmin && request.requestedById !== actor.id) {
    throw new AppError(403, 'FORBIDDEN', 'Anda tidak berhak membatalkan permintaan ini');
  }
  const lineIds = request.lines.map((line) => line.id);
  const allocatedComponents = await ctx.prisma.bloodComponent.count({
    where: { requestLineId: { in: lineIds } },
  });
  const hasAllocation =
    allocatedComponents > 0 || request.lines.some((line) => line.fulfilledQuantity > 0);
  if (hasAllocation) {
    throw new AppError(
      409,
      'REQUEST_ALREADY_ALLOCATED',
      'Permintaan yang sudah memiliki alokasi tidak dapat dibatalkan',
    );
  }
  await ctx.prisma.bloodRequest.update({
    where: { id: requestId },
    data: { status: 'CANCELLED' },
  });
  return getRequestDetail(ctx, requestId);
}
