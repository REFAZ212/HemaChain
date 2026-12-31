import { apiFetch } from './client.js';
import type {
  CreateEquipmentPayload,
  CreateTemperatureLogPayload,
  EquipmentListResult,
  EquipmentRecord,
  TemperatureLogListResult,
  TemperatureLogRecord,
  UpdateEquipmentPayload,
} from './types.js';

export async function fetchEquipment(): Promise<EquipmentListResult> {
  return apiFetch<EquipmentListResult>('/equipment');
}

export async function createEquipment(payload: CreateEquipmentPayload): Promise<EquipmentRecord> {
  const response = await apiFetch<{ data: EquipmentRecord }>('/equipment', {
    method: 'POST',
    body: payload,
  });
  return response.data;
}

export async function updateEquipment(
  id: number,
  payload: UpdateEquipmentPayload,
): Promise<EquipmentRecord> {
  const response = await apiFetch<{ data: EquipmentRecord }>(`/equipment/${id}`, {
    method: 'PATCH',
    body: payload,
  });
  return response.data;
}

export async function fetchTemperatureLogs(
  equipmentId: number,
  page = 1,
  pageSize = 10,
): Promise<TemperatureLogListResult> {
  const query = new URLSearchParams({ page: String(page), pageSize: String(pageSize) });
  return apiFetch<TemperatureLogListResult>(
    `/equipment/${equipmentId}/temperature-logs?${query.toString()}`,
  );
}

export async function createTemperatureLog(
  equipmentId: number,
  payload: CreateTemperatureLogPayload,
): Promise<TemperatureLogRecord> {
  const response = await apiFetch<{ data: TemperatureLogRecord }>(
    `/equipment/${equipmentId}/temperature-logs`,
    { method: 'POST', body: payload },
  );
  return response.data;
}

export async function placeComponentToEquipment(
  componentId: number,
  equipmentId: number,
): Promise<void> {
  await apiFetch(`/components/${componentId}/equipment`, {
    method: 'POST',
    body: { equipmentId },
  });
}

export async function removeComponentFromEquipment(componentId: number): Promise<void> {
  await apiFetch(`/components/${componentId}/equipment`, { method: 'DELETE' });
}
