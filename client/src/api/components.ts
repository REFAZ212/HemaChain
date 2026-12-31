import { apiFetch } from './client.js';
import type {
  BloodComponentRecord,
  ComponentListResult,
  ComponentStatus,
  ComponentType,
  BloodGroup,
  CreateComponentPayload,
  DiscardReason,
  Rhesus,
} from './types.js';

export interface ComponentFilters {
  type?: ComponentType | '';
  bloodGroup?: BloodGroup | '';
  rhesus?: Rhesus | '';
  status?: ComponentStatus | '';
}

export async function fetchComponents(
  filters: ComponentFilters,
  page = 1,
  pageSize = 20,
): Promise<ComponentListResult> {
  const query = new URLSearchParams({
    page: String(page),
    pageSize: String(pageSize),
  });
  for (const key of ['type', 'bloodGroup', 'rhesus', 'status'] as const) {
    const value = filters[key];
    if (value) query.set(key, value);
  }
  return apiFetch<ComponentListResult>(`/components?${query.toString()}`);
}

export async function fetchComponent(id: number): Promise<BloodComponentRecord> {
  const response = await apiFetch<{ data: BloodComponentRecord }>(`/components/${id}`);
  return response.data;
}

export async function createComponent(
  payload: CreateComponentPayload,
): Promise<BloodComponentRecord> {
  const response = await apiFetch<{ data: BloodComponentRecord }>('/components', {
    method: 'POST',
    body: payload,
  });
  return response.data;
}

export async function updateComponentStatus(
  id: number,
  payload: { status: ComponentStatus; reason?: string },
): Promise<BloodComponentRecord> {
  const response = await apiFetch<{ data: BloodComponentRecord }>(`/components/${id}/status`, {
    method: 'POST',
    body: payload,
  });
  return response.data;
}

export async function discardComponent(
  id: number,
  payload: { reason: DiscardReason; note?: string },
): Promise<BloodComponentRecord> {
  const response = await apiFetch<{ data: BloodComponentRecord }>(`/components/${id}/discard`, {
    method: 'POST',
    body: payload,
  });
  return response.data;
}
