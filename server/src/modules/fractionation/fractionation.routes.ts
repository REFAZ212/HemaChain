import type { Router } from 'express';
import type { AppContext } from '../../core/context.js';
import { createFractionationController } from './fractionation.controller.js';

export function registerFractionationRoutes(router: Router, ctx: AppContext): void {
  const controller = createFractionationController(ctx);
  const auth = [ctx.auth.requireAuth, ctx.auth.requireRole('ADMIN', 'LAB_OFFICER')];

  router.post('/bags/:id/fractionate', ...auth, controller.fractionate);
}
