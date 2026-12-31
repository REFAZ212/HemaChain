import process from 'node:process';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET =
  process.env.JWT_SECRET ?? 'test-secret-yang-panjangnya-lebih-dari-32-karakter';
process.env.PRODUCT_CONFIG =
  process.env.PRODUCT_CONFIG ?? 'configs/products/p1-bdrs-dasar.json';
process.env.DATABASE_URL =
  process.env.DATABASE_URL ??
  'postgresql://postgres:postgres@localhost:5432/hemachain_test?schema=public';
