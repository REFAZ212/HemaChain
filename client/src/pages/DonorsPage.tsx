import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { errorMessage } from '../api/client.js';
import {
  createDonation,
  createDonor,
  deactivateDonor,
  fetchDonations,
  fetchDonors,
  updateDonor,
} from '../api/donors.js';
import type {
  BloodGroup,
  CreateDonationPayload,
  DonorRecord,
  Rhesus,
  UpdateDonorPayload,
} from '../api/types.js';
import { Button } from '../components/ui/Button.js';
import { DataTable, type DataTableColumn } from '../components/ui/DataTable.js';
import { EligibilityBadge } from '../components/ui/EligibilityBadge.js';
import { Input } from '../components/ui/Input.js';
import { Modal } from '../components/ui/Modal.js';
import { Select } from '../components/ui/Select.js';
import { BLOOD_GROUPS, RHESUS_VALUES } from '../lib/domain-labels.js';
import {
  dateInputToIso,
  dateTimeLocalToIso,
  formatDateTime,
  formatVolume,
  toDateTimeLocalValue,
} from '../lib/format.js';

const donorFormSchema = z.object({
  code: z.string().trim().max(40),
  fullName: z.string().trim().min(2, 'Nama pendonor minimal 2 karakter').max(120),
  bloodGroup: z.enum(['A', 'B', 'AB', 'O']),
  rhesus: z.enum(['POSITIVE', 'NEGATIVE']),
  phone: z.string().trim().max(30),
  dateOfBirth: z.string().refine(
    (value) => !value || (!Number.isNaN(Date.parse(value)) && Date.parse(value) <= Date.now()),
    'Tanggal lahir tidak valid',
  ),
  address: z.string().trim().max(300),
  isActive: z.boolean(),
});

interface DonorFormValues {
  code: string;
  fullName: string;
  bloodGroup: BloodGroup;
  rhesus: Rhesus;
  phone: string;
  dateOfBirth: string;
  address: string;
  isActive: boolean;
}

