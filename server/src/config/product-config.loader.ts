import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';
import { ZodError } from 'zod';
import { validateFeatureModel } from './feature-model.js';
import { productConfigSchema, type ProductConfig } from './product-config.schema.js';

const moduleDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(moduleDir, '../../../');

export class ConfigValidationError extends Error {
  readonly errors: string[];

  constructor(message: string, errors: string[] = [message]) {
    super(message);
    this.name = 'ConfigValidationError';
    this.errors = errors;
  }
}

export function resolveConfigPath(productConfigPath: string): string {
  const candidates = [
    path.resolve(process.cwd(), productConfigPath),
    path.resolve(repoRoot, productConfigPath),
    path.resolve(process.cwd(), '..', productConfigPath),
  ];
  const found = candidates.find((candidate) => existsSync(candidate));
  return found ?? candidates[0]!;
}

function formatZodError(error: ZodError): string[] {
  return error.issues.map((issue) => {
    const field = issue.path.length > 0 ? issue.path.join('.') : 'konfigurasi';
    return `${field}: ${issue.message}`;
  });
}

export function parseProductConfig(input: unknown): ProductConfig {
  const parsed = productConfigSchema.safeParse(input);
  if (!parsed.success) {
    throw new ConfigValidationError(
      'Konfigurasi produk tidak valid',
      formatZodError(parsed.error),
    );
  }

  const violations = validateFeatureModel(parsed.data);
  if (violations.length > 0) {
    throw new ConfigValidationError(
      violations.map((violation) => violation.message).join('; '),
      violations.map((violation) => violation.message),
    );
  }

  return parsed.data;
}

export function loadProductConfig(productConfigPath: string): ProductConfig {
  const absolutePath = resolveConfigPath(productConfigPath);
  if (!existsSync(absolutePath)) {
    throw new ConfigValidationError(
      `File konfigurasi produk tidak ditemukan: ${productConfigPath}`,
    );
  }

  let raw: unknown;
  try {
    raw = JSON.parse(readFileSync(absolutePath, 'utf8'));
  } catch (error) {
    throw new ConfigValidationError(
      `File konfigurasi produk tidak dapat dibaca: ${productConfigPath}`,
      [error instanceof Error ? error.message : 'JSON tidak valid'],
    );
  }

  return parseProductConfig(raw);
}
