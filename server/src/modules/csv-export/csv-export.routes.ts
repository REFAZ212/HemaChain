import type { Router } from 'express';
import type { AppContext } from '../../core/context.js';
import { createCsvExportController } from './csv-export.controller.js';

export function registerCsvExportRoutes(router: Router, ctx: AppContext): void {
  const controller = createCsvExportController(ctx);
  router.get(
    '/reports/export.csv',
    ctx.auth.requireAuth,
    ctx.auth.requireRole('ADMIN', 'STOCK_OFFICER'),
    controller.exportCsv,
  );
}
