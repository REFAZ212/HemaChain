import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router';
import { fetchExcursions } from '../api/excursion.js';
import { useAuth } from '../auth/AuthContext.js';
import { useConfig } from '../config/ConfigContext.js';
import { canAccessFeature, isFeatureActive } from '../lib/feature-gating.js';
import { Icon } from './ui/icons.js';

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
    <div role="status" className="rounded-card border border-danger-200 bg-danger-50 px-4 py-3 text-sm text-danger-800">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="flex items-start gap-2 font-medium">
          <Icon name="alert-triangle" size={18} className="mt-0.5 shrink-0 text-danger-700" />
          <span>
            Ada {query.data.length} penyimpangan suhu tercatat. Komponen terdampak telah
            dikarantina otomatis.
          </span>
        </p>
        <Link
          to="/fitur/excursionAlert"
          className="font-semibold text-danger-800 underline decoration-danger-700 underline-offset-2"
        >
          Lihat peringatan
        </Link>
      </div>
    </div>
  );
}
