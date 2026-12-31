import type { Prisma } from '@prisma/client';
import type { AppContext } from '../../core/context.js';
import { AppError } from '../../core/errors.js';
import {
  isEquipmentRangeCompatible,
  isTemperatureExcursion,
  roundToOneDecimal,
} from './temperature.constants.js';
import type {
  CreateEquipmentInput,
  CreateTemperatureLogInput,
  PlaceComponentInput,
  UpdateEquipmentInput,
} from './temperature.schemas.js';

export const equipmentInclude = {
  temperatureLogs: {
    orderBy: [{ recordedAt: 'desc' }, { id: 'desc' }],
    take: 1,
  },
  components: {
    orderBy: [{ expiresAt: 'asc' }, { id: 'asc' }],
    select: {
      id: true,
      code: true,
      type: true,
      bloodGroup: true,
      rhesus: true,
      volume: true,
      expiresAt: true,
      status: true,
    },
  },
} satisfies Prisma.CoolingEquipmentInclude;

export async function listEquipment(ctx: AppContext) {
  return ctx.prisma.coolingEquipment.findMany({
    include: equipmentInclude,
    orderBy: [{ isActive: 'desc' }, { name: 'asc' }, { id: 'asc' }],
  });
}

export async function getEquipmentOrThrow(ctx: AppContext, id: number) {
  const equipment = await ctx.prisma.coolingEquipment.findUnique({
    where: { id },
    include: equipmentInclude,
  });
  if (!equipment) {
    throw new AppError(404, 'NOT_FOUND', 'Peralatan pendingin tidak ditemukan');
  }
  return equipment;
}

export async function createEquipment(ctx: AppContext, input: CreateEquipmentInput) {
  return ctx.prisma.coolingEquipment.create({
    data: {
      code: input.code,
      name: input.name,
      type: input.type ?? null,
      minTemperature: roundToOneDecimal(input.minTemperature),
      maxTemperature: roundToOneDecimal(input.maxTemperature),
      location: input.location,
    },
    include: equipmentInclude,
  });
}

export async function updateEquipment(
  ctx: AppContext,
  id: number,
  input: UpdateEquipmentInput,
) {
  const existing = await ctx.prisma.coolingEquipment.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError(404, 'NOT_FOUND', 'Peralatan pendingin tidak ditemukan');
  }

  const minTemperature =
    input.minTemperature !== undefined
      ? roundToOneDecimal(input.minTemperature)
      : existing.minTemperature;
  const maxTemperature =
    input.maxTemperature !== undefined
      ? roundToOneDecimal(input.maxTemperature)
      : existing.maxTemperature;
  if (minTemperature >= maxTemperature) {
    throw new AppError(
      400,
      'INVALID_TEMPERATURE_RANGE',
      'Suhu minimum harus lebih kecil dari suhu maksimum',
    );
  }

  const data: Prisma.CoolingEquipmentUpdateInput = {};
  if (input.name !== undefined) data.name = input.name;
  if (input.type !== undefined) data.type = input.type;
  if (input.minTemperature !== undefined) data.minTemperature = minTemperature;
  if (input.maxTemperature !== undefined) data.maxTemperature = maxTemperature;
  if (input.location !== undefined) data.location = input.location;
  if (input.isActive !== undefined) data.isActive = input.isActive;

  return ctx.prisma.coolingEquipment.update({
    where: { id },
    data,
    include: equipmentInclude,
  });
}

