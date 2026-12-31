import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router';
import { fetchExcursions } from '../api/excursion.js';
import { useAuth } from '../auth/AuthContext.js';
import { useConfig } from '../config/ConfigContext.js';
import { canAccessFeature, isFeatureActive } from '../lib/feature-gating.js';

export function ExcursionAlertBanner() {
  const { config } = useConfig();
  const { user } = useAuth();
  const roles = user?.roles ?? [];
  const enabled =
    config !== null &&
    isFeatureActive(config, 'excursionAlert') &&
    canAccessFeature('excursionAlert', roles);

  const query = useQuery({
    queryKey: ['excursions'],
    queryFn: fetchExcursions,
    enabled,
    staleTime: 30_000,
  });

  if (!enabled || !query.data || query.data.length === 0) return null;

  return (
    <div role="status" className="border-t border-amber-200 bg-amber-50">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-2 text-sm text-amber-900">
        <p>
          Ada {query.data.length} penyimpangan suhu tercatat. Komponen terdampak telah
          dikarantina otomatis.
        </p>
        <Link
          to="/fitur/excursionAlert"
          className="font-semibold text-amber-900 underline decoration-amber-700 underline-offset-2"
        >
          Lihat peringatan
        </Link>
      </div>
    </div>
  );
}
