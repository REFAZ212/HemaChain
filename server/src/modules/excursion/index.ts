import type { FeatureModule } from '../../core/registry.js';
import { registerExcursionRoutes } from './excursion.routes.js';
import { handleTemperatureExcursion } from './excursion.service.js';

export const excursionModule: FeatureModule = {
  id: 'excursionAlert',
  register(router, ctx): void {
    registerExcursionRoutes(router, ctx);
    ctx.events.on('temperature.excursion', (payload) =>
      handleTemperatureExcursion(ctx, payload),
    );
  },
};
