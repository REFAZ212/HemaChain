import type { FeatureModule } from '../../core/registry.js';
import { registerReportsRoutes } from './reports.routes.js';

export const reportsModule: FeatureModule = {
  id: 'core',
  register(router, ctx): void {
    registerReportsRoutes(router, ctx);
  },
};
