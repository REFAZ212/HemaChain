import { apiFetch } from './client.js';
import type {
  CreateDonationPayload,
  CreateDonorPayload,
  DonationListResult,
  DonationRecord,
  DonorListResult,
  DonorRecord,
  UpdateDonorPayload,
} from './types.js';

export async function fetchDonors(
  filters: { search?: string; isActive?: boolean } = {},
  page = 1,
  pageSize = 20,
): Promise<DonorListResult> {
  const query = new URLSearchParams({ page: String(page), pageSize: String(pageSize) });
  if (filters.search) query.set('search', filters.search);
  if (filters.isActive !== undefined) query.set('isActive', String(filters.isActive));
  return apiFetch<DonorListResult>(`/donors?${query.toString()}`);
}

export async function fetchDonor(id: number): Promise<DonorRecord> {
  const response = await apiFetch<{ data: DonorRecord }>(`/donors/${id}`);
  return response.data;
}

export async function createDonor(payload: CreateDonorPayload): Promise<DonorRecord> {
  const response = await apiFetch<{ data: DonorRecord }>('/donors', {
    method: 'POST',
    body: payload,
  });
  return response.data;
}

export async function updateDonor(id: number, payload: UpdateDonorPayload): Promise<DonorRecord> {
  const response = await apiFetch<{ data: DonorRecord }>(`/donors/${id}`, {
    method: 'PATCH',
    body: payload,
  });
  return response.data;
}

export async function deactivateDonor(id: number): Promise<DonorRecord> {
  const response = await apiFetch<{ data: DonorRecord }>(`/donors/${id}`, {
    method: 'DELETE',
  });
  return response.data;
}

export async function fetchDonations(
  filters: { donorId?: number } = {},
  page = 1,
  pageSize = 20,
): Promise<DonationListResult> {
  const query = new URLSearchParams({ page: String(page), pageSize: String(pageSize) });
  if (filters.donorId) query.set('donorId', String(filters.donorId));
  return apiFetch<DonationListResult>(`/donations?${query.toString()}`);
}

export async function fetchDonation(id: number): Promise<DonationRecord> {
  const response = await apiFetch<{ data: DonationRecord }>(`/donations/${id}`);
  return response.data;
}

export async function createDonation(payload: CreateDonationPayload): Promise<DonationRecord> {
  const response = await apiFetch<{ data: DonationRecord }>('/donations', {
    method: 'POST',
    body: payload,
  });
  return response.data;
}
