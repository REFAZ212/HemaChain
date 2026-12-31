import { PrismaClient } from '@prisma/client';
import process from 'node:process';
import { loadRootEnv, parseEnv } from './config/env.js';
import { ConfigValidationError, loadProductConfig } from './config/product-config.loader.js';
import { createProductRuntime } from './config/product-runtime.js';
import { createApp } from './core/app.js';
import { featureModules } from './modules/index.js';

loadRootEnv();

function fail(message: string): never {
  console.error(message);
  process.exit(1);
}

let env;
try {
  env = parseEnv();
} catch (error) {
  const detail = error instanceof Error ? error.message : String(error);
  fail(`Konfigurasi lingkungan tidak valid: ${detail}`);
}

let config;
try {
  config = loadProductConfig(env.PRODUCT_CONFIG);
} catch (error) {
  if (error instanceof ConfigValidationError) {
    fail(`Konfigurasi produk tidak valid:\n- ${error.errors.join('\n- ')}`);
  }
  fail(error instanceof Error ? error.message : String(error));
}

const runtime = createProductRuntime(config);
const prisma = new PrismaClient();
const app = createApp({
  prisma,
  runtime,
  jwtSecret: env.JWT_SECRET,
  modules: featureModules,
});

const server = app.listen(env.PORT, () => {
  console.info(
    `HemaChain (${runtime.config.product}) berjalan di http://localhost:${env.PORT}`,
  );
});

async function shutdown(signal: string): Promise<void> {
  console.info(`Menerima ${signal}, menutup server...`);
  server.close(() => {
    void prisma.$disconnect().finally(() => process.exit(0));
  });
}

process.on('SIGINT', () => void shutdown('SIGINT'));
process.on('SIGTERM', () => void shutdown('SIGTERM'));
