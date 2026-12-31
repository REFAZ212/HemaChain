import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { errorMessage } from '../api/client.js';
import { fetchComponents } from '../api/components.js';
import {
  createEquipment,
  createTemperatureLog,
  fetchEquipment,
  fetchTemperatureLogs,
  placeComponentToEquipment,
  removeComponentFromEquipment,
  updateEquipment,
} from '../api/temperature.js';
import type {
  CreateEquipmentPayload,
  EquipmentRecord,
  UpdateEquipmentPayload,
} from '../api/types.js';
import { useAuth } from '../auth/AuthContext.js';
import { Button } from '../components/ui/Button.js';
import { DataTable, type DataTableColumn } from '../components/ui/DataTable.js';
import { Input } from '../components/ui/Input.js';
import { Modal } from '../components/ui/Modal.js';
import { Select } from '../components/ui/Select.js';
import {
  dateTimeLocalToIso,
  formatDateTime,
  formatTemperature,
  formatVolume,
  toDateTimeLocalValue,
} from '../lib/format.js';

const temperatureNumber = z
  .number({ invalid_type_error: 'Nilai suhu wajib diisi' })
  .finite('Nilai suhu tidak valid');

const equipmentFormSchema = z
  .object({
    code: z.string().trim().max(60),
    name: z.string().trim().min(1, 'Nama peralatan wajib diisi').max(120),
    type: z.string().trim().max(60),
    minTemperature: temperatureNumber,
    maxTemperature: temperatureNumber,
    location: z.string().trim().min(1, 'Lokasi wajib diisi').max(160),
    isActive: z.boolean(),
  })
  .refine((data) => data.minTemperature < data.maxTemperature, {
    message: 'Suhu minimum harus lebih kecil dari suhu maksimum',
    path: ['maxTemperature'],
  });

interface EquipmentFormValues {
  code: string;
  name: string;
  type: string;
  minTemperature: number;
  maxTemperature: number;
  location: string;
  isActive: boolean;
}

function EquipmentForm({
  equipment,
  isSubmitting,
  onCancel,
  onSubmit,
}: {
  equipment: EquipmentRecord | null;
  isSubmitting: boolean;
  onCancel: () => void;
  onSubmit: (payload: CreateEquipmentPayload | UpdateEquipmentPayload) => Promise<void>;
}) {
  const isEdit = equipment !== null;
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<EquipmentFormValues>({
    defaultValues: {
      code: equipment?.code ?? '',
      name: equipment?.name ?? '',
      type: equipment?.type ?? '',
      minTemperature: equipment?.minTemperature ?? 2,
      maxTemperature: equipment?.maxTemperature ?? 6,
      location: equipment?.location ?? '',
      isActive: equipment?.isActive ?? true,
    },
  });

  const submit = handleSubmit(async (values) => {
    setFormError(null);
    const parsed = equipmentFormSchema.safeParse(values);
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        const path = issue.path.map(String).join('.');
        if (path) setError(path as Parameters<typeof setError>[0], { message: issue.message });
      }
      return;
    }
    if (!isEdit && !parsed.data.code) {
      setError('code', { message: 'Kode peralatan wajib diisi' });
      return;
    }
    try {
      if (isEdit) {
        await onSubmit({
          name: parsed.data.name,
          type: parsed.data.type || null,
          minTemperature: parsed.data.minTemperature,
          maxTemperature: parsed.data.maxTemperature,
          location: parsed.data.location,
          isActive: parsed.data.isActive,
        });
      } else {
        await onSubmit({
          code: parsed.data.code,
          name: parsed.data.name,
          ...(parsed.data.type ? { type: parsed.data.type } : {}),
          minTemperature: parsed.data.minTemperature,
          maxTemperature: parsed.data.maxTemperature,
          location: parsed.data.location,
        });
      }
    } catch (error) {
      setFormError(errorMessage(error));
    }
  });

  return (
    <form className="space-y-4" onSubmit={(event) => void submit(event)} noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          label="Kode peralatan"
          placeholder="Contoh: FR-01"
          disabled={isEdit}
          error={errors.code?.message}
          {...register('code')}
        />
        <Input
          label="Nama peralatan"
          placeholder="Contoh: Kulkas Stok PRBC"
          error={errors.name?.message}
          {...register('name')}
        />
        <Input
          label="Jenis (opsional)"
          placeholder="REFRIGERATOR / FREEZER / COOL_BOX"
          error={errors.type?.message}
          {...register('type')}
        />
        <Input
          label="Lokasi"
          error={errors.location?.message}
          {...register('location')}
        />
        <Input
          label="Suhu minimum (°C)"
          type="number"
          step="any"
          error={errors.minTemperature?.message}
          {...register('minTemperature', { valueAsNumber: true })}
        />
        <Input
          label="Suhu maksimum (°C)"
          type="number"
          step="any"
          error={errors.maxTemperature?.message}
          {...register('maxTemperature', { valueAsNumber: true })}
        />
      </div>
      {isEdit ? (
        <label className="flex items-center gap-2 text-sm text-slate-700">
          <input type="checkbox" className="h-4 w-4 rounded border-slate-300" {...register('isActive')} />
          Peralatan aktif
        </label>
      ) : null}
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
          {isSubmitting ? 'Menyimpan...' : isEdit ? 'Simpan Perubahan' : 'Simpan Peralatan'}
        </Button>
      </div>
    </form>
  );
}

