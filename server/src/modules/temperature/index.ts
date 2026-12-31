import type { FeatureModule } from '../../core/registry.js';
import { registerTemperatureRoutes } from './temperature.routes.js';

export const temperatureModule: FeatureModule = {
  id: 'temperatureMonitoring',
  register(router, ctx): void {
    registerTemperatureRoutes(router, ctx);
  },
};
