import { useQuery } from '@tanstack/react-query';
import { errorMessage } from '../api/client.js';
import { fetchExcursions } from '../api/excursion.js';
import { Button } from '../components/ui/Button.js';
import { ComponentStatusBadge } from '../components/ui/ComponentStatusBadge.js';
import { formatDateTime, formatTemperature, formatVolume } from '../lib/format.js';

export function ExcursionPage() {
  const query = useQuery({ queryKey: ['excursions'], queryFn: fetchExcursions });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Peringatan Excursion</h1>
          <p className="text-sm text-slate-600">
            Daftar penyimpangan suhu dan komponen yang dikarantina otomatis.
          </p>
        </div>
        <Button variant="secondary" onClick={() => void query.refetch()}>
          Muat Ulang
        </Button>
      </div>

      {query.isLoading ? (
        <p className="text-sm text-slate-600">Memuat data penyimpangan suhu...</p>
      ) : query.isError ? (
        <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          <p>{errorMessage(query.error)}</p>
          <Button variant="secondary" className="mt-2" onClick={() => void query.refetch()}>
            Coba lagi
          </Button>
        </div>
      ) : (query.data?.length ?? 0) === 0 ? (
        <div className="rounded-lg border border-slate-200 bg-white p-6 text-sm text-slate-600">
          Belum ada penyimpangan suhu yang tercatat.
        </div>
      ) : (
        <div className="space-y-3">
          {(query.data ?? []).map((excursion) => (
            <article
              key={excursion.id}
              className="rounded-lg border border-amber-200 bg-white p-4 shadow-sm"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-semibold text-slate-900">
                    {excursion.equipment.name} ({excursion.equipment.code})
                  </p>
                  <p className="text-xs text-slate-500">
                    {excursion.equipment.location} • Rentang{' '}
                    {formatTemperature(excursion.equipment.minTemperature)} s.d.{' '}
                    {formatTemperature(excursion.equipment.maxTemperature)}
                  </p>
                </div>
                <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs font-medium text-red-800">
                  PENYIMPANGAN
                </span>
              </div>

              <div className="mt-3 grid gap-2 text-sm sm:grid-cols-3">
                <p>
                  <span className="text-slate-500">Suhu tercatat:</span>{' '}
                  <span className="font-semibold text-red-700">
                    {formatTemperature(excursion.temperature)}
                  </span>
                </p>
                <p>
                  <span className="text-slate-500">Waktu:</span>{' '}
                  {formatDateTime(excursion.recordedAt)}
                </p>
                <p>
                  <span className="text-slate-500">Dicatat oleh:</span>{' '}
                  {excursion.recordedBy?.name ?? 'Sistem'}
                </p>
              </div>
              {excursion.note ? (
                <p className="mt-2 text-sm text-slate-600">Catatan: {excursion.note}</p>
              ) : null}

              <section className="mt-4 border-t border-slate-200 pt-3">
                <h2 className="text-sm font-semibold text-slate-900">
                  Komponen Terkarantina ({excursion.equipment.components.length})
                </h2>
                {excursion.equipment.components.length === 0 ? (
                  <p className="mt-1 text-sm text-slate-500">
                    Tidak ada komponen terkarantina pada peralatan ini.
                  </p>
                ) : (
                  <ul className="mt-2 grid gap-2 sm:grid-cols-2">
                    {excursion.equipment.components.map((component) => (
                      <li
                        key={component.id}
                        className="rounded-md border border-slate-200 bg-slate-50 p-2 text-sm"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-medium text-slate-900">{component.code}</span>
                          <ComponentStatusBadge status={component.status} />
                        </div>
                        <p className="mt-1 text-xs text-slate-500">
                          {component.type} • {component.bloodGroup}{' '}
                          {component.rhesus === 'POSITIVE' ? 'Positif' : 'Negatif'} •{' '}
                          {formatVolume(component.volume)}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
