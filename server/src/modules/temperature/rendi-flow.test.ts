import { PrismaClient, type Role } from '@prisma/client';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { loadProductConfig } from '../../config/product-config.loader.js';
import { createProductRuntime } from '../../config/product-runtime.js';
import { createApp } from '../../core/app.js';
import { signAuthToken } from '../../core/auth/token.js';
import { hashPassword } from '../../core/auth/password.js';
import { featureModules } from '../index.js';

const runDbTests = process.env.RUN_DB_TESTS === 'true';
const describeDb = runDbTests ? describe : describe.skip;
const SECRET = 'test-secret-yang-panjangnya-lebih-dari-32-karakter';
const HOSPITAL_NAME = 'RS Uji Rendi';
const PASSWORD = 'Demo12345!';
const DAY = 24 * 60 * 60 * 1000;

type App = ReturnType<typeof createApp>;
type Tokens = { admin: string; stock: string; rs: string; tempOffAdmin: string };

function isoFromNow(days: number): string {
  return new Date(Date.now() + days * DAY).toISOString();
}

describeDb('FR-TMP / FR-EXC / FR-EXP / FR-DST alur rantai dingin dan distribusi', () => {
  const prisma = new PrismaClient();
  const p1Runtime = createProductRuntime(loadProductConfig('configs/products/p1-bdrs-dasar.json'));
  const p2Runtime = createProductRuntime(loadProductConfig('configs/products/p2-utd-menengah.json'));
  const p3Runtime = createProductRuntime(loadProductConfig('configs/products/p3-utd-lengkap.json'));
  const p1Config = loadProductConfig('configs/products/p1-bdrs-dasar.json');
  const tempOffRuntime = createProductRuntime({
    ...p1Config,
    features: { ...p1Config.features, temperatureMonitoring: false },
  });

  const appP1: App = createApp({ prisma, runtime: p1Runtime, jwtSecret: SECRET, modules: featureModules });
  const appP2: App = createApp({ prisma, runtime: p2Runtime, jwtSecret: SECRET, modules: featureModules });
  const appP3: App = createApp({ prisma, runtime: p3Runtime, jwtSecret: SECRET, modules: featureModules });
  const appTempOff: App = createApp({
    prisma,
    runtime: tempOffRuntime,
    jwtSecret: SECRET,
    modules: featureModules,
  });

  const originalSecret = process.env.JWT_SECRET;
  let stockId = 0;
  let rsId = 0;
  let hospitalId = 0;
  let seq = 0;
  let eqSeq = 0;
  let tokens: Tokens = { admin: '', stock: '', rs: '', tempOffAdmin: '' };

  async function cleanupOperationalData(): Promise<void> {
    await prisma.shipment.deleteMany({ where: { hospitalId } });
    await prisma.bloodComponent.deleteMany({ where: { code: { startsWith: 'RND-' } } });
    await prisma.coolingEquipment.deleteMany({ where: { code: { startsWith: 'RND-' } } });
  }

  beforeAll(async () => {
    process.env.JWT_SECRET = SECRET;
    await prisma.shipment.deleteMany({ where: { hospital: { name: HOSPITAL_NAME } } });
    await prisma.bloodComponent.deleteMany({ where: { code: { startsWith: 'RND-' } } });
    await prisma.coolingEquipment.deleteMany({ where: { code: { startsWith: 'RND-' } } });
    await prisma.user.deleteMany({ where: { email: { startsWith: 'rendi.' } } });
    await prisma.hospital.deleteMany({ where: { name: HOSPITAL_NAME } });

    const passwordHash = await hashPassword(PASSWORD);
    const makeUser = async (email: string, roles: Role[]) =>
      prisma.user.create({
        data: { email, name: email, passwordHash, userRoles: { create: roles.map((role) => ({ role })) }, isActive: true },
      });
    const admin = await makeUser('rendi.admin@uji.test', ['ADMIN']);
    const stock = await makeUser('rendi.stok@uji.test', ['STOCK_OFFICER']);
    const rs = await makeUser('rendi.rs@uji.test', ['HOSPITAL_STAFF']);
    const tempOffAdmin = await makeUser('rendi.tempoff@uji.test', ['ADMIN']);
    const hospital = await prisma.hospital.create({ data: { name: HOSPITAL_NAME } });

    stockId = stock.id;
    rsId = rs.id;
    hospitalId = hospital.id;
    tokens = {
      admin: signAuthToken(admin.id, SECRET),
      stock: signAuthToken(stock.id, SECRET),
      rs: signAuthToken(rs.id, SECRET),
      tempOffAdmin: signAuthToken(tempOffAdmin.id, SECRET),
    };
  });

  beforeEach(async () => {
    await cleanupOperationalData();
  });

  afterAll(async () => {
    await cleanupOperationalData();
    await prisma.hospital.deleteMany({ where: { name: HOSPITAL_NAME } });
    await prisma.user.deleteMany({ where: { email: { startsWith: 'rendi.' } } });
    if (originalSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = originalSecret;
    await prisma.$disconnect();
  });

  async function createEquipment(
    app: App,
    token: string,
    overrides: Record<string, unknown> = {},
  ) {
    return request(app)
      .post('/api/equipment')
      .set('Authorization', `Bearer ${token}`)
      .send({
        code: `RND-EQ-${++eqSeq}`,
        name: 'Kulkas Uji',
        type: 'REFRIGERATOR',
        minTemperature: 2,
        maxTemperature: 6,
        location: 'Ruang Stok',
        ...overrides,
      });
  }

  async function createComponent(
    app: App,
    token: string,
    overrides: Record<string, unknown> = {},
  ) {
    const code = `RND-C-${++seq}`;
    return request(app)
      .post('/api/components')
      .set('Authorization', `Bearer ${token}`)
      .send({
        code,
        type: 'PRBC',
        bloodGroup: 'O',
        rhesus: 'NEGATIVE',
        volume: 250,
        productionDate: isoFromNow(-10),
        expiresAt: isoFromNow(20),
        source: 'Uji Rendi',
        ...overrides,
      });
  }

  async function logTemperature(app: App, token: string, equipmentId: number, temperature: number) {
    return request(app)
      .post(`/api/equipment/${equipmentId}/temperature-logs`)
      .set('Authorization', `Bearer ${token}`)
      .send({ temperature, recordedAt: new Date().toISOString() });
  }

  it('FR-TMP-01 mengelola peralatan hanya untuk ADMIN dan memvalidasi rentang suhu', async () => {
    const forbidden = await createEquipment(appP3, tokens.stock);
    expect(forbidden.status).toBe(403);

    const invalid = await createEquipment(appP3, tokens.admin, {
      minTemperature: 6,
      maxTemperature: 2,
    });
    expect(invalid.status).toBe(400);

    const created = await createEquipment(appP3, tokens.admin);
    expect(created.status).toBe(201);
    expect(created.body.data).toMatchObject({ code: expect.stringMatching(/^RND-EQ-/), location: 'Ruang Stok' });

    const updated = await request(appP3)
      .patch(`/api/equipment/${created.body.data.id}`)
      .set('Authorization', `Bearer ${tokens.admin}`)
      .send({ location: 'Ruang Simpan Baru', isActive: false });
    expect(updated.status).toBe(200);
    expect(updated.body.data).toMatchObject({ location: 'Ruang Simpan Baru', isActive: false });

    const wrongPatch = await createEquipment(appP3, tokens.admin, {});
    expect(wrongPatch.status).toBe(201);
    const emptyPatch = await request(appP3)
      .patch(`/api/equipment/${wrongPatch.body.data.id}`)
      .set('Authorization', `Bearer ${tokens.admin}`)
      .send({});
    expect(emptyPatch.status).toBe(400);
  });

  it('FR-TMP-02 mencatat suhu dan menandai penyimpangan sesuai rentang peralatan', async () => {
    const equipment = await createEquipment(appP3, tokens.admin);
    const equipmentId = equipment.body.data.id;

    const normal = await logTemperature(appP3, tokens.stock, equipmentId, 4);
    expect(normal.status).toBe(201);
    expect(normal.body.data).toMatchObject({ temperature: 4, isExcursion: false });

    const excursion = await logTemperature(appP3, tokens.stock, equipmentId, 7.5);
    expect(excursion.status).toBe(201);
    expect(excursion.body.data).toMatchObject({ temperature: 7.5, isExcursion: true });

    const logs = await request(appP3)
      .get(`/api/equipment/${equipmentId}/temperature-logs`)
      .set('Authorization', `Bearer ${tokens.stock}`);
    expect(logs.status).toBe(200);
    expect(logs.body.data).toHaveLength(2);
    expect(logs.body.data.some((log: { isExcursion: boolean }) => log.isExcursion)).toBe(true);
  });

  it('FR-TMP-03 hanya mengizinkan penempatan komponen pada peralatan dengan rentang yang mencakup', async () => {
    const refrigerator = await createEquipment(appP3, tokens.admin);
    const freezer = await createEquipment(appP3, tokens.admin, {
      code: `RND-EQ-${++eqSeq}`,
      name: 'Freezer Uji',
      type: 'FREEZER',
      minTemperature: -25,
      maxTemperature: -18,
    });
    const prbc = await createComponent(appP3, tokens.stock);
    const tc = await createComponent(appP3, tokens.stock, { type: 'TC' });
    const ffp = await createComponent(appP3, tokens.stock, { type: 'FFP' });

    const placedPrbc = await request(appP3)
      .post(`/api/components/${prbc.body.data.id}/equipment`)
      .set('Authorization', `Bearer ${tokens.stock}`)
      .send({ equipmentId: refrigerator.body.data.id });
    expect(placedPrbc.status).toBe(200);
    expect(placedPrbc.body.data.equipmentId).toBe(refrigerator.body.data.id);

    const rejectedTc = await request(appP3)
      .post(`/api/components/${tc.body.data.id}/equipment`)
      .set('Authorization', `Bearer ${tokens.stock}`)
      .send({ equipmentId: refrigerator.body.data.id });
    expect(rejectedTc.status).toBe(400);
    expect(rejectedTc.body.error).toBe('TEMPERATURE_RANGE_INCOMPATIBLE');

    const placedFfp = await request(appP3)
      .post(`/api/components/${ffp.body.data.id}/equipment`)
      .set('Authorization', `Bearer ${tokens.stock}`)
      .send({ equipmentId: freezer.body.data.id });
    expect(placedFfp.status).toBe(200);
    expect(placedFfp.body.data.equipmentId).toBe(freezer.body.data.id);

    const removed = await request(appP3)
      .delete(`/api/components/${prbc.body.data.id}/equipment`)
      .set('Authorization', `Bearer ${tokens.stock}`);
    expect(removed.status).toBe(200);
    expect(removed.body.data.equipmentId).toBeNull();
  });

  it('FR-EXC-01 mengarantina komponen pada peralatan yang mengalami penyimpangan suhu', async () => {
    const equipment = await createEquipment(appP3, tokens.admin);
    const otherEquipment = await createEquipment(appP3, tokens.admin);
    const exposed = await createComponent(appP3, tokens.stock);
    const safe = await createComponent(appP3, tokens.stock);

    await request(appP3)
      .post(`/api/components/${exposed.body.data.id}/equipment`)
      .set('Authorization', `Bearer ${tokens.stock}`)
      .send({ equipmentId: equipment.body.data.id });
    await request(appP3)
      .post(`/api/components/${safe.body.data.id}/equipment`)
      .set('Authorization', `Bearer ${tokens.stock}`)
      .send({ equipmentId: otherEquipment.body.data.id });

    const excursion = await logTemperature(appP3, tokens.stock, equipment.body.data.id, 8);
    expect(excursion.status).toBe(201);
    expect(excursion.body.data.isExcursion).toBe(true);

    const exposedDetail = await request(appP3)
      .get(`/api/components/${exposed.body.data.id}`)
      .set('Authorization', `Bearer ${tokens.stock}`);
    expect(exposedDetail.body.data.status).toBe('QUARANTINED');
    expect(exposedDetail.body.data.statusLogs[0]).toMatchObject({
      status: 'QUARANTINED',
      changedBy: null,
    });
    expect(exposedDetail.body.data.statusLogs[0].reason).toContain('Karantina otomatis');

    const safeDetail = await request(appP3)
      .get(`/api/components/${safe.body.data.id}`)
      .set('Authorization', `Bearer ${tokens.stock}`);
    expect(safeDetail.body.data.status).toBe('AVAILABLE');

    const excursions = await request(appP3)
      .get('/api/excursions')
      .set('Authorization', `Bearer ${tokens.stock}`);
    expect(excursions.status).toBe(200);
    const matching = excursions.body.data.find(
      (row: { id: number }) => row.id === excursion.body.data.id,
    );
    expect(matching.equipment.components.map((item: { id: number }) => item.id)).toContain(
      exposed.body.data.id,
    );
  });

  it('FR-EXC-01 tidak mengarantina saat fitur excursionAlert nonaktif', async () => {
    const equipment = await createEquipment(appP2, tokens.admin);
    const component = await createComponent(appP2, tokens.stock);
    await request(appP2)
      .post(`/api/components/${component.body.data.id}/equipment`)
      .set('Authorization', `Bearer ${tokens.stock}`)
      .send({ equipmentId: equipment.body.data.id });

    const excursion = await logTemperature(appP2, tokens.stock, equipment.body.data.id, 9);
    expect(excursion.status).toBe(201);
    expect(excursion.body.data.isExcursion).toBe(true);

    const detail = await request(appP2)
      .get(`/api/components/${component.body.data.id}`)
      .set('Authorization', `Bearer ${tokens.stock}`);
    expect(detail.body.data.status).toBe('AVAILABLE');

    const endpoint = await request(appP2)
      .get('/api/excursions')
      .set('Authorization', `Bearer ${tokens.stock}`);
    expect(endpoint.status).toBe(404);
  });

  it('FR-EXP-02 menampilkan komponen mendekati kedaluwarsa dan mengubah status efektif saat dibaca', async () => {
    const past = await createComponent(appP2, tokens.stock, {
      productionDate: isoFromNow(-30),
      expiresAt: isoFromNow(-2),
    });
    const soon = await createComponent(appP2, tokens.stock, { expiresAt: isoFromNow(3) });
    const far = await createComponent(appP2, tokens.stock, { expiresAt: isoFromNow(30) });

    const expiring = await request(appP2)
      .get('/api/components/expiring')
      .set('Authorization', `Bearer ${tokens.stock}`);
    expect(expiring.status).toBe(200);
    expect(expiring.body.warningDays).toBe(7);

    const codes = expiring.body.data.map((component: { code: string }) => component.code);
    expect(codes).toContain(past.body.data.code);
    expect(codes).toContain(soon.body.data.code);
    expect(codes).not.toContain(far.body.data.code);

    const expiredRow = expiring.body.data.find(
      (component: { code: string }) => component.code === past.body.data.code,
    );
    expect(expiredRow).toMatchObject({ status: 'EXPIRED', effectiveStatus: 'EXPIRED' });
    expect(expiredRow.daysUntilExpiry).toBeLessThan(0);

    const soonRow = expiring.body.data.find(
      (component: { code: string }) => component.code === soon.body.data.code,
    );
    expect(soonRow).toMatchObject({ status: 'AVAILABLE', effectiveStatus: 'AVAILABLE' });
    expect(soonRow.daysUntilExpiry).toBeGreaterThan(0);

    const pastDetail = await request(appP2)
      .get(`/api/components/${past.body.data.id}`)
      .set('Authorization', `Bearer ${tokens.stock}`);
    expect(pastDetail.body.data.status).toBe('EXPIRED');
    expect(pastDetail.body.data.statusLogs[0]).toMatchObject({
      status: 'EXPIRED',
      changedBy: { id: stockId },
    });

    const forbidden = await request(appP2)
      .get('/api/components/expiring')
      .set('Authorization', `Bearer ${tokens.rs}`);
    expect(forbidden.status).toBe(403);
  });

  it('FR-EXP-01 endpoint kedaluwarsa 404 pada produk tanpa expiryAlert', async () => {
    const expiring = await request(appP1)
      .get('/api/components/expiring')
      .set('Authorization', `Bearer ${tokens.stock}`);
    expect(expiring.status).toBe(404);
  });

  it('FR-DST-01/02 membuat pengiriman, menerima komponen, dan mengonfirmasi penerimaan RS', async () => {
    const coolBox = await createEquipment(appP3, tokens.admin, {
      name: 'Cool Box Uji',
      type: 'COOL_BOX',
    });
    const component = await createComponent(appP3, tokens.stock);

    const created = await request(appP3)
      .post('/api/shipments')
      .set('Authorization', `Bearer ${tokens.stock}`)
      .send({
        hospitalId,
        coolBoxId: coolBox.body.data.id,
        componentIds: [component.body.data.id],
        departedAt: new Date(Date.now() - 60 * 60 * 1000).toISOString(),
        departureTemp: 4.24,
      });
    expect(created.status).toBe(201);
    expect(created.body.data).toMatchObject({
      status: 'IN_TRANSIT',
      departureTemp: 4.2,
      hospital: { id: hospitalId },
      coolBox: { id: coolBox.body.data.id },
    });
    expect(created.body.data.items).toHaveLength(1);
    expect(created.body.data.items[0].component).toMatchObject({
      id: component.body.data.id,
      status: 'DISTRIBUTED',
    });

    const detail = await request(appP3)
      .get(`/api/components/${component.body.data.id}`)
      .set('Authorization', `Bearer ${tokens.stock}`);
    expect(detail.body.data.status).toBe('DISTRIBUTED');
    expect(detail.body.data.statusLogs[0].reason).toContain('Dikirim ke');

    const list = await request(appP3)
      .get('/api/shipments')
      .set('Authorization', `Bearer ${tokens.rs}`);
    expect(list.status).toBe(200);
    expect(list.body.data.some((row: { id: number }) => row.id === created.body.data.id)).toBe(true);

    const rsCreate = await request(appP3)
      .post('/api/shipments')
      .set('Authorization', `Bearer ${tokens.rs}`)
      .send({
        hospitalId,
        coolBoxId: coolBox.body.data.id,
        componentIds: [component.body.data.id],
        departedAt: new Date().toISOString(),
        departureTemp: 4,
      });
    expect(rsCreate.status).toBe(403);

    const received = await request(appP3)
      .post(`/api/shipments/${created.body.data.id}/receive`)
      .set('Authorization', `Bearer ${tokens.rs}`)
      .send({ arrivalTemp: 5.06 });
    expect(received.status).toBe(200);
    expect(received.body.data).toMatchObject({
      status: 'RECEIVED',
      arrivalTemp: 5.1,
      receivedBy: { id: rsId },
    });
    expect(received.body.data.receivedAt).toEqual(expect.any(String));

    const repeated = await request(appP3)
      .post(`/api/shipments/${created.body.data.id}/receive`)
      .set('Authorization', `Bearer ${tokens.rs}`)
      .send({ arrivalTemp: 5 });
    expect(repeated.status).toBe(409);
    expect(repeated.body.error).toBe('ALREADY_RECEIVED');
  });

  it('fitur nonaktif tidak memiliki route dan tidak terdaftar pada produk terkait', async () => {
    for (const app of [appP1, appP3]) {
      const equipment = await createEquipment(app, tokens.admin);
      expect(equipment.status).toBe(201);
      const log = await logTemperature(app, tokens.stock, equipment.body.data.id, 4);
      expect(log.status).toBe(201);
    }

    const p1Excursions = await request(appP1)
      .get('/api/excursions')
      .set('Authorization', `Bearer ${tokens.stock}`);
    expect(p1Excursions.status).toBe(404);
    const p1Shipments = await request(appP1)
      .get('/api/shipments')
      .set('Authorization', `Bearer ${tokens.stock}`);
    expect(p1Shipments.status).toBe(404);
    const p1Expiring = await request(appP1)
      .get('/api/components/expiring')
      .set('Authorization', `Bearer ${tokens.stock}`);
    expect(p1Expiring.status).toBe(404);

    const tempOffEquipment = await request(appTempOff)
      .get('/api/equipment')
      .set('Authorization', `Bearer ${tokens.tempOffAdmin}`);
    expect(tempOffEquipment.status).toBe(404);
    const tempOffCreate = await createEquipment(appTempOff, tokens.tempOffAdmin);
    expect(tempOffCreate.status).toBe(404);
    const tempOffLog = await logTemperature(appTempOff, tokens.stock, 1, 4);
    expect(tempOffLog.status).toBe(404);
    const tempOffPlace = await request(appTempOff)
      .post('/api/components/1/equipment')
      .set('Authorization', `Bearer ${tokens.stock}`)
      .send({ equipmentId: 1 });
    expect(tempOffPlace.status).toBe(404);
  });
});
