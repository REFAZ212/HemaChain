import { describe, expect, it } from 'vitest';
import type { RuntimeConfig } from '../api/types.js';
import { buildNavigation, isFeatureActive } from './feature-gating.js';

function config(overrides: Partial<RuntimeConfig['features']> = {}): RuntimeConfig {
  return {
    product: 'Uji',
    facilityType: 'BDRS',
    allowedRoles: ['ADMIN', 'STOCK_OFFICER'],
    rules: { expiryWarningDays: 7, minDonationIntervalDays: 60 },
    features: {
      componentTypes: ['PRBC'],
      allocation: 'MANUAL',
      donorManagement: false,
      labTesting: false,
      fractionation: false,
      temperatureMonitoring: false,
      excursionAlert: false,
      delivery: false,
      expiryAlert: false,
      csvExport: false,
      ...overrides,
    },
  };
}

describe('FR-CFG-02 gating fitur di antarmuka', () => {
  it('tidak menganggap fitur nonaktif dapat diakses', () => {
    expect(isFeatureActive(config(), 'donorManagement')).toBe(false);
    expect(isFeatureActive(config({ donorManagement: true }), 'donorManagement')).toBe(true);
  });

  it('hanya menampilkan menu fitur yang aktif', () => {
    const p1Nav = buildNavigation(config(), ['ADMIN']);
    expect(p1Nav.map((item) => item.to)).toEqual([
      '/',
      '/stok',
      '/permintaan',
      '/alokasi',
      '/laporan',
      '/users',
    ]);

    const p2Nav = buildNavigation(
      config({ donorManagement: true, labTesting: true, temperatureMonitoring: true }),
      ['ADMIN'],
    );
    expect(p2Nav.map((item) => item.to)).toEqual([
      '/',
      '/stok',
      '/permintaan',
      '/alokasi',
      '/laporan',
      '/users',
      '/fitur/donorManagement',
      '/fitur/labTesting',
      '/fitur/temperatureMonitoring',
    ]);
  });

  it('menyembunyikan menu pengguna untuk peran non-admin', () => {
    const nav = buildNavigation(config({ donorManagement: true }), ['DONOR_OFFICER']);
    expect(nav.some((item) => item.to === '/users')).toBe(false);
    expect(nav.some((item) => item.to === '/fitur/donorManagement')).toBe(true);
    expect(nav.some((item) => item.to === '/stok')).toBe(false);
  });

  it('menampilkan menu inti sesuai peran', () => {
    const staffNav = buildNavigation(config(), ['HOSPITAL_STAFF']);
    expect(staffNav.map((item) => item.to)).toEqual(['/', '/permintaan']);

    const stockNav = buildNavigation(config(), ['STOCK_OFFICER']);
    expect(stockNav.map((item) => item.to)).toEqual([
      '/',
      '/stok',
      '/permintaan',
      '/alokasi',
      '/laporan',
    ]);
  });

  it('membatasi menu rantai dingin dan pengiriman sesuai peran', () => {
    const active = config({
      temperatureMonitoring: true,
      excursionAlert: true,
      expiryAlert: true,
      delivery: true,
    });

    const adminNav = buildNavigation(active, ['ADMIN']);
    expect(adminNav.map((item) => item.to)).toEqual(
      expect.arrayContaining([
        '/fitur/temperatureMonitoring',
        '/fitur/excursionAlert',
        '/fitur/expiryAlert',
        '/fitur/delivery',
      ]),
    );

    const stockNav = buildNavigation(active, ['STOCK_OFFICER']);
    expect(stockNav.map((item) => item.to)).toEqual(
      expect.arrayContaining([
        '/fitur/temperatureMonitoring',
        '/fitur/excursionAlert',
        '/fitur/expiryAlert',
        '/fitur/delivery',
      ]),
    );

    const staffNav = buildNavigation(active, ['HOSPITAL_STAFF']);
    expect(staffNav.map((item) => item.to)).toContain('/fitur/delivery');
    expect(staffNav.map((item) => item.to)).not.toContain('/fitur/temperatureMonitoring');
    expect(staffNav.map((item) => item.to)).not.toContain('/fitur/excursionAlert');
    expect(staffNav.map((item) => item.to)).not.toContain('/fitur/expiryAlert');

    const donorNav = buildNavigation(active, ['DONOR_OFFICER']);
    expect(donorNav.map((item) => item.to)).toEqual(['/']);
  });

  it('menyembunyikan menu fitur rantai dingin saat fitur nonaktif', () => {
    const nav = buildNavigation(
      config({ temperatureMonitoring: true, delivery: true }),
      ['ADMIN'],
    );
    expect(nav.map((item) => item.to)).toContain('/fitur/temperatureMonitoring');
    expect(nav.map((item) => item.to)).toContain('/fitur/delivery');
    expect(nav.map((item) => item.to)).not.toContain('/fitur/excursionAlert');
    expect(nav.map((item) => item.to)).not.toContain('/fitur/expiryAlert');
  });

  it('membatasi menu donor, lab, fraksionasi, dan ekspor CSV sesuai peran', () => {
    const utd = config({
      donorManagement: true,
      labTesting: true,
      fractionation: true,
      csvExport: true,
    });

    expect(buildNavigation(utd, ['ADMIN']).map((item) => item.to)).toEqual(
      expect.arrayContaining([
        '/fitur/donorManagement',
        '/fitur/labTesting',
        '/fitur/fractionation',
        '/fitur/csvExport',
      ]),
    );
    expect(buildNavigation(utd, ['DONOR_OFFICER']).map((item) => item.to)).toEqual([
      '/',
      '/fitur/donorManagement',
    ]);
    expect(buildNavigation(utd, ['LAB_OFFICER']).map((item) => item.to)).toEqual([
      '/',
      '/fitur/labTesting',
      '/fitur/fractionation',
    ]);

    const stockNav = buildNavigation(utd, ['STOCK_OFFICER']).map((item) => item.to);
    expect(stockNav).toContain('/fitur/csvExport');
    expect(stockNav).not.toContain('/fitur/donorManagement');
    expect(stockNav).not.toContain('/fitur/labTesting');
    expect(stockNav).not.toContain('/fitur/fractionation');

    const staffNav = buildNavigation(utd, ['HOSPITAL_STAFF']).map((item) => item.to);
    expect(staffNav).toEqual(['/', '/permintaan']);
  });

  it('menyembunyikan menu donor, lab, fraksionasi, dan CSV saat fitur nonaktif', () => {
    const nav = buildNavigation(
      config({ donorManagement: true, labTesting: true, fractionation: false, csvExport: false }),
      ['ADMIN'],
    );
    expect(nav.map((item) => item.to)).toContain('/fitur/donorManagement');
    expect(nav.map((item) => item.to)).toContain('/fitur/labTesting');
    expect(nav.map((item) => item.to)).not.toContain('/fitur/fractionation');
    expect(nav.map((item) => item.to)).not.toContain('/fitur/csvExport');
  });
});
