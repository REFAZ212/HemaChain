import type { BagEligibility } from '@prisma/client';

const NON_REACTIVE_PATTERN =
  /^(non[\s_-]*reactive|non[\s_-]*reaktif|negatif|negative|normal|tidak[\s_-]*reactive|tidak[\s_-]*reaktif)$/;
const REACTIVE_PATTERN = /(reactive|reaktif|positif|positive|invalid|gagal)/;

export function isReactiveResult(result: string): boolean {
  const normalized = result.trim().toLowerCase();
  if (!normalized) return false;
  if (NON_REACTIVE_PATTERN.test(normalized)) return false;
  return REACTIVE_PATTERN.test(normalized);
}

export function deriveBagEligibility(results: string[]): BagEligibility {
  if (results.length === 0) return 'PENDING';
  return results.some(isReactiveResult) ? 'NOT_ELIGIBLE' : 'ELIGIBLE';
}
