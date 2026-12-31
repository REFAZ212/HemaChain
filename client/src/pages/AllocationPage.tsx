import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { errorMessage } from '../api/client.js';
import { fetchComponents } from '../api/components.js';
import { allocateRequest, fetchRequests } from '../api/requests.js';
import type { BloodRequestRecord, RequestLineRecord } from '../api/types.js';
import { useConfig } from '../config/ConfigContext.js';
import { Button } from '../components/ui/Button.js';
import { Modal } from '../components/ui/Modal.js';
import { REQUEST_STATUS_LABELS } from '../lib/domain-labels.js';
import { formatDate, formatVolume } from '../lib/format.js';

interface AllocationTarget {
  request: BloodRequestRecord;
  line: RequestLineRecord;
}

const manualSchema = z.object({
  componentIds: z
    .array(z.string())
    .min(1, 'Pilih minimal satu komponen')
    .refine((values) => new Set(values).size === values.length, {
      message: 'Komponen yang dipilih tidak boleh duplikat',
    }),
});

interface ManualFormValues {
  componentIds: string[];
}

function ManualAllocationForm({
  target,
  isSubmitting,
  onCancel,
  onSubmit,
}: {
  target: AllocationTarget;
  isSubmitting: boolean;
  onCancel: () => void;
  onSubmit: (componentIds: number[]) => Promise<void>;
}) {
  const [formError, setFormError] = useState<string | null>(null);
  const line = target.line;
  const remaining = line.quantity - line.fulfilledQuantity;

  const candidatesQuery = useQuery({
    queryKey: [
      'components',
      'available',
      line.componentType,
      line.bloodGroup,
      line.rhesus,
    ],
    queryFn: () =>
      fetchComponents(
        {
          type: line.componentType,
          bloodGroup: line.bloodGroup,
          rhesus: line.rhesus,
          status: 'AVAILABLE',
        },
        1,
        100,
      ),
  });

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<ManualFormValues>({
    defaultValues: { componentIds: [] },
  });

  const submit = handleSubmit(async (values) => {
    setFormError(null);
    const raw = values.componentIds;
    const normalized = Array.isArray(raw) ? raw : raw ? [raw] : [];
    const parsed = manualSchema.safeParse({ componentIds: normalized });
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        setError('componentIds', { message: issue.message });
      }
      return;
    }
    if (parsed.data.componentIds.length > remaining) {
      setError('componentIds', {
        message: `Jumlah komponen tidak boleh melebihi sisa kebutuhan (${remaining})`,
      });
      return;
    }
    try {
      await onSubmit(parsed.data.componentIds.map((id) => Number(id)));
    } catch (error) {
      setFormError(errorMessage(error));
    }
  });

  const candidates = candidatesQuery.data?.data ?? [];
  const totalCandidates = candidatesQuery.data?.total ?? 0;

  return (
    <form className="space-y-4" onSubmit={(event) => void submit(event)} noValidate>
      <div className="rounded-md bg-slate-50 px-3 py-2 text-sm text-slate-700">
        <p className="font-medium text-slate-900">{target.request.code}</p>
        <p>
          {line.componentType} - {line.bloodGroup}{' '}
          {line.rhesus === 'POSITIVE' ? 'Positif' : 'Negatif'} (sisa {remaining})
        </p>
      </div>

      {candidatesQuery.isLoading ? (
        <p className="text-sm text-slate-600">Memuat komponen tersedia...</p>
      ) : candidatesQuery.isError ? (
        <div className="text-sm text-red-700">
          <p>{errorMessage(candidatesQuery.error)}</p>
          <Button variant="secondary" className="mt-2" onClick={() => void candidatesQuery.refetch()}>
            Coba lagi
          </Button>
        </div>
      ) : candidates.length === 0 ? (
        <p className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
          Tidak ada komponen tersedia yang cocok dengan kebutuhan ini.
        </p>
      ) : (
        <fieldset className="space-y-2">
          <legend className="text-sm font-medium text-slate-700">
            Pilih komponen (maksimal {remaining})
          </legend>
          {totalCandidates > candidates.length ? (
            <p className="text-xs text-amber-700">
              Menampilkan {candidates.length} dari {totalCandidates} komponen tersedia.
            </p>
          ) : null}
          <div className="max-h-64 space-y-1 overflow-y-auto rounded-md border border-slate-200 p-2">
            {candidates.map((component) => (
              <label
                key={component.id}
                className="flex cursor-pointer items-start gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-slate-50"
              >
                <input
                  type="checkbox"
                  value={String(component.id)}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-red-700 focus:ring-red-600"
                  {...register('componentIds')}
                />
                <span className="min-w-0">
                  <span className="block font-medium text-slate-900">{component.code}</span>
                  <span className="block text-xs text-slate-500">
                    Kedaluwarsa {formatDate(component.expiresAt)} - {formatVolume(component.volume)}
                  </span>
                </span>
              </label>
            ))}
          </div>
          {errors.componentIds?.message ? (
            <p className="text-xs text-red-700">{errors.componentIds.message}</p>
          ) : null}
        </fieldset>
      )}

      {formError ? (
        <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
          {formError}
        </p>
      ) : null}
      <div className="flex justify-end gap-2 border-t border-slate-200 pt-3">
        <Button variant="secondary" onClick={onCancel} disabled={isSubmitting}>
          Batal
        </Button>
        <Button
          type="submit"
          disabled={isSubmitting || candidates.length === 0 || candidatesQuery.isLoading}
        >
          {isSubmitting ? 'Mengalokasikan...' : 'Alokasikan Komponen'}
        </Button>
      </div>
    </form>
  );
}

