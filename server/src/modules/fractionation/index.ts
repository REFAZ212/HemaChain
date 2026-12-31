import type { FeatureModule } from '../../core/registry.js';
import { registerFractionationRoutes } from './fractionation.routes.js';

export const fractionationModule: FeatureModule = {
  id: 'fractionation',
  register(router, ctx): void {
    registerFractionationRoutes(router, ctx);
  },
};
