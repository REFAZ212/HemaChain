import { randomUUID } from 'node:crypto';
import type { Prisma } from '@prisma/client';
import type { AppContext } from '../../core/context.js';
import { AppError } from '../../core/errors.js';
import type {
  CreateShipmentInput,
  ReceiveShipmentInput,
  ShipmentFilter,
} from './delivery.schemas.js';

const shipmentInclude = {
  hospital: { select: { id: true, name: true, code: true } },
  coolBox: {
    select: {
      id: true,
      code: true,
      name: true,
      location: true,
      minTemperature: true,
      maxTemperature: true,
    },
  },
  request: { select: { id: true, code: true, status: true, hospitalId: true } },
  items: {
    orderBy: { id: 'asc' },
    include: {
      component: {
        select: {
          id: true,
          code: true,
          type: true,
          bloodGroup: true,
          rhesus: true,
          volume: true,
          status: true,
          expiresAt: true,
        },
      },
    },
  },
  createdBy: { select: { id: true, name: true, email: true } },
  receivedBy: { select: { id: true, name: true, email: true } },
} satisfies Prisma.ShipmentInclude;

function generateShipmentCode(): string {
  return `SHP-${Date.now().toString(36).toUpperCase()}-${randomUUID().slice(0, 4).toUpperCase()}`;
}

export async function listShipments(
  ctx: AppContext,
  filter: ShipmentFilter,
  pagination: { page: number; pageSize: number },
) {
  const where: Prisma.ShipmentWhereInput = filter.status ? { status: filter.status } : {};
  const skip = (pagination.page - 1) * pagination.pageSize;
  const [total, shipments] = await Promise.all([
    ctx.prisma.shipment.count({ where }),
    ctx.prisma.shipment.findMany({
      where,
      include: shipmentInclude,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      skip,
      take: pagination.pageSize,
    }),
  ]);
  return { data: shipments, page: pagination.page, pageSize: pagination.pageSize, total };
}

export async function createShipment(
  ctx: AppContext,
  input: CreateShipmentInput,
  actorUserId: number,
) {
  const [hospital, coolBox, request, components] = await Promise.all([
    ctx.prisma.hospital.findUnique({ where: { id: input.hospitalId } }),
    ctx.prisma.coolingEquipment.findUnique({ where: { id: input.coolBoxId } }),
    input.requestId
      ? ctx.prisma.bloodRequest.findUnique({ where: { id: input.requestId } })
      : Promise.resolve(null),
    ctx.prisma.bloodComponent.findMany({ where: { id: { in: input.componentIds } } }),
  ]);

  if (!hospital) {
    throw new AppError(404, 'HOSPITAL_NOT_FOUND', 'Rumah sakit tidak ditemukan');
  }
  if (!coolBox) {
    throw new AppError(404, 'COOL_BOX_NOT_FOUND', 'Cool box tidak ditemukan');
  }
  if (!coolBox.isActive) {
    throw new AppError(409, 'EQUIPMENT_INACTIVE', 'Cool box tidak aktif');
  }
  if (input.requestId && !request) {
    throw new AppError(404, 'REQUEST_NOT_FOUND', 'Permintaan tidak ditemukan');
  }
  if (request && request.hospitalId !== input.hospitalId) {
    throw new AppError(
      400,
      'REQUEST_HOSPITAL_MISMATCH',
      'Rumah sakit tujuan tidak sesuai dengan permintaan',
    );
  }
  if (components.length !== input.componentIds.length) {
    throw new AppError(404, 'COMPONENT_NOT_FOUND', 'Sebagian komponen tidak ditemukan');
  }

  const now = ctx.clock.now();
  for (const component of components) {
    if (component.status !== 'AVAILABLE' && component.status !== 'ALLOCATED') {
      throw new AppError(
        409,
        'COMPONENT_NOT_AVAILABLE',
        `Komponen ${component.code} berstatus ${component.status} tidak dapat dikirim`,
      );
    }
    if (component.expiresAt.getTime() <= now.getTime()) {
      throw new AppError(409, 'COMPONENT_EXPIRED', `Komponen ${component.code} sudah kedaluwarsa`);
    }
  }

  const activeShipmentItem = await ctx.prisma.shipmentItem.findFirst({
    where: {
      componentId: { in: input.componentIds },
      shipment: { status: { in: ['PREPARING', 'IN_TRANSIT'] } },
    },
    select: { componentId: true },
  });
  if (activeShipmentItem) {
    throw new AppError(
      409,
      'COMPONENT_ALREADY_IN_SHIPMENT',
      'Komponen sudah tercatat dalam pengiriman aktif',
    );
  }

  const code = generateShipmentCode();
  const shipment = await ctx.prisma.$transaction(async (tx) => {
    const created = await tx.shipment.create({
      data: {
        code,
        hospitalId: input.hospitalId,
        requestId: input.requestId ?? null,
        coolBoxId: input.coolBoxId,
        status: 'IN_TRANSIT',
        departedAt: input.departedAt,
        departureTemp: input.departureTemp,
        createdById: actorUserId,
        items: { create: input.componentIds.map((componentId) => ({ componentId })) },
      },
      include: shipmentInclude,
    });

    for (const component of components) {
      const updated = await tx.bloodComponent.updateMany({
        where: { id: component.id, status: { in: ['AVAILABLE', 'ALLOCATED'] } },
        data: { status: 'DISTRIBUTED' },
      });
      if (updated.count !== 1) {
        throw new AppError(
          409,
          'COMPONENT_NOT_AVAILABLE',
          `Komponen ${component.code} tidak lagi tersedia untuk dikirim`,
        );
      }
      await tx.componentStatusLog.create({
        data: {
          componentId: component.id,
          status: 'DISTRIBUTED',
          reason: `Dikirim ke ${hospital.name} melalui ${code}`,
          changedById: actorUserId,
          changedAt: now,
        },
      });
    }
    return created;
  });

  return shipment;
}

export async function receiveShipment(
  ctx: AppContext,
  shipmentId: number,
  input: ReceiveShipmentInput,
  actorUserId: number,
) {
  const shipment = await ctx.prisma.shipment.findUnique({ where: { id: shipmentId } });
  if (!shipment) {
    throw new AppError(404, 'NOT_FOUND', 'Pengiriman tidak ditemukan');
  }
  if (shipment.status === 'RECEIVED') {
    throw new AppError(409, 'ALREADY_RECEIVED', 'Pengiriman sudah dikonfirmasi diterima');
  }
  if (shipment.status !== 'IN_TRANSIT') {
    throw new AppError(
      409,
      'INVALID_STATUS_TRANSITION',
      `Pengiriman berstatus ${shipment.status} tidak dapat dikonfirmasi diterima`,
    );
  }

  const receivedAt = input.receivedAt ?? ctx.clock.now();
  if (shipment.departedAt && receivedAt.getTime() < shipment.departedAt.getTime()) {
    throw new AppError(
      400,
      'INVALID_RECEIVED_AT',
      'Waktu penerimaan tidak boleh sebelum waktu berangkat',
    );
  }

  return ctx.prisma.shipment.update({
    where: { id: shipmentId },
    data: {
      status: 'RECEIVED',
      arrivalTemp: input.arrivalTemp,
      receivedById: actorUserId,
      receivedAt,
      arrivedAt: receivedAt,
    },
    include: shipmentInclude,
  });
}
