import type { Router } from 'express';
import type { AppContext } from '../../core/context.js';
import { getStockReport } from './reports.service.js';

export function registerReportsRoutes(router: Router, ctx: AppContext): void {
  router.get(
    '/reports/stock',
    ctx.auth.requireAuth,
    ctx.auth.requireRole('ADMIN', 'STOCK_OFFICER'),
    async (_req, res) => {
      res.json(await getStockReport(ctx));
    },
  );
}
