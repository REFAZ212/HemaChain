import type { FeatureModule } from '../../core/registry.js';
import { registerCsvExportRoutes } from './csv-export.routes.js';

export const csvExportModule: FeatureModule = {
  id: 'csvExport',
  register(router, ctx): void {
    registerCsvExportRoutes(router, ctx);
  },
};
