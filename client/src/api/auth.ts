import { apiFetch } from './client.js';
import type { LoginResult } from './types.js';

export async function loginRequest(email: string, password: string): Promise<LoginResult> {
  const response = await apiFetch<{ data: LoginResult }>('/auth/login', {
    method: 'POST',
    body: { email, password },
  });
  return response.data;
}
