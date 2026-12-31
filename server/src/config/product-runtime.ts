import type { Role } from '@prisma/client';
import { FEATURE_IDS, type FeatureId, type ProductConfig, type ProductRules } from './product-config.schema.js';

export interface ProductRuntime {
  config: ProductConfig;
  rules: ProductRules;
  allowedRoles: Role[];
  activeOptionalFeatures: FeatureId[];
}

const BASE_ROLES: Role[] = ['ADMIN', 'STOCK_OFFICER', 'HOSPITAL_STAFF'];

export function createProductRuntime(config: ProductConfig): ProductRuntime {
  const allowedRoles: Role[] = [...BASE_ROLES];
  if (config.features.donorManagement) allowedRoles.push('DONOR_OFFICER');
  if (config.features.labTesting) allowedRoles.push('LAB_OFFICER');

  return {
    config,
    rules: config.rules,
    allowedRoles,
    activeOptionalFeatures: FEATURE_IDS.filter((featureId) => config.features[featureId]),
  };
}
