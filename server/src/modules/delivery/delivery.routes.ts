import type { Router } from 'express';
import type { AppContext } from '../../core/context.js';
import { createDeliveryController } from './delivery.controller.js';

export function registerDeliveryRoutes(router: Router, ctx: AppContext): void {
  const controller = createDeliveryController(ctx);
  const readAuth = [
    ctx.auth.requireAuth,
    ctx.auth.requireRole('ADMIN', 'STOCK_OFFICER', 'HOSPITAL_STAFF'),
  ];

  router.get('/shipments', ...readAuth, controller.list);
  router.post(
    '/shipments',
    ctx.auth.requireAuth,
    ctx.auth.requireRole('ADMIN', 'STOCK_OFFICER'),
    controller.create,
  );
  router.post(
    '/shipments/:id/receive',
    ctx.auth.requireAuth,
    ctx.auth.requireRole('ADMIN', 'HOSPITAL_STAFF'),
    controller.receive,
  );
}
