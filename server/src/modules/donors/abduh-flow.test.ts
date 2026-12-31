import { PrismaClient, type Role } from '@prisma/client';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { loadProductConfig } from '../../config/product-config.loader.js';
import { createProductRuntime } from '../../config/product-runtime.js';
import { createApp } from '../../core/app.js';
import { hashPassword } from '../../core/auth/password.js';
import { signAuthToken } from '../../core/auth/token.js';
import type { FeatureModule } from '../../core/registry.js';
import { featureModules } from '../index.js';

const runDbTests = process.env.RUN_DB_TESTS === 'true';
const describeDb = runDbTests ? describe : describe.skip;
const SECRET = 'test-secret-yang-panjangnya-lebih-dari-32-karakter';
const PASSWORD = 'Demo12345!';
const HOSPITAL_NAME = 'RS Uji Abduh';
const PREFIX = 'ABD-';
const DAY = 24 * 60 * 60 * 1000;

type App = ReturnType<typeof createApp>;

function isoFromNow(days: number): string {
  return new Date(Date.now() + days * DAY).toISOString();
}

describeDb('FR-DON / FR-LAB / FR-FRK / FR-CSV alur donor sampai ekspor', () => {
  const prisma = new PrismaClient();
  const p1Config = loadProductConfig('configs/products/p1-bdrs-dasar.json');
  const p2Config = loadProductConfig('configs/products/p2-utd-menengah.json');
  const p3Config = loadProductConfig('configs/products/p3-utd-lengkap.json');
  const p1Runtime = createProductRuntime(p1Config);
  const p2Runtime = createProductRuntime(p2Config);
  const p3Runtime = createProductRuntime(p3Config);
  const donorOnlyRuntime = createProductRuntime({
    ...p2Config,
    features: { ...p2Config.features, labTesting: false, fractionation: false },
  });

  const p2BagEvents: unknown[] = [];
  const p2ComponentEvents: unknown[] = [];
  const p3BagEvents: unknown[] = [];
  const p3ComponentEvents: unknown[] = [];
  const spyP2: FeatureModule = {
    id: 'core',
    register(_router, ctx): void {
      ctx.events.on('bag.tested', (payload) => {
        p2BagEvents.push(payload);
      });
      ctx.events.on('component.created', (payload) => {
        p2ComponentEvents.push(payload);
      });
    },
  };
  const spyP3: FeatureModule = {
    id: 'core',
    register(_router, ctx): void {
      ctx.events.on('bag.tested', (payload) => {
        p3BagEvents.push(payload);
      });
      ctx.events.on('component.created', (payload) => {
        p3ComponentEvents.push(payload);
      });
    },
  };

  const appP1: App = createApp({
    prisma,
    runtime: p1Runtime,
    jwtSecret: SECRET,
    modules: featureModules,
  });
  const appP2: App = createApp({
    prisma,
    runtime: p2Runtime,
    jwtSecret: SECRET,
    modules: [...featureModules, spyP2],
  });
  const appP3: App = createApp({
    prisma,
    runtime: p3Runtime,
    jwtSecret: SECRET,
    modules: [...featureModules, spyP3],
  });
  const appDonorOnly: App = createApp({
    prisma,
    runtime: donorOnlyRuntime,
    jwtSecret: SECRET,
    modules: featureModules,
  });

  const originalSecret = process.env.JWT_SECRET;
  let adminToken = '';
  let stockToken = '';
  let donorToken = '';
  let labToken = '';
  let rsToken = '';
  let hospitalId = 0;
  let seq = 0;

  async function cleanupOperationalData(): Promise<void> {
    await prisma.bloodRequest.deleteMany({ where: { hospitalId } });
    await prisma.bloodComponent.deleteMany({
      where: {
        OR: [
          { code: { startsWith: PREFIX } },
          {
            bag: {
              is: {
                donationEvent: {
                  is: { donor: { is: { code: { startsWith: PREFIX } } } },
                },
              },
            },
          },
        ],
      },
    });
    await prisma.labTest.deleteMany({
      where: {
        bag: {
          is: {
            donationEvent: {
              is: { donor: { is: { code: { startsWith: PREFIX } } } },
            },
          },
        },
      },
    });
    await prisma.wholeBloodBag.deleteMany({
      where: {
        donationEvent: { is: { donor: { is: { code: { startsWith: PREFIX } } } } },
      },
    });
    await prisma.donationEvent.deleteMany({
      where: { donor: { is: { code: { startsWith: PREFIX } } } },
    });
    await prisma.donor.deleteMany({ where: { code: { startsWith: PREFIX } } });
  }

  beforeAll(async () => {
    process.env.JWT_SECRET = SECRET;
    await cleanupOperationalData();
    await prisma.user.deleteMany({ where: { email: { startsWith: 'abduh.' } } });
    await prisma.hospital.deleteMany({ where: { name: HOSPITAL_NAME } });

    const passwordHash = await hashPassword(PASSWORD);
    const makeUser = async (email: string, roles: Role[]) =>
      prisma.user.create({
        data: { email, name: email, passwordHash, userRoles: { create: roles.map((role) => ({ role })) }, isActive: true },
      });
    const admin = await makeUser('abduh.admin@uji.test', ['ADMIN']);
    const stock = await makeUser('abduh.stok@uji.test', ['STOCK_OFFICER']);
    const donor = await makeUser('abduh.donor@uji.test', ['DONOR_OFFICER']);
    const lab = await makeUser('abduh.lab@uji.test', ['LAB_OFFICER']);
    const rs = await makeUser('abduh.rs@uji.test', ['HOSPITAL_STAFF']);
    const hospital = await prisma.hospital.create({ data: { name: HOSPITAL_NAME } });
    hospitalId = hospital.id;

    adminToken = signAuthToken(admin.id, SECRET);
    stockToken = signAuthToken(stock.id, SECRET);
    donorToken = signAuthToken(donor.id, SECRET);
    labToken = signAuthToken(lab.id, SECRET);
    rsToken = signAuthToken(rs.id, SECRET);
  });

  beforeEach(async () => {
    p2BagEvents.length = 0;
    p2ComponentEvents.length = 0;
    p3BagEvents.length = 0;
    p3ComponentEvents.length = 0;
    await cleanupOperationalData();
  });

  afterAll(async () => {
    await cleanupOperationalData();
    await prisma.hospital.deleteMany({ where: { name: HOSPITAL_NAME } });
    await prisma.user.deleteMany({ where: { email: { startsWith: 'abduh.' } } });
    if (originalSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = originalSecret;
    await prisma.$disconnect();
  });

  async function createDonor(
    app: App,
    token: string,
    overrides: Record<string, unknown> = {},
  ) {
    return request(app)
      .post('/api/donors')
      .set('Authorization', `Bearer ${token}`)
      .send({
        code: `${PREFIX}D-${++seq}`,
        fullName: 'Pendonor Fiktif Uji',
        bloodGroup: 'O',
        rhesus: 'NEGATIVE',
        phone: '080000000000',
        ...overrides,
      });
  }

  async function createDonation(
    app: App,
    token: string,
    donorId: number,
    overrides: Record<string, unknown> = {},
  ) {
    return request(app)
      .post('/api/donations')
      .set('Authorization', `Bearer ${token}`)
      .send({
        donorId,
        eventDate: isoFromNow(-200),
        hemoglobin: 13.5,
        systolic: 120,
        diastolic: 80,
        volume: 450,
        ...overrides,
      });
  }

  async function createEligibleBag(
    app: App,
    donorTokenValue: string,
    labTokenValue: string,
  ): Promise<number> {
    const donor = await createDonor(app, donorTokenValue);
    expect(donor.status).toBe(201);
    const donation = await createDonation(app, donorTokenValue, donor.body.data.id as number);
    expect(donation.status).toBe(201);
    const bagId = donation.body.data.wholeBloodBag.id as number;
    const test = await request(app)
      .post(`/api/bags/${bagId}/tests`)
      .set('Authorization', `Bearer ${labTokenValue}`)
      .send({ testName: 'HBsAg', result: 'NON_REACTIVE' });
    expect(test.status).toBe(201);
    expect(test.body.data.eligibility).toBe('ELIGIBLE');
    return bagId;
  }

  it('FR-DON-01 mengelola pendonor dan menolak peran yang tidak berwenang', async () => {
    const forbidden = await createDonor(appP2, stockToken);
    expect(forbidden.status).toBe(403);

    const created = await createDonor(appP2, donorToken);
    expect(created.status).toBe(201);
    expect(created.body.data).toMatchObject({
      fullName: 'Pendonor Fiktif Uji',
      bloodGroup: 'O',
      rhesus: 'NEGATIVE',
      isActive: true,
    });

    const id = created.body.data.id as number;
    const updated = await request(appP2)
      .patch(`/api/donors/${id}`)
      .set('Authorization', `Bearer ${donorToken}`)
      .send({ fullName: 'Pendonor Fiktif Diperbarui', bloodGroup: 'A', rhesus: 'POSITIVE' });
    expect(updated.status).toBe(200);
    expect(updated.body.data).toMatchObject({
      fullName: 'Pendonor Fiktif Diperbarui',
      bloodGroup: 'A',
      rhesus: 'POSITIVE',
    });

    const search = await request(appP2)
      .get(`/api/donors?search=${encodeURIComponent('Fiktif Diperbarui')}`)
      .set('Authorization', `Bearer ${donorToken}`);
    expect(search.status).toBe(200);
    expect(search.body.data.some((row: { id: number }) => row.id === id)).toBe(true);

    const detail = await request(appP2)
      .get(`/api/donors/${id}`)
      .set('Authorization', `Bearer ${donorToken}`);
    expect(detail.status).toBe(200);
    expect(detail.body.data.donations).toEqual([]);

    const deactivated = await request(appP2)
      .delete(`/api/donors/${id}`)
      .set('Authorization', `Bearer ${donorToken}`);
    expect(deactivated.status).toBe(200);
    expect(deactivated.body.data.isActive).toBe(false);

    const inactiveOnly = await request(appP2)
      .get('/api/donors?isActive=false')
      .set('Authorization', `Bearer ${donorToken}`);
    expect(inactiveOnly.status).toBe(200);
    expect(inactiveOnly.body.data.some((row: { id: number }) => row.id === id)).toBe(true);
  });

  it('FR-DON-02/03 mencatat kegiatan donor, menolak interval, dan membuat satu kantong', async () => {
    const donor = await createDonor(appP2, donorToken);
    const donorId = donor.body.data.id as number;

    const invalidPressure = await createDonation(appP2, donorToken, donorId, {
      systolic: 80,
      diastolic: 120,
    });
    expect(invalidPressure.status).toBe(400);
    expect(invalidPressure.body.error).toBe('VALIDATION_ERROR');

    const first = await createDonation(appP2, donorToken, donorId);
    expect(first.status).toBe(201);
    expect(first.body.data).toMatchObject({
      donorId,
      hemoglobin: 13.5,
      volume: 450,
      isAccepted: true,
      donor: { id: donorId },
    });
    expect(first.body.data.wholeBloodBag).toMatchObject({
      volume: 450,
      bloodGroup: 'O',
      rhesus: 'NEGATIVE',
      eligibility: 'PENDING',
    });
    expect(first.body.data.wholeBloodBag.code).toMatch(/^WB-/);

    const tooSoon = await createDonation(appP2, donorToken, donorId, {
      eventDate: isoFromNow(-195),
    });
    expect(tooSoon.status).toBe(409);
    expect(tooSoon.body.error).toBe('DONATION_INTERVAL_NOT_MET');

    const acceptedAgain = await createDonation(appP2, donorToken, donorId, {
      eventDate: isoFromNow(-100),
    });
    expect(acceptedAgain.status).toBe(201);
    expect(acceptedAgain.body.data.wholeBloodBag.id).not.toBe(first.body.data.wholeBloodBag.id);

    const donations = await request(appP2)
      .get(`/api/donations?donorId=${donorId}`)
      .set('Authorization', `Bearer ${donorToken}`);
    expect(donations.status).toBe(200);
    expect(donations.body.total).toBe(2);

    const detail = await request(appP2)
      .get(`/api/donors/${donorId}`)
      .set('Authorization', `Bearer ${donorToken}`);
    expect(detail.body.data.donations).toHaveLength(2);
    expect(detail.body.data.donations[0].wholeBloodBag).not.toBeNull();
  });

  it('FR-LAB-01/02 mencatat uji, memperbarui golongan darah, dan menentukan kelayakan', async () => {
    const donor = await createDonor(appP2, donorToken);
    const donation = await createDonation(appP2, donorToken, donor.body.data.id as number);
    const bag = donation.body.data.wholeBloodBag;
    const bagId = bag.id as number;

    const updated = await request(appP2)
      .post(`/api/bags/${bagId}/tests`)
      .set('Authorization', `Bearer ${labToken}`)
      .send({
        testName: 'HBsAg',
        result: 'NON_REACTIVE',
        confirmedBloodGroup: 'A',
        confirmedRhesus: 'POSITIVE',
        note: 'Uji ulang konfirmasi',
      });
    expect(updated.status).toBe(201);
    expect(updated.body.data).toMatchObject({
      id: bagId,
      bloodGroup: 'A',
      rhesus: 'POSITIVE',
      eligibility: 'ELIGIBLE',
      labTests: [{ testName: 'HBsAg', result: 'NON_REACTIVE' }],
    });
    expect(updated.body.data.labTests[0].testedBy).toMatchObject({ email: 'abduh.lab@uji.test' });
    expect(p2BagEvents).toContainEqual(
      expect.objectContaining({
        bagId,
        eligibility: 'ELIGIBLE',
        bloodGroup: 'A',
        rhesus: 'POSITIVE',
      }),
    );

    const rejected = await request(appP2)
      .post(`/api/bags/${bagId}/tests`)
      .set('Authorization', `Bearer ${labToken}`)
      .send({ testName: 'HIV', result: 'REACTIVE' });
    expect(rejected.status).toBe(201);
    expect(rejected.body.data.eligibility).toBe('NOT_ELIGIBLE');

    const list = await request(appP2)
      .get('/api/bags?eligibility=NOT_ELIGIBLE&pageSize=100')
      .set('Authorization', `Bearer ${labToken}`);
    expect(list.status).toBe(200);
    expect(list.body.data.some((row: { id: number }) => row.id === bagId)).toBe(true);

    const detail = await request(appP2)
      .get(`/api/bags/${bagId}`)
      .set('Authorization', `Bearer ${labToken}`);
    expect(detail.status).toBe(200);
    expect(detail.body.data.labTests).toHaveLength(2);

    const wrongRole = await request(appP2)
      .post(`/api/bags/${bagId}/tests`)
      .set('Authorization', `Bearer ${donorToken}`)
      .send({ testName: 'HBsAg', result: 'NON_REACTIVE' });
    expect(wrongRole.status).toBe(403);
  });

  it('FR-FRK-01 hanya memfraksionasi kantong LAYAK sesuai jenis aktif dan masa simpan', async () => {
    const bagId = await createEligibleBag(appP2, donorToken, labToken);

    const pendingDonor = await createDonor(appP2, donorToken);
    const pendingDonation = await createDonation(
      appP2,
      donorToken,
      pendingDonor.body.data.id as number,
    );
    const pendingBagId = pendingDonation.body.data.wholeBloodBag.id as number;
    const pendingFractionate = await request(appP2)
      .post(`/api/bags/${pendingBagId}/fractionate`)
      .set('Authorization', `Bearer ${labToken}`)
      .send({});
    expect(pendingFractionate.status).toBe(409);
    expect(pendingFractionate.body.error).toBe('BAG_NOT_ELIGIBLE');

    const notEligibleDonor = await createDonor(appP2, donorToken);
    const notEligibleDonation = await createDonation(
      appP2,
      donorToken,
      notEligibleDonor.body.data.id as number,
    );
    const notEligibleBagId = notEligibleDonation.body.data.wholeBloodBag.id as number;
    await request(appP2)
      .post(`/api/bags/${notEligibleBagId}/tests`)
      .set('Authorization', `Bearer ${labToken}`)
      .send({ testName: 'HIV', result: 'REACTIVE' });
    const notEligibleFractionate = await request(appP2)
      .post(`/api/bags/${notEligibleBagId}/fractionate`)
      .set('Authorization', `Bearer ${labToken}`)
      .send({});
    expect(notEligibleFractionate.status).toBe(409);
    expect(notEligibleFractionate.body.error).toBe('BAG_NOT_ELIGIBLE');

    const wrongRole = await request(appP2)
      .post(`/api/bags/${bagId}/fractionate`)
      .set('Authorization', `Bearer ${donorToken}`)
      .send({});
    expect(wrongRole.status).toBe(403);

    const productionDate = '2027-01-01T00:00:00.000Z';
    const fractionated = await request(appP2)
      .post(`/api/bags/${bagId}/fractionate`)
      .set('Authorization', `Bearer ${labToken}`)
      .send({ productionDate, volumes: { PRBC: 220 } });
    expect(fractionated.status).toBe(201);
    const components = fractionated.body.data.components as Array<{
      id: number;
      code: string;
      type: string;
      volume: number;
      expiresAt: string;
      status: string;
      bagId: number;
      source: string;
      productionDate: string;
    }>;
    expect(components.map((component) => component.type)).toEqual(['PRBC', 'FFP']);
    const prbc = components.find((component) => component.type === 'PRBC');
    const ffp = components.find((component) => component.type === 'FFP');
    expect(prbc).toMatchObject({
      volume: 220,
      status: 'AVAILABLE',
      bagId,
      productionDate,
      expiresAt: '2027-02-05T00:00:00.000Z',
    });
    expect(prbc?.source).toContain('Fraksionasi');
    expect(ffp).toMatchObject({
      volume: 200,
      status: 'AVAILABLE',
      bagId,
      expiresAt: '2028-01-01T00:00:00.000Z',
    });
    expect(fractionated.body.data.bag.components).toHaveLength(2);
    expect(p2ComponentEvents).toContainEqual(
      expect.objectContaining({ componentType: 'PRBC', bagId }),
    );

    const stockDetail = await request(appP3)
      .get(`/api/components/${prbc?.id}`)
      .set('Authorization', `Bearer ${stockToken}`);
    expect(stockDetail.status).toBe(200);
    expect(stockDetail.body.data.statusLogs[0].reason).toBe('Komponen dibuat');

    const again = await request(appP2)
      .post(`/api/bags/${bagId}/fractionate`)
      .set('Authorization', `Bearer ${labToken}`)
      .send({});
    expect(again.status).toBe(409);
    expect(again.body.error).toBe('BAG_ALREADY_FRACTIONATED');

    const p3BagId = await createEligibleBag(appP3, donorToken, labToken);
    const p3Fractionated = await request(appP3)
      .post(`/api/bags/${p3BagId}/fractionate`)
      .set('Authorization', `Bearer ${labToken}`)
      .send({ productionDate });
    expect(p3Fractionated.status).toBe(201);
    const p3Components = p3Fractionated.body.data.components as Array<{
      type: string;
      expiresAt: string;
    }>;
    expect(p3Components.map((component) => component.type)).toEqual(['PRBC', 'TC', 'FFP']);
    const tc = p3Components.find((component) => component.type === 'TC');
    expect(tc?.expiresAt).toBe('2027-01-06T00:00:00.000Z');
    expect(p3ComponentEvents).toContainEqual(
      expect.objectContaining({ componentType: 'TC', bagId: p3BagId }),
    );
  });

  it('FR-CSV-01 mengekspor stok dan permintaan dalam rentang tanggal ke CSV', async () => {
    const component = await request(appP3)
      .post('/api/components')
      .set('Authorization', `Bearer ${stockToken}`)
      .send({
        code: `${PREFIX}C-1`,
        type: 'PRBC',
        bloodGroup: 'O',
        rhesus: 'NEGATIVE',
        volume: 250,
        productionDate: isoFromNow(-5),
        expiresAt: isoFromNow(30),
        source: 'Uji CSV',
      });
    expect(component.status).toBe(201);

    const createdRequest = await request(appP3)
      .post('/api/requests')
      .set('Authorization', `Bearer ${rsToken}`)
      .send({
        hospitalId,
        urgency: 'URGENT',
        lines: [{ componentType: 'PRBC', bloodGroup: 'O', rhesus: 'NEGATIVE', quantity: 1 }],
      });
    expect(createdRequest.status).toBe(201);

    const response = await request(appP3)
      .get('/api/reports/export.csv')
      .query({ startDate: isoFromNow(-1), endDate: isoFromNow(1) })
      .set('Authorization', `Bearer ${stockToken}`);
    expect(response.status).toBe(200);
    expect(response.headers['content-type']).toContain('text/csv');
    expect(response.headers['content-disposition']).toContain('attachment');
    const csv = response.text as string;
    expect(csv).toContain('jenis_data,kode,jenis_komponen');
    expect(csv).toContain(`${PREFIX}C-1`);
    expect(csv).toContain(createdRequest.body.data.code);
    expect(csv).toContain('STOK');
    expect(csv).toContain('PERMINTAAN');

    const emptyRange = await request(appP3)
      .get('/api/reports/export.csv')
      .query({ startDate: isoFromNow(1), endDate: isoFromNow(2) })
      .set('Authorization', `Bearer ${stockToken}`);
    expect(emptyRange.status).toBe(200);
    expect((emptyRange.text as string).trim().split(/\r?\n/)).toHaveLength(1);

    const invalidRange = await request(appP3)
      .get('/api/reports/export.csv')
      .query({ startDate: isoFromNow(2), endDate: isoFromNow(1) })
      .set('Authorization', `Bearer ${stockToken}`);
    expect(invalidRange.status).toBe(400);
    expect(invalidRange.body.error).toBe('VALIDATION_ERROR');

    const forbidden = await request(appP3)
      .get('/api/reports/export.csv')
      .set('Authorization', `Bearer ${rsToken}`);
    expect(forbidden.status).toBe(403);

    const p2Export = await request(appP2)
      .get('/api/reports/export.csv')
      .set('Authorization', `Bearer ${stockToken}`);
    expect(p2Export.status).toBe(404);
  });

  it('fitur nonaktif tidak memasang route donor, lab, fraksionasi, dan CSV', async () => {
    await request(appP1)
      .get('/api/donors')
      .set('Authorization', `Bearer ${donorToken}`)
      .expect(404);
    await request(appP1)
      .post('/api/donations')
      .set('Authorization', `Bearer ${donorToken}`)
      .send({})
      .expect(404);
    await request(appP1)
      .get('/api/bags')
      .set('Authorization', `Bearer ${labToken}`)
      .expect(404);
    await request(appP1)
      .post('/api/bags/1/tests')
      .set('Authorization', `Bearer ${labToken}`)
      .send({ testName: 'HBsAg', result: 'NON_REACTIVE' })
      .expect(404);
    await request(appP1)
      .post('/api/bags/1/fractionate')
      .set('Authorization', `Bearer ${labToken}`)
      .send({})
      .expect(404);
    await request(appP1)
      .get('/api/reports/export.csv')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(404);

    const donor = await createDonor(appDonorOnly, donorToken);
    expect(donor.status).toBe(201);
    await request(appDonorOnly)
      .get('/api/donors')
      .set('Authorization', `Bearer ${donorToken}`)
      .expect(200);
    await request(appDonorOnly)
      .get('/api/bags')
      .set('Authorization', `Bearer ${labToken}`)
      .expect(404);
    await request(appDonorOnly)
      .post('/api/bags/1/tests')
      .set('Authorization', `Bearer ${labToken}`)
      .send({ testName: 'HBsAg', result: 'NON_REACTIVE' })
      .expect(404);
    await request(appDonorOnly)
      .post('/api/bags/1/fractionate')
      .set('Authorization', `Bearer ${labToken}`)
      .send({})
      .expect(404);
  });
});