function DonorForm({
  donor,
  isSubmitting,
  onCancel,
  onSubmit,
}: {
  donor: DonorRecord | null;
  isSubmitting: boolean;
  onCancel: () => void;
  onSubmit: (
    payload: { mode: 'create'; data: Parameters<typeof createDonor>[0] } | {
      mode: 'update';
      data: UpdateDonorPayload;
    },
  ) => Promise<void>;
}) {
  const isEdit = donor !== null;
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<DonorFormValues>({
    defaultValues: {
      code: donor?.code ?? '',
      fullName: donor?.fullName ?? '',
      bloodGroup: donor?.bloodGroup ?? 'O',
      rhesus: donor?.rhesus ?? 'NEGATIVE',
      phone: donor?.phone ?? '',
      dateOfBirth: donor?.dateOfBirth ? donor.dateOfBirth.slice(0, 10) : '',
      address: donor?.address ?? '',
      isActive: donor?.isActive ?? true,
    },
  });

  const submit = handleSubmit(async (values) => {
    setFormError(null);
    const parsed = donorFormSchema.safeParse(values);
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        const path = issue.path.map(String).join('.');
        if (path) setError(path as Parameters<typeof setError>[0], { message: issue.message });
      }
      return;
    }
    const data = parsed.data;
    try {
      if (isEdit) {
        await onSubmit({
          mode: 'update',
          data: {
            ...(data.code ? { code: data.code } : {}),
            fullName: data.fullName,
            bloodGroup: data.bloodGroup,
            rhesus: data.rhesus,
            phone: data.phone || null,
            dateOfBirth: data.dateOfBirth ? dateInputToIso(data.dateOfBirth) : null,
            address: data.address || null,
            isActive: data.isActive,
          },
        });
      } else {
        await onSubmit({
          mode: 'create',
          data: {
            ...(data.code ? { code: data.code } : {}),
            fullName: data.fullName,
            bloodGroup: data.bloodGroup,
            rhesus: data.rhesus,
            ...(data.phone ? { phone: data.phone } : {}),
            ...(data.dateOfBirth ? { dateOfBirth: dateInputToIso(data.dateOfBirth) } : {}),
            ...(data.address ? { address: data.address } : {}),
          },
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
          label="Kode pendonor (opsional)"
          placeholder="Otomatis jika kosong"
          disabled={isEdit}
          error={errors.code?.message}
          {...register('code')}
        />
        <Input
          label="Nama lengkap"
          placeholder="Nama sesuai identitas"
          error={errors.fullName?.message}
          {...register('fullName')}
        />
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
        <Input label="Nomor telepon (opsional)" type="tel" error={errors.phone?.message} {...register('phone')} />
        <Input
          label="Tanggal lahir (opsional)"
          type="date"
          error={errors.dateOfBirth?.message}
          {...register('dateOfBirth')}
        />
        <Input label="Alamat (opsional)" error={errors.address?.message} {...register('address')} />
        {isEdit ? (
          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              className="h-4 w-4 rounded border-slate-300"
              {...register('isActive')}
            />
            Pendonor aktif
          </label>
        ) : null}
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
          {isSubmitting ? 'Menyimpan...' : isEdit ? 'Simpan Perubahan' : 'Simpan Pendonor'}
        </Button>
      </div>
    </form>
  );
}

const requiredNumber = (message: string) =>
  z.preprocess(
    (value) => (value === '' || value === null || value === undefined ? undefined : Number(value)),
    z.number({ required_error: message, invalid_type_error: message }).finite('Nilai tidak valid').positive('Nilai harus lebih dari 0'),
  );

const optionalNumber = z.preprocess(
  (value) => (value === '' || value === null || value === undefined ? undefined : Number(value)),
  z.number().int('Harus bilangan bulat').positive('Harus lebih dari 0').optional(),
);

const donationFormSchema = z
  .object({
    donorId: z.coerce.number().int().positive('Pendonor wajib dipilih'),
    eventDate: z
      .string()
      .refine((value) => Boolean(value) && !Number.isNaN(Date.parse(value)), 'Waktu kegiatan wajib diisi'),
    hemoglobin: requiredNumber('Kadar Hb wajib diisi'),
    systolic: optionalNumber,
    diastolic: optionalNumber,
    volume: z.preprocess(
      (value) => (value === '' || value === null || value === undefined ? undefined : Number(value)),
      z.number({ required_error: 'Volume wajib diisi', invalid_type_error: 'Volume wajib diisi' }).int('Volume harus bilangan bulat').positive('Volume harus lebih dari 0'),
    ),
  })
  .refine(
    (data) =>
      data.systolic === undefined || data.diastolic === undefined || data.systolic > data.diastolic,
    { message: 'Tekanan sistolik harus lebih besar dari diastolik', path: ['systolic'] },
  );

interface DonationFormValues {
  donorId: string;
  eventDate: string;
  hemoglobin: string;
  systolic: string;
  diastolic: string;
  volume: string;
}

function DonationForm({
  donors,
  defaultDonorId,
  onClose,
}: {
  donors: DonorRecord[];
  defaultDonorId?: number;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const [formError, setFormError] = useState<string | null>(null);
  const mutation = useMutation({
    mutationFn: (payload: CreateDonationPayload) => createDonation(payload),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['donations'] }),
        queryClient.invalidateQueries({ queryKey: ['donors'] }),
        queryClient.invalidateQueries({ queryKey: ['bags'] }),
      ]);
      onClose();
    },
  });
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<DonationFormValues>({
    defaultValues: {
      donorId: defaultDonorId ? String(defaultDonorId) : '',
      eventDate: toDateTimeLocalValue(),
      hemoglobin: '',
      systolic: '',
      diastolic: '',
      volume: '',
    },
  });

  const submit = handleSubmit(async (values) => {
    setFormError(null);
    const parsed = donationFormSchema.safeParse(values);
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        const path = issue.path.map(String).join('.');
        if (path) setError(path as Parameters<typeof setError>[0], { message: issue.message });
      }
      return;
    }
    try {
      await mutation.mutateAsync({
        donorId: parsed.data.donorId,
        eventDate: dateTimeLocalToIso(parsed.data.eventDate),
        hemoglobin: parsed.data.hemoglobin,
        ...(parsed.data.systolic !== undefined ? { systolic: parsed.data.systolic } : {}),
        ...(parsed.data.diastolic !== undefined ? { diastolic: parsed.data.diastolic } : {}),
        volume: parsed.data.volume,
      });
    } catch (error) {
      setFormError(errorMessage(error));
    }
  });

  return (
    <form className="space-y-4" onSubmit={(event) => void submit(event)} noValidate>
      <Select label="Pendonor" error={errors.donorId?.message} {...register('donorId')}>
        <option value="">Pilih pendonor</option>
        {donors.map((donor) => (
          <option key={donor.id} value={donor.id}>
            {donor.code} - {donor.fullName}
          </option>
        ))}
      </Select>
      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          label="Waktu kegiatan"
          type="datetime-local"
          error={errors.eventDate?.message}
          {...register('eventDate')}
        />
        <Input
          label="Kadar Hb (g/dL)"
          type="number"
          step="any"
          placeholder="Contoh: 13.5"
          error={errors.hemoglobin?.message}
          {...register('hemoglobin')}
        />
        <Input
          label="Tekanan sistolik (opsional)"
          type="number"
          placeholder="Contoh: 120"
          error={errors.systolic?.message}
          {...register('systolic')}
        />
        <Input
          label="Tekanan diastolik (opsional)"
          type="number"
          placeholder="Contoh: 80"
          error={errors.diastolic?.message}
          {...register('diastolic')}
        />
        <Input
          label="Volume darah (mL)"
          type="number"
          placeholder="Masukkan volume"
          error={errors.volume?.message}
          {...register('volume')}
        />
      </div>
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
          {mutation.isPending ? 'Menyimpan...' : 'Simpan Kegiatan Donor'}
        </Button>
      </div>
    </form>
  );
}

