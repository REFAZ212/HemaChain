import type { ComponentStatus } from '@prisma/client';

export const DAY_MS = 24 * 60 * 60 * 1000;

export function getExpiryThreshold(now: Date, warningDays: number): Date {
  return new Date(now.getTime() + warningDays * DAY_MS);
}

export function isExpired(expiresAt: Date, now: Date): boolean {
  return expiresAt.getTime() <= now.getTime();
}

export function effectiveComponentStatus(
  status: ComponentStatus,
  expiresAt: Date,
  now: Date,
): ComponentStatus {
  if (status === 'DISCARDED' || status === 'DISTRIBUTED' || status === 'EXPIRED') {
    return status;
  }
  return isExpired(expiresAt, now) ? 'EXPIRED' : status;
}

export function daysUntilExpiry(expiresAt: Date, now: Date): number {
  return Math.ceil((expiresAt.getTime() - now.getTime()) / DAY_MS);
}
