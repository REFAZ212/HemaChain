import type { PublicUser } from '../api/types.js';

const SESSION_KEY = 'hemachain.session';

export interface StoredSession {
  token: string;
  user: PublicUser;
}

export function getStoredSession(): StoredSession | null {
  try {
    const raw = window.localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredSession>;
    if (typeof parsed.token !== 'string' || !parsed.user) return null;
    return { token: parsed.token, user: parsed.user };
  } catch {
    return null;
  }
}

export function setStoredSession(session: StoredSession): void {
  window.localStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

export function clearStoredSession(): void {
  window.localStorage.removeItem(SESSION_KEY);
}

export function getStoredToken(): string | null {
  return getStoredSession()?.token ?? null;
}
