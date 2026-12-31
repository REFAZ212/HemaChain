import { apiFetch } from './client.js';
import type { ExcursionRecord } from './types.js';

export async function fetchExcursions(): Promise<ExcursionRecord[]> {
  const response = await apiFetch<{ data: ExcursionRecord[] }>('/excursions');
  return response.data;
}
