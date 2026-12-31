import type { Router } from 'express';
import { z } from 'zod';
import type { AppContext } from '../../core/context.js';
import { parseInput } from '../../core/http/validation.js';
import { listExcursions } from './excursion.service.js';

const listQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export function registerExcursionRoutes(router: Router, ctx: AppContext): void {
  router.get(
    '/excursions',
    ctx.auth.requireAuth,
    ctx.auth.requireRole('ADMIN', 'STOCK_OFFICER'),
    async (req, res) => {
      const { limit } = parseInput(listQuerySchema, req.query);
      res.json({ data: await listExcursions(ctx, limit) });
    },
  );
}
