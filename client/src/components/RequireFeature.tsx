import type { PropsWithChildren } from 'react';
import type { FeatureId, Role } from '../api/types.js';
import { useConfig } from '../config/ConfigContext.js';
import { isFeatureActive } from '../lib/feature-gating.js';
import { NotFoundPage } from '../pages/NotFoundPage.js';
import { RequireRoles } from './RequireAuth.js';

export function RequireFeature({
  feature,
  allow,
  children,
}: PropsWithChildren<{ feature: FeatureId; allow: Role[] }>) {
  const { config } = useConfig();
  if (!config || !isFeatureActive(config, feature)) {
    return <NotFoundPage />;
  }
  return <RequireRoles allow={allow}>{children}</RequireRoles>;
}
