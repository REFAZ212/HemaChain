import type { Router } from 'express';
import type { AppContext } from '../../core/context.js';
import { createUsersController } from './users.controller.js';

export function registerUserRoutes(router: Router, ctx: AppContext): void {
  const controller = createUsersController(ctx);
  router.get(
    '/users',
    ctx.auth.requireAuth,
    ctx.auth.requireRole('ADMIN'),
    controller.list,
  );
  router.post(
    '/users',
    ctx.auth.requireAuth,
    ctx.auth.requireRole('ADMIN'),
    controller.create,
  );
  router.patch(
    '/users/:id',
    ctx.auth.requireAuth,
    ctx.auth.requireRole('ADMIN'),
    controller.update,
  );
}
