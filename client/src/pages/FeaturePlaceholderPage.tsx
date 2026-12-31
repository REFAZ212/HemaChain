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
    <div className="rounded-lg border border-slate-200 bg-white p-6">
      <p className="text-xs font-semibold uppercase tracking-wide text-red-700">Modul Aktif</p>
      <h1 className="mt-1 text-xl font-semibold text-slate-900">{FEATURE_LABELS[featureId]}</h1>
      <p className="mt-2 max-w-2xl text-sm text-slate-600">
        Fitur ini aktif pada konfigurasi produk. Halaman kerja modul akan diisi oleh pemilik
        irisan terkait melalui kontrak modul dan event yang tersedia di folder core.
      </p>
    </div>
  );
}
