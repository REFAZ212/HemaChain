import {
  PrismaClient,
  type BagEligibility,
  type BloodGroup,
  type ComponentStatus,
  type ComponentType,
  type Role,
  type Rhesus,
  type ShipmentStatus,
} from '@prisma/client';
import { loadRootEnv, parseEnv } from './config/env.js';
import { loadProductConfig } from './config/product-config.loader.js';
import { createProductRuntime } from './config/product-runtime.js';
import { hashPassword } from './core/auth/password.js';
import {
  calculateExpiresAt,
  DEFAULT_COMPONENT_SHELF_LIFE_DAYS,
  getDefaultVolume,
} from './modules/fractionation/shelf-life.constants.js';
import {
  DEFAULT_COMPONENT_TEMPERATURE_RANGES,
  isTemperatureExcursion,
  roundToOneDecimal,
} from './modules/temperature/temperature.constants.js';

const DEMO_PASSWORD = 'Demo12345!';
const DAY_MS = 24 * 60 * 60 * 1000;

interface DemoAccount {
  email: string;
  name: string;
  roles: Role[];
  feature?: 'donorManagement' | 'labTesting';
}

const DEMO_ACCOUNTS: DemoAccount[] = [
  { email: 'admin@hemachain.test', name: 'Admin Demo', roles: ['ADMIN'] },
  { email: 'stok@hemachain.test', name: 'Petugas Stok Demo', roles: ['STOCK_OFFICER'] },
  { email: 'rs@hemachain.test', name: 'Staf RS Demo', roles: ['HOSPITAL_STAFF'] },
  {
    email: 'donor@hemachain.test',
    name: 'Petugas Donor Demo',
    roles: ['DONOR_OFFICER'],
    feature: 'donorManagement',
  },
  {
    email: 'lab@hemachain.test',
    name: 'Petugas Lab Demo',
    roles: ['LAB_OFFICER'],
    feature: 'labTesting',
  },
];

function daysFromNow(now: Date, days: number): Date {
  return new Date(now.getTime() + days * DAY_MS);
}

function hoursFromNow(now: Date, hours: number): Date {
  return new Date(now.getTime() + hours * 60 * 60 * 1000);
}

const HOSPITAL_SEEDS = [
  {
    code: 'RS-001',
    name: 'RSUD Harapan Sehat',
    address: 'Jl. Kesehatan No. 10, Bandung',
    phone: '022-5550101',
  },
  {
    code: 'RS-002',
    name: 'RS Mitra Medika',
    address: 'Jl. Merdeka No. 25, Bandung',
    phone: '022-5550202',
  },
];

const EQUIPMENT_META: Record<
  ComponentType,
  { code: string; name: string; type: string; location: string }
> = {
  PRBC: {
    code: 'EQ-CHILLER-01',
    name: 'Kulkas Darah 1',
    type: 'Chiller',
    location: 'Ruang Penyimpanan Dingin',
  },
  FFP: {
    code: 'EQ-FREEZER-01',
    name: 'Freezer Plasma 1',
    type: 'Freezer',
    location: 'Ruang Penyimpanan Beku',
  },
  TC: {
    code: 'EQ-INCUBATOR-01',
    name: 'Inkubator Trombosit 1',
    type: 'Incubator',
    location: 'Ruang Penyimpanan Trombosit',
  },
};

