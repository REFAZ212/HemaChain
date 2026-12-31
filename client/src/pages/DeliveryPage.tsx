import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { errorMessage } from '../api/client.js';
import { fetchComponents } from '../api/components.js';
import { createShipment, fetchShipments, receiveShipment } from '../api/delivery.js';
import { fetchHospitals } from '../api/requests.js';
import { fetchEquipment } from '../api/temperature.js';
import type { ShipmentRecord, ShipmentStatus } from '../api/types.js';
import { useAuth } from '../auth/AuthContext.js';
import { Button } from '../components/ui/Button.js';
import { ComponentStatusBadge } from '../components/ui/ComponentStatusBadge.js';
import { DataTable, type DataTableColumn } from '../components/ui/DataTable.js';
import { Input } from '../components/ui/Input.js';
import { Modal } from '../components/ui/Modal.js';
import { Select } from '../components/ui/Select.js';
import {
  dateTimeLocalToIso,
  formatDate,
  formatDateTime,
  formatTemperature,
  formatVolume,
  toDateTimeLocalValue,
} from '../lib/format.js';

const SHIPMENT_STATUSES: ShipmentStatus[] = ['PREPARING', 'IN_TRANSIT', 'RECEIVED', 'CANCELLED'];

const SHIPMENT_STATUS_LABELS: Record<ShipmentStatus, string> = {
  PREPARING: 'DISIAPKAN',
  IN_TRANSIT: 'DALAM PERJALANAN',
  RECEIVED: 'DITERIMA',
  CANCELLED: 'DIBATALKAN',
};

const SHIPMENT_STATUS_BADGE: Record<ShipmentStatus, string> = {
  PREPARING: 'bg-slate-100 text-slate-700',
  IN_TRANSIT: 'bg-blue-100 text-blue-800',
  RECEIVED: 'bg-green-100 text-green-800',
  CANCELLED: 'bg-red-100 text-red-800',
};

