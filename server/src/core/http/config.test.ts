import type { PrismaClient } from '@prisma/client';
import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import { loadProductConfig } from '../../config/product-config.loader.js';
import { createProductRuntime } from '../../config/product-runtime.js';
import { createApp } from '../app.js';
import { signAuthToken } from '../auth/token.js';

const SECRET = 'test-secret-yang-panjangnya-lebih-dari-32-karakter';

const mockPrisma = {
  user: {
    findUnique: vi.fn().mockResolvedValue({
      id: 1,
      email: 'admin@hemachain.test',
      name: 'Admin Demo',
      userRoles: [{ role: 'ADMIN' }],
      isActive: true,
    }),
  },
} as unknown as PrismaClient;

function makeApp(configPath: string) {
  const runtime = createProductRuntime(loadProductConfig(configPath));
  return createApp({ prisma: mockPrisma, runtime, jwtSecret: SECRET });
}

describe('FR-CFG-03 endpoint konfigurasi produk', () => {
  it('menolak permintaan tanpa token', async () => {
    const response = await request(makeApp('configs/products/p2-utd-menengah.json')).get(
      '/api/config',
    );
    expect(response.status).toBe(401);
    expect(response.body.error).toBe('UNAUTHENTICATED');
  });

  it('mengembalikan fitur aktif dan aturan produk untuk pengguna terautentikasi', async () => {
    const response = await request(makeApp('configs/products/p2-utd-menengah.json'))
      .get('/api/config')
      .set('Authorization', `Bearer ${signAuthToken(1, SECRET)}`);

    expect(response.status).toBe(200);
    expect(response.body.data.product).toBe('HemaChain UTD Menengah');
    expect(response.body.data.facilityType).toBe('UTD');
    expect(response.body.data.features).toMatchObject({
      componentTypes: ['PRBC', 'FFP'],
      allocation: 'FEFO',
      donorManagement: true,
      expiryAlert: true,
      delivery: false,
    });
    expect(response.body.data.rules).toEqual({
      expiryWarningDays: 7,
      minDonationIntervalDays: 60,
    });
    expect(response.body.data.allowedRoles).toContain('DONOR_OFFICER');
  });

  it('mengembalikan fitur yang berbeda untuk P1', async () => {
    const response = await request(makeApp('configs/products/p1-bdrs-dasar.json'))
      .get('/api/config')
      .set('Authorization', `Bearer ${signAuthToken(1, SECRET)}`);

    expect(response.status).toBe(200);
    expect(response.body.data.features).toMatchObject({
      componentTypes: ['PRBC'],
      allocation: 'MANUAL',
      donorManagement: false,
      expiryAlert: false,
    });
    expect(response.body.data.allowedRoles).not.toContain('DONOR_OFFICER');
  });
});