export async function createTemperatureLog(
  ctx: AppContext,
  equipmentId: number,
  input: CreateTemperatureLogInput,
  actorUserId: number,
) {
  const equipment = await ctx.prisma.coolingEquipment.findUnique({
    where: { id: equipmentId },
  });
  if (!equipment) {
    throw new AppError(404, 'NOT_FOUND', 'Peralatan pendingin tidak ditemukan');
  }
  if (!equipment.isActive) {
    throw new AppError(409, 'EQUIPMENT_INACTIVE', 'Peralatan pendingin tidak aktif');
  }

  const temperature = roundToOneDecimal(input.temperature);
  const recordedAt = input.recordedAt ?? ctx.clock.now();
  const excursion = isTemperatureExcursion(temperature, {
    min: equipment.minTemperature,
    max: equipment.maxTemperature,
  });

  const log = await ctx.prisma.temperatureLog.create({
    data: {
      equipmentId,
      temperature,
      recordedAt,
      isExcursion: excursion,
      note: input.note ?? null,
      recordedById: actorUserId,
    },
    include: {
      equipment: true,
      recordedBy: { select: { id: true, name: true, email: true } },
    },
  });

  if (excursion) {
    await ctx.events.emit('temperature.excursion', {
      temperatureLogId: log.id,
      equipmentId,
      occurredAt: recordedAt.toISOString(),
    });
  }

  return log;
}

export async function listTemperatureLogs(
  ctx: AppContext,
  equipmentId: number,
  pagination: { page: number; pageSize: number },
) {
  const equipment = await ctx.prisma.coolingEquipment.findUnique({
    where: { id: equipmentId },
    select: { id: true },
  });
  if (!equipment) {
    throw new AppError(404, 'NOT_FOUND', 'Peralatan pendingin tidak ditemukan');
  }

  const skip = (pagination.page - 1) * pagination.pageSize;
  const [total, logs] = await Promise.all([
    ctx.prisma.temperatureLog.count({ where: { equipmentId } }),
    ctx.prisma.temperatureLog.findMany({
      where: { equipmentId },
      include: { recordedBy: { select: { id: true, name: true, email: true } } },
      orderBy: [{ recordedAt: 'desc' }, { id: 'desc' }],
      skip,
      take: pagination.pageSize,
    }),
  ]);
  return { data: logs, page: pagination.page, pageSize: pagination.pageSize, total };
}

export async function placeComponent(
  ctx: AppContext,
  componentId: number,
  input: PlaceComponentInput,
) {
  const [component, equipment] = await Promise.all([
    ctx.prisma.bloodComponent.findUnique({ where: { id: componentId } }),
    ctx.prisma.coolingEquipment.findUnique({ where: { id: input.equipmentId } }),
  ]);
  if (!component) {
    throw new AppError(404, 'NOT_FOUND', 'Komponen darah tidak ditemukan');
  }
  if (!equipment) {
    throw new AppError(404, 'NOT_FOUND', 'Peralatan pendingin tidak ditemukan');
  }
  if (!equipment.isActive) {
    throw new AppError(409, 'EQUIPMENT_INACTIVE', 'Peralatan pendingin tidak aktif');
  }
  if (
    component.status === 'DISCARDED' ||
    component.status === 'DISTRIBUTED' ||
    component.status === 'EXPIRED'
  ) {
    throw new AppError(
      409,
      'COMPONENT_NOT_PLACEABLE',
      `Komponen berstatus ${component.status} tidak dapat ditempatkan`,
    );
  }
  if (component.expiresAt.getTime() <= ctx.clock.now().getTime()) {
    throw new AppError(409, 'COMPONENT_EXPIRED', 'Komponen sudah melewati tanggal kedaluwarsa');
  }
  if (
    !isEquipmentRangeCompatible(
      { min: equipment.minTemperature, max: equipment.maxTemperature },
      component.type,
    )
  ) {
    throw new AppError(
      400,
      'TEMPERATURE_RANGE_INCOMPATIBLE',
      `Rentang suhu ${equipment.name} (${equipment.minTemperature} s.d. ${equipment.maxTemperature}°C) tidak sesuai untuk komponen ${component.type}`,
    );
  }

  return ctx.prisma.bloodComponent.update({
    where: { id: componentId },
    data: { equipmentId: equipment.id },
  });
}

export async function removeComponentFromEquipment(ctx: AppContext, componentId: number) {
  const component = await ctx.prisma.bloodComponent.findUnique({ where: { id: componentId } });
  if (!component) {
    throw new AppError(404, 'NOT_FOUND', 'Komponen darah tidak ditemukan');
  }
  return ctx.prisma.bloodComponent.update({
    where: { id: componentId },
    data: { equipmentId: null },
  });
}
