import type { AppContext } from '../../core/context.js';

export async function getStockReport(ctx: AppContext) {
  const grouped = await ctx.prisma.bloodComponent.groupBy({
    by: ['type', 'bloodGroup', 'status'],
    where: { type: { in: ctx.componentTypes } },
    _count: { _all: true },
    _sum: { volume: true },
    orderBy: [{ type: 'asc' }, { bloodGroup: 'asc' }, { status: 'asc' }],
  });

  return {
    data: grouped.map((row) => ({
      componentType: row.type,
      bloodGroup: row.bloodGroup,
      status: row.status,
      count: row._count._all,
      totalVolume: row._sum.volume ?? 0,
    })),
    generatedAt: ctx.clock.now().toISOString(),
  };
}
