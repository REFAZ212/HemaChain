import { PrismaClient } from '@prisma/client';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { loadProductConfig } from '../../config/product-config.loader.js';
import { createProductRuntime } from '../../config/product-runtime.js';
import { createApp } from '../../core/app.js';
import { hashPassword } from '../../core/auth/password.js';

const runDbTests = process.env.RUN_DB_TESTS === 'true';
const describeDb = runDbTests ? describe : describe.skip;
const SECRET = 'test-secret-yang-panjangnya-lebih-dari-32-karakter';
const TEST_EMAILS = [
  'admin.uji@uji.test',
  'stok.uji@uji.test',
  'baru.uji@uji.test',
];

describeDb('FR-USR-01 sampai FR-USR-03 autentikasi dan pengguna (basis data)', () => {
  const prisma = new PrismaClient();
  const runtime = createProductRuntime(loadProductConfig('configs/products/p1-bdrs-dasar.json'));
  const app = createApp({ prisma, runtime, jwtSecret: SECRET });

  beforeAll(async () => {
    await prisma.user.deleteMany({ where: { email: { in: TEST_EMAILS } } });
    const passwordHash = await hashPassword('Demo12345!');
    // Create users one by one because createMany does not support nested userRoles
    await prisma.user.create({
      data: {
        email: 'admin.uji@uji.test',
        name: 'Admin Uji',
        passwordHash,
        userRoles: { create: [{ role: 'ADMIN' }] },
        isActive: true,
      },
    });
    await prisma.user.create({
      data: {
        email: 'stok.uji@uji.test',
        name: 'Stok Uji',
        passwordHash,
        userRoles: { create: [{ role: 'STOCK_OFFICER' }] },
        isActive: true,
      },
    });
  });

  afterAll(async () => {
    await prisma.user.deleteMany({ where: { email: { in: TEST_EMAILS } } });
    await prisma.$disconnect();
  });

  async function login(email: string, password = 'Demo12345!'): Promise<string> {
    const response = await request(app).post('/api/auth/login').send({ email, password });
    expect(response.status).toBe(200);
    return response.body.data.token as string;
  }

  it('FR-USR-01 login berhasil dan menolak kredensial salah', async () => {
    const ok = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin.uji@uji.test', password: 'Demo12345!' });
    expect(ok.status).toBe(200);
    expect(ok.body.data.token).toEqual(expect.any(String));
    expect(ok.body.data.user).toMatchObject({
      email: 'admin.uji@uji.test',
      roles: ['ADMIN'],
    });
    expect(ok.body.data.user).not.toHaveProperty('passwordHash');

    const wrong = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin.uji@uji.test', password: 'Salah12345!' });
    expect(wrong.status).toBe(401);
    expect(wrong.body.error).toBe('INVALID_CREDENTIALS');
  });

  it('FR-USR-03 menolak akses tanpa token dan peran yang tidak berhak', async () => {
    const noToken = await request(app).get('/api/users');
    expect(noToken.status).toBe(401);

    const stockToken = await login('stok.uji@uji.test');
    const forbidden = await request(app)
      .get('/api/users')
      .set('Authorization', `Bearer ${stockToken}`);
    expect(forbidden.status).toBe(403);
  });

  it('FR-USR-02 ADMIN membuat, mengubah peran, dan menonaktifkan pengguna', async () => {
    const adminToken = await login('admin.uji@uji.test');
    const auth = { Authorization: `Bearer ${adminToken}` };

    const created = await request(app)
      .post('/api/users')
      .set(auth)
      .send({
        email: 'baru.uji@uji.test',
        name: 'Pengguna Baru',
        password: 'Demo12345!',
        roles: ['STOCK_OFFICER'],
      });
    expect(created.status).toBe(201);
    expect(created.body.data.email).toBe('baru.uji@uji.test');
    expect(created.body.data).not.toHaveProperty('passwordHash');

    const invalidRole = await request(app)
      .post('/api/users')
      .set(auth)
      .send({
        email: 'donor.uji@uji.test',
        name: 'Donor Uji',
        password: 'Demo12345!',
        roles: ['DONOR_OFFICER'],
      });
    expect(invalidRole.status).toBe(400);
    expect(invalidRole.body.error).toBe('ROLE_NOT_AVAILABLE');

    const userId = created.body.data.id as number;
    const updated = await request(app)
      .patch(`/api/users/${userId}`)
      .set(auth)
      .send({ roles: ['ADMIN', 'STOCK_OFFICER'], isActive: false });
    expect(updated.status).toBe(200);
    expect(updated.body.data.roles).toEqual(['ADMIN', 'STOCK_OFFICER']);
    expect(updated.body.data.isActive).toBe(false);

    const loginInactive = await request(app)
      .post('/api/auth/login')
      .send({ email: 'baru.uji@uji.test', password: 'Demo12345!' });
    expect(loginInactive.status).toBe(401);
  });

  it('FR-CFG-03 endpoint konfigurasi memerlukan autentikasi dan mengikuti konfigurasi aktif', async () => {
    const token = await login('stok.uji@uji.test');
    const noAuth = await request(app).get('/api/config');
    expect(noAuth.status).toBe(401);

    const response = await request(app)
      .get('/api/config')
      .set('Authorization', `Bearer ${token}`);
    expect(response.status).toBe(200);
    expect(response.body.data.product).toBe('HemaChain BDRS Dasar');
    expect(response.body.data.features.componentTypes).toEqual(['PRBC']);
  });
});
