import type { Router } from 'express';
import type { AppContext } from '../../core/context.js';
import { createDonorsController } from './donors.controller.js';

export function registerDonorsRoutes(router: Router, ctx: AppContext): void {
  const controller = createDonorsController(ctx);
  const auth = [ctx.auth.requireAuth, ctx.auth.requireRole('ADMIN', 'DONOR_OFFICER')];

  router.get('/donors', ...auth, controller.listDonors);
  router.post('/donors', ...auth, controller.createDonor);
  router.get('/donors/:id', ...auth, controller.donorDetail);
  router.patch('/donors/:id', ...auth, controller.updateDonor);
  router.delete('/donors/:id', ...auth, controller.deactivateDonor);
  router.get('/donations', ...auth, controller.listDonations);
  router.post('/donations', ...auth, controller.createDonation);
  router.get('/donations/:id', ...auth, controller.donationDetail);
}
