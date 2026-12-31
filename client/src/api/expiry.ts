import { apiFetch } from './client.js';
import type { ExpiringComponentsResult } from './types.js';

export async function fetchExpiringComponents(): Promise<ExpiringComponentsResult> {
  return apiFetch<ExpiringComponentsResult>('/components/expiring');
}
