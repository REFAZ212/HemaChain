import { describe, expect, it } from 'vitest';
import {
  DEFAULT_COMPONENT_SHELF_LIFE_DAYS,
  calculateExpiresAt,
  getDefaultVolume,
  getShelfLifeDays,
} from './shelf-life.constants.js';

describe('FR-FRK-01 masa simpan dan volume bawaan fraksionasi', () => {
  it('menyimpan masa simpan per jenis komponen', () => {
    expect(DEFAULT_COMPONENT_SHELF_LIFE_DAYS).toEqual({ PRBC: 35, TC: 5, FFP: 365 });
    expect(getShelfLifeDays('PRBC')).toBe(35);
    expect(getShelfLifeDays('TC')).toBe(5);
    expect(getShelfLifeDays('FFP')).toBe(365);
  });

  it('menghitung kedaluwarsa dari tanggal produksi', () => {
    const production = new Date('2027-01-01T00:00:00.000Z');
    expect(calculateExpiresAt(production, 'PRBC').toISOString()).toBe('2027-02-05T00:00:00.000Z');
    expect(calculateExpiresAt(production, 'TC').toISOString()).toBe('2027-01-06T00:00:00.000Z');
    expect(calculateExpiresAt(production, 'FFP').toISOString()).toBe('2028-01-01T00:00:00.000Z');
  });

  it('memiliki volume bawaan positif untuk setiap jenis', () => {
    expect(getDefaultVolume('PRBC')).toBeGreaterThan(0);
    expect(getDefaultVolume('TC')).toBeGreaterThan(0);
    expect(getDefaultVolume('FFP')).toBeGreaterThan(0);
  });
});
