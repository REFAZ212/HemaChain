import type { Router } from 'express';
import type { AppContext } from '../../core/context.js';
import { createLabController } from './lab.controller.js';

export function registerLabRoutes(router: Router, ctx: AppContext): void {
  const controller = createLabController(ctx);
  const auth = [ctx.auth.requireAuth, ctx.auth.requireRole('ADMIN', 'LAB_OFFICER')];

  router.get('/bags', ...auth, controller.listBags);
  router.get('/bags/:id', ...auth, controller.bagDetail);
  router.post('/bags/:id/tests', ...auth, controller.createTests);
}
