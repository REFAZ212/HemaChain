import type { PrismaClient } from '@prisma/client';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { loadProductConfig } from '../config/product-config.loader.js';
import { createProductRuntime } from '../config/product-runtime.js';
import { createApp } from './app.js';
import { EventBus } from './events.js';
import { AppError } from './errors.js';
import type { FeatureModule } from './registry.js';

const fakePrisma = {} as PrismaClient;

function appFor(configPath: string, modules: FeatureModule[] = []) {
  const runtime = createProductRuntime(loadProductConfig(configPath));
  return createApp({
    prisma: fakePrisma,
    runtime,
    jwtSecret: 'test-secret-yang-panjangnya-lebih-dari-32-karakter',
    modules,
  });
}

const donorStub: FeatureModule = {
  id: 'donorManagement',
  register(router) {
    router.get('/donors/stub', (_req, res) => {
      res.json({ data: { ok: true } });
    });
  },
};

const throwStub: FeatureModule = {
  id: 'core',
  register(router) {
    router.get('/boom', () => {
      throw new AppError(409, 'KONFLIK_UJI', 'Konflik uji');
    });
  },
};

describe('FR-CFG-02 registry modul dan gating fitur nonaktif', () => {
  it('memasang route fitur opsional yang aktif dan menyembunyikannya saat nonaktif', async () => {
    const p1 = appFor('configs/products/p1-bdrs-dasar.json', [donorStub]);
    const p2 = appFor('configs/products/p2-utd-menengah.json', [donorStub]);

    const hidden = await request(p1).get('/api/donors/stub');
    expect(hidden.status).toBe(404);
    expect(hidden.body).toEqual({
      error: 'NOT_FOUND',
      message: 'Sumber daya tidak ditemukan',
    });

    const active = await request(p2).get('/api/donors/stub');
    expect(active.status).toBe(200);
    expect(active.body).toEqual({ data: { ok: true } });
  });

  it('menyediakan health check publik tanpa autentikasi', async () => {
    const response = await request(appFor('configs/products/p1-bdrs-dasar.json')).get(
      '/api/health',
    );
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: 'ok' });
  });

  it('mengubah AppError menjadi format error baku', async () => {
    const response = await request(
      appFor('configs/products/p1-bdrs-dasar.json', [throwStub]),
    ).get('/api/boom');
    expect(response.status).toBe(409);
    expect(response.body).toEqual({ error: 'KONFLIK_UJI', message: 'Konflik uji' });
  });
});

describe('NFR-05 event bus internal', () => {
  it('meneruskan event ke seluruh subscriber', async () => {
    const bus = new EventBus();
    const received: number[] = [];
    bus.on('component.created', (payload) => {
      received.push(payload.componentId);
    });
    await bus.emit('component.created', {
      componentId: 7,
      componentType: 'PRBC',
      bagId: null,
      occurredAt: '2026-12-31T00:00:00.000Z',
    });
    expect(received).toEqual([7]);
  });
});