const DONOR_SEEDS: {
  code: string;
  fullName: string;
  bloodGroup: BloodGroup;
  rhesus: Rhesus;
  phone: string;
  dateOfBirth: string;
  address: string;
}[] = [
  {
    code: 'DNR-DEMO-001',
    fullName: 'Budi Santoso',
    bloodGroup: 'O',
    rhesus: 'POSITIVE',
    phone: '0812-0000-0001',
    dateOfBirth: '1990-05-12',
    address: 'Jl. Melati No. 1, Bandung',
  },
  {
    code: 'DNR-DEMO-002',
    fullName: 'Siti Aminah',
    bloodGroup: 'A',
    rhesus: 'POSITIVE',
    phone: '0812-0000-0002',
    dateOfBirth: '1988-09-23',
    address: 'Jl. Anggrek No. 4, Bandung',
  },
  {
    code: 'DNR-DEMO-003',
    fullName: 'Andi Pratama',
    bloodGroup: 'B',
    rhesus: 'POSITIVE',
    phone: '0812-0000-0003',
    dateOfBirth: '1995-02-17',
    address: 'Jl. Kenanga No. 8, Bandung',
  },
  {
    code: 'DNR-DEMO-004',
    fullName: 'Dewi Lestari',
    bloodGroup: 'AB',
    rhesus: 'NEGATIVE',
    phone: '0812-0000-0004',
    dateOfBirth: '1992-11-05',
    address: 'Jl. Cempaka No. 12, Bandung',
  },
];

const BAG_SEEDS: {
  bagCode: string;
  donorCode: string;
  collectedHoursAgo: number;
  volume: number;
  labOutcome: BagEligibility;
}[] = [
  {
    bagCode: 'WB-DEMO-001',
    donorCode: 'DNR-DEMO-001',
    collectedHoursAgo: 72,
    volume: 450,
    labOutcome: 'ELIGIBLE',
  },
  {
    bagCode: 'WB-DEMO-002',
    donorCode: 'DNR-DEMO-002',
    collectedHoursAgo: 24,
    volume: 450,
    labOutcome: 'ELIGIBLE',
  },
  {
    bagCode: 'WB-DEMO-003',
    donorCode: 'DNR-DEMO-003',
    collectedHoursAgo: 6,
    volume: 450,
    labOutcome: 'PENDING',
  },
  {
    bagCode: 'WB-DEMO-004',
    donorCode: 'DNR-DEMO-004',
    collectedHoursAgo: 48,
    volume: 450,
    labOutcome: 'NOT_ELIGIBLE',
  },
];

interface ComponentSeedInput {
  code: string;
  type: ComponentType;
  bloodGroup: BloodGroup;
  rhesus: Rhesus;
  productionDate: Date;
  status: ComponentStatus;
  source: string;
  actorUserId: number;
  bagId?: number | null;
  equipmentId?: number | null;
  requestLineId?: number | null;
  statusReason?: string | null;
  statusChangedAt?: Date;
  discardReason?: string | null;
  discardedAt?: Date | null;
}

async function ensureComponent(prisma: PrismaClient, input: ComponentSeedInput) {
  const existing = await prisma.bloodComponent.findUnique({ where: { code: input.code } });
  if (existing) return existing;

  const now = new Date();
  return prisma.$transaction(async (tx) => {
    const component = await tx.bloodComponent.create({
      data: {
        code: input.code,
        type: input.type,
        bloodGroup: input.bloodGroup,
        rhesus: input.rhesus,
        volume: getDefaultVolume(input.type),
        productionDate: input.productionDate,
        expiresAt: calculateExpiresAt(input.productionDate, input.type),
        source: input.source,
        status: input.status,
        bagId: input.bagId ?? null,
        equipmentId: input.equipmentId ?? null,
        requestLineId: input.requestLineId ?? null,
        discardedAt: input.discardedAt ?? null,
        discardReason: input.discardReason ?? null,
      },
    });

    await tx.componentStatusLog.create({
      data: {
        componentId: component.id,
        status: 'AVAILABLE',
        reason: 'Komponen dibuat',
        changedById: input.actorUserId,
        changedAt: input.productionDate,
      },
    });

    if (input.status !== 'AVAILABLE') {
      await tx.componentStatusLog.create({
        data: {
          componentId: component.id,
          status: input.status,
          reason: input.statusReason ?? null,
          changedById: input.actorUserId,
          changedAt: input.statusChangedAt ?? now,
        },
      });
    }

    return component;
  });
}

