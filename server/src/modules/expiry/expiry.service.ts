import type { AppContext } from '../../core/context.js';
import {
  daysUntilExpiry,
  effectiveComponentStatus,
  getExpiryThreshold,
} from './expiry.rules.js';

export async function syncExpiredComponents(
  ctx: AppContext,
  actorUserId: number | null = null,
): Promise<void> {
  const now = ctx.clock.now();
  const expired = await ctx.prisma.bloodComponent.findMany({
    where: {
      expiresAt: { lte: now },
      status: { notIn: ['DISCARDED', 'DISTRIBUTED', 'EXPIRED'] },
    },
    select: { id: true },
  });
  if (expired.length === 0) return;

  await ctx.prisma.$transaction(async (tx) => {
    for (const component of expired) {
      const updated = await tx.bloodComponent.updateMany({
        where: {
          id: component.id,
          status: { notIn: ['DISCARDED', 'DISTRIBUTED', 'EXPIRED'] },
        },
        data: { status: 'EXPIRED' },
      });
      if (updated.count === 1) {
        await tx.componentStatusLog.create({
          data: {
            componentId: component.id,
            status: 'EXPIRED',
            reason: 'Kedaluwarsa otomatis saat status dibaca',
            changedById: actorUserId,
            changedAt: now,
          },
        });
      }
    }
  });
}

export async function listExpiringComponents(ctx: AppContext, actorUserId: number | null) {
  const now = ctx.clock.now();
  await syncExpiredComponents(ctx, actorUserId);

  const warningDays = ctx.rules.expiryWarningDays;
  const threshold = getExpiryThreshold(now, warningDays);
  const components = await ctx.prisma.bloodComponent.findMany({
    where: {
      expiresAt: { lte: threshold },
      status: { notIn: ['DISCARDED', 'DISTRIBUTED'] },
    },
    orderBy: [{ expiresAt: 'asc' }, { id: 'asc' }],
  });

  return {
    data: components.map((component) => ({
      ...component,
      effectiveStatus: effectiveComponentStatus(component.status, component.expiresAt, now),
      daysUntilExpiry: daysUntilExpiry(component.expiresAt, now),
    })),
    warningDays,
    generatedAt: now.toISOString(),
  };
}
