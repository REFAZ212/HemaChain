import { Router } from 'express';
import type { ProductRuntime } from '../../config/product-runtime.js';
import type { FeatureModule } from '../registry.js';

export function createConfigModule(runtime: ProductRuntime): FeatureModule {
  return {
    id: 'core',
    register(router: Router, ctx): void {
      router.get('/config', ctx.auth.requireAuth, (_req, res) => {
        res.json({
          data: {
            product: runtime.config.product,
            facilityType: runtime.config.facilityType,
            features: runtime.config.features,
            rules: runtime.config.rules,
            allowedRoles: runtime.allowedRoles,
          },
        });
      });
    },
  };
}