async function ensureBagLabTests(
  prisma: PrismaClient,
  bag: { id: number; code: string; collectedAt: Date; bloodGroup: BloodGroup; rhesus: Rhesus },
  outcome: BagEligibility,
  labUserId: number,
): Promise<void> {
  if (outcome === 'PENDING') return;
  const existingCount = await prisma.labTest.count({ where: { bagId: bag.id } });
  if (existingCount > 0) return;

  const reactive = outcome === 'NOT_ELIGIBLE';
  const testedAt = new Date(bag.collectedAt.getTime() + 2 * 60 * 60 * 1000);
  const tests: {
    testName: string;
    result: string;
    confirmedBloodGroup?: BloodGroup;
    confirmedRhesus?: Rhesus;
  }[] = [
    {
      testName: 'Golongan Darah',
      result: bag.bloodGroup,
      confirmedBloodGroup: bag.bloodGroup,
      confirmedRhesus: bag.rhesus,
    },
    { testName: 'HBsAg', result: reactive ? 'Reaktif' : 'Non-reaktif' },
    { testName: 'Anti-HCV', result: 'Non-reaktif' },
    { testName: 'Anti-HIV', result: 'Non-reaktif' },
    { testName: 'Sifilis', result: 'Non-reaktif' },
  ];

  await prisma.$transaction(async (tx) => {
    await tx.labTest.createMany({
      data: tests.map((test) => ({
        bagId: bag.id,
        testName: test.testName,
        result: test.result,
        confirmedBloodGroup: test.confirmedBloodGroup ?? null,
        confirmedRhesus: test.confirmedRhesus ?? null,
        testedAt,
        testedById: labUserId,
      })),
    });
    await tx.wholeBloodBag.update({
      where: { id: bag.id },
      data: { eligibility: outcome },
    });
  });
}

