import type { FeatureModule } from '../../core/registry.js';
import { registerStockRoutes } from './stock.routes.js';

export const stockModule: FeatureModule = {
  id: 'core',
  register(router, ctx): void {
    registerStockRoutes(router, ctx);
  },
};
