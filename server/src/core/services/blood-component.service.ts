import type { BloodGroup, ComponentType, Rhesus } from '@prisma/client';
import { ComponentStatus } from '@prisma/client';
import type { AppContext } from '../context.js';

export interface CreateBloodComponentInput {
  code: string;
  type: ComponentType;
  bloodGroup: BloodGroup;
  rhesus: Rhesus;
  volume: number;
  productionDate: Date;
  expiresAt: Date;
  source: string;
  bagId?: number | null;
  equipmentId?: number | null;
  requestLineId?: number | null;
  actorUserId?: number | null;
}

export async function createBloodComponent(ctx: AppContext, input: CreateBloodComponentInput) {
  const component = await ctx.prisma.$transaction(async (tx) => {
    const created = await tx.bloodComponent.create({
      data: {
        code: input.code,
        type: input.type,
        bloodGroup: input.bloodGroup,
        rhesus: input.rhesus,
        volume: input.volume,
        productionDate: input.productionDate,
        expiresAt: input.expiresAt,
        source: input.source,
        bagId: input.bagId ?? null,
        equipmentId: input.equipmentId ?? null,
        requestLineId: input.requestLineId ?? null,
        status: ComponentStatus.AVAILABLE,
      },
    });
    await tx.componentStatusLog.create({
      data: {
        componentId: created.id,
        status: ComponentStatus.AVAILABLE,
        reason: 'Komponen dibuat',
        changedById: input.actorUserId ?? null,
        changedAt: ctx.clock.now(),
      },
    });
    return created;
  });

  await ctx.events.emit('component.created', {
    componentId: component.id,
    componentType: component.type,
    bagId: component.bagId,
    occurredAt: ctx.clock.now().toISOString(),
  });

  return component;
}
