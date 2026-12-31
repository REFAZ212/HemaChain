import type { FeatureModule } from '../../core/registry.js';
import { registerRequestsRoutes } from './requests.routes.js';

export const requestsModule: FeatureModule = {
  id: 'core',
  register(router, ctx): void {
    registerRequestsRoutes(router, ctx);
  },
};
