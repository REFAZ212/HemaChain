import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useFieldArray, useForm } from 'react-hook-form';
import { Link } from 'react-router';
import { z } from 'zod';
import { errorMessage } from '../api/client.js';
import {
  cancelRequest,
  createHospital,
  createRequest,
  fetchHospitals,
  fetchRequests,
} from '../api/requests.js';
import type {
  BloodGroup,
  BloodRequestRecord,
  ComponentType,
  RequestStatus,
  Rhesus,
  Urgency,
} from '../api/types.js';
import { useAuth } from '../auth/AuthContext.js';
import { useConfig } from '../config/ConfigContext.js';
import { Button } from '../components/ui/Button.js';
import { Input } from '../components/ui/Input.js';
import { Modal } from '../components/ui/Modal.js';
import { Select } from '../components/ui/Select.js';
import {
  BLOOD_GROUPS,
  REQUEST_STATUSES,
  REQUEST_STATUS_LABELS,
  RHESUS_VALUES,
  URGENCIES,
  URGENCY_LABELS,
} from '../lib/domain-labels.js';
import { formatDateTime } from '../lib/format.js';

const REQUEST_STATUS_BADGE: Record<RequestStatus, string> = {
  NEW: 'bg-blue-100 text-blue-800',
  PARTIALLY_FULFILLED: 'bg-amber-100 text-amber-800',
  FULFILLED: 'bg-green-100 text-green-800',
  CANCELLED: 'bg-slate-200 text-slate-700',
};