const temperatureNumberInput = z.preprocess(
  (value) => (value === '' || value === null || value === undefined ? undefined : Number(value)),
  z.number({ required_error: 'Nilai suhu wajib diisi', invalid_type_error: 'Nilai suhu wajib diisi' }).finite('Nilai suhu tidak valid'),
);

const logFormSchema = z.object({
  temperature: temperatureNumberInput,
  recordedAt: z
    .string()
    .refine((value) => !value || !Number.isNaN(Date.parse(value)), 'Waktu tidak valid'),
  note: z.string().trim().max(300, 'Catatan maksimal 300 karakter'),
});

interface LogFormValues {
  temperature: string;
  recordedAt: string;
  note: string;
}

function TemperatureLogForm({
  equipment,
  onClose,
}: {
  equipment: EquipmentRecord;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<LogFormValues>({
    defaultValues: {
      temperature: '',
      recordedAt: toDateTimeLocalValue(),
      note: '',
    },
  });
  const logsQuery = useQuery({
    queryKey: ['temperature-logs', equipment.id],
    queryFn: () => fetchTemperatureLogs(equipment.id, 1, 10),
  });
  const mutation = useMutation({
    mutationFn: (payload: { temperature: number; recordedAt?: string; note?: string }) =>
      createTemperatureLog(equipment.id, payload),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['equipment'] }),
        queryClient.invalidateQueries({ queryKey: ['temperature-logs', equipment.id] }),
        queryClient.invalidateQueries({ queryKey: ['components'] }),
        queryClient.invalidateQueries({ queryKey: ['excursions'] }),
      ]);
      reset({ temperature: '', recordedAt: toDateTimeLocalValue(), note: '' });
    },
  });

  const submit = handleSubmit(async (values) => {
    setFormError(null);
    const parsed = logFormSchema.safeParse(values);
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        const path = issue.path.map(String).join('.');
        if (path) setError(path as Parameters<typeof setError>[0], { message: issue.message });
      }
      return;
    }
    try {
      await mutation.mutateAsync({
        temperature: parsed.data.temperature,
        ...(parsed.data.recordedAt
          ? { recordedAt: dateTimeLocalToIso(parsed.data.recordedAt) }
          : {}),
        ...(parsed.data.note ? { note: parsed.data.note } : {}),
      });
    } catch (error) {
      setFormError(errorMessage(error));
    }
  });

  return (
    <Modal
      open
      title={`Suhu & Riwayat - ${equipment.name}`}
      onClose={onClose}
    >
      <div className="space-y-5">
        <div className="rounded-md bg-slate-50 px-3 py-2 text-sm text-slate-700">
          <p className="font-medium text-slate-900">{equipment.code}</p>
          <p>
            Rentang peralatan: {formatTemperature(equipment.minTemperature)} s.d.{' '}
            {formatTemperature(equipment.maxTemperature)}
          </p>
          {!equipment.isActive ? (
            <p className="mt-1 text-red-700">Peralatan nonaktif; log suhu baru tidak dapat dicatat.</p>
          ) : null}
        </div>

        {equipment.isActive ? (
          <form className="space-y-3" onSubmit={(event) => void submit(event)} noValidate>
            <div className="grid gap-3 sm:grid-cols-2">
              <Input
                label="Suhu (°C)"
                type="number"
                step="any"
                placeholder="Contoh: 4.5"
                error={errors.temperature?.message}
                {...register('temperature')}
              />
              <Input
                label="Waktu pencatatan"
                type="datetime-local"
                error={errors.recordedAt?.message}
                {...register('recordedAt')}
              />
            </div>
            <Input
              label="Catatan (opsional)"
              error={errors.note?.message}
              {...register('note')}
            />
            {formError ? (
              <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
                {formError}
              </p>
            ) : null}
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? 'Menyimpan...' : 'Catat Suhu'}
            </Button>
          </form>
        ) : null}

        <section className="space-y-2 border-t border-slate-200 pt-4">
          <h3 className="text-sm font-semibold text-slate-900">Riwayat Suhu Terakhir</h3>
          {logsQuery.isLoading ? (
            <p className="text-sm text-slate-600">Memuat riwayat suhu...</p>
          ) : logsQuery.isError ? (
            <p className="text-sm text-red-700">{errorMessage(logsQuery.error)}</p>
          ) : logsQuery.data && logsQuery.data.data.length > 0 ? (
            <ol className="space-y-2">
              {logsQuery.data.data.map((log) => (
                <li key={log.id} className="rounded-md border border-slate-200 p-2 text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-slate-900">
                      {formatTemperature(log.temperature)}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                        log.isExcursion
                          ? 'bg-red-100 text-red-800'
                          : 'bg-green-100 text-green-800'
                      }`}
                    >
                      {log.isExcursion ? 'PENYIMPANGAN' : 'NORMAL'}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    {formatDateTime(log.recordedAt)}
                    {log.recordedBy?.name ? ` • ${log.recordedBy.name}` : ''}
                  </p>
                  {log.note ? <p className="mt-1 text-xs text-slate-600">{log.note}</p> : null}
                </li>
              ))}
            </ol>
          ) : (
            <p className="text-sm text-slate-500">Belum ada log suhu.</p>
          )}
        </section>
      </div>
    </Modal>
  );
}

const placementSchema = z.object({
  componentId: z.coerce.number().int().positive('Pilih komponen darah'),
  equipmentId: z.coerce.number().int().positive('Pilih peralatan'),
});

interface PlacementFormValues {
  componentId: string;
  equipmentId: string;
}

function PlacementForm({
  equipmentList,
  onClose,
}: {
  equipmentList: EquipmentRecord[];
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const [formError, setFormError] = useState<string | null>(null);
  const componentsQuery = useQuery({
    queryKey: ['components', 'available-for-placement'],
    queryFn: () => fetchComponents({ status: 'AVAILABLE' }, 1, 100),
  });
  const queryClientInvalidate = async (): Promise<void> => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['equipment'] }),
      queryClient.invalidateQueries({ queryKey: ['components'] }),
      queryClient.invalidateQueries({ queryKey: ['reports'] }),
    ]);
  };
  const placeMutation = useMutation({
    mutationFn: (input: { componentId: number; equipmentId: number }) =>
      placeComponentToEquipment(input.componentId, input.equipmentId),
    onSuccess: queryClientInvalidate,
  });
  const removeMutation = useMutation({
    mutationFn: (componentId: number) => removeComponentFromEquipment(componentId),
    onSuccess: queryClientInvalidate,
  });
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<PlacementFormValues>({
    defaultValues: { componentId: '', equipmentId: '' },
  });

  const submit = handleSubmit(async (values) => {
    setFormError(null);
    const parsed = placementSchema.safeParse(values);
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        const path = issue.path.map(String).join('.');
        if (path) setError(path as Parameters<typeof setError>[0], { message: issue.message });
      }
      return;
    }
    try {
      await placeMutation.mutateAsync(parsed.data);
      reset({ componentId: '', equipmentId: '' });
    } catch (error) {
      setFormError(errorMessage(error));
    }
  });

  const placed = equipmentList.flatMap((equipment) =>
    (equipment.components ?? []).map((component) => ({
      ...component,
      equipmentId: equipment.id,
      equipmentName: equipment.name,
      equipmentCode: equipment.code,
    })),
  );

  return (
    <Modal open title="Penempatan Komponen" onClose={onClose}>
      <div className="space-y-5">
        <form className="space-y-3" onSubmit={(event) => void submit(event)} noValidate>
          <Select
            label="Komponen tersedia"
            error={errors.componentId?.message}
            {...register('componentId')}
          >
            <option value="">Pilih komponen</option>
            {(componentsQuery.data?.data ?? []).map((component) => (
              <option key={component.id} value={component.id}>
                {component.code} - {component.type} {component.bloodGroup}{' '}
                {component.rhesus === 'POSITIVE' ? '+' : '-'} ({formatVolume(component.volume)})
              </option>
            ))}
          </Select>
          <Select
            label="Peralatan penyimpanan"
            error={errors.equipmentId?.message}
            {...register('equipmentId')}
          >
            <option value="">Pilih peralatan</option>
            {equipmentList
              .filter((equipment) => equipment.isActive)
              .map((equipment) => (
                <option key={equipment.id} value={equipment.id}>
                  {equipment.code} - {equipment.name} ({formatTemperature(equipment.minTemperature)}{' '}
                  s.d. {formatTemperature(equipment.maxTemperature)})
                </option>
              ))}
          </Select>
          {componentsQuery.isError ? (
            <p className="text-sm text-red-700">{errorMessage(componentsQuery.error)}</p>
          ) : null}
          {formError ? (
            <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
              {formError}
            </p>
          ) : null}
          <p className="text-xs text-slate-500">
            Penempatan ditolak server bila rentang suhu peralatan tidak mencakup rentang jenis
            komponen.
          </p>
          <Button type="submit" disabled={placeMutation.isPending}>
            {placeMutation.isPending ? 'Menempatkan...' : 'Tempatkan Komponen'}
          </Button>
        </form>

        <section className="space-y-2 border-t border-slate-200 pt-4">
          <h3 className="text-sm font-semibold text-slate-900">Komponen Tersimpan</h3>
          {placed.length === 0 ? (
            <p className="text-sm text-slate-500">Belum ada komponen yang ditempatkan.</p>
          ) : (
            <ul className="space-y-2">
              {placed.map((component) => (
                <li
                  key={component.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-slate-200 p-2 text-sm"
                >
                  <div className="min-w-0">
                    <p className="font-medium text-slate-900">{component.code}</p>
                    <p className="text-xs text-slate-500">
                      {component.equipmentCode} - {component.equipmentName} • {component.type}{' '}
                      {component.bloodGroup} ({formatVolume(component.volume)})
                    </p>
                  </div>
                  <Button
                    variant="secondary"
                    className="px-2 py-1 text-xs"
                    disabled={removeMutation.isPending}
                    onClick={() => removeMutation.mutate(component.id)}
                  >
                    Keluarkan
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </Modal>
  );
}

export function TemperaturePage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [formOpen, setFormOpen] = useState(false);
  const [editingEquipment, setEditingEquipment] = useState<EquipmentRecord | null>(null);
  const [logEquipment, setLogEquipment] = useState<EquipmentRecord | null>(null);
  const [placementOpen, setPlacementOpen] = useState(false);

  const isAdmin = user?.roles.includes('ADMIN') ?? false;
  const equipmentQuery = useQuery({ queryKey: ['equipment'], queryFn: fetchEquipment });

  const createMutation = useMutation({
    mutationFn: createEquipment,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['equipment'] });
      setFormOpen(false);
    },
  });
  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: UpdateEquipmentPayload }) =>
      updateEquipment(id, payload),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['equipment'] });
      setFormOpen(false);
      setEditingEquipment(null);
    },
  });

  const equipmentList = equipmentQuery.data?.data ?? [];
  const ranges = equipmentQuery.data?.componentRanges ?? [];

  const columns: DataTableColumn<EquipmentRecord>[] = [
    {
      key: 'equipment',
      header: 'Peralatan',
      render: (equipment) => (
        <div>
          <p className="font-medium text-slate-900">{equipment.name}</p>
          <p className="text-xs text-slate-500">
            {equipment.code}
            {equipment.type ? ` • ${equipment.type}` : ''} • {equipment.location}
          </p>
          {!equipment.isActive ? (
            <span className="mt-1 inline-flex rounded-full bg-slate-200 px-2 py-0.5 text-xs font-medium text-slate-700">
              NONAKTIF
            </span>
          ) : null}
        </div>
      ),
    },
    {
      key: 'range',
      header: 'Rentang Suhu',
      className: 'w-32',
      render: (equipment) =>
        `${formatTemperature(equipment.minTemperature)} s.d. ${formatTemperature(
          equipment.maxTemperature,
        )}`,
    },
    {
      key: 'last',
      header: 'Suhu Terakhir',
      className: 'w-36',
      render: (equipment) => {
        const lastLog = equipment.temperatureLogs?.[0];
        if (!lastLog) return <span className="text-slate-500">Belum ada log</span>;
        return (
          <div>
            <p className="font-medium text-slate-900">{formatTemperature(lastLog.temperature)}</p>
            <span
              className={`mt-1 inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${
                lastLog.isExcursion ? 'bg-red-100 text-red-800' : 'bg-green-100 text-green-800'
              }`}
            >
              {lastLog.isExcursion ? 'PENYIMPANGAN' : 'NORMAL'}
            </span>
            <p className="mt-1 text-xs text-slate-500">{formatDateTime(lastLog.recordedAt)}</p>
          </div>
        );
      },
    },
    {
      key: 'components',
      header: 'Komponen',
      render: (equipment) => {
        const components = equipment.components ?? [];
        if (components.length === 0) return <span className="text-slate-500">-</span>;
        return (
          <div className="space-y-1">
            <p className="text-xs text-slate-500">{components.length} komponen</p>
            <p className="text-xs text-slate-700">
              {components
                .slice(0, 3)
                .map((component) => component.code)
                .join(', ')}
              {components.length > 3 ? `, +${components.length - 3} lainnya` : ''}
            </p>
          </div>
        );
      },
    },
    {
      key: 'actions',
      header: 'Aksi',
      className: 'w-36',
      render: (equipment) => (
        <div className="flex flex-wrap gap-1">
          <Button
            variant="secondary"
            className="px-2 py-1 text-xs"
            onClick={() => setLogEquipment(equipment)}
          >
            Suhu
          </Button>
          {isAdmin ? (
            <Button
              variant="ghost"
              className="px-2 py-1 text-xs"
              onClick={() => {
                setEditingEquipment(equipment);
                setFormOpen(true);
              }}
            >
              Ubah
            </Button>
          ) : null}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Pemantauan Suhu</h1>
          <p className="text-sm text-slate-600">
            Kelola peralatan pendingin, catat suhu, dan tempatkan komponen sesuai rentang suhu.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => setPlacementOpen(true)}>
            Penempatan Komponen
          </Button>
          {isAdmin ? (
            <Button
              onClick={() => {
                setEditingEquipment(null);
                setFormOpen(true);
              }}
            >
              Tambah Peralatan
            </Button>
          ) : null}
        </div>
      </div>

      {ranges.length > 0 ? (
        <p className="rounded-md border border-slate-200 bg-white px-3 py-2 text-xs text-slate-600">
          Rentang acuan komponen saat ini:{' '}
          {ranges
            .map(
              (range) =>
                `${range.componentType} ${formatTemperature(range.min)} s.d. ${formatTemperature(
                  range.max,
                )}`,
            )
            .join(' • ')}
        </p>
      ) : null}

      {equipmentQuery.isLoading ? (
        <p className="text-sm text-slate-600">Memuat peralatan...</p>
      ) : equipmentQuery.isError ? (
        <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          <p>{errorMessage(equipmentQuery.error)}</p>
          <Button variant="secondary" className="mt-2" onClick={() => void equipmentQuery.refetch()}>
            Coba lagi
          </Button>
        </div>
      ) : (
        <DataTable
          columns={columns}
          rows={equipmentList}
          keyOf={(equipment) => equipment.id}
          emptyText="Belum ada peralatan pendingin"
        />
      )}

      <Modal
        open={formOpen}
        title={editingEquipment ? 'Ubah Peralatan' : 'Tambah Peralatan'}
        onClose={() => {
          setFormOpen(false);
          setEditingEquipment(null);
        }}
      >
        {formOpen ? (
          <EquipmentForm
            key={editingEquipment?.id ?? 'new'}
            equipment={editingEquipment}
            isSubmitting={createMutation.isPending || updateMutation.isPending}
            onCancel={() => {
              setFormOpen(false);
              setEditingEquipment(null);
            }}
            onSubmit={async (payload) => {
              if (editingEquipment) {
                await updateMutation.mutateAsync({
                  id: editingEquipment.id,
                  payload: payload as UpdateEquipmentPayload,
                });
              } else {
                await createMutation.mutateAsync(payload as CreateEquipmentPayload);
              }
            }}
          />
        ) : null}
      </Modal>

      {logEquipment ? (
        <TemperatureLogForm
          key={logEquipment.id}
          equipment={logEquipment}
          onClose={() => setLogEquipment(null)}
        />
      ) : null}

      {placementOpen ? (
        <PlacementForm equipmentList={equipmentList} onClose={() => setPlacementOpen(false)} />
      ) : null}
    </div>
  );
}
