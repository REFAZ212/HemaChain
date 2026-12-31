import type { Router } from 'express';
import type { AppContext } from '../../core/context.js';
import { createRequestsController } from './requests.controller.js';

export function registerRequestsRoutes(router: Router, ctx: AppContext): void {
  const controller = createRequestsController(ctx);
  const readAuth = [ctx.auth.requireAuth, ctx.auth.requireRole('ADMIN', 'STOCK_OFFICER', 'HOSPITAL_STAFF')];

  router.get('/hospitals', ...readAuth, controller.listHospitals);
  router.post(
    '/hospitals',
    ctx.auth.requireAuth,
    ctx.auth.requireRole('ADMIN'),
    controller.createHospital,
  );

  router.get('/requests', ...readAuth, controller.list);
  router.post(
    '/requests',
    ctx.auth.requireAuth,
    ctx.auth.requireRole('ADMIN', 'HOSPITAL_STAFF'),
    controller.create,
  );
  router.get('/requests/:id', ...readAuth, controller.detail);
  router.post(
    '/requests/:id/allocate',
    ctx.auth.requireAuth,
    ctx.auth.requireRole('ADMIN', 'STOCK_OFFICER'),
    controller.allocate,
  );
  router.post(
    '/requests/:id/cancel',
    ctx.auth.requireAuth,
    ctx.auth.requireRole('ADMIN', 'HOSPITAL_STAFF'),
    controller.cancel,
  );
}
