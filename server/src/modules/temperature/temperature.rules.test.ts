import { describe, expect, it } from 'vitest';
import {
  DEFAULT_COMPONENT_TEMPERATURE_RANGES,
  getComponentTemperatureRange,
  isEquipmentRangeCompatible,
  isTemperatureExcursion,
} from './temperature.constants.js';

describe('FR-TMP-02 penandaan penyimpangan suhu', () => {
  it('menandai suhu di luar batas inklusif peralatan sebagai penyimpangan', () => {
    const range = { min: 2, max: 6 };
    expect(isTemperatureExcursion(2, range)).toBe(false);
    expect(isTemperatureExcursion(6, range)).toBe(false);
    expect(isTemperatureExcursion(1.9, range)).toBe(true);
    expect(isTemperatureExcursion(6.1, range)).toBe(true);
  });
});

describe('FR-TMP-03 kecocokan rentang suhu peralatan dengan jenis komponen', () => {
  it('memakai nilai bawaan terpusat PRBC, TC, dan FFP', () => {
    expect(DEFAULT_COMPONENT_TEMPERATURE_RANGES.PRBC).toEqual({ min: 2, max: 6 });
    expect(DEFAULT_COMPONENT_TEMPERATURE_RANGES.TC).toEqual({ min: 20, max: 24 });
    expect(DEFAULT_COMPONENT_TEMPERATURE_RANGES.FFP).toEqual({ min: -25, max: -18 });
    expect(getComponentTemperatureRange('PRBC')).not.toBe(
      DEFAULT_COMPONENT_TEMPERATURE_RANGES.PRBC,
    );
  });

  it('menerima peralatan yang mencakup seluruh rentang jenis komponen', () => {
    expect(isEquipmentRangeCompatible({ min: 1, max: 6 }, 'PRBC')).toBe(true);
    expect(isEquipmentRangeCompatible({ min: 20, max: 24 }, 'TC')).toBe(true);
    expect(isEquipmentRangeCompatible({ min: -25, max: -18 }, 'FFP')).toBe(true);
  });

  it('menolak peralatan yang rentangnya tidak mencakup kebutuhan jenis komponen', () => {
    expect(isEquipmentRangeCompatible({ min: 2, max: 6 }, 'TC')).toBe(false);
    expect(isEquipmentRangeCompatible({ min: 0, max: 5 }, 'PRBC')).toBe(false);
    expect(isEquipmentRangeCompatible({ min: -20, max: -15 }, 'FFP')).toBe(false);
  });
});
