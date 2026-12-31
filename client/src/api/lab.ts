import { apiFetch } from './client.js';
import type {
  BagEligibility,
  BagListResult,
  CreateLabTestPayload,
  WholeBloodBagRecord,
} from './types.js';

export async function fetchBags(
  filters: { eligibility?: BagEligibility } = {},
  page = 1,
  pageSize = 20,
): Promise<BagListResult> {
  const query = new URLSearchParams({ page: String(page), pageSize: String(pageSize) });
  if (filters.eligibility) query.set('eligibility', filters.eligibility);
  return apiFetch<BagListResult>(`/bags?${query.toString()}`);
}

export async function fetchBag(id: number): Promise<WholeBloodBagRecord> {
  const response = await apiFetch<{ data: WholeBloodBagRecord }>(`/bags/${id}`);
  return response.data;
}

export async function createLabTest(
  bagId: number,
  payload: CreateLabTestPayload,
): Promise<WholeBloodBagRecord> {
  const response = await apiFetch<{ data: WholeBloodBagRecord }>(`/bags/${bagId}/tests`, {
    method: 'POST',
    body: payload,
  });
  return response.data;
}
