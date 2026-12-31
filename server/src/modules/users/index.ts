import type { FeatureModule } from '../../core/registry.js';
import { registerUserRoutes } from './users.routes.js';

export const usersModule: FeatureModule = {
  id: 'core',
  register(router, ctx): void {
    registerUserRoutes(router, ctx);
  },
};
