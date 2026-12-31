import { apiFetch } from './client.js';
import type {
  CreateUserPayload,
  PublicUser,
  UpdateUserPayload,
  UsersPageResult,
} from './types.js';

export async function fetchUsers(page: number, pageSize = 20): Promise<UsersPageResult> {
  const query = new URLSearchParams({ page: String(page), pageSize: String(pageSize) });
  return apiFetch<UsersPageResult>(`/users?${query.toString()}`);
}

export async function createUserRequest(payload: CreateUserPayload): Promise<PublicUser> {
  const response = await apiFetch<{ data: PublicUser }>('/users', {
    method: 'POST',
    body: payload,
  });
  return response.data;
}

export async function updateUserRequest(
  id: number,
  payload: UpdateUserPayload,
): Promise<PublicUser> {
  const response = await apiFetch<{ data: PublicUser }>(`/users/${id}`, {
    method: 'PATCH',
    body: payload,
  });
  return response.data;
}
