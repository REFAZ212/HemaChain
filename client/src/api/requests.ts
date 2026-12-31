import { apiFetch } from './client.js';
import type {
  BloodRequestRecord,
  CreateHospitalPayload,
  CreateRequestPayload,
  Hospital,
  RequestListResult,
  RequestStatus,
} from './types.js';

export async function fetchHospitals(): Promise<Hospital[]> {
  const response = await apiFetch<{ data: Hospital[] }>('/hospitals');
  return response.data;
}

export async function createHospital(payload: CreateHospitalPayload): Promise<Hospital> {
  const response = await apiFetch<{ data: Hospital }>('/hospitals', {
    method: 'POST',
    body: payload,
  });
  return response.data;
}

export async function fetchRequests(
  status: RequestStatus | '' = '',
  page = 1,
  pageSize = 20,
): Promise<RequestListResult> {
  const query = new URLSearchParams({
    page: String(page),
    pageSize: String(pageSize),
  });
  if (status) query.set('status', status);
  return apiFetch<RequestListResult>(`/requests?${query.toString()}`);
}

export async function fetchRequest(id: number): Promise<BloodRequestRecord> {
  const response = await apiFetch<{ data: BloodRequestRecord }>(`/requests/${id}`);
  return response.data;
}

export async function createRequest(payload: CreateRequestPayload): Promise<BloodRequestRecord> {
  const response = await apiFetch<{ data: BloodRequestRecord }>('/requests', {
    method: 'POST',
    body: payload,
  });
  return response.data;
}

export async function allocateRequest(
  id: number,
  payload: { requestLineId: number; componentIds?: number[] },
): Promise<BloodRequestRecord> {
  const response = await apiFetch<{ data: BloodRequestRecord }>(`/requests/${id}/allocate`, {
    method: 'POST',
    body: payload,
  });
  return response.data;
}

export async function cancelRequest(id: number): Promise<BloodRequestRecord> {
  const response = await apiFetch<{ data: BloodRequestRecord }>(`/requests/${id}/cancel`, {
    method: 'POST',
  });
  return response.data;
}
