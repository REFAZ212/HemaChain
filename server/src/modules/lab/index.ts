import type { FeatureModule } from '../../core/registry.js';
import { registerLabRoutes } from './lab.routes.js';

export const labModule: FeatureModule = {
  id: 'labTesting',
  register(router, ctx): void {
    registerLabRoutes(router, ctx);
  },
};
