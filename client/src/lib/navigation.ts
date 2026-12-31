import type { FeatureId, Role, RuntimeConfig } from '../api/types.js';
import type { IconName } from '../components/ui/icons.js';
import { FEATURE_LABELS, buildNavigation, isFeatureId } from './feature-gating.js';

export interface SidebarNavItem {
  label: string;
  to: string;
  icon: IconName;
}

export interface SidebarNavGroup {
  label: string;
  items: SidebarNavItem[];
}

interface ItemDefinition extends SidebarNavItem {
  permissionPath?: string;
}

interface GroupDefinition {
  label: string;
  items: ItemDefinition[];
}

const SIDEBAR_GROUPS: GroupDefinition[] = [
  {
    label: 'Utama',
    items: [{ label: 'Beranda', to: '/', icon: 'home' }],
  },
  {
    label: 'Inventori',
    items: [
      { label: 'Stok', to: '/stok', icon: 'package' },
      { label: 'Alokasi', to: '/alokasi', icon: 'filter' },
      { label: 'Kedaluwarsa', to: '/fitur/expiryAlert', icon: 'calendar' },
    ],
  },
  {
    label: 'Permintaan',
    items: [{ label: 'Permintaan', to: '/permintaan', icon: 'clipboard' }],
  },
  {
    label: 'Cold Chain',
    items: [
      { label: 'Peralatan dan suhu', to: '/fitur/temperatureMonitoring', icon: 'thermometer' },
      { label: 'Peringatan', to: '/fitur/excursionAlert', icon: 'alert-triangle' },
    ],
  },
  {
    label: 'Donor dan Laboratorium',
    items: [
      { label: 'Pendonor', to: '/fitur/donorManagement', icon: 'users' },
      {
        label: 'Kegiatan donor',
        to: '/fitur/donorManagement#kegiatan-donor',
        icon: 'droplet',
        permissionPath: '/fitur/donorManagement',
      },
      { label: 'Uji lab', to: '/fitur/labTesting', icon: 'flask' },
      { label: 'Fraksionasi', to: '/fitur/fractionation', icon: 'split' },
    ],
  },
  {
    label: 'Distribusi',
    items: [{ label: 'Pengiriman', to: '/fitur/delivery', icon: 'truck' }],
  },
  {
    label: 'Laporan',
    items: [
      { label: 'Laporan stok', to: '/laporan', icon: 'chart' },
      { label: 'Ekspor', to: '/fitur/csvExport', icon: 'download' },
    ],
  },
  {
    label: 'Administrasi',
    items: [{ label: 'Pengguna', to: '/users', icon: 'shield' }],
  },
];

function pathOf(to: string): string {
  return to.split('#')[0] ?? to;
}

export function buildSidebarGroups(
  config: RuntimeConfig,
  roles: Role[],
): SidebarNavGroup[] {
  const allowedPaths = new Set(buildNavigation(config, roles).map((item) => item.to));
  return SIDEBAR_GROUPS.map((group) => ({
    label: group.label,
    items: group.items
      .filter((item) => allowedPaths.has(item.permissionPath ?? pathOf(item.to)))
      .map((item) => ({ label: item.label, to: item.to, icon: item.icon })),
  })).filter((group) => group.items.length > 0);
}

export function isSidebarItemActive(
  to: string,
  pathname: string,
  hash: string,
): boolean {
  const [itemPath, hashPart] = to.split('#');
  if (itemPath !== pathname) return false;
  if (hashPart) return hash === `#${hashPart}`;
  if (itemPath === '/fitur/donorManagement' && hash === '#kegiatan-donor') return false;
  return true;
}

const PAGE_META: Record<string, { title: string; group: string }> = {
  '/': { title: 'Beranda', group: 'Utama' },
  '/stok': { title: 'Stok', group: 'Inventori' },
  '/alokasi': { title: 'Alokasi', group: 'Inventori' },
  '/permintaan': { title: 'Permintaan', group: 'Permintaan' },
  '/fitur/expiryAlert': { title: 'Kedaluwarsa', group: 'Inventori' },
  '/fitur/temperatureMonitoring': { title: 'Peralatan dan Suhu', group: 'Cold Chain' },
  '/fitur/excursionAlert': { title: 'Peringatan Excursion', group: 'Cold Chain' },
  '/fitur/donorManagement': { title: 'Manajemen Donor', group: 'Donor dan Laboratorium' },
  '/fitur/labTesting': { title: 'Uji Lab', group: 'Donor dan Laboratorium' },
  '/fitur/fractionation': { title: 'Fraksionasi', group: 'Donor dan Laboratorium' },
  '/fitur/delivery': { title: 'Pengiriman ke RS', group: 'Distribusi' },
  '/laporan': { title: 'Laporan Stok', group: 'Laporan' },
  '/fitur/csvExport': { title: 'Ekspor CSV', group: 'Laporan' },
  '/users': { title: 'Pengguna', group: 'Administrasi' },
  '/tentang': { title: 'Tentang produk', group: 'Akun' },
  '/404': { title: 'Halaman tidak ditemukan', group: 'HemaChain' },
};

const FEATURE_GROUPS: Record<FeatureId, string> = {
  donorManagement: 'Donor dan Laboratorium',
  labTesting: 'Donor dan Laboratorium',
  fractionation: 'Donor dan Laboratorium',
  temperatureMonitoring: 'Cold Chain',
  excursionAlert: 'Cold Chain',
  delivery: 'Distribusi',
  expiryAlert: 'Inventori',
  csvExport: 'Laporan',
};

export function getPageMeta(
  pathname: string,
  hash = '',
): { title: string; group: string } {
  if (pathname === '/fitur/donorManagement' && hash === '#kegiatan-donor') {
    return { title: 'Kegiatan Donor', group: 'Donor dan Laboratorium' };
  }
  const exact = PAGE_META[pathname];
  if (exact) return exact;
  const featureMatch = /^\/fitur\/([^/]+)$/.exec(pathname);
  const featureId = featureMatch?.[1];
  if (featureId && isFeatureId(featureId)) {
    return { title: FEATURE_LABELS[featureId], group: FEATURE_GROUPS[featureId] };
  }
  return { title: 'Halaman', group: 'HemaChain' };
}
