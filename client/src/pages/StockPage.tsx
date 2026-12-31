import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { errorMessage } from '../api/client.js';
import {
  createComponent,
  discardComponent,
  fetchComponent,
  fetchComponents,
  updateComponentStatus,
  type ComponentFilters,
} from '../api/components.js';
import type {
  BloodComponentRecord,
  BloodGroup,
  ComponentStatus,
  ComponentType,
  DiscardReason,
  Rhesus,
} from '../api/types.js';
import { useConfig } from '../config/ConfigContext.js';
import { Button } from '../components/ui/Button.js';
import { DataTable, type DataTableColumn } from '../components/ui/DataTable.js';
import { Input } from '../components/ui/Input.js';
import { Modal } from '../components/ui/Modal.js';
import { Select } from '../components/ui/Select.js';
import {
  BLOOD_GROUPS,
  COMPONENT_STATUSES,
  COMPONENT_STATUS_LABELS,
  DISCARD_REASONS,
  DISCARD_REASON_LABELS,
  RHESUS_VALUES,
} from '../lib/domain-labels.js';
import { dateInputToIso, formatDate, formatDateTime, formatVolume } from '../lib/format.js';

const STATUS_BADGE: Record<ComponentStatus, string> = {
  AVAILABLE: 'bg-green-100 text-green-800',
  QUARANTINED: 'bg-amber-100 text-amber-800',
  ALLOCATED: 'bg-blue-100 text-blue-800',
  DISTRIBUTED: 'bg-purple-100 text-purple-800',
  EXPIRED: 'bg-red-100 text-red-800',
  DISCARDED: 'bg-slate-200 text-slate-700',
};

