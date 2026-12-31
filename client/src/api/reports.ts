import { getStoredToken } from '../auth/token-storage.js';
import { ApiError, apiFetch } from './client.js';
import type { StockReportResult } from './types.js';

export async function fetchStockReport(): Promise<StockReportResult> {
  return apiFetch<StockReportResult>('/reports/stock');
}

export async function downloadExportCsv(
  startDate?: string,
  endDate?: string,
): Promise<{ blob: Blob; filename: string }> {
  const query = new URLSearchParams();
  if (startDate) query.set('startDate', startDate);
  if (endDate) query.set('endDate', endDate);
  const headers = new Headers();
  const token = getStoredToken();
  if (token) headers.set('Authorization', `Bearer ${token}`);

  let response: Response;
  try {
    response = await fetch(`/api/reports/export.csv?${query.toString()}`, { headers });
  } catch {
    throw new ApiError(0, 'NETWORK_ERROR', 'Tidak dapat terhubung ke server');
  }
  if (!response.ok) {
    const payload = (await response.json().catch(() => null)) as
      | { error?: string; message?: string }
      | null;
    throw new ApiError(
      response.status,
      payload?.error ?? 'REQUEST_FAILED',
      payload?.message ?? 'Ekspor CSV gagal diproses',
    );
  }
  const disposition = response.headers.get('content-disposition') ?? '';
  const match = /filename="?([^";]+)"?/i.exec(disposition);
  return {
    blob: await response.blob(),
    filename: match?.[1] ?? 'hemachain-export.csv',
  };
}
