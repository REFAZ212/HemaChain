import type { ReactNode } from 'react';
import type { RuntimeConfig } from '../api/types.js';
import { Card } from '../components/ui/Card.js';
import { Icon } from '../components/ui/icons.js';
import { useConfig } from '../config/ConfigContext.js';
import { COMPONENT_TYPE_LABELS } from '../lib/domain-labels.js';
import {
  FEATURE_LABELS,
  OPTIONAL_FEATURE_IDS,
  isFeatureActive,
} from '../lib/feature-gating.js';

const ALLOCATION_LABELS: Record<RuntimeConfig['features']['allocation'], string> = {
  MANUAL: 'Manual',
  FEFO: 'FEFO — First Expired, First Out',
};

function InfoTile({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="rounded-lg border border-border bg-canvas px-3 py-2.5">
      <dt className="text-xs font-medium text-ink-muted">{label}</dt>
      <dd className="mt-0.5 text-sm font-semibold text-ink">{children}</dd>
    </div>
  );
}

export function AboutProductPage() {
  const { config } = useConfig();
  if (!config) return null;

  const activeFeatures = OPTIONAL_FEATURE_IDS.filter((feature) =>
    isFeatureActive(config, feature),
  );

  return (
    <div className="space-y-4">
      <Card padding="lg">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brand-600">
              Produk aktif
            </p>
            <h2 className="mt-1 text-xl font-bold tracking-tight text-ink sm:text-2xl">
              {config.product}
            </h2>
            <p className="mt-1 text-sm text-ink-muted">
              Informasi konfigurasi yang berlaku untuk fasilitas ini.
            </p>
          </div>
          <span className="inline-flex rounded-full border border-brand-200 bg-brand-50 px-3 py-1 text-xs font-bold uppercase tracking-wide text-brand-700">
            {config.facilityType}
          </span>
        </div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card
          padding="lg"
          header={
            <div className="flex items-center gap-2">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
                <Icon name="package" size={18} />
              </span>
              <h2 className="text-base font-semibold text-ink">Komponen dan alokasi</h2>
            </div>
          }
        >
          <dl className="space-y-3">
            <InfoTile label="Tipe fasilitas">{config.facilityType}</InfoTile>
            <div className="rounded-lg border border-border bg-canvas px-3 py-2.5">
              <dt className="text-xs font-medium text-ink-muted">Jenis komponen</dt>
              <dd className="mt-1.5 flex flex-wrap gap-1.5">
                {config.features.componentTypes.map((componentType) => (
                  <span
                    key={componentType}
                    className="inline-flex rounded-full border border-border bg-surface px-2.5 py-0.5 text-xs font-semibold text-ink"
                  >
                    {COMPONENT_TYPE_LABELS[componentType]}
                  </span>
                ))}
              </dd>
            </div>
            <InfoTile label="Strategi alokasi">
              {ALLOCATION_LABELS[config.features.allocation]}
            </InfoTile>
          </dl>
        </Card>

        <Card
          padding="lg"
          header={
            <div className="flex items-center gap-2">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
                <Icon name="clock" size={18} />
              </span>
              <h2 className="text-base font-semibold text-ink">Aturan produk</h2>
            </div>
          }
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-lg border border-border bg-canvas px-3 py-3">
              <p className="text-xs font-medium text-ink-muted">Peringatan kedaluwarsa</p>
              <p className="mt-1 text-2xl font-bold tracking-tight text-ink">
                {config.rules.expiryWarningDays}
                <span className="ml-1 text-xs font-medium text-ink-muted">hari</span>
              </p>
            </div>
            <div className="rounded-lg border border-border bg-canvas px-3 py-3">
              <p className="text-xs font-medium text-ink-muted">Interval donor minimal</p>
              <p className="mt-1 text-2xl font-bold tracking-tight text-ink">
                {config.rules.minDonationIntervalDays}
                <span className="ml-1 text-xs font-medium text-ink-muted">hari</span>
              </p>
            </div>
          </div>
          <p className="mt-3 text-xs leading-relaxed text-ink-muted">
            Nilai aturan mengikuti konfigurasi produk yang sedang aktif.
          </p>
        </Card>
      </div>

      <Card
        padding="lg"
        header={
          <div className="flex items-center gap-2">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
              <Icon name="layers" size={18} />
            </span>
            <h2 className="text-base font-semibold text-ink">Fitur aktif</h2>
          </div>
        }
      >
        {activeFeatures.length === 0 ? (
          <p className="text-sm text-ink-muted">
            Produk ini hanya mengaktifkan fitur inti tanpa modul opsional.
          </p>
        ) : (
          <ul className="grid gap-2 sm:grid-cols-2">
            {activeFeatures.map((feature) => (
              <li
                key={feature}
                className="flex items-center gap-2 rounded-lg border border-border bg-canvas px-3 py-2 text-sm text-ink"
              >
                <Icon name="check" size={16} className="text-success-600" />
                <span>{FEATURE_LABELS[feature]}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
