import type { FeatureModule } from '../core/registry.js';
import { allocationModule } from './allocation/index.js';
import { csvExportModule } from './csv-export/index.js';
import { deliveryModule } from './delivery/index.js';
import { donorsModule } from './donors/index.js';
import { excursionModule } from './excursion/index.js';
import { expiryModule } from './expiry/index.js';
import { fractionationModule } from './fractionation/index.js';
import { labModule } from './lab/index.js';
import { reportsModule } from './reports/index.js';
import { requestsModule } from './requests/index.js';
import { stockModule } from './stock/index.js';
import { temperatureModule } from './temperature/index.js';

export const featureModules: FeatureModule[] = [
  expiryModule,
  stockModule,
  requestsModule,
  allocationModule,
  reportsModule,
  donorsModule,
  labModule,
  fractionationModule,
  csvExportModule,
  temperatureModule,
  excursionModule,
  deliveryModule,
];
