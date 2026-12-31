import { PrismaClient, type Role } from '@prisma/client';
import { loadRootEnv, parseEnv } from './config/env.js';
import { loadProductConfig } from './config/product-config.loader.js';
import { createProductRuntime } from './config/product-runtime.js';
import { hashPassword } from './core/auth/password.js';

const DEMO_PASSWORD = 'Demo12345!';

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

async function main(): Promise<void> {
  loadRootEnv();
  const env = parseEnv();
  const config = loadProductConfig(env.PRODUCT_CONFIG);
  const runtime = createProductRuntime(config);
  const prisma = new PrismaClient();

  try {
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
          roles: account.roles,
          isActive: true,
          facilityId: facility.id,
        },
      });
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
