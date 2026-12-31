import { describe, expect, it } from 'vitest';
import { isCompatibleComponent, selectFefoComponents } from './compatibility.js';

const need = { componentType: 'PRBC', bloodGroup: 'O', rhesus: 'NEGATIVE' } as const;
const now = new Date('2027-01-01T00:00:00.000Z');

describe('FR-REQ-02 kecocokan komponen permintaan', () => {
  it('cocok hanya jika jenis, golongan, dan rhesus sama', () => {
    expect(isCompatibleComponent(need, need)).toBe(true);
    expect(isCompatibleComponent({ ...need, componentType: 'FFP' }, need)).toBe(false);
    expect(isCompatibleComponent({ ...need, bloodGroup: 'A' }, need)).toBe(false);
    expect(isCompatibleComponent({ ...need, rhesus: 'POSITIVE' }, need)).toBe(false);
  });
});

describe('FR-ALC-02 pemilihan FEFO', () => {
  it('mengurutkan kedaluwarsa paling awal dan mengambil sejumlah kebutuhan', () => {
    const candidates = [
      { id: 1, ...need, expiresAt: new Date('2027-03-01T00:00:00.000Z') },
      { id: 2, ...need, expiresAt: new Date('2027-02-01T00:00:00.000Z') },
      { id: 3, ...need, expiresAt: new Date('2027-04-01T00:00:00.000Z') },
    ];
    expect(selectFefoComponents(candidates, need, 2, now).map((item) => item.id)).toEqual([2, 1]);
  });

  it('mengabaikan komponen kedaluwarsa, tidak cocok, dan kuantitas nol', () => {
    const candidates = [
      { id: 1, ...need, expiresAt: new Date('2026-12-31T23:59:59.000Z') },
      { id: 2, ...need, bloodGroup: 'A' as const, expiresAt: new Date('2027-02-01T00:00:00.000Z') },
      { id: 3, ...need, expiresAt: new Date('2027-02-01T00:00:00.000Z') },
    ];
    expect(selectFefoComponents(candidates, need, 5, now).map((item) => item.id)).toEqual([3]);
    expect(selectFefoComponents(candidates, need, 0, now)).toEqual([]);
  });

  it('memecah seri dengan id terkecil', () => {
    const sameExpiry = new Date('2027-02-01T00:00:00.000Z');
    const candidates = [
      { id: 9, ...need, expiresAt: sameExpiry },
      { id: 4, ...need, expiresAt: sameExpiry },
    ];
    expect(selectFefoComponents(candidates, need, 1, now).map((item) => item.id)).toEqual([4]);
  });
});