export function AllocationPage() {
  const { config } = useConfig();
  const queryClient = useQueryClient();
  const [manualTarget, setManualTarget] = useState<AllocationTarget | null>(null);
  const [allocatingKey, setAllocatingKey] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const requestsQuery = useQuery({
    queryKey: ['requests', 'allocation'],
    queryFn: () => fetchRequests('', 1, 100),
  });

  const allocationMutation = useMutation({
    mutationFn: ({
      requestId,
      payload,
    }: {
      requestId: number;
      payload: { requestLineId: number; componentIds?: number[] };
    }) => allocateRequest(requestId, payload),
    onSuccess: () => {
      void Promise.all([
        queryClient.invalidateQueries({ queryKey: ['requests'] }),
        queryClient.invalidateQueries({ queryKey: ['components'] }),
        queryClient.invalidateQueries({ queryKey: ['reports'] }),
      ]);
    },
  });

  if (!config) return null;

  const strategy = config.features.allocation;
  const openRequests = (requestsQuery.data?.data ?? []).filter(
    (request) =>
      (request.status === 'NEW' || request.status === 'PARTIALLY_FULFILLED') &&
      request.lines.some((line) => line.fulfilledQuantity < line.quantity),
  );

  const handleFefo = async (request: BloodRequestRecord, line: RequestLineRecord) => {
    const key = `${request.id}-${line.id}`;
    setActionError(null);
    setAllocatingKey(key);
    try {
      await allocationMutation.mutateAsync({
        requestId: request.id,
        payload: { requestLineId: line.id },
      });
    } catch (error) {
      setActionError(errorMessage(error));
    } finally {
      setAllocatingKey(null);
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">Alokasi Komponen</h1>
        <p className="text-sm text-slate-600">
          Strategi produk:{' '}
          <span className="font-medium text-slate-900">
            {strategy === 'FEFO' ? 'FEFO (First Expired First Out)' : 'Manual'}
          </span>
        </p>
      </div>

      {actionError ? (
        <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
          {actionError}
        </p>
      ) : null}

      {requestsQuery.isLoading ? (
        <p className="text-sm text-slate-600">Memuat permintaan terbuka...</p>
      ) : requestsQuery.isError ? (
        <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          <p>{errorMessage(requestsQuery.error)}</p>
          <Button variant="secondary" className="mt-2" onClick={() => void requestsQuery.refetch()}>
            Coba lagi
          </Button>
        </div>
      ) : openRequests.length === 0 ? (
        <p className="rounded-lg border border-slate-200 bg-white p-6 text-center text-sm text-slate-500">
          Tidak ada permintaan terbuka yang perlu dialokasikan.
        </p>
      ) : (
        <div className="space-y-3">
          {openRequests.map((request) => (
            <article key={request.id} className="rounded-lg border border-slate-200 bg-white p-4">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-semibold text-slate-900">{request.code}</h2>
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                  {REQUEST_STATUS_LABELS[request.status]}
                </span>
                <span className="text-sm text-slate-600">{request.hospital.name}</span>
              </div>
              <div className="mt-3 space-y-2">
                {request.lines
                  .filter((line) => line.fulfilledQuantity < line.quantity)
                  .map((line) => {
                    const remaining = line.quantity - line.fulfilledQuantity;
                    const key = `${request.id}-${line.id}`;
                    return (
                      <div
                        key={line.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-md bg-slate-50 px-3 py-2"
                      >
                        <div className="min-w-0 text-sm">
                          <p className="font-medium text-slate-800">
                            {line.componentType} - {line.bloodGroup}{' '}
                            {line.rhesus === 'POSITIVE' ? 'Positif' : 'Negatif'}
                          </p>
                          <p className="text-xs text-slate-500">
                            Terpenuhi {line.fulfilledQuantity} dari {line.quantity} (sisa {remaining})
                          </p>
                        </div>
                        {strategy === 'FEFO' ? (
                          <Button
                            disabled={allocatingKey === key}
                            onClick={() => void handleFefo(request, line)}
                          >
                            {allocatingKey === key ? 'Mengalokasikan...' : 'Alokasikan FEFO'}
                          </Button>
                        ) : (
                          <Button onClick={() => setManualTarget({ request, line })}>
                            Pilih Komponen
                          </Button>
                        )}
                      </div>
                    );
                  })}
              </div>
            </article>
          ))}
        </div>
      )}

      <Modal
        open={manualTarget !== null}
        title="Pilih Komponen untuk Dialokasikan"
        onClose={() => setManualTarget(null)}
      >
        {manualTarget ? (
          <ManualAllocationForm
            key={`${manualTarget.request.id}-${manualTarget.line.id}`}
            target={manualTarget}
            isSubmitting={allocationMutation.isPending}
            onCancel={() => setManualTarget(null)}
            onSubmit={async (componentIds) => {
              await allocationMutation.mutateAsync({
                requestId: manualTarget.request.id,
                payload: { requestLineId: manualTarget.line.id, componentIds },
              });
              setManualTarget(null);
            }}
          />
        ) : null}
      </Modal>
    </div>
  );
}
