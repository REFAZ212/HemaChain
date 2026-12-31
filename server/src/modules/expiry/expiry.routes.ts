import type { Router } from 'express';
import type { AppContext } from '../../core/context.js';
import { listExpiringComponents } from './expiry.service.js';

export function registerExpiryRoutes(router: Router, ctx: AppContext): void {
  router.get(
    '/components/expiring',
    ctx.auth.requireAuth,
    ctx.auth.requireRole('ADMIN', 'STOCK_OFFICER'),
    async (req, res) => {
      res.json(await listExpiringComponents(ctx, req.user?.id ?? null));
    },
  );
}