export function DonorsPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [donorPage, setDonorPage] = useState(1);
  const [donationPage, setDonationPage] = useState(1);
  const [donorFormOpen, setDonorFormOpen] = useState(false);
  const [editingDonor, setEditingDonor] = useState<DonorRecord | null>(null);
  const [donationDonorId, setDonationDonorId] = useState<number | undefined>(undefined);
  const [donationFormOpen, setDonationFormOpen] = useState(false);

  const donorsQuery = useQuery({
    queryKey: ['donors', search, donorPage],
    queryFn: () => fetchDonors({ search: search || undefined }, donorPage, 20),
  });
  const activeDonorsQuery = useQuery({
    queryKey: ['donors', 'active-options'],
    queryFn: () => fetchDonors({ isActive: true }, 1, 100),
  });
  const donationsQuery = useQuery({
    queryKey: ['donations', donationPage],
    queryFn: () => fetchDonations({}, donationPage, 10),
  });

  const saveMutation = useMutation({
    mutationFn: async (
      payload: { mode: 'create'; data: Parameters<typeof createDonor>[0] } | {
        mode: 'update';
        data: UpdateDonorPayload;
      },
    ) => {
      if (payload.mode === 'create') return createDonor(payload.data);
      if (!editingDonor) throw new Error('Pendonor tidak ditemukan');
      return updateDonor(editingDonor.id, payload.data);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['donors'] });
      setDonorFormOpen(false);
      setEditingDonor(null);
    },
  });
  const deactivateMutation = useMutation({
    mutationFn: (id: number) => deactivateDonor(id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['donors'] });
    },
  });

  const donorTotal = donorsQuery.data?.total ?? 0;
  const donorPages = Math.max(1, Math.ceil(donorTotal / 20));
  const donationTotal = donationsQuery.data?.total ?? 0;
  const donationPages = Math.max(1, Math.ceil(donationTotal / 10));

  const donorColumns: DataTableColumn<DonorRecord>[] = [
    {
      key: 'donor',
      header: 'Pendonor',
      render: (donor) => (
        <div>
          <p className="font-medium text-slate-900">{donor.fullName}</p>
          <p className="text-xs text-slate-500">
            {donor.code}
            {donor.phone ? ` • ${donor.phone}` : ''}
          </p>
          <p className="mt-1 text-xs text-slate-600">
            {donor.bloodGroup} {donor.rhesus === 'POSITIVE' ? '+' : '-'}
            {donor._count ? ` • ${donor._count.donations} kegiatan` : ''}
          </p>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      className: 'w-24',
      render: (donor) => (
        <span
          className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${
            donor.isActive ? 'bg-green-100 text-green-800' : 'bg-slate-200 text-slate-700'
          }`}
        >
          {donor.isActive ? 'AKTIF' : 'NONAKTIF'}
        </span>
      ),
    },
    {
      key: 'last',
      header: 'Kegiatan Terakhir',
      className: 'w-44',
      render: (donor) => {
        const last = donor.donations?.[0];
        if (!last) return <span className="text-xs text-slate-500">Belum pernah donor</span>;
        return (
          <div className="text-xs">
            <p>{formatDateTime(last.eventDate)}</p>
            {last.wholeBloodBag ? (
              <p className="mt-1 text-slate-600">{last.wholeBloodBag.code}</p>
            ) : null}
          </div>
        );
      },
    },
    {
      key: 'actions',
      header: 'Aksi',
      className: 'w-40',
      render: (donor) => (
        <div className="flex flex-wrap gap-1">
          <Button
            variant="secondary"
            className="px-2 py-1 text-xs"
            disabled={!donor.isActive}
            onClick={() => {
              setDonationDonorId(donor.id);
              setDonationFormOpen(true);
            }}
          >
            Catat Donor
          </Button>
          <Button
            variant="ghost"
            className="px-2 py-1 text-xs"
            onClick={() => {
              setEditingDonor(donor);
              setDonorFormOpen(true);
            }}
          >
            Ubah
          </Button>
          {donor.isActive ? (
            <Button
              variant="ghost"
              className="px-2 py-1 text-xs"
              disabled={deactivateMutation.isPending}
              onClick={() => deactivateMutation.mutate(donor.id)}
            >
              Nonaktifkan
            </Button>
          ) : null}
        </div>
      ),
    },
  ];

  const donationColumns: DataTableColumn<Awaited<ReturnType<typeof fetchDonations>>['data'][number]>[] = [
    {
      key: 'event',
      header: 'Waktu',
      className: 'w-36',
      render: (donation) => (
        <div className="text-xs">
          <p className="font-medium text-slate-900">{formatDateTime(donation.eventDate)}</p>
          <p className="text-slate-500">{donation.donor?.code}</p>
        </div>
      ),
    },
    {
      key: 'donor',
      header: 'Pendonor',
      render: (donation) => (
        <div>
          <p className="font-medium text-slate-900">{donation.donor?.fullName ?? '-'}</p>
          <p className="text-xs text-slate-500">
            {donation.donor
              ? `${donation.donor.bloodGroup} ${donation.donor.rhesus === 'POSITIVE' ? '+' : '-'}`
              : '-'}
          </p>
        </div>
      ),
    },
    {
      key: 'screening',
      header: 'Skrining',
      className: 'w-40',
      render: (donation) => (
        <div className="text-xs text-slate-700">
          <p>Hb {donation.hemoglobin} g/dL</p>
          <p>
            TD{' '}
            {donation.systolic && donation.diastolic
              ? `${donation.systolic}/${donation.diastolic} mmHg`
              : '-'}
          </p>
          <p>{formatVolume(donation.volume)}</p>
        </div>
      ),
    },
    {
      key: 'bag',
      header: 'Kantong Darah',
      className: 'w-36',
      render: (donation) =>
        donation.wholeBloodBag ? (
          <div className="text-xs">
            <p className="font-medium text-slate-900">{donation.wholeBloodBag.code}</p>
            <p className="mb-1 text-slate-500">{formatVolume(donation.wholeBloodBag.volume)}</p>
            <EligibilityBadge eligibility={donation.wholeBloodBag.eligibility} />
          </div>
        ) : (
          <span className="text-xs text-slate-500">-</span>
        ),
    },
    {
      key: 'officer',
      header: 'Petugas',
      className: 'w-32',
      render: (donation) => (
        <span className="text-xs text-slate-600">{donation.recordedBy?.name ?? '-'}</span>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Manajemen Donor</h1>
          <p className="text-sm text-slate-600">
            Kelola data pendonor dan catat kegiatan donor beserta kantong darah utuh yang dihasilkan.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="secondary"
            onClick={() => {
              setDonationDonorId(undefined);
              setDonationFormOpen(true);
            }}
          >
            Catat Kegiatan Donor
          </Button>
          <Button
            onClick={() => {
              setEditingDonor(null);
              setDonorFormOpen(true);
            }}
          >
            Tambah Pendonor
          </Button>
        </div>
      </div>

      <section className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 className="text-base font-semibold text-slate-900">Data Pendonor</h2>
          <div className="w-full max-w-xs">
            <Input
              label="Cari pendonor"
              placeholder="Nama atau kode"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setDonorPage(1);
              }}
            />
          </div>
        </div>
        {donorsQuery.isLoading ? (
          <p className="text-sm text-slate-600">Memuat pendonor...</p>
        ) : donorsQuery.isError ? (
          <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            <p>{errorMessage(donorsQuery.error)}</p>
            <Button variant="secondary" className="mt-2" onClick={() => void donorsQuery.refetch()}>
              Coba lagi
            </Button>
          </div>
        ) : (
          <>
            <DataTable
              columns={donorColumns}
              rows={donorsQuery.data?.data ?? []}
              keyOf={(donor) => donor.id}
              emptyText="Belum ada data pendonor"
            />
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-slate-600">
              <p>
                Halaman {donorPage} dari {donorPages} ({donorTotal} pendonor)
              </p>
              <div className="flex gap-2">
                <Button
                  variant="secondary"
                  disabled={donorPage <= 1}
                  onClick={() => setDonorPage((current) => Math.max(1, current - 1))}
                >
                  Sebelumnya
                </Button>
                <Button
                  variant="secondary"
                  disabled={donorPage >= donorPages}
                  onClick={() => setDonorPage((current) => Math.min(donorPages, current + 1))}
                >
                  Berikutnya
                </Button>
              </div>
            </div>
          </>
        )}
      </section>

      <section className="space-y-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Riwayat Kegiatan Donor</h2>
          <p className="text-sm text-slate-600">
            Kegiatan yang berhasil otomatis menghasilkan satu kantong darah utuh berstatus menunggu uji.
          </p>
        </div>
        {donationsQuery.isLoading ? (
          <p className="text-sm text-slate-600">Memuat kegiatan donor...</p>
        ) : donationsQuery.isError ? (
          <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            <p>{errorMessage(donationsQuery.error)}</p>
            <Button variant="secondary" className="mt-2" onClick={() => void donationsQuery.refetch()}>
              Coba lagi
            </Button>
          </div>
        ) : (
          <>
            <DataTable
              columns={donationColumns}
              rows={donationsQuery.data?.data ?? []}
              keyOf={(donation) => donation.id}
              emptyText="Belum ada kegiatan donor"
            />
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-slate-600">
              <p>
                Halaman {donationPage} dari {donationPages} ({donationTotal} kegiatan)
              </p>
              <div className="flex gap-2">
                <Button
                  variant="secondary"
                  disabled={donationPage <= 1}
                  onClick={() => setDonationPage((current) => Math.max(1, current - 1))}
                >
                  Sebelumnya
                </Button>
                <Button
                  variant="secondary"
                  disabled={donationPage >= donationPages}
                  onClick={() => setDonationPage((current) => Math.min(donationPages, current + 1))}
                >
                  Berikutnya
                </Button>
              </div>
            </div>
          </>
        )}
      </section>

      <Modal
        open={donorFormOpen}
        title={editingDonor ? 'Ubah Data Pendonor' : 'Tambah Pendonor'}
        onClose={() => {
          setDonorFormOpen(false);
          setEditingDonor(null);
        }}
      >
        {donorFormOpen ? (
          <DonorForm
            key={editingDonor?.id ?? 'new'}
            donor={editingDonor}
            isSubmitting={saveMutation.isPending}
            onCancel={() => {
              setDonorFormOpen(false);
              setEditingDonor(null);
            }}
            onSubmit={async (payload) => {
              await saveMutation.mutateAsync(payload);
            }}
          />
        ) : null}
      </Modal>

      <Modal
        open={donationFormOpen}
        title="Catat Kegiatan Donor"
        onClose={() => {
          setDonationFormOpen(false);
          setDonationDonorId(undefined);
        }}
      >
        {donationFormOpen ? (
          <DonationForm
            key={donationDonorId ?? 'new-donation'}
            donors={activeDonorsQuery.data?.data ?? []}
            defaultDonorId={donationDonorId}
            onClose={() => {
              setDonationFormOpen(false);
              setDonationDonorId(undefined);
            }}
          />
        ) : null}
      </Modal>
    </div>
  );
}
