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
const HOSPITAL_NAME = 'RS Uji Agnia';
const PASSWORD = 'Demo12345!';
const DAY = 24 * 60 * 60 * 1000;

type App = ReturnType<typeof createApp>;

function isoFromNow(days: number): string {
  return new Date(Date.now() + days * DAY).toISOString();
}

describeDb('FR-STK / FR-CMP / FR-REQ / FR-ALC / FR-RPT alur stok dan permintaan', () => {
  const prisma = new PrismaClient();
  const p1Runtime = createProductRuntime(loadProductConfig('configs/products/p1-bdrs-dasar.json'));
  const p2Runtime = createProductRuntime(loadProductConfig('configs/products/p2-utd-menengah.json'));
  const appP1: App = createApp({ prisma, runtime: p1Runtime, jwtSecret: SECRET, modules: featureModules });
  const appP2: App = createApp({ prisma, runtime: p2Runtime, jwtSecret: SECRET, modules: featureModules });

  let adminId = 0;
  let stockId = 0;
  let rsId = 0;
  let rs2Id = 0;
  let hospitalId = 0;
  let seq = 0;
  let adminToken = '';
  let stockToken = '';
  let rsToken = '';
  let rs2Token = '';

  async function cleanupOperationalData(): Promise<void> {
    await prisma.bloodRequest.deleteMany({ where: { hospitalId } });
    await prisma.bloodComponent.deleteMany({ where: { code: { startsWith: 'AGN-' } } });
  }

  beforeAll(async () => {
    await prisma.bloodRequest.deleteMany({ where: { hospital: { name: HOSPITAL_NAME } } });
    await prisma.bloodComponent.deleteMany({ where: { code: { startsWith: 'AGN-' } } });
    await prisma.user.deleteMany({ where: { email: { startsWith: 'agnia.' } } });
    await prisma.hospital.deleteMany({ where: { name: HOSPITAL_NAME } });

    const passwordHash = await hashPassword(PASSWORD);
    const makeUser = async (email: string, roles: Role[]) =>
      prisma.user.create({
        data: { email, name: email, passwordHash, userRoles: { create: roles.map((role) => ({ role })) }, isActive: true },
      });
    const admin = await makeUser('agnia.admin@uji.test', ['ADMIN']);
    const stock = await makeUser('agnia.stok@uji.test', ['STOCK_OFFICER']);
    const rs = await makeUser('agnia.rs@uji.test', ['HOSPITAL_STAFF']);
    const rs2 = await makeUser('agnia.rs2@uji.test', ['HOSPITAL_STAFF']);
    const hospital = await prisma.hospital.create({ data: { name: HOSPITAL_NAME } });

    adminId = admin.id;
    stockId = stock.id;
    rsId = rs.id;
    rs2Id = rs2.id;
    hospitalId = hospital.id;
    adminToken = signAuthToken(adminId, SECRET);
    stockToken = signAuthToken(stockId, SECRET);
    rsToken = signAuthToken(rsId, SECRET);
    rs2Token = signAuthToken(rs2Id, SECRET);
  });

  beforeEach(async () => {
    await cleanupOperationalData();
  });

  afterAll(async () => {
    await cleanupOperationalData();
    await prisma.bloodRequest.deleteMany({ where: { hospital: { name: HOSPITAL_NAME } } });
    await prisma.hospital.deleteMany({ where: { name: HOSPITAL_NAME } });
    await prisma.user.deleteMany({ where: { email: { startsWith: 'agnia.' } } });
    await prisma.$disconnect();
  });

  async function createComponent(
    app: App,
    token: string,
    overrides: Record<string, unknown> = {},
  ) {
    const code = `AGN-C-${++seq}`;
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
        source: 'Uji Agnia',
        ...overrides,
      });
  }

  async function createRequestFor(
    app: App,
    token: string,
    line: {
      componentType?: string;
      bloodGroup?: string;
      rhesus?: string;
      quantity?: number;
    },
  ) {
    return request(app)
      .post('/api/requests')
      .set('Authorization', `Bearer ${token}`)
      .send({
        hospitalId,
        urgency: 'URGENT',
        note: 'Permintaan uji',
        lines: [
          {
            componentType: 'PRBC',
            bloodGroup: 'O',
            rhesus: 'NEGATIVE',
            quantity: 2,
            ...line,
          },
        ],
      });
  }

  it('FR-STK-01 mencatat komponen masuk dan FR-CMP-01 menolak jenis di luar konfigurasi', async () => {
    const created = await createComponent(appP1, stockToken, { code: 'AGN-C-MAIN' });
    expect(created.status).toBe(201);
    expect(created.body.data).toMatchObject({
      code: 'AGN-C-MAIN',
      type: 'PRBC',
      status: 'AVAILABLE',
      bloodGroup: 'O',
      rhesus: 'NEGATIVE',
      volume: 250,
    });

    const detail = await request(appP1)
      .get(`/api/components/${created.body.data.id}`)
      .set('Authorization', `Bearer ${stockToken}`);
    expect(detail.status).toBe(200);
    expect(detail.body.data.statusLogs).toHaveLength(1);
    expect(detail.body.data.statusLogs[0]).toMatchObject({
      status: 'AVAILABLE',
      changedBy: { id: stockId },
    });
    expect(detail.body.data.statusLogs[0].changedAt).toEqual(expect.any(String));

    const forbiddenTypeP1 = await createComponent(appP1, stockToken, {
      code: 'AGN-C-FFP-P1',
      type: 'FFP',
    });
    expect(forbiddenTypeP1.status).toBe(400);
    expect(forbiddenTypeP1.body.error).toBe('COMPONENT_TYPE_NOT_AVAILABLE');

    const allowedTypeP2 = await createComponent(appP2, stockToken, {
      code: 'AGN-C-FFP-P2',
      type: 'FFP',
    });
    expect(allowedTypeP2.status).toBe(201);
    expect(allowedTypeP2.body.data.type).toBe('FFP');

    const forbiddenRole = await createComponent(appP1, rsToken, { code: 'AGN-C-RS' });
    expect(forbiddenRole.status).toBe(403);
    expect(forbiddenRole.body.error).toBe('FORBIDDEN');
  });

  it('FR-STK-02 mencatat perubahan status beserta pelaku dan waktu', async () => {
    const created = await createComponent(appP1, stockToken, { code: 'AGN-C-STATUS' });
    const id = created.body.data.id as number;

    const updated = await request(appP1)
      .post(`/api/components/${id}/status`)
      .set('Authorization', `Bearer ${stockToken}`)
      .send({ status: 'QUARANTINED', reason: 'Uji karantina' });
    expect(updated.status).toBe(200);
    expect(updated.body.data.status).toBe('QUARANTINED');

    const detail = await request(appP1)
      .get(`/api/components/${id}`)
      .set('Authorization', `Bearer ${stockToken}`);
    const logs = detail.body.data.statusLogs as Array<{
      status: string;
      reason: string | null;
      changedBy: { id: number };
      changedAt: string;
    }>;
    expect(logs).toHaveLength(2);
    expect(logs[0]).toMatchObject({
      status: 'QUARANTINED',
      reason: 'Uji karantina',
      changedBy: { id: stockId },
    });
    expect(logs[1]).toMatchObject({ status: 'AVAILABLE', changedBy: { id: stockId } });

    const same = await request(appP1)
      .post(`/api/components/${id}/status`)
      .set('Authorization', `Bearer ${stockToken}`)
      .send({ status: 'QUARANTINED' });
    expect(same.status).toBe(409);
    expect(same.body.error).toBe('SAME_STATUS');
  });

  it('FR-STK-03 menampilkan dan memfilter stok menurut jenis, golongan, rhesus, dan status', async () => {
    await createComponent(appP1, stockToken, {
      code: 'AGN-C-F1',
      bloodGroup: 'O',
      rhesus: 'NEGATIVE',
      type: 'PRBC',
    });
    await createComponent(appP1, stockToken, {
      code: 'AGN-C-F2',
      bloodGroup: 'A',
      rhesus: 'POSITIVE',
      type: 'PRBC',
    });
    const quarantined = await createComponent(appP1, stockToken, {
      code: 'AGN-C-F3',
      bloodGroup: 'O',
      rhesus: 'NEGATIVE',
      type: 'PRBC',
    });
    await request(appP1)
      .post(`/api/components/${quarantined.body.data.id}/status`)
      .set('Authorization', `Bearer ${stockToken}`)
      .send({ status: 'QUARANTINED' });

    const filtered = await request(appP1)
      .get('/api/components?type=PRBC&bloodGroup=O&rhesus=NEGATIVE&status=AVAILABLE&pageSize=100')
      .set('Authorization', `Bearer ${stockToken}`);
    expect(filtered.status).toBe(200);
    const rows = filtered.body.data as Array<{ code: string; status: string }>;
    expect(rows.map((row) => row.code)).toContain('AGN-C-F1');
    expect(rows.some((row) => row.code === 'AGN-C-F2')).toBe(false);
    expect(rows.some((row) => row.code === 'AGN-C-F3')).toBe(false);
    expect(rows.every((row) => row.status === 'AVAILABLE')).toBe(true);
  });

  it('FR-STK-04 membuang komponen dengan alasan dan mencatat riwayat', async () => {
    const created = await createComponent(appP1, stockToken, { code: 'AGN-C-DISCARD' });
    const id = created.body.data.id as number;

    const discarded = await request(appP1)
      .post(`/api/components/${id}/discard`)
      .set('Authorization', `Bearer ${stockToken}`)
      .send({ reason: 'DAMAGED', note: 'Kantong bocor' });
    expect(discarded.status).toBe(200);
    expect(discarded.body.data.status).toBe('DISCARDED');
    expect(discarded.body.data.discardReason).toBe('DAMAGED: Kantong bocor');
    expect(discarded.body.data.discardedAt).toEqual(expect.any(String));
    expect(discarded.body.data.statusLogs[0]).toMatchObject({
      status: 'DISCARDED',
      reason: 'DAMAGED: Kantong bocor',
      changedBy: { id: stockId },
    });

    const again = await request(appP1)
      .post(`/api/components/${id}/discard`)
      .set('Authorization', `Bearer ${stockToken}`)
      .send({ reason: 'DAMAGED' });
    expect(again.status).toBe(409);
    expect(again.body.error).toBe('ALREADY_DISCARDED');

    const otherWithoutNote = await createComponent(appP1, stockToken, { code: 'AGN-C-OTHER' });
    const missingNote = await request(appP1)
      .post(`/api/components/${otherWithoutNote.body.data.id}/discard`)
      .set('Authorization', `Bearer ${stockToken}`)
      .send({ reason: 'OTHER' });
    expect(missingNote.status).toBe(400);
    expect(missingNote.body.error).toBe('VALIDATION_ERROR');
  });

  it('FR-REQ-01 membuat permintaan dan FR-CMP-01 membatasi jenis komponen yang diminta', async () => {
    const created = await createRequestFor(appP1, rsToken, {
      componentType: 'PRBC',
      bloodGroup: 'O',
      rhesus: 'NEGATIVE',
      quantity: 2,
    });
    expect(created.status).toBe(201);
    expect(created.body.data).toMatchObject({
      status: 'NEW',
      urgency: 'URGENT',
      hospital: { id: hospitalId },
      requestedBy: { id: rsId },
    });
    expect(created.body.data.lines).toHaveLength(1);
    expect(created.body.data.lines[0]).toMatchObject({
      componentType: 'PRBC',
      quantity: 2,
      fulfilledQuantity: 0,
    });

    const forbiddenType = await createRequestFor(appP1, rsToken, { componentType: 'FFP' });
    expect(forbiddenType.status).toBe(400);
    expect(forbiddenType.body.error).toBe('COMPONENT_TYPE_NOT_AVAILABLE');

    const allowedP2 = await createRequestFor(appP2, rsToken, { componentType: 'FFP' });
    expect(allowedP2.status).toBe(201);

    const forbiddenRole = await createRequestFor(appP1, stockToken, {});
    expect(forbiddenRole.status).toBe(403);

    const invalidLines = await request(appP1)
      .post('/api/requests')
      .set('Authorization', `Bearer ${rsToken}`)
      .send({ hospitalId, lines: [] });
    expect(invalidLines.status).toBe(400);
    expect(invalidLines.body.error).toBe('VALIDATION_ERROR');
  });

  it('FR-ALC-01 alokasi manual memilih komponen yang cocok dan memperbarui status permintaan', async () => {
    const componentA = await createComponent(appP1, stockToken, { code: 'AGN-C-M1' });
    const componentB = await createComponent(appP1, stockToken, { code: 'AGN-C-M2' });
    const wrongGroup = await createComponent(appP1, stockToken, {
      code: 'AGN-C-M3',
      bloodGroup: 'A',
    });
    const createdRequest = await createRequestFor(appP1, rsToken, { quantity: 2 });
    const requestId = createdRequest.body.data.id as number;
    const lineId = createdRequest.body.data.lines[0].id as number;

    const mismatch = await request(appP1)
      .post(`/api/requests/${requestId}/allocate`)
      .set('Authorization', `Bearer ${stockToken}`)
      .send({ requestLineId: lineId, componentIds: [wrongGroup.body.data.id] });
    expect(mismatch.status).toBe(400);
    expect(mismatch.body.error).toBe('COMPONENT_NOT_COMPATIBLE');

    const missingSelection = await request(appP1)
      .post(`/api/requests/${requestId}/allocate`)
      .set('Authorization', `Bearer ${stockToken}`)
      .send({ requestLineId: lineId });
    expect(missingSelection.status).toBe(400);
    expect(missingSelection.body.error).toBe('COMPONENT_SELECTION_REQUIRED');

    const partial = await request(appP1)
      .post(`/api/requests/${requestId}/allocate`)
      .set('Authorization', `Bearer ${stockToken}`)
      .send({ requestLineId: lineId, componentIds: [componentA.body.data.id] });
    expect(partial.status).toBe(200);
    expect(partial.body.data.status).toBe('PARTIALLY_FULFILLED');
    expect(partial.body.data.lines[0].fulfilledQuantity).toBe(1);

    const allocatedA = await request(appP1)
      .get(`/api/components/${componentA.body.data.id}`)
      .set('Authorization', `Bearer ${stockToken}`);
    expect(allocatedA.body.data).toMatchObject({ status: 'ALLOCATED', requestLineId: lineId });
    expect(allocatedA.body.data.statusLogs[0]).toMatchObject({
      status: 'ALLOCATED',
      changedBy: { id: stockId },
    });

    const fulfilled = await request(appP1)
      .post(`/api/requests/${requestId}/allocate`)
      .set('Authorization', `Bearer ${stockToken}`)
      .send({ requestLineId: lineId, componentIds: [componentB.body.data.id] });
    expect(fulfilled.status).toBe(200);
    expect(fulfilled.body.data.status).toBe('FULFILLED');
    expect(fulfilled.body.data.lines[0].fulfilledQuantity).toBe(2);

    const forbiddenRole = await request(appP1)
      .post(`/api/requests/${requestId}/allocate`)
      .set('Authorization', `Bearer ${rsToken}`)
      .send({ requestLineId: lineId, componentIds: [componentA.body.data.id] });
    expect(forbiddenRole.status).toBe(403);
  });

  it('FR-ALC-02 alokasi FEFO mengambil kedaluwarsa paling awal yang cocok', async () => {
    const expired = await createComponent(appP2, stockToken, {
      code: 'AGN-C-EXP',
      expiresAt: isoFromNow(-1),
      productionDate: isoFromNow(-30),
    });
    const early = await createComponent(appP2, stockToken, {
      code: 'AGN-C-EARLY',
      expiresAt: isoFromNow(10),
    });
    const middle = await createComponent(appP2, stockToken, {
      code: 'AGN-C-MID',
      expiresAt: isoFromNow(20),
    });
    const late = await createComponent(appP2, stockToken, {
      code: 'AGN-C-LATE',
      expiresAt: isoFromNow(30),
    });
    await createComponent(appP2, stockToken, {
      code: 'AGN-C-OTHERGROUP',
      bloodGroup: 'AB',
      expiresAt: isoFromNow(5),
    });

    const createdRequest = await createRequestFor(appP2, rsToken, {
      componentType: 'PRBC',
      bloodGroup: 'O',
      rhesus: 'NEGATIVE',
      quantity: 2,
    });
    const requestId = createdRequest.body.data.id as number;
    const lineId = createdRequest.body.data.lines[0].id as number;

    const manualOnFefo = await request(appP2)
      .post(`/api/requests/${requestId}/allocate`)
      .set('Authorization', `Bearer ${stockToken}`)
      .send({ requestLineId: lineId, componentIds: [early.body.data.id] });
    expect(manualOnFefo.status).toBe(400);
    expect(manualOnFefo.body.error).toBe('MANUAL_ALLOCATION_NOT_ALLOWED');

    const allocated = await request(appP2)
      .post(`/api/requests/${requestId}/allocate`)
      .set('Authorization', `Bearer ${stockToken}`)
      .send({ requestLineId: lineId });
    expect(allocated.status).toBe(200);
    expect(allocated.body.data.status).toBe('FULFILLED');
    expect(allocated.body.data.lines[0].fulfilledQuantity).toBe(2);

    const statusOf = async (id: number): Promise<string> => {
      const response = await request(appP2)
        .get(`/api/components/${id}`)
        .set('Authorization', `Bearer ${stockToken}`);
      return response.body.data.status as string;
    };
    expect(await statusOf(early.body.data.id)).toBe('ALLOCATED');
    expect(await statusOf(middle.body.data.id)).toBe('ALLOCATED');
    expect(await statusOf(late.body.data.id)).toBe('AVAILABLE');
    expect(await statusOf(expired.body.data.id)).toBe('AVAILABLE');

    const shortageRequest = await createRequestFor(appP2, rsToken, {
      componentType: 'FFP',
      quantity: 1,
    });
    const shortage = await request(appP2)
      .post(`/api/requests/${shortageRequest.body.data.id}/allocate`)
      .set('Authorization', `Bearer ${stockToken}`)
      .send({ requestLineId: shortageRequest.body.data.lines[0].id });
    expect(shortage.status).toBe(409);
    expect(shortage.body.error).toBe('INSUFFICIENT_STOCK');
  });

  it('FR-REQ-03 mengubah status permintaan menjadi DIPENUHI SEBAGIAN, DIPENUHI, dan DIBATALKAN', async () => {
    const newRequest = await createRequestFor(appP1, rsToken, { quantity: 1 });
    const newId = newRequest.body.data.id as number;
    const newLineId = newRequest.body.data.lines[0].id as number;

    const otherStaffCancel = await request(appP1)
      .post(`/api/requests/${newId}/cancel`)
      .set('Authorization', `Bearer ${rs2Token}`);
    expect(otherStaffCancel.status).toBe(403);

    const cancelled = await request(appP1)
      .post(`/api/requests/${newId}/cancel`)
      .set('Authorization', `Bearer ${rsToken}`);
    expect(cancelled.status).toBe(200);
    expect(cancelled.body.data.status).toBe('CANCELLED');

    const allocateCancelled = await request(appP1)
      .post(`/api/requests/${newId}/allocate`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ requestLineId: newLineId, componentIds: [1] });
    expect(allocateCancelled.status).toBe(409);
    expect(allocateCancelled.body.error).toBe('REQUEST_CANCELLED');

    const component = await createComponent(appP1, stockToken, { code: 'AGN-C-CANCEL' });
    const partialRequest = await createRequestFor(appP1, rsToken, { quantity: 2 });
    const partialId = partialRequest.body.data.id as number;
    const partialLineId = partialRequest.body.data.lines[0].id as number;
    const partial = await request(appP1)
      .post(`/api/requests/${partialId}/allocate`)
      .set('Authorization', `Bearer ${stockToken}`)
      .send({ requestLineId: partialLineId, componentIds: [component.body.data.id] });
    expect(partial.body.data.status).toBe('PARTIALLY_FULFILLED');

    const cancelPartial = await request(appP1)
      .post(`/api/requests/${partialId}/cancel`)
      .set('Authorization', `Bearer ${rsToken}`);
    expect(cancelPartial.status).toBe(409);
    expect(cancelPartial.body.error).toBe('REQUEST_ALREADY_ALLOCATED');
  });

  it('FR-RPT-01 melaporkan stok ringkas per jenis, golongan, dan status', async () => {
    await createComponent(appP1, stockToken, {
      code: 'AGN-C-R1',
      bloodGroup: 'O',
      rhesus: 'NEGATIVE',
      volume: 200,
    });
    await createComponent(appP1, stockToken, {
      code: 'AGN-C-R2',
      bloodGroup: 'O',
      rhesus: 'POSITIVE',
      volume: 300,
    });
    const discarded = await createComponent(appP1, stockToken, {
      code: 'AGN-C-R3',
      bloodGroup: 'O',
      rhesus: 'NEGATIVE',
      volume: 250,
    });
    await request(appP1)
      .post(`/api/components/${discarded.body.data.id}/discard`)
      .set('Authorization', `Bearer ${stockToken}`)
      .send({ reason: 'EXPIRED' });

    const response = await request(appP1)
      .get('/api/reports/stock')
      .set('Authorization', `Bearer ${stockToken}`);
    expect(response.status).toBe(200);
    expect(response.body.generatedAt).toEqual(expect.any(String));

    const expected = (
      await prisma.bloodComponent.groupBy({
        by: ['type', 'bloodGroup', 'status'],
        where: { type: { in: ['PRBC'] } },
        _count: { _all: true },
        _sum: { volume: true },
      })
    )
      .map((row) => ({
        componentType: row.type,
        bloodGroup: row.bloodGroup,
        status: row.status,
        count: row._count._all,
        totalVolume: row._sum.volume ?? 0,
      }))
      .sort((left, right) => JSON.stringify(left).localeCompare(JSON.stringify(right)));

    const actual = (response.body.data as typeof expected).sort((left, right) =>
      JSON.stringify(left).localeCompare(JSON.stringify(right)),
    );
    expect(actual).toEqual(expected);
    expect(actual.some((row) => row.componentType === 'FFP')).toBe(false);

    const forbidden = await request(appP1)
      .get('/api/reports/stock')
      .set('Authorization', `Bearer ${rsToken}`);
    expect(forbidden.status).toBe(403);
  });
});
