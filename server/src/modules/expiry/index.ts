import type { FeatureModule } from '../../core/registry.js';
import { registerExpiryRoutes } from './expiry.routes.js';

export const expiryModule: FeatureModule = {
  id: 'expiryAlert',
  register(router, ctx): void {
    registerExpiryRoutes(router, ctx);
  },
};
