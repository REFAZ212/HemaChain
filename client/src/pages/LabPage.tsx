import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { errorMessage } from '../api/client.js';
import { createLabTest, fetchBag, fetchBags } from '../api/lab.js';
import type {
  BagEligibility,
  BloodGroup,
  CreateLabTestPayload,
  Rhesus,
  WholeBloodBagRecord,
} from '../api/types.js';
import { Button } from '../components/ui/Button.js';
import { DataTable, type DataTableColumn } from '../components/ui/DataTable.js';
import { EligibilityBadge } from '../components/ui/EligibilityBadge.js';
import { Input } from '../components/ui/Input.js';
import { Modal } from '../components/ui/Modal.js';
import { Select } from '../components/ui/Select.js';
import {
  BAG_ELIGIBILITY_LABELS,
  BLOOD_GROUPS,
  RHESUS_VALUES,
} from '../lib/domain-labels.js';
import {
  dateTimeLocalToIso,
  formatDateTime,
  formatVolume,
  toDateTimeLocalValue,
} from '../lib/format.js';

const bagFilterSchema = z.object({
  eligibility: z.enum(['', 'PENDING', 'ELIGIBLE', 'NOT_ELIGIBLE']),
});

interface LabTestFormValues {
  testName: string;
  result: string;
  confirmedBloodGroup: string;
  confirmedRhesus: string;
  testedAt: string;
  note: string;
}

const labTestFormSchema = z.object({
  testName: z.string().trim().min(1, 'Nama uji wajib diisi').max(120),
  result: z.enum(['NON_REACTIVE', 'REACTIVE']),
  confirmedBloodGroup: z.enum(['', ...BLOOD_GROUPS]),
  confirmedRhesus: z.enum(['', ...RHESUS_VALUES]),
  testedAt: z
    .string()
    .refine((value) => !value || !Number.isNaN(Date.parse(value)), 'Waktu uji tidak valid'),
  note: z.string().trim().max(300, 'Catatan maksimal 300 karakter'),
});

