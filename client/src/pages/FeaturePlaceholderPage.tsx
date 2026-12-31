import { useParams } from 'react-router';
import { useConfig } from '../config/ConfigContext.js';
import {
  FEATURE_LABELS,
  isFeatureActive,
  isFeatureId,
} from '../lib/feature-gating.js';
import { NotFoundPage } from './NotFoundPage.js';

export function FeaturePlaceholderPage() {
  const { featureId } = useParams();
  const { config } = useConfig();

  if (!config || !featureId || !isFeatureId(featureId) || !isFeatureActive(config, featureId)) {
    return <NotFoundPage />;
  }

  return (
    <div className="rounded-card border border-border bg-surface p-6 shadow-card">
      <p className="text-xs font-semibold uppercase tracking-wide text-brand-600">Modul Aktif</p>
      <h1 className="mt-1 text-xl font-semibold text-ink">{FEATURE_LABELS[featureId]}</h1>
      <p className="mt-2 max-w-2xl text-sm text-ink-muted">
        Fitur ini aktif pada konfigurasi produk. Halaman kerja modul akan diisi oleh pemilik
        irisan terkait melalui kontrak modul dan event yang tersedia di folder core.
      </p>
    </div>
  );
}
