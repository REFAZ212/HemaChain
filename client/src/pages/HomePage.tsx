import { useQuery } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { errorMessage } from '../api/client.js';
import { fetchShipments } from '../api/delivery.js';
import { fetchDonors } from '../api/donors.js';
import { fetchExpiringComponents } from '../api/expiry.js';
import { fetchBags } from '../api/lab.js';
import { fetchRequests } from '../api/requests.js';
import { fetchStockReport } from '../api/reports.js';
import { fetchEquipment } from '../api/temperature.js';
import { useAuth } from '../auth/AuthContext.js';
import { Button } from '../components/ui/Button.js';
import { Card } from '../components/ui/Card.js';
import { Icon, type IconName } from '../components/ui/icons.js';
import {
  ComponentStatusPill,
  EligibilityPill,
  ExpiryPill,
  RequestStatusPill,
  ShipmentStatusPill,
  TemperatureStatusPill,
  UrgencyPill,
} from '../components/ui/StatusPill.js';
import { useConfig } from '../config/ConfigContext.js';
import { ROLE_LABELS } from '../lib/domain-labels.js';
import { canAccessFeature, isFeatureActive } from '../lib/feature-gating.js';
import { formatDate, formatDateTime, formatTemperature } from '../lib/format.js';
import { buildSidebarGroups } from '../lib/navigation.js';

function bloodTypeLabel(bloodGroup: string, rhesus: string): string {
  return `${bloodGroup}${rhesus === 'POSITIVE' ? '+' : '-'}`;
}

interface StatCardProps {
  label: string;
  value: string | number;
  hint: string;
  icon: IconName;
  to: string;
  loading?: boolean;
  tone?: 'default' | 'warning' | 'danger' | 'success';
}

const STAT_TONE_CLASSES: Record<NonNullable<StatCardProps['tone']>, string> = {
  default: 'bg-brand-50 text-brand-600',
  warning: 'bg-warning-50 text-warning-700',
  danger: 'bg-danger-50 text-danger-700',
  success: 'bg-success-50 text-success-700',
};

