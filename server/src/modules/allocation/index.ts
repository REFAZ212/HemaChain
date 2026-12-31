import type { FeatureModule } from '../../core/registry.js';
import { handleRequestAllocate } from './allocation.service.js';

export const allocationModule: FeatureModule = {
  id: 'allocation',
  register(_router, ctx): void {
    ctx.events.on('request.allocate', (payload) => handleRequestAllocate(ctx, payload));
  },
};
