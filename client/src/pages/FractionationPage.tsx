import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { errorMessage } from '../api/client.js';
import { fractionateBag } from '../api/fractionation.js';
import { fetchBags } from '../api/lab.js';
import type {
  ComponentType,
  FractionateBagPayload,
  FractionateBagResult,
  WholeBloodBagRecord,
} from '../api/types.js';
import { Button } from '../components/ui/Button.js';
import { DataTable, type DataTableColumn } from '../components/ui/DataTable.js';
import { EligibilityBadge } from '../components/ui/EligibilityBadge.js';
import { Input } from '../components/ui/Input.js';
import { Modal } from '../components/ui/Modal.js';
import { useConfig } from '../config/ConfigContext.js';
import { dateInputToIso, formatDate, formatVolume } from '../lib/format.js';

const optionalVolume = z.preprocess(
  (value) => (value === '' || value === null || value === undefined ? undefined : Number(value)),
  z.number().positive('Volume harus lebih dari 0').optional(),
);

const fractionFormSchema = z.object({
  productionDate: z
    .string()
    .refine((value) => Boolean(value) && !Number.isNaN(Date.parse(value)), 'Tanggal produksi wajib diisi'),
  volumePRBC: optionalVolume,
  volumeTC: optionalVolume,
  volumeFFP: optionalVolume,
});

interface FractionFormValues {
  productionDate: string;
  volumePRBC: string;
  volumeTC: string;
  volumeFFP: string;
}

