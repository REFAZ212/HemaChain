import { useConfig } from '../config/ConfigContext.js';
import { FEATURE_LABELS, OPTIONAL_FEATURE_IDS, isFeatureActive } from '../lib/feature-gating.js';

export function HomePage() {
  const { config } = useConfig();
  if (!config) return null;

  const activeFeatures = OPTIONAL_FEATURE_IDS.filter((feature) =>
    isFeatureActive(config, feature),
  );

  return (
    <div className="space-y-6">
      <section className="rounded-lg border border-slate-200 bg-white p-5">
        <p className="text-xs font-semibold uppercase tracking-wide text-red-700">Beranda</p>
        <h1 className="mt-1 text-xl font-semibold text-slate-900">{config.product}</h1>
        <p className="mt-1 text-sm text-slate-600">
          Tipe fasilitas: <span className="font-medium">{config.facilityType}</span>
        </p>
      </section>

      <div className="grid gap-4 md:grid-cols-3">
        <section className="rounded-lg border border-slate-200 bg-white p-4">
          <h2 className="text-sm font-semibold text-slate-900">Jenis Komponen</h2>
          <p className="mt-2 text-sm text-slate-600">{config.features.componentTypes.join(', ')}</p>
        </section>
        <section className="rounded-lg border border-slate-200 bg-white p-4">
          <h2 className="text-sm font-semibold text-slate-900">Strategi Alokasi</h2>
          <p className="mt-2 text-sm text-slate-600">{config.features.allocation}</p>
        </section>
        <section className="rounded-lg border border-slate-200 bg-white p-4">
          <h2 className="text-sm font-semibold text-slate-900">Aturan Produk</h2>
          <p className="mt-2 text-sm text-slate-600">
            Peringatan kedaluwarsa {config.rules.expiryWarningDays} hari; interval donor minimal{' '}
            {config.rules.minDonationIntervalDays} hari.
          </p>
        </section>
      </div>

      <section className="rounded-lg border border-slate-200 bg-white p-5">
        <h2 className="text-base font-semibold text-slate-900">Fitur Aktif</h2>
        {activeFeatures.length === 0 ? (
          <p className="mt-2 text-sm text-slate-600">
            Produk ini hanya mengaktifkan fitur inti tanpa modul opsional.
          </p>
        ) : (
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {activeFeatures.map((feature) => (
              <li
                key={feature}
                className="rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700"
              >
                {FEATURE_LABELS[feature]}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