function StatusBadge({ status }: { status: ComponentStatus }) {
  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_BADGE[status]}`}
    >
      {COMPONENT_STATUS_LABELS[status]}
    </span>
  );
}

const componentFormSchema = z
  .object({
    code: z.string().trim().max(60).optional(),
    type: z.enum(['PRBC', 'TC', 'FFP']),
    bloodGroup: z.enum(['A', 'B', 'AB', 'O']),
    rhesus: z.enum(['POSITIVE', 'NEGATIVE']),
    volume: z
      .number({ invalid_type_error: 'Volume wajib diisi' })
      .finite('Volume tidak valid')
      .positive('Volume harus lebih dari 0'),
    productionDate: z.string().min(1, 'Tanggal produksi wajib diisi'),
    expiresAt: z.string().min(1, 'Tanggal kedaluwarsa wajib diisi'),
    source: z.string().trim().min(1, 'Sumber wajib diisi').max(120),
  })
  .refine(
    (data) => {
      const production = Date.parse(data.productionDate);
      const expiry = Date.parse(data.expiresAt);
      return Number.isFinite(production) && Number.isFinite(expiry) && expiry > production;
    },
    { message: 'Tanggal kedaluwarsa harus setelah tanggal produksi', path: ['expiresAt'] },
  );

interface ComponentFormValues {
  code: string;
  type: ComponentType;
  bloodGroup: BloodGroup;
  rhesus: Rhesus;
  volume: number;
  productionDate: string;
  expiresAt: string;
  source: string;
}

function ComponentForm({
  allowedTypes,
  isSubmitting,
  onCancel,
  onSubmit,
}: {
  allowedTypes: ComponentType[];
  isSubmitting: boolean;
  onCancel: () => void;
  onSubmit: (payload: Parameters<typeof createComponent>[0]) => Promise<void>;
}) {
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<ComponentFormValues>({
    defaultValues: {
      code: '',
      type: allowedTypes[0] ?? 'PRBC',
      bloodGroup: 'O',
      rhesus: 'NEGATIVE',
      productionDate: '',
      expiresAt: '',
      source: '',
    },
  });

  const submit = handleSubmit(async (values) => {
    setFormError(null);
    const parsed = componentFormSchema.safeParse(values);
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        const path = issue.path.map(String).join('.');
        if (path) {
          setError(path as Parameters<typeof setError>[0], { message: issue.message });
        }
      }
      return;
    }
    try {
      await onSubmit({
        ...(parsed.data.code ? { code: parsed.data.code } : {}),
        type: parsed.data.type,
        bloodGroup: parsed.data.bloodGroup,
        rhesus: parsed.data.rhesus,
        volume: parsed.data.volume,
        productionDate: dateInputToIso(parsed.data.productionDate),
        expiresAt: dateInputToIso(parsed.data.expiresAt),
        source: parsed.data.source,
      });
    } catch (error) {
      setFormError(errorMessage(error));
    }
  });

  return (
    <form className="space-y-4" onSubmit={(event) => void submit(event)} noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <Select label="Jenis komponen" error={errors.type?.message} {...register('type')}>
          {allowedTypes.map((type) => (
            <option key={type} value={type}>
              {type}
            </option>
          ))}
        </Select>
        <Input label="Kode komponen (opsional)" placeholder="Otomatis jika kosong" {...register('code')} />
        <Select label="Golongan darah" error={errors.bloodGroup?.message} {...register('bloodGroup')}>
          {BLOOD_GROUPS.map((group) => (
            <option key={group} value={group}>
              {group}
            </option>
          ))}
        </Select>
        <Select label="Rhesus" error={errors.rhesus?.message} {...register('rhesus')}>
          {RHESUS_VALUES.map((rhesus) => (
            <option key={rhesus} value={rhesus}>
              {rhesus === 'POSITIVE' ? 'Positif (+)' : 'Negatif (-)'}
            </option>
          ))}
        </Select>
        <Input
          label="Volume (mL)"
          type="number"
          min="1"
          step="any"
          error={errors.volume?.message}
          {...register('volume', { valueAsNumber: true })}
        />
        <Input label="Sumber" placeholder="Contoh: Donor / Fraksionasi" error={errors.source?.message} {...register('source')} />
        <Input label="Tanggal produksi" type="date" error={errors.productionDate?.message} {...register('productionDate')} />
        <Input label="Tanggal kedaluwarsa" type="date" error={errors.expiresAt?.message} {...register('expiresAt')} />
      </div>
      {formError ? (
        <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
          {formError}
        </p>
      ) : null}
      <div className="flex justify-end gap-2 border-t border-slate-200 pt-3">
        <Button variant="secondary" onClick={onCancel} disabled={isSubmitting}>
          Batal
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Menyimpan...' : 'Simpan Komponen'}
        </Button>
      </div>
    </form>
  );
}

const statusFormSchema = z.object({
  status: z.enum([
    'AVAILABLE',
    'QUARANTINED',
    'ALLOCATED',
    'DISTRIBUTED',
    'EXPIRED',
    'DISCARDED',
  ]),
  reason: z.string().trim().max(200).optional(),
});

interface StatusFormValues {
  status: ComponentStatus;
  reason: string;
}

function StatusUpdateForm({
  component,
  isSubmitting,
  onSubmit,
}: {
  component: BloodComponentRecord;
  isSubmitting: boolean;
  onSubmit: (input: { status: ComponentStatus; reason?: string }) => Promise<void>;
}) {
  const [formError, setFormError] = useState<string | null>(null);
  const targetStatuses = COMPONENT_STATUSES.filter(
    (status) => status !== 'DISCARDED' && status !== component.status,
  );
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<StatusFormValues>({
    defaultValues: {
      status: targetStatuses[0] ?? component.status,
      reason: '',
    },
  });

  const submit = handleSubmit(async (values) => {
    setFormError(null);
    const parsed = statusFormSchema.safeParse(values);
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        const path = issue.path.map(String).join('.');
        if (path) setError(path as Parameters<typeof setError>[0], { message: issue.message });
      }
      return;
    }
    if (!targetStatuses.includes(parsed.data.status)) {
      setError('status', { message: 'Pilih status tujuan yang berbeda' });
      return;
    }
    try {
      await onSubmit({
        status: parsed.data.status,
        ...(parsed.data.reason ? { reason: parsed.data.reason } : {}),
      });
    } catch (error) {
      setFormError(errorMessage(error));
    }
  });

  if (targetStatuses.length === 0) {
    return <p className="text-sm text-slate-600">Status komponen tidak dapat diubah lagi.</p>;
  }

  return (
    <form className="space-y-3" onSubmit={(event) => void submit(event)} noValidate>
      <div className="grid gap-3 sm:grid-cols-2">
        <Select label="Status tujuan" error={errors.status?.message} {...register('status')}>
          {targetStatuses.map((status) => (
            <option key={status} value={status}>
              {COMPONENT_STATUS_LABELS[status]}
            </option>
          ))}
        </Select>
        <Input label="Alasan (opsional)" error={errors.reason?.message} {...register('reason')} />
      </div>
      {formError ? (
        <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
          {formError}
        </p>
      ) : null}
      <Button type="submit" variant="secondary" disabled={isSubmitting}>
        {isSubmitting ? 'Menyimpan...' : 'Ubah Status'}
      </Button>
    </form>
  );
}

const discardFormSchema = z
  .object({
    reason: z.enum(['EXPIRED', 'DAMAGED', 'EXCURSION', 'OTHER']),
    note: z.string().trim().max(200).optional(),
  })
  .refine((data) => data.reason !== 'OTHER' || Boolean(data.note), {
    message: 'Catatan wajib diisi untuk alasan lainnya',
    path: ['note'],
  });

interface DiscardFormValues {
  reason: DiscardReason;
  note: string;
}

function DiscardForm({
  isSubmitting,
  onSubmit,
}: {
  isSubmitting: boolean;
  onSubmit: (input: { reason: DiscardReason; note?: string }) => Promise<void>;
}) {
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<DiscardFormValues>({
    defaultValues: { reason: 'EXPIRED', note: '' },
  });

  const submit = handleSubmit(async (values) => {
    setFormError(null);
    const parsed = discardFormSchema.safeParse(values);
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        const path = issue.path.map(String).join('.');
        if (path) setError(path as Parameters<typeof setError>[0], { message: issue.message });
      }
      return;
    }
    try {
      await onSubmit({
        reason: parsed.data.reason,
        ...(parsed.data.note ? { note: parsed.data.note } : {}),
      });
    } catch (error) {
      setFormError(errorMessage(error));
    }
  });

  return (
    <form className="space-y-3" onSubmit={(event) => void submit(event)} noValidate>
      <div className="grid gap-3 sm:grid-cols-2">
        <Select label="Alasan pembuangan" error={errors.reason?.message} {...register('reason')}>
          {DISCARD_REASONS.map((reason) => (
            <option key={reason} value={reason}>
              {DISCARD_REASON_LABELS[reason]}
            </option>
          ))}
        </Select>
        <Input label="Catatan" error={errors.note?.message} {...register('note')} />
      </div>
      {formError ? (
        <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
          {formError}
        </p>
      ) : null}
      <Button type="submit" variant="danger" disabled={isSubmitting}>
        {isSubmitting ? 'Membuang...' : 'Buang Komponen'}
      </Button>
    </form>
  );
}

function ComponentDetailModal({
  componentId,
  onClose,
}: {
  componentId: number | null;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: ['component', componentId],
    queryFn: () => fetchComponent(componentId as number),
    enabled: componentId !== null,
  });

  const invalidate = async (): Promise<void> => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['components'] }),
      queryClient.invalidateQueries({ queryKey: ['component', componentId] }),
      queryClient.invalidateQueries({ queryKey: ['reports'] }),
    ]);
  };

  const statusMutation = useMutation({
    mutationFn: (input: { status: ComponentStatus; reason?: string }) =>
      updateComponentStatus(componentId as number, input),
    onSuccess: invalidate,
  });
  const discardMutation = useMutation({
    mutationFn: (input: { reason: DiscardReason; note?: string }) =>
      discardComponent(componentId as number, input),
    onSuccess: invalidate,
  });

  const component = query.data;
  const canDiscard =
    component &&
    component.status !== 'DISCARDED' &&
    component.status !== 'ALLOCATED' &&
    component.status !== 'DISTRIBUTED';

  return (
    <Modal open={componentId !== null} title="Detail Komponen" onClose={onClose}>
      {query.isLoading ? (
        <p className="text-sm text-slate-600">Memuat detail komponen...</p>
      ) : query.isError ? (
        <div className="space-y-2 text-sm text-red-700">
          <p>{errorMessage(query.error)}</p>
          <Button variant="secondary" onClick={() => void query.refetch()}>
            Coba lagi
          </Button>
        </div>
      ) : component ? (
        <div className="space-y-5">
          <div className="grid gap-2 text-sm sm:grid-cols-2">
            <p>
              <span className="text-slate-500">Kode:</span>{' '}
              <span className="font-medium text-slate-900">{component.code}</span>
            </p>
            <p>
              <span className="text-slate-500">Status:</span>{' '}
              <StatusBadge status={component.status} />
            </p>
            <p>
              <span className="text-slate-500">Jenis:</span> {component.type}
            </p>
            <p>
              <span className="text-slate-500">Golongan/rhesus:</span> {component.bloodGroup}{' '}
              {component.rhesus === 'POSITIVE' ? 'Positif' : 'Negatif'}
            </p>
            <p>
              <span className="text-slate-500">Volume:</span> {formatVolume(component.volume)}
            </p>
            <p>
              <span className="text-slate-500">Kedaluwarsa:</span> {formatDate(component.expiresAt)}
            </p>
            <p>
              <span className="text-slate-500">Sumber:</span> {component.source}
            </p>
            {component.discardReason ? (
              <p>
                <span className="text-slate-500">Alasan buang:</span> {component.discardReason}
              </p>
            ) : null}
          </div>

          <section className="space-y-2">
            <h3 className="text-sm font-semibold text-slate-900">Ubah Status</h3>
            <StatusUpdateForm
              key={`${component.id}-${component.status}`}
              component={component}
              isSubmitting={statusMutation.isPending}
              onSubmit={async (input) => {
                await statusMutation.mutateAsync(input);
              }}
            />
          </section>

          {canDiscard ? (
            <section className="space-y-2 border-t border-slate-200 pt-4">
              <h3 className="text-sm font-semibold text-slate-900">Buang Komponen</h3>
              <DiscardForm
                isSubmitting={discardMutation.isPending}
                onSubmit={async (input) => {
                  await discardMutation.mutateAsync(input);
                }}
              />
            </section>
          ) : null}

          <section className="space-y-2 border-t border-slate-200 pt-4">
            <h3 className="text-sm font-semibold text-slate-900">Riwayat Perubahan Status</h3>
            {component.statusLogs && component.statusLogs.length > 0 ? (
              <ol className="space-y-2">
                {component.statusLogs.map((log) => (
                  <li key={log.id} className="rounded-md border border-slate-200 p-2 text-sm">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <StatusBadge status={log.status} />
                      <span className="text-xs text-slate-500">{formatDateTime(log.changedAt)}</span>
                    </div>
                    <p className="mt-1 text-xs text-slate-600">
                      Oleh: {log.changedBy?.name ?? 'Sistem'}
                      {log.changedBy?.email ? ` (${log.changedBy.email})` : ''}
                    </p>
                    {log.reason ? (
                      <p className="mt-1 text-xs text-slate-600">Alasan: {log.reason}</p>
                    ) : null}
                  </li>
                ))}
              </ol>
            ) : (
              <p className="text-sm text-slate-500">Belum ada riwayat perubahan.</p>
            )}
          </section>
        </div>
      ) : null}
    </Modal>
  );
}

export function StockPage() {
  const { config } = useConfig();
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState<ComponentFilters>({});
  const [createOpen, setCreateOpen] = useState(false);
  const [detailId, setDetailId] = useState<number | null>(null);

  const query = useQuery({
    queryKey: ['components', page, filters],
    queryFn: () => fetchComponents(filters, page, 20),
  });

  const createMutation = useMutation({
    mutationFn: createComponent,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['components'] });
      void queryClient.invalidateQueries({ queryKey: ['reports'] });
      setCreateOpen(false);
    },
  });

  if (!config) return null;

  const allowedTypes = config.features.componentTypes;
  const total = query.data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / 20));

  const setFilter = <K extends keyof ComponentFilters>(key: K, value: ComponentFilters[K]) => {
    setFilters((current) => ({ ...current, [key]: value }));
    setPage(1);
  };

  const columns: DataTableColumn<BloodComponentRecord>[] = [
    {
      key: 'component',
      header: 'Komponen',
      render: (component) => (
        <div>
          <p className="font-medium text-slate-900">{component.code}</p>
          <p className="text-xs text-slate-500">
            {component.type} - {component.source}
          </p>
        </div>
      ),
    },
    {
      key: 'group',
      header: 'Golongan',
      className: 'w-28',
      render: (component) => (
        <div>
          <p className="font-medium text-slate-900">{component.bloodGroup}</p>
          <p className="text-xs text-slate-500">
            {component.rhesus === 'POSITIVE' ? 'Positif' : 'Negatif'}
          </p>
        </div>
      ),
    },
    {
      key: 'volume',
      header: 'Volume',
      className: 'w-24',
      render: (component) => formatVolume(component.volume),
    },
    {
      key: 'expiry',
      header: 'Kedaluwarsa',
      className: 'w-36',
      render: (component) => formatDate(component.expiresAt),
    },
    {
      key: 'status',
      header: 'Status',
      className: 'w-32',
      render: (component) => <StatusBadge status={component.status} />,
    },
    {
      key: 'actions',
      header: 'Aksi',
      className: 'w-24',
      render: (component) => (
        <Button
          variant="secondary"
          className="px-2 py-1 text-xs"
          onClick={() => setDetailId(component.id)}
        >
          Detail
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Stok Komponen Darah</h1>
          <p className="text-sm text-slate-600">
            Catat komponen masuk, pantau status, dan buang komponen dengan alasan.
          </p>
        </div>
        <Button onClick={() => setCreateOpen(true)}>Catat Komponen</Button>
      </div>

      <div className="grid gap-3 rounded-lg border border-slate-200 bg-white p-3 sm:grid-cols-2 lg:grid-cols-4">
        <Select
          label="Jenis"
          value={filters.type ?? ''}
          onChange={(event) => setFilter('type', event.target.value as ComponentType | '')}
        >
          <option value="">Semua jenis</option>
          {allowedTypes.map((type) => (
            <option key={type} value={type}>
              {type}
            </option>
          ))}
        </Select>
        <Select
          label="Golongan darah"
          value={filters.bloodGroup ?? ''}
          onChange={(event) => setFilter('bloodGroup', event.target.value as BloodGroup | '')}
        >
          <option value="">Semua golongan</option>
          {BLOOD_GROUPS.map((group) => (
            <option key={group} value={group}>
              {group}
            </option>
          ))}
        </Select>
        <Select
          label="Rhesus"
          value={filters.rhesus ?? ''}
          onChange={(event) => setFilter('rhesus', event.target.value as Rhesus | '')}
        >
          <option value="">Semua rhesus</option>
          {RHESUS_VALUES.map((rhesus) => (
            <option key={rhesus} value={rhesus}>
              {rhesus === 'POSITIVE' ? 'Positif' : 'Negatif'}
            </option>
          ))}
        </Select>
        <Select
          label="Status"
          value={filters.status ?? ''}
          onChange={(event) => setFilter('status', event.target.value as ComponentStatus | '')}
        >
          <option value="">Semua status</option>
          {COMPONENT_STATUSES.map((status) => (
            <option key={status} value={status}>
              {COMPONENT_STATUS_LABELS[status]}
            </option>
          ))}
        </Select>
      </div>

      {query.isLoading ? (
        <p className="text-sm text-slate-600">Memuat stok...</p>
      ) : query.isError ? (
        <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          <p>{errorMessage(query.error)}</p>
          <Button variant="secondary" className="mt-2" onClick={() => void query.refetch()}>
            Coba lagi
          </Button>
        </div>
      ) : (
        <>
          <DataTable
            columns={columns}
            rows={query.data?.data ?? []}
            keyOf={(component) => component.id}
            emptyText="Belum ada komponen yang sesuai filter"
          />
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-slate-600">
            <p>
              Halaman {page} dari {totalPages} ({total} komponen)
            </p>
            <div className="flex gap-2">
              <Button
                variant="secondary"
                disabled={page <= 1}
                onClick={() => setPage((current) => Math.max(1, current - 1))}
              >
                Sebelumnya
              </Button>
              <Button
                variant="secondary"
                disabled={page >= totalPages}
                onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
              >
                Berikutnya
              </Button>
            </div>
          </div>
        </>
      )}

      <Modal open={createOpen} title="Catat Komponen Masuk" onClose={() => setCreateOpen(false)}>
        {createOpen ? (
          <ComponentForm
            allowedTypes={allowedTypes}
            isSubmitting={createMutation.isPending}
            onCancel={() => setCreateOpen(false)}
            onSubmit={async (payload) => {
              await createMutation.mutateAsync(payload);
            }}
          />
        ) : null}
      </Modal>

      <ComponentDetailModal componentId={detailId} onClose={() => setDetailId(null)} />
    </div>
  );
}
