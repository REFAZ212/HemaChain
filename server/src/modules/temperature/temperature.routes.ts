import type { Router } from 'express';
import type { AppContext } from '../../core/context.js';
import { createTemperatureController } from './temperature.controller.js';

export function registerTemperatureRoutes(router: Router, ctx: AppContext): void {
  const controller = createTemperatureController(ctx);
  const readAuth = [ctx.auth.requireAuth, ctx.auth.requireRole('ADMIN', 'STOCK_OFFICER')];
  const adminAuth = [ctx.auth.requireAuth, ctx.auth.requireRole('ADMIN')];

  router.get('/equipment', ...readAuth, controller.listEquipment);
  router.post('/equipment', ...adminAuth, controller.createEquipment);
  router.patch('/equipment/:id', ...adminAuth, controller.updateEquipment);
  router.get('/equipment/:id/temperature-logs', ...readAuth, controller.listLogs);
  router.post('/equipment/:id/temperature-logs', ...readAuth, controller.createLog);
  router.post('/components/:id/equipment', ...readAuth, controller.placeComponent);
  router.delete('/components/:id/equipment', ...readAuth, controller.removeComponent);
}
