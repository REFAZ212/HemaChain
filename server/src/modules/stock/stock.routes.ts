import type { Router } from 'express';
import type { AppContext } from '../../core/context.js';
import { createStockController } from './stock.controller.js';

export function registerStockRoutes(router: Router, ctx: AppContext): void {
  const controller = createStockController(ctx);
  const auth = [ctx.auth.requireAuth, ctx.auth.requireRole('ADMIN', 'STOCK_OFFICER')];

  router.get('/components', ...auth, controller.list);
  router.post('/components', ...auth, controller.create);
  router.get(
    '/components/:id',
    ...auth,
    (req, res, next) => {
      const rawId = req.params.id;
      if (typeof rawId !== 'string' || !/^\d+$/.test(rawId)) {
        next();
        return;
      }
      controller.detail(req, res).catch(next);
    },
  );
  router.post('/components/:id/status', ...auth, controller.updateStatus);
  router.post('/components/:id/discard', ...auth, controller.discard);
}
