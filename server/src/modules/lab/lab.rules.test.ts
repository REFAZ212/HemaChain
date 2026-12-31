import { describe, expect, it } from 'vitest';
import { deriveBagEligibility, isReactiveResult } from './lab.rules.js';

describe('FR-LAB-02 aturan kelayakan kantong', () => {
  it('mengenali hasil uji reaktif dan non-reaktif', () => {
    expect(isReactiveResult('NON_REACTIVE')).toBe(false);
    expect(isReactiveResult('non-reaktif')).toBe(false);
    expect(isReactiveResult('Negatif')).toBe(false);
    expect(isReactiveResult('REACTIVE')).toBe(true);
    expect(isReactiveResult('reaktif')).toBe(true);
    expect(isReactiveResult('Positif')).toBe(true);
  });

  it('menentukan status PENDING, ELIGIBLE, dan NOT_ELIGIBLE', () => {
    expect(deriveBagEligibility([])).toBe('PENDING');
    expect(deriveBagEligibility(['NON_REACTIVE', 'Negatif'])).toBe('ELIGIBLE');
    expect(deriveBagEligibility(['NON_REACTIVE', 'REACTIVE'])).toBe('NOT_ELIGIBLE');
  });
});
