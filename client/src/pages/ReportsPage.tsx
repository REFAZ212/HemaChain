import { useQuery } from '@tanstack/react-query';
import { errorMessage } from '../api/client.js';
import { fetchStockReport } from '../api/reports.js';
import type { StockReportRow } from '../api/types.js';
import { useConfig } from '../config/ConfigContext.js';
import { Button } from '../components/ui/Button.js';
import { DataTable, type DataTableColumn } from '../components/ui/DataTable.js';
import { COMPONENT_STATUS_LABELS } from '../lib/domain-labels.js';
import { formatDateTime, formatVolume } from '../lib/format.js';

export function ReportsPage() {
  const { config } = useConfig();
  const query = useQuery({
    queryKey: ['reports', 'stock'],
    queryFn: fetchStockReport,
  });

  if (!config) return null;

  const rows = query.data?.data ?? [];
  const totalCount = rows.reduce((sum, row) => sum + row.count, 0);
  const totalVolume = rows.reduce((sum, row) => sum + row.totalVolume, 0);

  const columns: DataTableColumn<StockReportRow>[] = [
    {
      key: 'type',
      header: 'Jenis',
      className: 'w-24',
      render: (row) => <span className="font-medium text-slate-900">{row.componentType}</span>,
    },
    {
      key: 'group',
      header: 'Golongan',
      className: 'w-24',
      render: (row) => row.bloodGroup,
    },
    {
      key: 'status',
      header: 'Status',
      className: 'w-36',
      render: (row) => COMPONENT_STATUS_LABELS[row.status],
    },
    {
      key: 'count',
      header: 'Jumlah',
      className: 'w-24',
      render: (row) => row.count,
    },
    {
      key: 'volume',
      header: 'Total Volume',
      className: 'w-32',
      render: (row) => formatVolume(row.totalVolume),
    },
  ];

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">Laporan Stok</h1>
        <p className="text-sm text-slate-600">
          Ringkasan jumlah dan volume komponen darah per jenis, golongan, dan status.
        </p>
      </div>

      {query.isLoading ? (
        <p className="text-sm text-slate-600">Memuat laporan stok...</p>
      ) : query.isError ? (
        <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          <p>{errorMessage(query.error)}</p>
          <Button variant="secondary" className="mt-2" onClick={() => void query.refetch()}>
            Coba lagi
          </Button>
        </div>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-3">
            <section className="rounded-lg border border-slate-200 bg-white p-4">
              <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Total Komponen
              </h2>
              <p className="mt-1 text-2xl font-semibold text-slate-900">{totalCount}</p>
            </section>
            <section className="rounded-lg border border-slate-200 bg-white p-4">
              <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Total Volume
              </h2>
              <p className="mt-1 text-2xl font-semibold text-slate-900">
                {formatVolume(totalVolume)}
              </p>
            </section>
            <section className="rounded-lg border border-slate-200 bg-white p-4">
              <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Dibuat
              </h2>
              <p className="mt-1 text-sm font-medium text-slate-900">
                {query.data ? formatDateTime(query.data.generatedAt) : '-'}
              </p>
            </section>
          </div>

          <DataTable
            columns={columns}
            rows={rows}
            keyOf={(row) => `${row.componentType}-${row.bloodGroup}-${row.status}`}
            emptyText="Belum ada data stok untuk dilaporkan"
          />
        </>
      )}
    </div>
  );
}
