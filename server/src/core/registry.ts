import type { Express } from 'express';
import { Router } from 'express';
import type { FeatureId } from '../config/product-config.schema.js';
import type { ProductRuntime } from '../config/product-runtime.js';
import type { AppContext } from './context.js';

export type ModuleId = FeatureId | 'core' | 'allocation';

export interface FeatureModule {
  id: ModuleId;
  register(router: Router, ctx: AppContext): void;
  seed?(ctx: AppContext): Promise<void>;
}

export class ModuleRegistry {
  constructor(private readonly runtime: ProductRuntime) {}

  isEnabled(id: ModuleId): boolean {
    if (id === 'core' || id === 'allocation') return true;
    return this.runtime.config.features[id] === true;
  }

  mount(app: Express, ctx: AppContext, modules: FeatureModule[]): void {
    for (const module of modules) {
      if (!this.isEnabled(module.id)) continue;
      const router = Router();
      module.register(router, ctx);
      app.use('/api', router);
    }
  }
}