function StatCard({ label, value, hint, icon, to, loading = false, tone = 'default' }: StatCardProps) {
  return (
    <Link
      to={to}
      className="group flex items-start justify-between gap-3 rounded-card border border-border bg-surface p-4 shadow-card transition hover:border-brand-300 hover:shadow-dialog"
    >
      <div className="min-w-0">
        <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">{label}</p>
        <p className="mt-1 text-2xl font-bold tracking-tight text-ink">
          {loading ? '...' : value}
        </p>
        <p className="mt-1 text-xs text-ink-muted">{hint}</p>
      </div>
      <span
        className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${STAT_TONE_CLASSES[tone]}`}
      >
        <Icon name={icon} size={20} />
      </span>
    </Link>
  );
}

function SectionHeader({ title, to, linkLabel = 'Lihat semua' }: { title: string; to: string; linkLabel?: string }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <h2 className="text-sm font-semibold text-ink">{title}</h2>
      <Link
        to={to}
        className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-xs font-semibold text-brand-600 transition-colors hover:bg-brand-50 hover:text-brand-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500"
      >
        {linkLabel}
        <Icon name="arrow-right" size={13} />
      </Link>
    </div>
  );
}

function PanelMessage({ children }: { children: ReactNode }) {
  return <p className="py-1 text-sm text-ink-muted">{children}</p>;
}

function PanelError({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  return (
    <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
      <p>{errorMessage(error)}</p>
      <Button variant="secondary" size="sm" className="mt-2" onClick={onRetry}>
        Coba lagi
      </Button>
    </div>
  );
}

export function HomePage() {
  const { user } = useAuth();
  const { config } = useConfig();
  const roles = user?.roles ?? [];

  const canManageStock = roles.includes('ADMIN') || roles.includes('STOCK_OFFICER');
  const canSeeRequests = canManageStock || roles.includes('HOSPITAL_STAFF');
  const expiryEnabled =
    !!config && isFeatureActive(config, 'expiryAlert') && canAccessFeature('expiryAlert', roles);
  const temperatureEnabled =
    !!config &&
    isFeatureActive(config, 'temperatureMonitoring') &&
    canAccessFeature('temperatureMonitoring', roles);
  const deliveryEnabled =
    !!config && isFeatureActive(config, 'delivery') && canAccessFeature('delivery', roles);
  const donorEnabled =
    !!config &&
    isFeatureActive(config, 'donorManagement') &&
    canAccessFeature('donorManagement', roles);
  const labEnabled =
    !!config && isFeatureActive(config, 'labTesting') && canAccessFeature('labTesting', roles);

  const stockQuery = useQuery({
    queryKey: ['reports', 'stock'],
    queryFn: fetchStockReport,
    enabled: canManageStock,
    staleTime: 30_000,
  });
  const requestsQuery = useQuery({
    queryKey: ['requests', 'home'],
    queryFn: () => fetchRequests('', 1, 100),
    enabled: canSeeRequests,
    staleTime: 30_000,
  });
  const expiringQuery = useQuery({
    queryKey: ['expiring-components'],
    queryFn: fetchExpiringComponents,
    enabled: expiryEnabled,
    staleTime: 30_000,
  });
  const equipmentQuery = useQuery({
    queryKey: ['equipment'],
    queryFn: fetchEquipment,
    enabled: temperatureEnabled,
    staleTime: 30_000,
  });
  const shipmentsQuery = useQuery({
    queryKey: ['shipments', 'home'],
    queryFn: () => fetchShipments('', 1, 50),
    enabled: deliveryEnabled,
    staleTime: 30_000,
  });
  const donorsQuery = useQuery({
    queryKey: ['donors', 'home', 'active'],
    queryFn: () => fetchDonors({ isActive: true }, 1, 1),
    enabled: donorEnabled,
    staleTime: 30_000,
  });
  const pendingBagsQuery = useQuery({
    queryKey: ['bags', 'home', 'pending'],
    queryFn: () => fetchBags({ eligibility: 'PENDING' }, 1, 5),
    enabled: labEnabled,
    staleTime: 30_000,
  });

  if (!config || !user) return null;

  const stockRows = stockQuery.data?.data ?? [];
  const availableCount = stockRows
    .filter((row) => row.status === 'AVAILABLE')
    .reduce((sum, row) => sum + row.count, 0);

  const requests = requestsQuery.data?.data ?? [];
  const activeRequestCount = requests.filter(
    (request) => request.status === 'NEW' || request.status === 'PARTIALLY_FULFILLED',
  ).length;
  const recentRequests = requests.slice(0, 5);

  const expiringComponents = expiringQuery.data?.data ?? [];
  const expiredCount = expiringComponents.filter(
    (component) => component.effectiveStatus === 'EXPIRED',
  ).length;
  const warningDays = expiringQuery.data?.warningDays ?? config.rules.expiryWarningDays;

  const equipmentList = equipmentQuery.data?.data ?? [];
  const activeEquipment = equipmentList.filter((equipment) => equipment.isActive);
  const abnormalEquipment = activeEquipment.filter(
    (equipment) => equipment.temperatureLogs?.[0]?.isExcursion === true,
  ).length;

  const shipments = shipmentsQuery.data?.data ?? [];
  const activeShipmentCount = shipments.filter((shipment) => shipment.status === 'IN_TRANSIT').length;

  const pendingBags = pendingBagsQuery.data?.data ?? [];
  const quickGroups = buildSidebarGroups(config, roles)
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => item.to !== '/'),
    }))
    .filter((group) => group.items.length > 0);

  return (
    <div className="space-y-4">
      <Card padding="lg" className="overflow-hidden">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brand-600">Beranda</p>
            <h2 className="mt-1 text-2xl font-bold tracking-tight text-ink">
              Selamat datang, {user.name}
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-muted">
              Ringkasan stok, permintaan, dan kondisi cold chain fasilitas Anda. Data di bawah
              mengikuti fitur yang aktif pada produk {config.product}.
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-1.5">
              <span className="inline-flex rounded-full border border-brand-200 bg-brand-50 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-brand-700">
                {config.facilityType}
              </span>
              <span className="inline-flex rounded-full border border-border bg-canvas px-2.5 py-0.5 text-[11px] font-semibold text-ink-muted">
                {config.product}
              </span>
              {user.roles.map((role) => (
                <span
                  key={role}
                  className="inline-flex rounded-full border border-border bg-surface px-2.5 py-0.5 text-[11px] font-semibold text-ink-muted"
                >
                  {ROLE_LABELS[role]}
                </span>
              ))}
            </div>
          </div>
          <div className="hidden h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-brand-50 text-brand-600 sm:flex">
            <Icon name="droplet" size={38} />
          </div>
        </div>
      </Card>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {canManageStock ? (
          <StatCard
            label="Stok tersedia"
            value={availableCount}
            hint="Komponen berstatus tersedia"
            icon="package"
            to="/stok"
            loading={stockQuery.isLoading}
          />
        ) : null}
        {canSeeRequests ? (
          <StatCard
            label="Permintaan aktif"
            value={activeRequestCount}
            hint={
              requestsQuery.data
                ? `Dari ${requestsQuery.data.total} permintaan tercatat`
                : 'Belum/tidak dapat dimuat'
            }
            icon="clipboard"
            to="/permintaan"
            loading={requestsQuery.isLoading}
          />
        ) : null}
        {expiryEnabled ? (
          <StatCard
            label="Perlu perhatian kedaluwarsa"
            value={expiringComponents.length}
            hint={`${expiredCount} sudah kedaluwarsa`}
            icon="calendar"
            to="/fitur/expiryAlert"
            loading={expiringQuery.isLoading}
            tone={expiringComponents.length > 0 ? 'warning' : 'success'}
          />
        ) : null}
        {temperatureEnabled ? (
          <StatCard
            label="Peralatan pendingin"
            value={activeEquipment.length}
            hint={
              abnormalEquipment > 0
                ? `${abnormalEquipment} peralatan perlu diperiksa`
                : 'Pembacaan suhu terakhir normal'
            }
            icon="thermometer"
            to="/fitur/temperatureMonitoring"
            loading={equipmentQuery.isLoading}
            tone={abnormalEquipment > 0 ? 'danger' : 'success'}
          />
        ) : null}
        {deliveryEnabled ? (
          <StatCard
            label="Pengiriman berjalan"
            value={activeShipmentCount}
            hint={`Dari ${shipmentsQuery.data?.total ?? 0} pengiriman tercatat`}
            icon="truck"
            to="/fitur/delivery"
            loading={shipmentsQuery.isLoading}
            tone={activeShipmentCount > 0 ? 'warning' : 'default'}
          />
        ) : null}
        {donorEnabled ? (
          <StatCard
            label="Pendonor aktif"
            value={donorsQuery.data?.total ?? 0}
            hint="Pendonor aktif terdaftar"
            icon="users"
            to="/fitur/donorManagement"
            loading={donorsQuery.isLoading}
          />
        ) : null}
        {labEnabled ? (
          <StatCard
            label="Kantong menunggu uji"
            value={pendingBagsQuery.data?.total ?? 0}
            hint="Kantong berstatus menunggu uji lab"
            icon="flask"
            to="/fitur/labTesting"
            loading={pendingBagsQuery.isLoading}
            tone={(pendingBagsQuery.data?.total ?? 0) > 0 ? 'warning' : 'success'}
          />
        ) : null}
      </div>

      {quickGroups.length > 0 ? (
        <Card
          header={<h2 className="text-sm font-semibold text-ink">Akses cepat</h2>}
          padding="md"
        >
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {quickGroups.flatMap((group) =>
              group.items.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  className="group flex items-center gap-3 rounded-xl border border-border bg-surface p-3 transition hover:border-brand-300 hover:shadow-card"
                >
                  <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600 transition-colors group-hover:bg-brand-500 group-hover:text-white">
                    <Icon name={item.icon} size={18} />
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold text-ink">
                      {item.label}
                    </span>
                    <span className="block truncate text-[11px] text-ink-muted">
                      {group.label}
                    </span>
                  </span>
                </Link>
              )),
            )}
          </div>
        </Card>
      ) : null}

      <div className="grid gap-4 xl:grid-cols-2">
        {canSeeRequests ? (
          <Card header={<SectionHeader title="Permintaan terbaru" to="/permintaan" />}>
            {requestsQuery.isLoading ? (
              <PanelMessage>Memuat permintaan...</PanelMessage>
            ) : requestsQuery.isError ? (
              <PanelError error={requestsQuery.error} onRetry={() => void requestsQuery.refetch()} />
            ) : recentRequests.length === 0 ? (
              <PanelMessage>Belum ada permintaan.</PanelMessage>
            ) : (
              <ul className="divide-y divide-border">
                {recentRequests.map((request) => (
                  <li
                    key={request.id}
                    className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-mono text-xs font-semibold text-ink">
                          {request.code}
                        </span>
                        <RequestStatusPill status={request.status} />
                        <UrgencyPill urgency={request.urgency} />
                      </div>
                      <p className="mt-1 truncate text-sm font-medium text-ink">
                        {request.hospital.name}
                      </p>
                      <p className="truncate text-xs text-ink-muted">
                        {request.lines
                          .map(
                            (line) =>
                              `${line.quantity} ${line.componentType} ${bloodTypeLabel(line.bloodGroup, line.rhesus)}`,
                          )
                          .join(', ')}{' '}
                        • {formatDateTime(request.createdAt)}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        ) : null}

        {expiryEnabled ? (
          <Card
            header={<SectionHeader title="Mendekati kedaluwarsa" to="/fitur/expiryAlert" />}
          >
            {expiringQuery.isLoading ? (
              <PanelMessage>Memuat komponen...</PanelMessage>
            ) : expiringQuery.isError ? (
              <PanelError error={expiringQuery.error} onRetry={() => void expiringQuery.refetch()} />
            ) : expiringComponents.length === 0 ? (
              <PanelMessage>Tidak ada komponen yang mendekati kedaluwarsa.</PanelMessage>
            ) : (
              <ul className="divide-y divide-border">
                {expiringComponents.slice(0, 5).map((component) => (
                  <li
                    key={component.id}
                    className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <p className="font-mono text-xs font-semibold text-ink">{component.code}</p>
                      <p className="mt-0.5 text-xs text-ink-muted">
                        {component.type} • {bloodTypeLabel(component.bloodGroup, component.rhesus)} •{' '}
                        {formatDate(component.expiresAt)}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <ExpiryPill
                        daysUntilExpiry={component.daysUntilExpiry}
                        warningDays={warningDays}
                      />
                      <ComponentStatusPill status={component.effectiveStatus} />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        ) : null}

        {temperatureEnabled ? (
          <Card
            header={
              <SectionHeader
                title="Status peralatan pendingin"
                to="/fitur/temperatureMonitoring"
              />
            }
          >
            {equipmentQuery.isLoading ? (
              <PanelMessage>Memuat peralatan...</PanelMessage>
            ) : equipmentQuery.isError ? (
              <PanelError error={equipmentQuery.error} onRetry={() => void equipmentQuery.refetch()} />
            ) : activeEquipment.length === 0 ? (
              <PanelMessage>Belum ada peralatan pendingin aktif.</PanelMessage>
            ) : (
              <ul className="divide-y divide-border">
                {activeEquipment.slice(0, 5).map((equipment) => {
                  const latest = equipment.temperatureLogs?.[0];
                  return (
                    <li
                      key={equipment.id}
                      className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-ink">{equipment.name}</p>
                        <p className="truncate text-xs text-ink-muted">
                          {equipment.code} • {equipment.location}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        {latest ? (
                          <>
                            <span className="text-sm font-semibold text-ink">
                              {formatTemperature(latest.temperature)}
                            </span>
                            <TemperatureStatusPill isExcursion={latest.isExcursion} />
                          </>
                        ) : (
                          <span className="text-xs text-ink-muted">Belum ada pembacaan</span>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>
        ) : null}

        {labEnabled ? (
          <Card header={<SectionHeader title="Kantong menunggu uji lab" to="/fitur/labTesting" />}>
            {pendingBagsQuery.isLoading ? (
              <PanelMessage>Memuat kantong darah...</PanelMessage>
            ) : pendingBagsQuery.isError ? (
              <PanelError
                error={pendingBagsQuery.error}
                onRetry={() => void pendingBagsQuery.refetch()}
              />
            ) : pendingBags.length === 0 ? (
              <PanelMessage>Tidak ada kantong yang menunggu uji lab.</PanelMessage>
            ) : (
              <ul className="divide-y divide-border">
                {pendingBags.map((bag) => (
                  <li
                    key={bag.id}
                    className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <p className="font-mono text-xs font-semibold text-ink">{bag.code}</p>
                      <p className="truncate text-xs text-ink-muted">
                        {bag.donationEvent?.donor.fullName ?? 'Pendonor tidak diketahui'} •{' '}
                        {bloodTypeLabel(bag.bloodGroup, bag.rhesus)} • {formatDate(bag.collectedAt)}
                      </p>
                    </div>
                    <EligibilityPill eligibility={bag.eligibility} />
                  </li>
                ))}
              </ul>
            )}
          </Card>
        ) : null}

        {deliveryEnabled ? (
          <Card header={<SectionHeader title="Pengiriman terbaru" to="/fitur/delivery" />}>
            {shipmentsQuery.isLoading ? (
              <PanelMessage>Memuat pengiriman...</PanelMessage>
            ) : shipmentsQuery.isError ? (
              <PanelError error={shipmentsQuery.error} onRetry={() => void shipmentsQuery.refetch()} />
            ) : shipments.length === 0 ? (
              <PanelMessage>Belum ada pengiriman.</PanelMessage>
            ) : (
              <ul className="divide-y divide-border">
                {shipments.slice(0, 5).map((shipment) => (
                  <li
                    key={shipment.id}
                    className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <p className="font-mono text-xs font-semibold text-ink">{shipment.code}</p>
                      <p className="truncate text-sm text-ink">{shipment.hospital.name}</p>
                      <p className="text-xs text-ink-muted">
                        {shipment.items.length} komponen
                        {shipment.departedAt
                          ? ` • berangkat ${formatDateTime(shipment.departedAt)}`
                          : ''}
                      </p>
                    </div>
                    <ShipmentStatusPill status={shipment.status} />
                  </li>
                ))}
              </ul>
            )}
          </Card>
        ) : null}
      </div>
    </div>
  );
}
