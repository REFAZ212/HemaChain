import { describe, expect, it } from 'vitest';
import { ConfigValidationError, loadProductConfig, parseProductConfig } from './product-config.loader.js';
import type { ProductConfig } from './product-config.schema.js';

function baseConfig(): ProductConfig {
  return structuredClone(loadProductConfig('configs/products/p3-utd-lengkap.json'));
}

function expectConfigError(config: ProductConfig, expectedId: string): void {
  try {
    parseProductConfig(config);
    throw new Error('Konfigurasi seharusnya ditolak');
  } catch (error) {
    expect(error).toBeInstanceOf(ConfigValidationError);
    if (error instanceof ConfigValidationError) {
      expect(error.message).toContain(expectedId);
    }
  }
}

describe('FR-CFG-01 skema dan model fitur konfigurasi produk', () => {
  it('menerima tiga konfigurasi produk yang valid', () => {
    const p1 = loadProductConfig('configs/products/p1-bdrs-dasar.json');
    const p2 = loadProductConfig('configs/products/p2-utd-menengah.json');
    const p3 = loadProductConfig('configs/products/p3-utd-lengkap.json');

    expect(p1.product).toBe('HemaChain BDRS Dasar');
    expect(p2.features.componentTypes).toEqual(['PRBC', 'FFP']);
    expect(p3.features.componentTypes).toEqual(['PRBC', 'TC', 'FFP']);
  });

  it('menerapkan nilai bawaan rules ketika rules tidak diberikan', () => {
    const config = baseConfig();
    const withoutRules = {
      product: config.product,
      facilityType: config.facilityType,
      features: config.features,
    };
    const parsed = parseProductConfig(withoutRules);
    expect(parsed.rules).toEqual({ expiryWarningDays: 7, minDonationIntervalDays: 60 });
  });

  it('menolak field wajib yang hilang dan kunci asing', () => {
    const missing = baseConfig() as unknown as Record<string, unknown>;
    delete missing.product;
    expect(() => parseProductConfig(missing)).toThrow(ConfigValidationError);

    const unknown = { ...baseConfig(), unknownField: true };
    expect(() => parseProductConfig(unknown)).toThrow(ConfigValidationError);
  });

  it('menolak OR kosong, duplikat, dan XOR tidak valid', () => {
    const empty = baseConfig();
    empty.features.componentTypes = [];
    expect(() => parseProductConfig(empty)).toThrow(ConfigValidationError);

    const duplicate = baseConfig();
    duplicate.features.componentTypes = ['PRBC', 'PRBC'];
    expect(() => parseProductConfig(duplicate)).toThrow(ConfigValidationError);

    const invalidAllocation = baseConfig();
    invalidAllocation.features.allocation = 'MANUAL' as never;
    expect(() => parseProductConfig({ ...invalidAllocation, features: { ...invalidAllocation.features, allocation: 'LAIN' } })).toThrow(
      ConfigValidationError,
    );
  });

  it('menegakkan C1: Pengujian Lab membutuhkan Manajemen Donor', () => {
    const config = baseConfig();
    config.features.donorManagement = false;
    expectConfigError(config, 'C1');
  });

  it('menegakkan C2: Fraksionasi membutuhkan Pengujian Lab', () => {
    const config = baseConfig();
    config.features.labTesting = false;
    expectConfigError(config, 'C2');
  });

  it('menegakkan C3: Peringatan Excursion membutuhkan Pemantauan Suhu', () => {
    const config = baseConfig();
    config.features.temperatureMonitoring = false;
    config.features.delivery = false;
    config.features.componentTypes = ['PRBC'];
    expectConfigError(config, 'C3');
  });

  it('menegakkan C4: Pengiriman membutuhkan Pemantauan Suhu', () => {
    const config = baseConfig();
    config.features.temperatureMonitoring = false;
    config.features.excursionAlert = false;
    config.features.componentTypes = ['PRBC'];
    expectConfigError(config, 'C4');
  });

  it('menegakkan C5: TC membutuhkan Pemantauan Suhu', () => {
    const config = baseConfig();
    config.features.temperatureMonitoring = false;
    config.features.excursionAlert = false;
    config.features.delivery = false;
    config.features.componentTypes = ['TC'];
    expectConfigError(config, 'C5');
  });

  it('menolak file konfigurasi yang tidak ditemukan', () => {
    expect(() => loadProductConfig('configs/products/tidak-ada.json')).toThrow(
      ConfigValidationError,
    );
  });
});
