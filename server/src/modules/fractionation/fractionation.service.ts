import { randomUUID } from 'node:crypto';
import type { ComponentType } from '@prisma/client';
import type { AppContext } from '../../core/context.js';
import { AppError } from '../../core/errors.js';
import { createBloodComponent } from '../../core/services/blood-component.service.js';
import type { FractionateBagInput } from './fractionation.schemas.js';
import { calculateExpiresAt, getDefaultVolume } from './shelf-life.constants.js';

function generateComponentCode(type: ComponentType): string {
  return `${type}-${Date.now().toString(36).toUpperCase()}-${randomUUID().slice(0, 4).toUpperCase()}`;
}

export async function fractionateBag(
  ctx: AppContext,
  bagId: number,
  input: FractionateBagInput,
  actorUserId: number,
) {
  const bag = await ctx.prisma.wholeBloodBag.findUnique({
    where: { id: bagId },
    include: { components: { select: { id: true } } },
  });
  if (!bag) {
    throw new AppError(404, 'BAG_NOT_FOUND', 'Kantong darah tidak ditemukan');
  }
  if (bag.eligibility !== 'ELIGIBLE') {
    throw new AppError(
      409,
      'BAG_NOT_ELIGIBLE',
      'Hanya kantong berstatus LAYAK yang dapat difraksionasi',
    );
  }
  if (bag.components.length > 0) {
    throw new AppError(409, 'BAG_ALREADY_FRACTIONATED', 'Kantong sudah pernah difraksionasi');
  }

  const productionDate = input.productionDate ?? ctx.clock.now();
  const components = [];
  for (const type of ctx.componentTypes) {
    const component = await createBloodComponent(ctx, {
      code: generateComponentCode(type),
      type,
      bloodGroup: bag.bloodGroup,
      rhesus: bag.rhesus,
      volume: input.volumes?.[type] ?? getDefaultVolume(type),
      productionDate,
      expiresAt: calculateExpiresAt(productionDate, type),
      source: `Fraksionasi ${bag.code}`,
      bagId: bag.id,
      actorUserId,
    });
    components.push(component);
  }

  const updatedBag = await ctx.prisma.wholeBloodBag.findUniqueOrThrow({
    where: { id: bagId },
    include: { components: { orderBy: { id: 'asc' } } },
  });

  return { bag: updatedBag, components };
}