function FractionateModal({
  bag,
  componentTypes,
  onClose,
  onSuccess,
}: {
  bag: WholeBloodBagRecord;
  componentTypes: ComponentType[];
  onClose: () => void;
  onSuccess: (result: FractionateBagResult) => void;
}) {
  const queryClient = useQueryClient();
  const [formError, setFormError] = useState<string | null>(null);
  const mutation = useMutation({
    mutationFn: (payload: FractionateBagPayload) => fractionateBag(bag.id, payload),
    onSuccess: async (result) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['bags'] }),
        queryClient.invalidateQueries({ queryKey: ['components'] }),
        queryClient.invalidateQueries({ queryKey: ['reports'] }),
      ]);
      onSuccess(result);
      onClose();
    },
  });
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<FractionFormValues>({
    defaultValues: {
      productionDate: new Date().toISOString().slice(0, 10),
      volumePRBC: '',
      volumeTC: '',
      volumeFFP: '',
    },
  });

  const submit = handleSubmit(async (values) => {
    setFormError(null);
    const parsed = fractionFormSchema.safeParse(values);
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        const path = issue.path.map(String).join('.');
        if (path) setError(path as Parameters<typeof setError>[0], { message: issue.message });
      }
      return;
    }
    const data = parsed.data;
    const volumes: Partial<Record<ComponentType, number>> = {};
    if (componentTypes.includes('PRBC') && data.volumePRBC !== undefined) {
      volumes.PRBC = data.volumePRBC;
    }
    if (componentTypes.includes('TC') && data.volumeTC !== undefined) {
      volumes.TC = data.volumeTC;
    }
    if (componentTypes.includes('FFP') && data.volumeFFP !== undefined) {
      volumes.FFP = data.volumeFFP;
    }
    try {
      await mutation.mutateAsync({
        productionDate: dateInputToIso(data.productionDate),
        ...(Object.keys(volumes).length > 0 ? { volumes } : {}),
      });
    } catch (error) {
      setFormError(errorMessage(error));
    }
  });

  return (
    <Modal open title={`Fraksionasi - ${bag.code}`} onClose={onClose}>
      <form className="space-y-4" onSubmit={(event) => void submit(event)} noValidate>
        <div className="rounded-md bg-slate-50 px-3 py-2 text-sm text-slate-700">
          <p className="font-medium text-slate-900">{bag.code}</p>
          <p>
            Pendonor: {bag.donationEvent?.donor.fullName ?? '-'} • Golongan: {bag.bloodGroup}{' '}
            {bag.rhesus === 'POSITIVE' ? '+' : '-'}
          </p>
          <p>Volume kantong: {formatVolume(bag.volume)}</p>
        </div>

        <p className="text-sm text-slate-600">
          Komponen yang akan dibuat sesuai konfigurasi produk: {componentTypes.join(', ')}. Masa
          simpan dihitung otomatis oleh server.
        </p>

        <Input
          label="Tanggal produksi"
          type="date"
          error={errors.productionDate?.message}
          {...register('productionDate')}
        />

        <div className="grid gap-3 sm:grid-cols-3">
          {componentTypes.includes('PRBC') ? (
            <Input
              label="Volume PRBC (mL)"
              type="number"
              step="any"
              placeholder="Default server"
              error={errors.volumePRBC?.message}
              {...register('volumePRBC')}
            />
          ) : null}
          {componentTypes.includes('TC') ? (
            <Input
              label="Volume TC (mL)"
              type="number"
              step="any"
              placeholder="Default server"
              error={errors.volumeTC?.message}
              {...register('volumeTC')}
            />
          ) : null}
          {componentTypes.includes('FFP') ? (
            <Input
              label="Volume FFP (mL)"
              type="number"
              step="any"
              placeholder="Default server"
              error={errors.volumeFFP?.message}
              {...register('volumeFFP')}
            />
          ) : null}
        </div>
        <p className="text-xs text-slate-500">
          Kosongkan volume untuk memakai nilai bawaan terpusat. Volume dapat disesuaikan sesuai hasil
          fraksionasi aktual.
        </p>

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
            {mutation.isPending ? 'Memproses...' : 'Fraksionasi Kantong'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

export function FractionationPage() {
  const { config } = useConfig();
  const [selectedBag, setSelectedBag] = useState<WholeBloodBagRecord | null>(null);
  const [lastResult, setLastResult] = useState<FractionateBagResult | null>(null);
  const componentTypes = config?.features.componentTypes ?? [];

  const query = useQuery({
    queryKey: ['bags', 'ELIGIBLE', 'fractionation'],
    queryFn: () => fetchBags({ eligibility: 'ELIGIBLE' }, 1, 100),
  });

  const columns: DataTableColumn<WholeBloodBagRecord>[] = [
    {
      key: 'bag',
      header: 'Kantong',
      render: (bag) => (
        <div>
          <p className="font-medium text-slate-900">{bag.code}</p>
          <p className="text-xs text-slate-500">
            {formatDate(bag.collectedAt)} • {formatVolume(bag.volume)}
          </p>
        </div>
      ),
    },
    {
      key: 'donor',
      header: 'Pendonor',
      render: (bag) => (
        <div className="text-xs">
          <p className="font-medium text-slate-900">{bag.donationEvent?.donor.fullName ?? '-'}</p>
          <p className="text-slate-500">{bag.donationEvent?.donor.code ?? '-'}</p>
        </div>
      ),
    },
    {
      key: 'blood',
      header: 'Golongan',
      className: 'w-24',
      render: (bag) => `${bag.bloodGroup} ${bag.rhesus === 'POSITIVE' ? '+' : '-'}`,
    },
    {
      key: 'eligibility',
      header: 'Kelayakan',
      className: 'w-32',
      render: (bag) => <EligibilityBadge eligibility={bag.eligibility} />,
    },
    {
      key: 'components',
      header: 'Komponen',
      className: 'w-28',
      render: (bag) => {
        const count = bag._count?.components ?? bag.components?.length ?? 0;
        return count > 0 ? (
          <span className="text-xs font-medium text-slate-700">{count} komponen</span>
        ) : (
          <span className="text-xs text-slate-500">Belum diproses</span>
        );
      },
    },
    {
      key: 'actions',
      header: 'Aksi',
      className: 'w-36',
      render: (bag) => {
        const count = bag._count?.components ?? bag.components?.length ?? 0;
        if (count > 0) {
          return <span className="text-xs text-slate-500">Sudah difraksionasi</span>;
        }
        return (
          <Button
            variant="secondary"
            className="px-2 py-1 text-xs"
            onClick={() => setSelectedBag(bag)}
          >
            Fraksionasi
          </Button>
        );
      },
    },
  ];

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">Fraksionasi Komponen</h1>
        <p className="text-sm text-slate-600">
          Fraksionasi kantong darah utuh berstatus LAYAK menjadi komponen sesuai jenis yang aktif
          pada produk ini.
        </p>
      </div>

      {lastResult ? (
        <section className="rounded-lg border border-green-200 bg-green-50 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-green-900">
              Hasil Fraksionasi {lastResult.bag.code}
            </h2>
            <Button
              variant="ghost"
              className="px-2 py-1 text-xs"
              onClick={() => setLastResult(null)}
            >
              Tutup
            </Button>
          </div>
          <ul className="mt-2 space-y-1 text-sm text-green-900">
            {lastResult.components.map((component) => (
              <li key={component.id}>
                {component.code} • {component.type} • {formatVolume(component.volume)} • kedaluwarsa{' '}
                {formatDate(component.expiresAt)}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {query.isLoading ? (
        <p className="text-sm text-slate-600">Memuat kantong layak...</p>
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
          keyOf={(bag) => bag.id}
          emptyText="Belum ada kantong LAYAK untuk difraksionasi"
        />
      )}

      {selectedBag ? (
        <FractionateModal
          key={selectedBag.id}
          bag={selectedBag}
          componentTypes={componentTypes}
          onClose={() => setSelectedBag(null)}
          onSuccess={setLastResult}
        />
      ) : null}
    </div>
  );
}
