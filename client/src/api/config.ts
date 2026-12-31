import { apiFetch } from './client.js';
import type { RuntimeConfig } from './types.js';

export async function fetchConfig(): Promise<RuntimeConfig> {
  const response = await apiFetch<{ data: RuntimeConfig }>('/config');
  return response.data;
}
