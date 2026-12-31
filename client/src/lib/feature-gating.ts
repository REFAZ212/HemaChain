import type { FeatureId, Role, RuntimeConfig } from '../api/types.js';

export const OPTIONAL_FEATURE_IDS: FeatureId[] = [
  'donorManagement',
  'labTesting',
  'fractionation',
  'temperatureMonitoring',
  'excursionAlert',
  'delivery',
  'expiryAlert',
  'csvExport',
];

export const FEATURE_LABELS: Record<FeatureId, string> = {
  donorManagement: 'Manajemen Donor',
  labTesting: 'Pengujian Laboratorium',
  fractionation: 'Fraksionasi',
  temperatureMonitoring: 'Pemantauan Suhu',
  excursionAlert: 'Peringatan Excursion',
  delivery: 'Pengiriman ke RS',
  expiryAlert: 'Peringatan Kedaluwarsa',
  csvExport: 'Ekspor CSV',
};

export function isFeatureId(value: string): value is FeatureId {
  return (OPTIONAL_FEATURE_IDS as string[]).includes(value);
}

export const FEATURE_ROLE_ACCESS: Partial<Record<FeatureId, Role[]>> = {
  donorManagement: ['ADMIN', 'DONOR_OFFICER'],
  labTesting: ['ADMIN', 'LAB_OFFICER'],
  fractionation: ['ADMIN', 'LAB_OFFICER'],
  temperatureMonitoring: ['ADMIN', 'STOCK_OFFICER'],
  excursionAlert: ['ADMIN', 'STOCK_OFFICER'],
  expiryAlert: ['ADMIN', 'STOCK_OFFICER'],
  delivery: ['ADMIN', 'STOCK_OFFICER', 'HOSPITAL_STAFF'],
  csvExport: ['ADMIN', 'STOCK_OFFICER'],
};

export function isFeatureActive(config: RuntimeConfig, feature: FeatureId): boolean {
  return config.features[feature] === true;
}

export function canAccessFeature(feature: FeatureId, roles: Role[]): boolean {
  const allowed = FEATURE_ROLE_ACCESS[feature];
  if (!allowed) return true;
  return allowed.some((role) => roles.includes(role));
}

export interface NavigationItem {
  label: string;
  to: string;
  feature?: FeatureId;
}

export function buildNavigation(
  config: RuntimeConfig,
  roles: RuntimeConfig['allowedRoles'],
): NavigationItem[] {
  const items: NavigationItem[] = [{ label: 'Beranda', to: '/' }];
  const canManageStock = roles.includes('ADMIN') || roles.includes('STOCK_OFFICER');
  const canSeeRequests =
    canManageStock || roles.includes('HOSPITAL_STAFF');
  if (canManageStock) {
    items.push({ label: 'Stok', to: '/stok' });
  }
  if (canSeeRequests) {
    items.push({ label: 'Permintaan', to: '/permintaan' });
  }
  if (canManageStock) {
    items.push({ label: 'Alokasi', to: '/alokasi' });
    items.push({ label: 'Laporan', to: '/laporan' });
  }
  if (roles.includes('ADMIN')) {
    items.push({ label: 'Pengguna', to: '/users' });
  }
  for (const feature of OPTIONAL_FEATURE_IDS) {
    if (isFeatureActive(config, feature) && canAccessFeature(feature, roles)) {
      items.push({
        label: FEATURE_LABELS[feature],
        to: `/fitur/${feature}`,
        feature,
      });
    }
  }
  return items;
}