function RequestStatusBadge({ status }: { status: RequestStatus }) {
  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ${REQUEST_STATUS_BADGE[status]}`}
    >
      {REQUEST_STATUS_LABELS[status]}
    </span>
  );
}

const requestLineSchema = z.object({
  componentType: z.enum(['PRBC', 'TC', 'FFP']),
  bloodGroup: z.enum(['A', 'B', 'AB', 'O']),
  rhesus: z.enum(['POSITIVE', 'NEGATIVE']),
  quantity: z
    .number({ invalid_type_error: 'Jumlah wajib diisi' })
    .int('Jumlah harus bilangan bulat')
    .positive('Jumlah harus lebih dari 0'),
});

const requestFormSchema = z.object({
  hospitalId: z.string().min(1, 'Rumah sakit wajib dipilih'),
  urgency: z.enum(['ROUTINE', 'URGENT', 'EMERGENCY']),
  note: z.string().trim().max(500).optional(),
  lines: z.array(requestLineSchema).min(1, 'Minimal satu baris permintaan').max(20),
});

interface RequestLineFormValues {
  componentType: ComponentType;
  bloodGroup: BloodGroup;
  rhesus: Rhesus;
  quantity: number;
}

interface RequestFormValues {
  hospitalId: string;
  urgency: Urgency;
  note: string;
  lines: RequestLineFormValues[];
}

function CreateRequestForm({
  allowedTypes,
  hospitals,
  isSubmitting,
  onCancel,
  onSubmit,
}: {
  allowedTypes: ComponentType[];
  hospitals: Array<{ id: number; name: string }>;
  isSubmitting: boolean;
  onCancel: () => void;
  onSubmit: (payload: Parameters<typeof createRequest>[0]) => Promise<void>;
}) {
  const [formError, setFormError] = useState<string | null>(null);
  const defaultLine: RequestLineFormValues = {
    componentType: allowedTypes[0] ?? 'PRBC',
    bloodGroup: 'O',
    rhesus: 'NEGATIVE',
    quantity: 1,
  };
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<RequestFormValues>({
    defaultValues: {
      hospitalId: hospitals[0] ? String(hospitals[0].id) : '',
      urgency: 'ROUTINE',
      note: '',
      lines: [defaultLine],
    },
  });
  const { fields, append, remove } = useFieldArray({ control, name: 'lines' });

  const submit = handleSubmit(async (values) => {
    setFormError(null);
    const parsed = requestFormSchema.safeParse(values);
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        const path = issue.path.map(String).join('.');
        if (path) setError(path as Parameters<typeof setError>[0], { message: issue.message });
      }
      return;
    }
    try {
      await onSubmit({
        hospitalId: Number(parsed.data.hospitalId),
        urgency: parsed.data.urgency,
        ...(parsed.data.note ? { note: parsed.data.note } : {}),
        lines: parsed.data.lines.map((line) => ({
          componentType: line.componentType,
          bloodGroup: line.bloodGroup,
          rhesus: line.rhesus,
          quantity: line.quantity,
        })),
      });
    } catch (error) {
      setFormError(errorMessage(error));
    }
  });

  return (
    <form className="space-y-4" onSubmit={(event) => void submit(event)} noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <Select label="Rumah sakit" error={errors.hospitalId?.message} {...register('hospitalId')}>
          <option value="">Pilih rumah sakit</option>
          {hospitals.map((hospital) => (
            <option key={hospital.id} value={String(hospital.id)}>
              {hospital.name}
            </option>
          ))}
        </Select>
        <Select label="Tingkat urgensi" error={errors.urgency?.message} {...register('urgency')}>
          {URGENCIES.map((urgency) => (
            <option key={urgency} value={urgency}>
              {URGENCY_LABELS[urgency]}
            </option>
          ))}
        </Select>
      </div>
      <Input label="Catatan (opsional)" error={errors.note?.message} {...register('note')} />

      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-slate-900">Baris Permintaan</h3>
          <Button
            variant="secondary"
            className="px-2 py-1 text-xs"
            disabled={fields.length >= 20}
            onClick={() => append({ ...defaultLine })}
          >
            Tambah Baris
          </Button>
        </div>
        {fields.map((field, index) => (
          <div key={field.id} className="space-y-2 rounded-md border border-slate-200 p-3">
            <div className="grid gap-2 sm:grid-cols-2">
              <Select
                label={`Jenis komponen baris ${index + 1}`}
                error={errors.lines?.[index]?.componentType?.message}
                {...register(`lines.${index}.componentType`)}
              >
                {allowedTypes.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </Select>
              <Input
                label={`Jumlah baris ${index + 1}`}
                type="number"
                min="1"
                step="1"
                error={errors.lines?.[index]?.quantity?.message}
                {...register(`lines.${index}.quantity`, { valueAsNumber: true })}
              />
              <Select
                label="Golongan darah"
                error={errors.lines?.[index]?.bloodGroup?.message}
                {...register(`lines.${index}.bloodGroup`)}
              >
                {BLOOD_GROUPS.map((group) => (
                  <option key={group} value={group}>
                    {group}
                  </option>
                ))}
              </Select>
              <Select
                label="Rhesus"
                error={errors.lines?.[index]?.rhesus?.message}
                {...register(`lines.${index}.rhesus`)}
              >
                {RHESUS_VALUES.map((rhesus) => (
                  <option key={rhesus} value={rhesus}>
                    {rhesus === 'POSITIVE' ? 'Positif (+)' : 'Negatif (-)'}
                  </option>
                ))}
              </Select>
            </div>
            {fields.length > 1 ? (
              <Button
                variant="ghost"
                className="px-2 py-1 text-xs text-red-700"
                onClick={() => remove(index)}
              >
                Hapus Baris
              </Button>
            ) : null}
          </div>
        ))}
        {errors.lines?.message ? <p className="text-xs text-red-700">{errors.lines.message}</p> : null}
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
          {isSubmitting ? 'Menyimpan...' : 'Kirim Permintaan'}
        </Button>
      </div>
    </form>
  );
}

const hospitalFormSchema = z.object({
  name: z.string().trim().min(1, 'Nama rumah sakit wajib diisi').max(120),
  code: z.string().trim().max(30).optional(),
  address: z.string().trim().max(200).optional(),
  phone: z.string().trim().max(30).optional(),
});

interface HospitalFormValues {
  name: string;
  code: string;
  address: string;
  phone: string;
}

function CreateHospitalForm({
  isSubmitting,
  onCancel,
  onSubmit,
}: {
  isSubmitting: boolean;
  onCancel: () => void;
  onSubmit: (payload: Parameters<typeof createHospital>[0]) => Promise<void>;
}) {
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<HospitalFormValues>({
    defaultValues: { name: '', code: '', address: '', phone: '' },
  });

  const submit = handleSubmit(async (values) => {
    setFormError(null);
    const parsed = hospitalFormSchema.safeParse(values);
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        const path = issue.path.map(String).join('.');
        if (path) setError(path as Parameters<typeof setError>[0], { message: issue.message });
      }
      return;
    }
    try {
      await onSubmit({
        name: parsed.data.name,
        ...(parsed.data.code ? { code: parsed.data.code } : {}),
        ...(parsed.data.address ? { address: parsed.data.address } : {}),
        ...(parsed.data.phone ? { phone: parsed.data.phone } : {}),
      });
    } catch (error) {
      setFormError(errorMessage(error));
    }
  });

  return (
    <form className="space-y-4" onSubmit={(event) => void submit(event)} noValidate>
      <Input label="Nama rumah sakit" error={errors.name?.message} {...register('name')} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Input label="Kode (opsional)" error={errors.code?.message} {...register('code')} />
        <Input label="Telepon (opsional)" error={errors.phone?.message} {...register('phone')} />
      </div>
      <Input label="Alamat (opsional)" error={errors.address?.message} {...register('address')} />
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
          {isSubmitting ? 'Menyimpan...' : 'Simpan Rumah Sakit'}
        </Button>
      </div>
    </form>
  );
}

export function RequestsPage() {
  const { user } = useAuth();
  const { config } = useConfig();
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<RequestStatus | ''>('');
  const [createOpen, setCreateOpen] = useState(false);
  const [hospitalOpen, setHospitalOpen] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [cancellingId, setCancellingId] = useState<number | null>(null);

  const roles = user?.roles ?? [];
  const canCreateRequest = roles.includes('ADMIN') || roles.includes('HOSPITAL_STAFF');
  const canCreateHospital = roles.includes('ADMIN');
  const canAllocate = roles.includes('ADMIN') || roles.includes('STOCK_OFFICER');

  const hospitalsQuery = useQuery({
    queryKey: ['hospitals'],
    queryFn: fetchHospitals,
  });
  const requestsQuery = useQuery({
    queryKey: ['requests', statusFilter, page],
    queryFn: () => fetchRequests(statusFilter, page, 20),
  });

  const createMutation = useMutation({
    mutationFn: createRequest,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['requests'] });
      setCreateOpen(false);
    },
  });
  const hospitalMutation = useMutation({
    mutationFn: createHospital,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['hospitals'] });
      setHospitalOpen(false);
    },
  });
  const cancelMutation = useMutation({
    mutationFn: cancelRequest,
    onSuccess: () => {
      setActionError(null);
      void queryClient.invalidateQueries({ queryKey: ['requests'] });
    },
  });

  if (!config) return null;

  const allowedTypes = config.features.componentTypes;
  const hospitals = hospitalsQuery.data ?? [];
  const requests = requestsQuery.data?.data ?? [];
  const total = requestsQuery.data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / 20));

  const handleCancel = async (request: BloodRequestRecord) => {
    if (!window.confirm(`Batalkan permintaan ${request.code}?`)) return;
    setActionError(null);
    setCancellingId(request.id);
    try {
      await cancelMutation.mutateAsync(request.id);
    } catch (error) {
      setActionError(errorMessage(error));
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Permintaan Darah</h1>
          <p className="text-sm text-slate-600">
            Ajukan permintaan komponen darah dan pantau pemenuhannya.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {canCreateHospital ? (
            <Button variant="secondary" onClick={() => setHospitalOpen(true)}>
              Tambah Rumah Sakit
            </Button>
          ) : null}
          {canCreateRequest ? (
            <Button
              disabled={hospitals.length === 0}
              onClick={() => setCreateOpen(true)}
              title={hospitals.length === 0 ? 'Tambahkan rumah sakit terlebih dahulu' : undefined}
            >
              Buat Permintaan
            </Button>
          ) : null}
        </div>
      </div>

      {canCreateRequest && !hospitalsQuery.isLoading && hospitals.length === 0 ? (
        <p className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
          Belum ada data rumah sakit. {canCreateHospital
            ? 'Tambahkan rumah sakit terlebih dahulu.'
            : 'Minta admin menambahkan rumah sakit.'}
        </p>
      ) : null}

      <div className="max-w-xs">
        <Select
          label="Filter status"
          value={statusFilter}
          onChange={(event) => {
            setStatusFilter(event.target.value as RequestStatus | '');
            setPage(1);
          }}
        >
          <option value="">Semua status</option>
          {REQUEST_STATUSES.map((status) => (
            <option key={status} value={status}>
              {REQUEST_STATUS_LABELS[status]}
            </option>
          ))}
        </Select>
      </div>

      {actionError ? (
        <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
          {actionError}
        </p>
      ) : null}

      {requestsQuery.isLoading ? (
        <p className="text-sm text-slate-600">Memuat permintaan...</p>
      ) : requestsQuery.isError ? (
        <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          <p>{errorMessage(requestsQuery.error)}</p>
          <Button variant="secondary" className="mt-2" onClick={() => void requestsQuery.refetch()}>
            Coba lagi
          </Button>
        </div>
      ) : requests.length === 0 ? (
        <p className="rounded-lg border border-slate-200 bg-white p-6 text-center text-sm text-slate-500">
          Belum ada permintaan.
        </p>
      ) : (
        <div className="space-y-3">
          {requests.map((request) => (
            <article key={request.id} className="rounded-lg border border-slate-200 bg-white p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-semibold text-slate-900">{request.code}</h2>
                    <RequestStatusBadge status={request.status} />
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                      {URGENCY_LABELS[request.urgency]}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-slate-600">
                    {request.hospital.name} - pemohon {request.requestedBy.name}
                  </p>
                  <p className="text-xs text-slate-500">Dibuat {formatDateTime(request.createdAt)}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {canAllocate &&
                  (request.status === 'NEW' || request.status === 'PARTIALLY_FULFILLED') ? (
                    <Link
                      to="/alokasi"
                      className="inline-flex items-center justify-center rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50"
                    >
                      Ke Alokasi
                    </Link>
                  ) : null}
                  {request.status === 'NEW' &&
                  (roles.includes('ADMIN') || request.requestedById === user?.id) ? (
                    <Button
                      variant="secondary"
                      disabled={cancellingId === request.id}
                      onClick={() => void handleCancel(request)}
                    >
                      {cancellingId === request.id ? 'Membatalkan...' : 'Batalkan'}
                    </Button>
                  ) : null}
                </div>
              </div>
              {request.note ? <p className="mt-2 text-sm text-slate-600">Catatan: {request.note}</p> : null}
              <div className="mt-3 space-y-1">
                {request.lines.map((line) => (
                  <div
                    key={line.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-md bg-slate-50 px-3 py-2 text-sm"
                  >
                    <span className="font-medium text-slate-800">
                      {line.componentType} - {line.bloodGroup}{' '}
                      {line.rhesus === 'POSITIVE' ? 'Positif' : 'Negatif'}
                    </span>
                    <span className="text-slate-600">
                      Terpenuhi {line.fulfilledQuantity} dari {line.quantity}
                    </span>
                  </div>
                ))}
              </div>
            </article>
          ))}
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-slate-600">
            <p>
              Halaman {page} dari {totalPages} ({total} permintaan)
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
        </div>
      )}

      <Modal
        open={createOpen}
        title="Buat Permintaan Darah"
        onClose={() => setCreateOpen(false)}
      >
        {createOpen ? (
          <CreateRequestForm
            allowedTypes={allowedTypes}
            hospitals={hospitals}
            isSubmitting={createMutation.isPending}
            onCancel={() => setCreateOpen(false)}
            onSubmit={async (payload) => {
              await createMutation.mutateAsync(payload);
            }}
          />
        ) : null}
      </Modal>

      <Modal open={hospitalOpen} title="Tambah Rumah Sakit" onClose={() => setHospitalOpen(false)}>
        {hospitalOpen ? (
          <CreateHospitalForm
            isSubmitting={hospitalMutation.isPending}
            onCancel={() => setHospitalOpen(false)}
            onSubmit={async (payload) => {
              await hospitalMutation.mutateAsync(payload);
            }}
          />
        ) : null}
      </Modal>
    </div>
  );
}
