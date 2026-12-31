import { apiFetch } from './client.js';
import type {
  CreateShipmentPayload,
  ReceiveShipmentPayload,
  ShipmentListResult,
  ShipmentRecord,
  ShipmentStatus,
} from './types.js';

export async function fetchShipments(
  status: ShipmentStatus | '' = '',
  page = 1,
  pageSize = 20,
): Promise<ShipmentListResult> {
  const query = new URLSearchParams({ page: String(page), pageSize: String(pageSize) });
  if (status) query.set('status', status);
  return apiFetch<ShipmentListResult>(`/shipments?${query.toString()}`);
}

export async function createShipment(payload: CreateShipmentPayload): Promise<ShipmentRecord> {
  const response = await apiFetch<{ data: ShipmentRecord }>('/shipments', {
    method: 'POST',
    body: payload,
  });
  return response.data;
}

export async function receiveShipment(
  id: number,
  payload: ReceiveShipmentPayload,
): Promise<ShipmentRecord> {
  const response = await apiFetch<{ data: ShipmentRecord }>(`/shipments/${id}/receive`, {
    method: 'POST',
    body: payload,
  });
  return response.data;
}