function ShipmentStatusBadge({ status }: { status: ShipmentStatus }) {
  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ${SHIPMENT_STATUS_BADGE[status]}`}
    >
      {SHIPMENT_STATUS_LABELS[status]}
    </span>
  );
}

const createShipmentFormSchema = z.object({
  hospitalId: z.coerce.number().int().positive('Rumah sakit wajib dipilih'),
  coolBoxId: z.coerce.number().int().positive('Cool box wajib dipilih'),
  departedAt: z
    .string()
    .refine((value) => Boolean(value) && !Number.isNaN(Date.parse(value)), 'Waktu berangkat wajib diisi'),
  departureTemp: z.preprocess(
    (value) => (value === '' || value === null || value === undefined ? undefined : Number(value)),
    z
      .number({
        required_error: 'Suhu berangkat wajib diisi',
        invalid_type_error: 'Suhu berangkat wajib diisi',
      })
      .finite('Suhu berangkat tidak valid'),
  ),
  componentIds: z.array(z.number().int().positive()).min(1, 'Pilih minimal satu komponen'),
});

interface CreateShipmentFormValues {
  hospitalId: string;
  coolBoxId: string;
  departedAt: string;
  departureTemp: string;
  componentIds: string;
}

function CreateShipmentForm({ onClose }: { onClose: () => void }) {
  const queryClient = useQueryClient();
  const [formError, setFormError] = useState<string | null>(null);
  const [selectedComponentIds, setSelectedComponentIds] = useState<number[]>([]);
  const hospitalsQuery = useQuery({ queryKey: ['hospitals'], queryFn: fetchHospitals });
  const equipmentQuery = useQuery({ queryKey: ['equipment'], queryFn: fetchEquipment });
  const componentsQuery = useQuery({
    queryKey: ['components', 'available-for-shipment'],
    queryFn: () => fetchComponents({ status: 'AVAILABLE' }, 1, 100),
  });
  const mutation = useMutation({
    mutationFn: createShipment,
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['shipments'] }),
        queryClient.invalidateQueries({ queryKey: ['components'] }),
        queryClient.invalidateQueries({ queryKey: ['reports'] }),
        queryClient.invalidateQueries({ queryKey: ['equipment'] }),
      ]);
      onClose();
    },
  });
  const {
    register,
    handleSubmit,
    setError,
    clearErrors,
    formState: { errors },
  } = useForm<CreateShipmentFormValues>({
    defaultValues: {
      hospitalId: '',
      coolBoxId: '',
      departedAt: toDateTimeLocalValue(),
      departureTemp: '',
      componentIds: '',
    },
  });

  const toggleComponent = (id: number): void => {
    const isSelected = selectedComponentIds.includes(id);
    setSelectedComponentIds((current) =>
      current.includes(id) ? current.filter((value) => value !== id) : [...current, id],
    );
    if (!isSelected) clearErrors('componentIds');
  };

  const submit = handleSubmit(async (values) => {
    setFormError(null);
    if (selectedComponentIds.length === 0) {
      setError('componentIds', { message: 'Pilih minimal satu komponen' });
      return;
    }
    const parsed = createShipmentFormSchema.safeParse({ ...values, componentIds: selectedComponentIds });
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        const path = issue.path.map(String).join('.');
        if (path) setError(path as Parameters<typeof setError>[0], { message: issue.message });
      }
      return;
    }
    try {
      await mutation.mutateAsync({
        hospitalId: parsed.data.hospitalId,
        coolBoxId: parsed.data.coolBoxId,
        componentIds: parsed.data.componentIds,
        departedAt: dateTimeLocalToIso(parsed.data.departedAt),
        departureTemp: parsed.data.departureTemp,
      });
    } catch (error) {
      setFormError(errorMessage(error));
    }
  });

  const activeEquipment = (equipmentQuery.data?.data ?? []).filter((equipment) => equipment.isActive);
  const availableComponents = componentsQuery.data?.data ?? [];

  return (
    <form className="space-y-4" onSubmit={(event) => void submit(event)} noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <Select
          label="Rumah sakit tujuan"
          error={errors.hospitalId?.message}
          {...register('hospitalId')}
        >
          <option value="">Pilih rumah sakit</option>
          {(hospitalsQuery.data ?? []).map((hospital) => (
            <option key={hospital.id} value={hospital.id}>
              {hospital.name}
            </option>
          ))}
        </Select>
        <Select label="Cool box" error={errors.coolBoxId?.message} {...register('coolBoxId')}>
          <option value="">Pilih cool box</option>
          {activeEquipment.map((equipment) => (
            <option key={equipment.id} value={equipment.id}>
              {equipment.code} - {equipment.name} ({formatTemperature(equipment.minTemperature)} s.d.{' '}
              {formatTemperature(equipment.maxTemperature)})
            </option>
          ))}
        </Select>
        <Input
          label="Waktu berangkat"
          type="datetime-local"
          error={errors.departedAt?.message}
          {...register('departedAt')}
        />
        <Input
          label="Suhu berangkat (°C)"
          type="number"
          step="any"
          placeholder="Contoh: 4.5"
          error={errors.departureTemp?.message}
          {...register('departureTemp')}
        />
      </div>

      <div className="space-y-1">
        <p className="text-sm font-medium text-slate-700">Komponen yang dikirim</p>
        {componentsQuery.isLoading ? (
          <p className="text-sm text-slate-600">Memuat komponen tersedia...</p>
        ) : componentsQuery.isError ? (
          <p className="text-sm text-red-700">{errorMessage(componentsQuery.error)}</p>
        ) : availableComponents.length === 0 ? (
          <p className="text-sm text-slate-500">Tidak ada komponen berstatus TERSEDIA.</p>
        ) : (
          <div className="max-h-48 space-y-1 overflow-y-auto rounded-md border border-slate-200 p-2">
            {availableComponents.map((component) => (
              <label
                key={component.id}
                className="flex items-start gap-2 rounded px-1 py-1 text-sm text-slate-700 hover:bg-slate-50"
              >
                <input
                  type="checkbox"
                  className="mt-1 h-4 w-4 rounded border-slate-300"
                  checked={selectedComponentIds.includes(component.id)}
                  onChange={() => toggleComponent(component.id)}
                />
                <span className="min-w-0">
                  <span className="font-medium text-slate-900">{component.code}</span>
                  <span className="block text-xs text-slate-500">
                    {component.type} • {component.bloodGroup}{' '}
                    {component.rhesus === 'POSITIVE' ? '+' : '-'} • {formatVolume(component.volume)} •
                    kedaluwarsa {formatDate(component.expiresAt)}
                  </span>
                </span>
              </label>
            ))}
          </div>
        )}
        {errors.componentIds?.message ? (
          <p className="text-xs text-red-700">{errors.componentIds.message}</p>
        ) : null}
      </div>

      {hospitalsQuery.isError ? (
        <p className="text-sm text-red-700">{errorMessage(hospitalsQuery.error)}</p>
      ) : null}
      {equipmentQuery.isError ? (
        <p className="text-sm text-red-700">{errorMessage(equipmentQuery.error)}</p>
      ) : null}
      {formError ? (
        <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
          {formError}
        </p>
      ) : null}
      <div className="flex justify-end gap-2 border-t border-slate-200 pt-3">
        <Button variant="secondary" onClick={onClose} disabled={mutation.isPending}>
          Batal
        </Button>
        <Button type="submit" disabled={mutation.isPending}>
          {mutation.isPending ? 'Membuat...' : 'Buat Pengiriman'}
        </Button>
      </div>
    </form>
  );
}

const receiveFormSchema = z.object({
  arrivalTemp: z.preprocess(
    (value) => (value === '' || value === null || value === undefined ? undefined : Number(value)),
    z
      .number({
        required_error: 'Suhu tiba wajib diisi',
        invalid_type_error: 'Suhu tiba wajib diisi',
      })
      .finite('Suhu tiba tidak valid'),
  ),
});

interface ReceiveFormValues {
  arrivalTemp: string;
}

function ReceiveShipmentForm({
  shipment,
  onClose,
}: {
  shipment: ShipmentRecord;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const [formError, setFormError] = useState<string | null>(null);
  const mutation = useMutation({
    mutationFn: (arrivalTemp: number) => receiveShipment(shipment.id, { arrivalTemp }),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['shipments'] }),
        queryClient.invalidateQueries({ queryKey: ['components'] }),
        queryClient.invalidateQueries({ queryKey: ['reports'] }),
        queryClient.invalidateQueries({ queryKey: ['equipment'] }),
      ]);
      onClose();
    },
  });
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<ReceiveFormValues>({ defaultValues: { arrivalTemp: '' } });

  const submit = handleSubmit(async (values) => {
    setFormError(null);
    const parsed = receiveFormSchema.safeParse(values);
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        const path = issue.path.map(String).join('.');
        if (path) setError(path as Parameters<typeof setError>[0], { message: issue.message });
      }
      return;
    }
    try {
      await mutation.mutateAsync(parsed.data.arrivalTemp);
    } catch (error) {
      setFormError(errorMessage(error));
    }
  });

  return (
    <form className="space-y-4" onSubmit={(event) => void submit(event)} noValidate>
      <div className="rounded-md bg-slate-50 px-3 py-2 text-sm text-slate-700">
        <p className="font-medium text-slate-900">{shipment.code}</p>
        <p>Tujuan: {shipment.hospital.name}</p>
        <p>
          {shipment.items.length} komponen • Berangkat {formatDateTime(shipment.departedAt ?? '')}
        </p>
        <p>
          Suhu berangkat:{' '}
          {shipment.departureTemp !== null ? formatTemperature(shipment.departureTemp) : '-'}
        </p>
      </div>
      <Input
        label="Suhu tiba (°C)"
        type="number"
        step="any"
        placeholder="Contoh: 4.8"
        error={errors.arrivalTemp?.message}
        {...register('arrivalTemp')}
      />
      {formError ? (
        <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
          {formError}
        </p>
      ) : null}
      <div className="flex flex-wrap gap-2 border-t border-slate-200 pt-3 sm:justify-end">
        <Button variant="secondary" onClick={onClose} disabled={mutation.isPending}>
          Batal
        </Button>
        <Button type="submit" disabled={mutation.isPending}>
          {mutation.isPending ? 'Menyimpan...' : 'Konfirmasi Penerimaan'}
        </Button>
      </div>
    </form>
  );
}

export function DeliveryPage() {
  const { user } = useAuth();
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<ShipmentStatus | ''>('');
  const [createOpen, setCreateOpen] = useState(false);
  const [receiving, setReceiving] = useState<ShipmentRecord | null>(null);

  const roles = user?.roles ?? [];
  const canCreate = roles.includes('ADMIN') || roles.includes('STOCK_OFFICER');
  const canReceive = roles.includes('ADMIN') || roles.includes('HOSPITAL_STAFF');

  const query = useQuery({
    queryKey: ['shipments', statusFilter, page],
    queryFn: () => fetchShipments(statusFilter, page, 20),
  });

  const total = query.data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / 20));

  const columns: DataTableColumn<ShipmentRecord>[] = [
    {
      key: 'shipment',
      header: 'Pengiriman',
      render: (shipment) => (
        <div>
          <p className="font-medium text-slate-900">{shipment.code}</p>
          <p className="text-xs text-slate-500">
            {shipment.hospital.name}
            {shipment.coolBox ? ` • ${shipment.coolBox.name}` : ''}
          </p>
          <p className="mt-1 text-xs text-slate-600">
            {shipment.items.length} komponen:{' '}
            {shipment.items
              .slice(0, 3)
              .map((item) => item.component.code)
              .join(', ')}
            {shipment.items.length > 3 ? `, +${shipment.items.length - 3} lainnya` : ''}
          </p>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      className: 'w-36',
      render: (shipment) => <ShipmentStatusBadge status={shipment.status} />,
    },
    {
      key: 'temperature',
      header: 'Suhu (°C)',
      className: 'w-32',
      render: (shipment) => (
        <div className="text-xs">
          <p>Berangkat: {shipment.departureTemp !== null ? formatTemperature(shipment.departureTemp) : '-'}</p>
          <p>Tiba: {shipment.arrivalTemp !== null ? formatTemperature(shipment.arrivalTemp) : '-'}</p>
        </div>
      ),
    },
    {
      key: 'time',
      header: 'Waktu',
      className: 'w-40',
      render: (shipment) => (
        <div className="text-xs">
          <p>Berangkat: {shipment.departedAt ? formatDateTime(shipment.departedAt) : '-'}</p>
          <p>Terima: {shipment.receivedAt ? formatDateTime(shipment.receivedAt) : '-'}</p>
        </div>
      ),
    },
    {
      key: 'actions',
      header: 'Aksi',
      className: 'w-36',
      render: (shipment) =>
        shipment.status === 'IN_TRANSIT' && canReceive ? (
          <Button
            variant="secondary"
            className="px-2 py-1 text-xs"
            onClick={() => setReceiving(shipment)}
          >
            Konfirmasi Terima
          </Button>
        ) : shipment.status === 'RECEIVED' ? (
          <div className="text-xs text-slate-500">
            <p>Diterima oleh</p>
            <p className="font-medium text-slate-700">
              {shipment.receivedBy?.name ?? 'Pengguna'}
            </p>
            <div className="mt-1 flex flex-wrap gap-1">
              {shipment.items.slice(0, 2).map((item) => (
                <ComponentStatusBadge key={item.id} status={item.component.status} />
              ))}
            </div>
          </div>
        ) : (
          <span className="text-xs text-slate-500">-</span>
        ),
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Pengiriman ke RS</h1>
          <p className="text-sm text-slate-600">
            Catat pengiriman komponen dengan cool box dan konfirmasi penerimaan di rumah sakit.
          </p>
        </div>
        {canCreate ? <Button onClick={() => setCreateOpen(true)}>Buat Pengiriman</Button> : null}
      </div>

      <div className="max-w-xs">
        <Select
          label="Filter status"
          value={statusFilter}
          onChange={(event) => {
            setStatusFilter(event.target.value as ShipmentStatus | '');
            setPage(1);
          }}
        >
          <option value="">Semua status</option>
          {SHIPMENT_STATUSES.map((status) => (
            <option key={status} value={status}>
              {SHIPMENT_STATUS_LABELS[status]}
            </option>
          ))}
        </Select>
      </div>

      {query.isLoading ? (
        <p className="text-sm text-slate-600">Memuat pengiriman...</p>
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
            keyOf={(shipment) => shipment.id}
            emptyText="Belum ada pengiriman yang sesuai filter"
          />
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-slate-600">
            <p>
              Halaman {page} dari {totalPages} ({total} pengiriman)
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

      <Modal
        open={createOpen}
        title="Buat Pengiriman"
        onClose={() => setCreateOpen(false)}
      >
        {createOpen ? <CreateShipmentForm onClose={() => setCreateOpen(false)} /> : null}
      </Modal>

      <Modal
        open={receiving !== null}
        title="Konfirmasi Penerimaan"
        onClose={() => setReceiving(null)}
      >
        {receiving ? (
          <ReceiveShipmentForm
            key={receiving.id}
            shipment={receiving}
            onClose={() => setReceiving(null)}
          />
        ) : null}
      </Modal>
    </div>
  );
}
