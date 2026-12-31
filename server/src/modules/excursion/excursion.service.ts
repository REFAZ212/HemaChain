import type { TemperatureExcursionPayload } from '../../core/events.js';
import type { AppContext } from '../../core/context.js';

export async function handleTemperatureExcursion(
  ctx: AppContext,
  payload: TemperatureExcursionPayload,
): Promise<void> {
  const log = await ctx.prisma.temperatureLog.findUnique({
    where: { id: payload.temperatureLogId },
    select: { id: true, isExcursion: true },
  });
  if (!log?.isExcursion) return;

  const components = await ctx.prisma.bloodComponent.findMany({
    where: {
      equipmentId: payload.equipmentId,
      status: { in: ['AVAILABLE', 'ALLOCATED'] },
    },
    select: { id: true },
  });
  if (components.length === 0) return;

  const equipment = await ctx.prisma.coolingEquipment.findUnique({
    where: { id: payload.equipmentId },
    select: { code: true, name: true },
  });
  const now = ctx.clock.now();
  const reason = `Karantina otomatis: penyimpangan suhu ${equipment?.code ?? payload.equipmentId} (log #${log.id})`;

  await ctx.prisma.$transaction(async (tx) => {
    for (const component of components) {
      const updated = await tx.bloodComponent.updateMany({
        where: { id: component.id, status: { in: ['AVAILABLE', 'ALLOCATED'] } },
        data: { status: 'QUARANTINED' },
      });
      if (updated.count === 1) {
        await tx.componentStatusLog.create({
          data: {
            componentId: component.id,
            status: 'QUARANTINED',
            reason,
            changedById: null,
            changedAt: now,
          },
        });
      }
    }
  });
}

export async function listExcursions(ctx: AppContext, limit: number) {
  return ctx.prisma.temperatureLog.findMany({
    where: { isExcursion: true },
    include: {
      equipment: {
        include: {
          components: {
            where: { status: 'QUARANTINED' },
            orderBy: { id: 'asc' },
            select: {
              id: true,
              code: true,
              type: true,
              bloodGroup: true,
              rhesus: true,
              status: true,
              equipmentId: true,
            },
          },
        },
      },
      recordedBy: { select: { id: true, name: true, email: true } },
    },
    orderBy: [{ recordedAt: 'desc' }, { id: 'desc' }],
    take: limit,
  });
}