async function main(): Promise<void> {
  loadRootEnv();
  const env = parseEnv();
  const config = loadProductConfig(env.PRODUCT_CONFIG);
  const runtime = createProductRuntime(config);
  const prisma = new PrismaClient();

  try {
    const now = new Date();
    const existingFacility = await prisma.facility.findFirst({
      where: { name: config.product },
    });
    const facility =
      existingFacility ??
      (await prisma.facility.create({
        data: {
          name: config.product,
          type: config.facilityType,
        },
      }));

    const passwordHash = await hashPassword(DEMO_PASSWORD);
    const accounts = DEMO_ACCOUNTS.filter((account) => {
      if (!account.feature) return true;
      return config.features[account.feature];
    });

    for (const account of accounts) {
      await prisma.user.upsert({
        where: { email: account.email },
        update: {},
        create: {
          email: account.email,
          name: account.name,
          passwordHash,
          userRoles: { create: account.roles.map((r) => ({ role: r })) },
          isActive: true,
          facilityId: facility.id,
        },
      });
    }

    const seededUsers = await prisma.user.findMany({
      where: { email: { in: DEMO_ACCOUNTS.map((account) => account.email) } },
    });
    const userByEmail = new Map(seededUsers.map((user) => [user.email, user]));
    const adminUser = userByEmail.get('admin@hemachain.test');
    if (!adminUser) {
      throw new Error('Akun admin demo tidak ditemukan');
    }
    const stockUser = userByEmail.get('stok@hemachain.test') ?? adminUser;
    const hospitalStaff = userByEmail.get('rs@hemachain.test') ?? adminUser;
    const donorOfficer = userByEmail.get('donor@hemachain.test') ?? adminUser;
    const labOfficer = userByEmail.get('lab@hemachain.test') ?? adminUser;

    const hospitals = new Map<string, { id: number; name: string }>();
    for (const seed of HOSPITAL_SEEDS) {
      const hospital = await prisma.hospital.upsert({
        where: { code: seed.code },
        update: {},
        create: seed,
      });
      hospitals.set(seed.code, { id: hospital.id, name: hospital.name });
    }
    const firstHospital = hospitals.get('RS-001');
    const secondHospital = hospitals.get('RS-002');
    if (!firstHospital || !secondHospital) {
      throw new Error('Rumah sakit demo gagal disiapkan');
    }

    const componentTypes = config.features.componentTypes;
    const baseType = componentTypes[0];
    if (!baseType) {
      throw new Error('Konfigurasi produk tidak memiliki jenis komponen');
    }
    const equipmentByType = new Map<
      ComponentType,
      { id: number; code: string; minTemperature: number; maxTemperature: number }
    >();
    const equipmentByCode = new Map<
      string,
      { id: number; code: string; minTemperature: number; maxTemperature: number }
    >();
    const allEquipment: {
      id: number;
      code: string;
      minTemperature: number;
      maxTemperature: number;
    }[] = [];

    if (config.features.temperatureMonitoring) {
      for (const type of componentTypes) {
        const meta = EQUIPMENT_META[type];
        const range = DEFAULT_COMPONENT_TEMPERATURE_RANGES[type];
        const equipment = await prisma.coolingEquipment.upsert({
          where: { code: meta.code },
          update: {},
          create: {
            code: meta.code,
            name: meta.name,
            type: meta.type,
            minTemperature: range.min,
            maxTemperature: range.max,
            location: meta.location,
          },
        });
        const entry = {
          id: equipment.id,
          code: equipment.code,
          minTemperature: equipment.minTemperature,
          maxTemperature: equipment.maxTemperature,
        };
        equipmentByType.set(type, entry);
        equipmentByCode.set(equipment.code, entry);
        allEquipment.push(entry);
      }

      if (config.features.delivery) {
        const range = DEFAULT_COMPONENT_TEMPERATURE_RANGES.PRBC;
        const coolBox = await prisma.coolingEquipment.upsert({
          where: { code: 'EQ-COOLBOX-01' },
          update: {},
          create: {
            code: 'EQ-COOLBOX-01',
            name: 'Cool Box Pengiriman 1',
            type: 'Cool Box',
            minTemperature: range.min,
            maxTemperature: range.max,
            location: 'Ruang Pengiriman',
          },
        });
        const entry = {
          id: coolBox.id,
          code: coolBox.code,
          minTemperature: coolBox.minTemperature,
          maxTemperature: coolBox.maxTemperature,
        };
        equipmentByCode.set(coolBox.code, entry);
        allEquipment.push(entry);
      }

      for (const equipment of allEquipment) {
        const logCount = await prisma.temperatureLog.count({
          where: { equipmentId: equipment.id },
        });
        if (logCount > 0) continue;

        const midpoint = roundToOneDecimal(
          (equipment.minTemperature + equipment.maxTemperature) / 2,
        );
        const templates = [
          { hoursAgo: 48, delta: 0 },
          { hoursAgo: 24, delta: 0.1 },
          { hoursAgo: 8, delta: -0.1 },
        ];
        await prisma.temperatureLog.createMany({
          data: templates.map(({ hoursAgo, delta }) => {
            const temperature = roundToOneDecimal(midpoint + delta);
            return {
              equipmentId: equipment.id,
              temperature,
              recordedAt: hoursFromNow(now, -hoursAgo),
              isExcursion: isTemperatureExcursion(temperature, {
                min: equipment.minTemperature,
                max: equipment.maxTemperature,
              }),
              note: 'Pencatatan rutin (data contoh)',
              recordedById: stockUser.id,
            };
          }),
        });
      }

      if (config.features.excursionAlert) {
        const target =
          equipmentByType.get(baseType) ?? allEquipment[0];
        if (target) {
          const excursionCount = await prisma.temperatureLog.count({
            where: { equipmentId: target.id, isExcursion: true },
          });
          if (excursionCount === 0) {
            const temperature = roundToOneDecimal(target.maxTemperature + 2.5);
            await prisma.temperatureLog.create({
              data: {
                equipmentId: target.id,
                temperature,
                recordedAt: daysFromNow(now, -1),
                isExcursion: isTemperatureExcursion(temperature, {
                  min: target.minTemperature,
                  max: target.maxTemperature,
                }),
                note: 'Pintu pendingin terbuka terlalu lama (data contoh)',
                recordedById: stockUser.id,
              },
            });
          }
        }
      }
    }

    if (config.features.donorManagement) {
      const donors = new Map<string, { id: number; bloodGroup: BloodGroup; rhesus: Rhesus }>();
      for (const seed of DONOR_SEEDS) {
        const donor = await prisma.donor.upsert({
          where: { code: seed.code },
          update: {},
          create: {
            code: seed.code,
            fullName: seed.fullName,
            bloodGroup: seed.bloodGroup,
            rhesus: seed.rhesus,
            phone: seed.phone,
            dateOfBirth: new Date(seed.dateOfBirth),
            address: seed.address,
            isActive: true,
          },
        });
        donors.set(donor.code, {
          id: donor.id,
          bloodGroup: donor.bloodGroup,
          rhesus: donor.rhesus,
        });
      }

      for (const seed of BAG_SEEDS) {
        const donor = donors.get(seed.donorCode);
        if (!donor) continue;

        let bag = await prisma.wholeBloodBag.findUnique({
          where: { code: seed.bagCode },
        });
        if (!bag) {
          const collectedAt = hoursFromNow(now, -seed.collectedHoursAgo);
          const created = await prisma.$transaction(async (tx) => {
            const donation = await tx.donationEvent.create({
              data: {
                donorId: donor.id,
                eventDate: collectedAt,
                hemoglobin: 13.5,
                systolic: 120,
                diastolic: 80,
                volume: seed.volume,
                isAccepted: true,
                recordedById: donorOfficer.id,
              },
            });
            return tx.wholeBloodBag.create({
              data: {
                code: seed.bagCode,
                donationEventId: donation.id,
                bloodGroup: donor.bloodGroup,
                rhesus: donor.rhesus,
                volume: seed.volume,
                collectedAt,
                eligibility: 'PENDING',
              },
            });
          });
          bag = created;
        }

        if (config.features.labTesting) {
          await ensureBagLabTests(prisma, bag, seed.labOutcome, labOfficer.id);
        }

        if (config.features.fractionation && seed.labOutcome === 'ELIGIBLE') {
          const componentCount = await prisma.bloodComponent.count({
            where: { bagId: bag.id },
          });
          if (componentCount === 0) {
            const productionDate = new Date(bag.collectedAt.getTime() + 2 * 60 * 60 * 1000);
            for (const type of componentTypes) {
              await ensureComponent(prisma, {
                code: `CMP-${type}-${bag.code}`,
                type,
                bloodGroup: bag.bloodGroup,
                rhesus: bag.rhesus,
                productionDate,
                status: 'AVAILABLE',
                source: `Fraksionasi ${bag.code}`,
                actorUserId: stockUser.id,
                bagId: bag.id,
                equipmentId: equipmentByType.get(type)?.id ?? null,
              });
            }
          }
        }
      }
    }

    for (const type of componentTypes) {
      const shelfDays = DEFAULT_COMPONENT_SHELF_LIFE_DAYS[type];
      const equipmentId = equipmentByType.get(type)?.id ?? null;

      await ensureComponent(prisma, {
        code: `CMP-DEMO-${type}-01`,
        type,
        bloodGroup: 'O',
        rhesus: 'POSITIVE',
        productionDate: hoursFromNow(now, -24),
        status: 'AVAILABLE',
        source: 'Stok awal (data contoh)',
        actorUserId: stockUser.id,
        equipmentId,
      });

      await ensureComponent(prisma, {
        code: `CMP-DEMO-${type}-02`,
        type,
        bloodGroup: 'A',
        rhesus: 'POSITIVE',
        productionDate: daysFromNow(now, -(shelfDays - 3)),
        status: 'AVAILABLE',
        source: 'Stok awal (data contoh)',
        actorUserId: stockUser.id,
        equipmentId,
      });

      const expiredProduction = daysFromNow(now, -(shelfDays + 1));
      await ensureComponent(prisma, {
        code: `CMP-DEMO-${type}-03`,
        type,
        bloodGroup: 'B',
        rhesus: 'POSITIVE',
        productionDate: expiredProduction,
        status: 'EXPIRED',
        source: 'Stok awal (data contoh)',
        actorUserId: stockUser.id,
        statusReason: 'Kedaluwarsa (data contoh)',
        statusChangedAt: calculateExpiresAt(expiredProduction, type),
      });

      await ensureComponent(prisma, {
        code: `CMP-DEMO-${type}-04`,
        type,
        bloodGroup: 'AB',
        rhesus: 'NEGATIVE',
        productionDate: hoursFromNow(now, -48),
        status: 'QUARANTINED',
        source: 'Stok awal (data contoh)',
        actorUserId: stockUser.id,
        equipmentId,
        statusReason: 'Menunggu hasil uji ulang (data contoh)',
        statusChangedAt: hoursFromNow(now, -24),
      });

      await ensureComponent(prisma, {
        code: `CMP-DEMO-${type}-05`,
        type,
        bloodGroup: 'O',
        rhesus: 'NEGATIVE',
        productionDate: hoursFromNow(now, -72),
        status: 'DISCARDED',
        source: 'Stok awal (data contoh)',
        actorUserId: stockUser.id,
        statusReason: 'Kantong bocor (data contoh)',
        statusChangedAt: hoursFromNow(now, -24),
        discardedAt: hoursFromNow(now, -24),
        discardReason: 'Kantong bocor (data contoh)',
      });
    }

    const existingNewRequest = await prisma.bloodRequest.findUnique({
      where: { code: 'REQ-DEMO-001' },
    });
    if (!existingNewRequest) {
      await prisma.bloodRequest.create({
        data: {
          code: 'REQ-DEMO-001',
          hospitalId: firstHospital.id,
          requestedById: hospitalStaff.id,
          status: 'NEW',
          urgency: 'ROUTINE',
          note: 'Kebutuhan rutin harian (data contoh)',
          createdAt: daysFromNow(now, -1),
          lines: {
            create: [
              {
                componentType: baseType,
                bloodGroup: 'O',
                rhesus: 'POSITIVE',
                quantity: 2,
              },
            ],
          },
        },
      });
    }

    const existingFulfilledRequest = await prisma.bloodRequest.findUnique({
      where: { code: 'REQ-DEMO-002' },
      include: { lines: true },
    });
    let fulfilledRequestId: number;
    let fulfilledLineId: number | null;
    if (existingFulfilledRequest) {
      fulfilledRequestId = existingFulfilledRequest.id;
      fulfilledLineId = existingFulfilledRequest.lines[0]?.id ?? null;
    } else {
      const createdRequest = await prisma.bloodRequest.create({
        data: {
          code: 'REQ-DEMO-002',
          hospitalId: secondHospital.id,
          requestedById: hospitalStaff.id,
          status: 'FULFILLED',
          urgency: 'URGENT',
          note: 'Kebutuhan operasi (data contoh)',
          createdAt: daysFromNow(now, -2),
          lines: {
            create: [
              {
                componentType: baseType,
                bloodGroup: 'A',
                rhesus: 'POSITIVE',
                quantity: 1,
                fulfilledQuantity: 1,
              },
            ],
          },
        },
        include: { lines: true },
      });
      fulfilledRequestId = createdRequest.id;
      fulfilledLineId = createdRequest.lines[0]?.id ?? null;
    }
    if (fulfilledLineId !== null) {
      await ensureComponent(prisma, {
        code: `CMP-DEMO-${baseType}-REQ`,
        type: baseType,
        bloodGroup: 'A',
        rhesus: 'POSITIVE',
        productionDate: hoursFromNow(now, -24),
        status: 'ALLOCATED',
        source: 'Permintaan REQ-DEMO-002',
        actorUserId: stockUser.id,
        requestLineId: fulfilledLineId,
        equipmentId: equipmentByType.get(baseType)?.id ?? null,
        statusReason: 'Dialokasikan ke permintaan REQ-DEMO-002',
        statusChangedAt: hoursFromNow(now, -12),
      });
    }

    const existingCancelledRequest = await prisma.bloodRequest.findUnique({
      where: { code: 'REQ-DEMO-003' },
    });
    if (!existingCancelledRequest) {
      const lastType = componentTypes[componentTypes.length - 1] ?? baseType;
      await prisma.bloodRequest.create({
        data: {
          code: 'REQ-DEMO-003',
          hospitalId: firstHospital.id,
          requestedById: hospitalStaff.id,
          status: 'CANCELLED',
          urgency: 'EMERGENCY',
          note: 'Dibatalkan oleh pemohon (data contoh)',
          createdAt: daysFromNow(now, -3),
          lines: {
            create: [
              {
                componentType: lastType,
                bloodGroup: 'B',
                rhesus: 'POSITIVE',
                quantity: 1,
              },
            ],
          },
        },
      });
    }

    if (config.features.delivery) {
      const coolBox = equipmentByCode.get('EQ-COOLBOX-01');
      if (coolBox) {
        const shipmentSeeds: {
          code: string;
          hospital: { id: number; name: string };
          requestId: number | null;
          status: ShipmentStatus;
          departedAt: Date;
          arrivedAt?: Date;
          departureTemp: number;
          arrivalTemp?: number;
          componentCode: string;
          bloodGroup: BloodGroup;
          rhesus: Rhesus;
          receivedById?: number;
        }[] = [
          {
            code: 'SHP-DEMO-001',
            hospital: secondHospital,
            requestId: fulfilledRequestId,
            status: 'RECEIVED',
            departedAt: hoursFromNow(now, -48),
            arrivedAt: hoursFromNow(now, -44),
            departureTemp: 4.2,
            arrivalTemp: 4.0,
            componentCode: `CMP-DEMO-${baseType}-SHP-001`,
            bloodGroup: 'A',
            rhesus: 'POSITIVE',
            receivedById: hospitalStaff.id,
          },
          {
            code: 'SHP-DEMO-002',
            hospital: firstHospital,
            requestId: null,
            status: 'IN_TRANSIT',
            departedAt: hoursFromNow(now, -2),
            departureTemp: 4.4,
            componentCode: `CMP-DEMO-${baseType}-SHP-002`,
            bloodGroup: 'O',
            rhesus: 'POSITIVE',
          },
        ];

        for (const seed of shipmentSeeds) {
          const existing = await prisma.shipment.findUnique({
            where: { code: seed.code },
          });
          if (existing) continue;

          const component = await ensureComponent(prisma, {
            code: seed.componentCode,
            type: baseType,
            bloodGroup: seed.bloodGroup,
            rhesus: seed.rhesus,
            productionDate: hoursFromNow(now, -24),
            status: 'DISTRIBUTED',
            source: `Pengiriman ${seed.code}`,
            actorUserId: stockUser.id,
            statusReason: `Dikirim ke ${seed.hospital.name} melalui ${seed.code}`,
            statusChangedAt: seed.departedAt,
          });

          await prisma.shipment.create({
            data: {
              code: seed.code,
              hospitalId: seed.hospital.id,
              requestId: seed.requestId,
              coolBoxId: coolBox.id,
              status: seed.status,
              departedAt: seed.departedAt,
              departureTemp: seed.departureTemp,
              createdById: stockUser.id,
              ...(seed.arrivedAt
                ? {
                    arrivedAt: seed.arrivedAt,
                    receivedAt: seed.arrivedAt,
                    arrivalTemp: seed.arrivalTemp,
                    receivedById: seed.receivedById,
                  }
                : {}),
              items: { create: [{ componentId: component.id }] },
            },
          });
        }
      }
    }

    console.info(
      `Seed selesai untuk ${config.product}: ${accounts.length} akun demo (${runtime.allowedRoles.join(', ')})`,
    );
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error('Seed gagal:', error instanceof Error ? error.message : error);
  process.exit(1);
});
