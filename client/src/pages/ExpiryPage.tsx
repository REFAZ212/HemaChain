import { useQuery } from '@tanstack/react-query';
import { errorMessage } from '../api/client.js';
import { fetchExpiringComponents } from '../api/expiry.js';
import type { ExpiringComponentRecord } from '../api/types.js';
import { Button } from '../components/ui/Button.js';
import { ComponentStatusBadge } from '../components/ui/ComponentStatusBadge.js';
import { DataTable, type DataTableColumn } from '../components/ui/DataTable.js';
import { formatDate, formatDateTime, formatVolume } from '../lib/format.js';

function expiryHint(days: number): string {
  if (days < 0) return `Lewat ${Math.abs(days)} hari`;
  if (days === 0) return 'Hari ini';
  return `${days} hari lagi`;
}

export function ExpiryPage() {
  const query = useQuery({ queryKey: ['expiring-components'], queryFn: fetchExpiringComponents });

  const columns: DataTableColumn<ExpiringComponentRecord>[] = [
    {
      key: 'component',
      header: 'Komponen',
      render: (component) => (
        <div>
          <p className="font-medium text-slate-900">{component.code}</p>
          <p className="text-xs text-slate-500">
            {component.type} • {component.bloodGroup}{' '}
            {component.rhesus === 'POSITIVE' ? 'Positif' : 'Negatif'} •{' '}
            {formatVolume(component.volume)}
          </p>
        </div>
      ),
    },
    {
      key: 'expiry',
      header: 'Kedaluwarsa',
      className: 'w-40',
      render: (component) => (
        <div>
          <p className="font-medium text-slate-900">{formatDate(component.expiresAt)}</p>
          <p
            className={`mt-0.5 text-xs font-medium ${
              component.daysUntilExpiry <= 0 ? 'text-red-700' : 'text-amber-700'
            }`}
          >
            {expiryHint(component.daysUntilExpiry)}
          </p>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status Efektif',
      className: 'w-32',
      render: (component) => <ComponentStatusBadge status={component.effectiveStatus} />,
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Peringatan Kedaluwarsa</h1>
          <p className="text-sm text-slate-600">
            Komponen yang mendekati atau sudah melewati tanggal kedaluwarsa. Status efektif
            diperbarui saat halaman dibaca.
          </p>
        </div>
        <Button variant="secondary" onClick={() => void query.refetch()}>
          Muat Ulang
        </Button>
      </div>

      {query.data ? (
        <p className="rounded-md border border-slate-200 bg-white px-3 py-2 text-xs text-slate-600">
          Ambang peringatan: {query.data.warningDays} hari • Terakhir diperbarui:{' '}
          {formatDateTime(query.data.generatedAt)}
        </p>
      ) : null}

      {query.isLoading ? (
        <p className="text-sm text-slate-600">Memuat komponen mendekati kedaluwarsa...</p>
      ) : query.isError ? (
        <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          <p>{errorMessage(query.error)}</p>
          <Button variant="secondary" className="mt-2" onClick={() => void query.refetch()}>
            Coba lagi
          </Button>
        </div>
      ) : (
        <DataTable
          columns={columns}
          rows={query.data?.data ?? []}
          keyOf={(component) => component.id}
          emptyText="Tidak ada komponen yang mendekati kedaluwarsa"
        />
      )}
    </div>
  );
}
