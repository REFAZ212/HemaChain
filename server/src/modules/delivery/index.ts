import type { FeatureModule } from '../../core/registry.js';
import { registerDeliveryRoutes } from './delivery.routes.js';

export const deliveryModule: FeatureModule = {
  id: 'delivery',
  register(router, ctx): void {
    registerDeliveryRoutes(router, ctx);
  },
};
