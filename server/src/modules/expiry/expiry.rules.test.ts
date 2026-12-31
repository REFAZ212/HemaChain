import { describe, expect, it } from 'vitest';
import {
  DAY_MS,
  daysUntilExpiry,
  effectiveComponentStatus,
  getExpiryThreshold,
  isExpired,
} from './expiry.rules.js';

const now = new Date('2027-01-01T00:00:00.000Z');

describe('FR-EXP-01 batas peringatan kedaluwarsa', () => {
  it('menghitung ambang N hari dari waktu sekarang', () => {
    expect(getExpiryThreshold(now, 7).getTime()).toBe(now.getTime() + 7 * DAY_MS);
    expect(daysUntilExpiry(new Date(now.getTime() + 3 * DAY_MS), now)).toBe(3);
    expect(daysUntilExpiry(new Date(now.getTime() - DAY_MS), now)).toBe(-1);
  });
});

describe('FR-EXP-02 status efektif KEDALUWARSA saat dibaca', () => {
  it('mengubah status aktif menjadi EXPIRED setelah melewati expiresAt', () => {
    expect(effectiveComponentStatus('AVAILABLE', new Date(now.getTime() - 1), now)).toBe(
      'EXPIRED',
    );
    expect(effectiveComponentStatus('QUARANTINED', new Date(now.getTime() - 1), now)).toBe(
      'EXPIRED',
    );
    expect(effectiveComponentStatus('AVAILABLE', new Date(now.getTime() + 1), now)).toBe(
      'AVAILABLE',
    );
  });

  it('mempertahankan status terminal dan mengenali batas tepat waktu kedaluwarsa', () => {
    expect(effectiveComponentStatus('DISCARDED', new Date(now.getTime() - 1), now)).toBe(
      'DISCARDED',
    );
    expect(effectiveComponentStatus('DISTRIBUTED', new Date(now.getTime() - 1), now)).toBe(
      'DISTRIBUTED',
    );
    expect(effectiveComponentStatus('EXPIRED', new Date(now.getTime() + 1), now)).toBe('EXPIRED');
    expect(isExpired(now, now)).toBe(true);
    expect(isExpired(new Date(now.getTime() + 1), now)).toBe(false);
  });
});
