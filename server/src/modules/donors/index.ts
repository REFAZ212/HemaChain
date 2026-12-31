import type { FeatureModule } from '../../core/registry.js';
import { registerDonorsRoutes } from './donors.routes.js';

export const donorsModule: FeatureModule = {
  id: 'donorManagement',
  register(router, ctx): void {
    registerDonorsRoutes(router, ctx);
  },
};
