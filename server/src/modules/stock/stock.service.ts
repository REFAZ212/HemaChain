import { randomUUID } from 'node:crypto';
import type { ComponentStatus, Prisma } from '@prisma/client';
import type { AppContext } from '../../core/context.js';
import { AppError } from '../../core/errors.js';
import { createBloodComponent } from '../../core/services/blood-component.service.js';
import type {
  ComponentFilter,
  CreateComponentInput,
  DiscardComponentInput,
  UpdateComponentStatusInput,
} from './stock.schemas.js';

export const componentDetailInclude = {
  statusLogs: {
    orderBy: { changedAt: 'desc' },
    include: {
      changedBy: { select: { id: true, name: true, email: true } },
    },
  },
} satisfies Prisma.BloodComponentInclude;

function generateComponentCode(): string {
  return `CMP-${Date.now().toString(36).toUpperCase()}-${randomUUID().slice(0, 4).toUpperCase()}`;
}

function assertTypeAllowed(ctx: AppContext, type: CreateComponentInput['type']): void {
  if (!ctx.componentTypes.includes(type)) {
    throw new AppError(
      400,
      'COMPONENT_TYPE_NOT_AVAILABLE',
      `Jenis komponen ${type} tidak tersedia pada produk ini`,
    );
  }
}

export async function listComponents(
  ctx: AppContext,
  filter: ComponentFilter,
  pagination: { page: number; pageSize: number },
) {
  const where: Prisma.BloodComponentWhereInput = {
    ...(filter.type ? { type: filter.type } : {}),
    ...(filter.bloodGroup ? { bloodGroup: filter.bloodGroup } : {}),
    ...(filter.rhesus ? { rhesus: filter.rhesus } : {}),
    ...(filter.status ? { status: filter.status } : {}),
  };
  const skip = (pagination.page - 1) * pagination.pageSize;
  const [total, components] = await Promise.all([
    ctx.prisma.bloodComponent.count({ where }),
    ctx.prisma.bloodComponent.findMany({
      where,
      orderBy: [{ expiresAt: 'asc' }, { id: 'asc' }],
      skip,
      take: pagination.pageSize,
    }),
  ]);
  return { data: components, page: pagination.page, pageSize: pagination.pageSize, total };
}

export async function getComponentDetail(ctx: AppContext, id: number) {
  const component = await ctx.prisma.bloodComponent.findUnique({
    where: { id },
    include: componentDetailInclude,
  });
  if (!component) {
    throw new AppError(404, 'NOT_FOUND', 'Komponen darah tidak ditemukan');
  }
  return component;
}

export async function createComponent(
  ctx: AppContext,
  input: CreateComponentInput,
  actorUserId: number,
) {
  assertTypeAllowed(ctx, input.type);
  return createBloodComponent(ctx, {
    code: input.code ?? generateComponentCode(),
    type: input.type,
    bloodGroup: input.bloodGroup,
    rhesus: input.rhesus,
    volume: input.volume,
    productionDate: input.productionDate,
    expiresAt: input.expiresAt,
    source: input.source,
    actorUserId,
  });
}

export async function updateComponentStatus(
  ctx: AppContext,
  id: number,
  input: UpdateComponentStatusInput,
  actorUserId: number,
) {
  const existing = await ctx.prisma.bloodComponent.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError(404, 'NOT_FOUND', 'Komponen darah tidak ditemukan');
  }
  if (existing.status === input.status) {
    throw new AppError(409, 'SAME_STATUS', 'Status komponen sudah sama');
  }
  if (existing.status === 'DISCARDED' || existing.status === 'DISTRIBUTED') {
    throw new AppError(
      409,
      'INVALID_STATUS_TRANSITION',
      `Status ${existing.status} tidak dapat diubah lagi`,
    );
  }

  const now = ctx.clock.now();
  return ctx.prisma.$transaction(async (tx) => {
    await tx.bloodComponent.update({
      where: { id },
      data: { status: input.status },
    });
    await tx.componentStatusLog.create({
      data: {
        componentId: id,
        status: input.status,
        reason: input.reason ?? null,
        changedById: actorUserId,
        changedAt: now,
      },
    });
    return tx.bloodComponent.findUniqueOrThrow({
      where: { id },
      include: componentDetailInclude,
    });
  });
}

export async function discardComponent(
  ctx: AppContext,
  id: number,
  input: DiscardComponentInput,
  actorUserId: number,
) {
  const existing = await ctx.prisma.bloodComponent.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError(404, 'NOT_FOUND', 'Komponen darah tidak ditemukan');
  }
  if (existing.status === 'DISCARDED') {
    throw new AppError(409, 'ALREADY_DISCARDED', 'Komponen sudah berstatus DIBUANG');
  }
  if (existing.status === 'ALLOCATED' || existing.status === 'DISTRIBUTED') {
    throw new AppError(
      409,
      'COMPONENT_IN_USE',
      'Komponen yang dialokasikan atau terdistribusi tidak dapat dibuang',
    );
  }

  const now = ctx.clock.now();
  const logReason = input.note ? `${input.reason}: ${input.note}` : input.reason;
  return ctx.prisma.$transaction(async (tx) => {
    await tx.bloodComponent.update({
      where: { id },
      data: {
        status: 'DISCARDED' satisfies ComponentStatus,
        discardedAt: now,
        discardReason: logReason,
      },
    });
    await tx.componentStatusLog.create({
      data: {
        componentId: id,
        status: 'DISCARDED',
        reason: logReason,
        changedById: actorUserId,
        changedAt: now,
      },
    });
    return tx.bloodComponent.findUniqueOrThrow({
      where: { id },
      include: componentDetailInclude,
    });
  });
}
