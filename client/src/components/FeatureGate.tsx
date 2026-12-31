import type { PropsWithChildren, ReactNode } from 'react';
import type { FeatureId } from '../api/types.js';
import { useConfig } from '../config/ConfigContext.js';
import { isFeatureActive } from '../lib/feature-gating.js';

interface FeatureGateProps extends PropsWithChildren {
  feature: FeatureId;
  fallback?: ReactNode;
}

export function FeatureGate({ feature, fallback = null, children }: FeatureGateProps) {
  const { config } = useConfig();
  if (!config || !isFeatureActive(config, feature)) {
    return <>{fallback}</>;
  }
  return <>{children}</>;
}