function LabTestModal({
  bag,
  onClose,
}: {
  bag: WholeBloodBagRecord;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const [formError, setFormError] = useState<string | null>(null);
  const bagQuery = useQuery({
    queryKey: ['bags', bag.id],
    queryFn: () => fetchBag(bag.id),
  });
  const mutation = useMutation({
    mutationFn: (payload: CreateLabTestPayload) => createLabTest(bag.id, payload),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['bags'] });
      onClose();
    },
  });
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<LabTestFormValues>({
    defaultValues: {
      testName: '',
      result: 'NON_REACTIVE',
      confirmedBloodGroup: '',
      confirmedRhesus: '',
      testedAt: toDateTimeLocalValue(),
      note: '',
    },
  });

  const submit = handleSubmit(async (values) => {
    setFormError(null);
    const parsed = labTestFormSchema.safeParse(values);
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        const path = issue.path.map(String).join('.');
        if (path) setError(path as Parameters<typeof setError>[0], { message: issue.message });
      }
      return;
    }
    const data = parsed.data;
    try {
      await mutation.mutateAsync({
        testName: data.testName,
        result: data.result,
        ...(data.confirmedBloodGroup
          ? { confirmedBloodGroup: data.confirmedBloodGroup as BloodGroup }
          : {}),
        ...(data.confirmedRhesus ? { confirmedRhesus: data.confirmedRhesus as Rhesus } : {}),
        ...(data.testedAt ? { testedAt: dateTimeLocalToIso(data.testedAt) } : {}),
        ...(data.note ? { note: data.note } : {}),
      });
    } catch (error) {
      setFormError(errorMessage(error));
    }
  });

  const detail = bagQuery.data;
  const current = detail ?? bag;

  return (
    <Modal open title={`Uji Lab - ${bag.code}`} onClose={onClose}>
      <div className="space-y-5">
        <div className="rounded-md bg-slate-50 px-3 py-2 text-sm text-slate-700">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-medium text-slate-900">{bag.code}</p>
            <EligibilityBadge eligibility={current.eligibility} />
          </div>
          <p className="mt-1">
            Pendonor: {current.donationEvent?.donor.code} - {current.donationEvent?.donor.fullName}
          </p>
          <p>
            Golongan: {current.bloodGroup} {current.rhesus === 'POSITIVE' ? '+' : '-'} • Volume:{' '}
            {formatVolume(current.volume)}
          </p>
        </div>

        {current.eligibility === 'ELIGIBLE' ? (
          <p className="rounded-md bg-green-50 px-3 py-2 text-sm text-green-800">
            Kantong sudah LAYAK dan dapat difraksionasi. Hasil uji tambahan tetap dapat dicatat.
          </p>
        ) : current.eligibility === 'NOT_ELIGIBLE' ? (
          <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-800">
            Kantong TIDAK LAYAK karena terdapat hasil uji reaktif dan tidak dapat difraksionasi.
          </p>
        ) : null}

        <form className="space-y-3" onSubmit={(event) => void submit(event)} noValidate>
          <h3 className="text-sm font-semibold text-slate-900">Catat Hasil Uji</h3>
          <div className="grid gap-3 sm:grid-cols-2">
            <Input
              label="Nama uji"
              placeholder="Contoh: HBsAg / Golongan Darah"
              error={errors.testName?.message}
              {...register('testName')}
            />
            <Select label="Hasil uji" error={errors.result?.message} {...register('result')}>
              <option value="NON_REACTIVE">Non-reaktif / Negatif</option>
              <option value="REACTIVE">Reaktif / Positif</option>
            </Select>
            <Select
              label="Golongan darah konfirmasi (opsional)"
              error={errors.confirmedBloodGroup?.message}
              {...register('confirmedBloodGroup')}
            >
              <option value="">Tidak diubah</option>
              {BLOOD_GROUPS.map((group) => (
                <option key={group} value={group}>
                  {group}
                </option>
              ))}
            </Select>
            <Select
              label="Rhesus konfirmasi (opsional)"
              error={errors.confirmedRhesus?.message}
              {...register('confirmedRhesus')}
            >
              <option value="">Tidak diubah</option>
              {RHESUS_VALUES.map((rhesus) => (
                <option key={rhesus} value={rhesus}>
                  {rhesus === 'POSITIVE' ? 'Positif (+)' : 'Negatif (-)'}
                </option>
              ))}
            </Select>
            <Input
              label="Waktu uji"
              type="datetime-local"
              error={errors.testedAt?.message}
              {...register('testedAt')}
            />
            <Input label="Catatan (opsional)" error={errors.note?.message} {...register('note')} />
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
              {mutation.isPending ? 'Menyimpan...' : 'Simpan Hasil Uji'}
            </Button>
          </div>
        </form>

        <section className="space-y-2 border-t border-slate-200 pt-4">
          <h3 className="text-sm font-semibold text-slate-900">Riwayat Hasil Uji</h3>
          {bagQuery.isLoading ? (
            <p className="text-sm text-slate-600">Memuat riwayat uji...</p>
          ) : bagQuery.isError ? (
            <p className="text-sm text-red-700">{errorMessage(bagQuery.error)}</p>
          ) : (detail?.labTests?.length ?? 0) > 0 ? (
            <ol className="space-y-2">
              {detail?.labTests?.map((test) => (
                <li key={test.id} className="rounded-md border border-slate-200 p-2 text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-medium text-slate-900">{test.testName}</span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                        /non|negatif|negative|normal/i.test(test.result)
                          ? 'bg-green-100 text-green-800'
                          : 'bg-red-100 text-red-800'
                      }`}
                    >
                      {test.result}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    {formatDateTime(test.testedAt)}
                    {test.testedBy?.name ? ` • ${test.testedBy.name}` : ''}
                    {test.confirmedBloodGroup
                      ? ` • Konfirmasi ${test.confirmedBloodGroup} ${
                          test.confirmedRhesus === 'POSITIVE' ? '+' : test.confirmedRhesus ? '-' : ''
                        }`
                      : ''}
                  </p>
                  {test.note ? <p className="mt-1 text-xs text-slate-600">{test.note}</p> : null}
                </li>
              ))}
            </ol>
          ) : (
            <p className="text-sm text-slate-500">Belum ada hasil uji untuk kantong ini.</p>
          )}
        </section>
      </div>
    </Modal>
  );
}

export function LabPage() {
  const [page, setPage] = useState(1);
  const [eligibilityFilter, setEligibilityFilter] = useState<BagEligibility | ''>('');
  const [selectedBag, setSelectedBag] = useState<WholeBloodBagRecord | null>(null);

  const filterParsed = bagFilterSchema.safeParse({ eligibility: eligibilityFilter });
  const filter = filterParsed.success ? filterParsed.data.eligibility : '';
  const query = useQuery({
    queryKey: ['bags', filter || 'ALL', page],
    queryFn: () =>
      fetchBags(filter ? { eligibility: filter } : {}, page, 20),
  });

  const total = query.data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / 20));

  const columns: DataTableColumn<WholeBloodBagRecord>[] = [
    {
      key: 'bag',
      header: 'Kantong',
      render: (bag) => (
        <div>
          <p className="font-medium text-slate-900">{bag.code}</p>
          <p className="text-xs text-slate-500">
            {formatDateTime(bag.collectedAt)} • {formatVolume(bag.volume)}
          </p>
        </div>
      ),
    },
    {
      key: 'donor',
      header: 'Pendonor',
      render: (bag) => (
        <div className="text-xs">
          <p className="font-medium text-slate-900">
            {bag.donationEvent?.donor.fullName ?? '-'}
          </p>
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
      key: 'test',
      header: 'Uji Terakhir',
      className: 'w-44',
      render: (bag) => {
        const latest = bag.labTests?.[0];
        if (!latest) return <span className="text-xs text-slate-500">Belum ada uji</span>;
        return (
          <div className="text-xs">
            <p className="font-medium text-slate-900">{latest.testName}</p>
            <p className="text-slate-600">{latest.result}</p>
            <p className="text-slate-500">{formatDateTime(latest.testedAt)}</p>
            {bag._count && bag._count.labTests > 1 ? (
              <p className="text-slate-500">{bag._count.labTests} hasil uji</p>
            ) : null}
          </div>
        );
      },
    },
    {
      key: 'components',
      header: 'Komponen',
      className: 'w-24',
      render: (bag) => (
        <span className="text-xs text-slate-600">
          {bag._count?.components ?? bag.components?.length ?? 0}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Aksi',
      className: 'w-28',
      render: (bag) => (
        <Button
          variant="secondary"
          className="px-2 py-1 text-xs"
          onClick={() => setSelectedBag(bag)}
        >
          Catat Uji
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">Pengujian Laboratorium</h1>
        <p className="text-sm text-slate-600">
          Catat hasil uji saring dan golongan darah konfirmasi per kantong darah utuh.
        </p>
      </div>

      <div className="max-w-xs">
        <Select
          label="Filter kelayakan"
          value={eligibilityFilter}
          onChange={(event) => {
            setEligibilityFilter(event.target.value as BagEligibility | '');
            setPage(1);
          }}
        >
          <option value="">Semua kelayakan</option>
          {(Object.keys(BAG_ELIGIBILITY_LABELS) as BagEligibility[]).map((eligibility) => (
            <option key={eligibility} value={eligibility}>
              {BAG_ELIGIBILITY_LABELS[eligibility]}
            </option>
          ))}
        </Select>
      </div>

      {query.isLoading ? (
        <p className="text-sm text-slate-600">Memuat kantong darah...</p>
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
            keyOf={(bag) => bag.id}
            emptyText="Belum ada kantong darah yang sesuai filter"
          />
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-slate-600">
            <p>
              Halaman {page} dari {totalPages} ({total} kantong)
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

      {selectedBag ? (
        <LabTestModal
          key={selectedBag.id}
          bag={selectedBag}
          onClose={() => setSelectedBag(null)}
        />
      ) : null}
    </div>
  );
}
