import process from 'node:process';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET =
  process.env.JWT_SECRET ?? 'test-secret-yang-panjangnya-lebih-dari-32-karakter';
process.env.PRODUCT_CONFIG =
  process.env.PRODUCT_CONFIG ?? 'configs/products/p1-bdrs-dasar.json';
process.env.DATABASE_URL =
  process.env.DATABASE_URL ??
  'mysql://root@localhost:3306/hemachain_test';

const dbName = new URL(process.env.DATABASE_URL).pathname.replace('/', '');
if (process.env.RUN_DB_TESTS === 'true' && !dbName.endsWith('_test')) {
  throw new Error(
    `Tes basis data ditolak: ${dbName} bukan basis data tes (harus berakhiran _test).`,
  );
}