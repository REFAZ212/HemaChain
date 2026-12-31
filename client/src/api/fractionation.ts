import { apiFetch } from './client.js';
import type { FractionateBagPayload, FractionateBagResult } from './types.js';

export async function fractionateBag(
  bagId: number,
  payload: FractionateBagPayload = {},
): Promise<FractionateBagResult> {
  const response = await apiFetch<{ data: FractionateBagResult }>(
    `/bags/${bagId}/fractionate`,
    { method: 'POST', body: payload },
  );
  return response.data;
}
