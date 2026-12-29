import { describe, expect, it } from 'vitest';
import { getCustomerSteps } from '../../src/rules/customerWording';

const states = (...args: Parameters<typeof getCustomerSteps>) =>
  getCustomerSteps(...args).map((step) => step.state);

describe('getCustomerSteps', () => {
  it('marks earlier steps done and the present one current', () => {
    expect(states('SUBMITTED', null)).toEqual(['DONE', 'DONE', 'CURRENT', 'NEXT', 'NEXT']);
  });

  it('shows a paused order at the stage it left', () => {
    expect(states('ON_HOLD', 'DOCS_CHECKED')).toEqual(['DONE', 'PAUSED', 'NEXT', 'NEXT', 'NEXT']);
  });

  it('marks every step done after delivery', () => {
    expect(states('DELIVERED', null)).toEqual(['DONE', 'DONE', 'DONE', 'DONE', 'DONE']);
  });
});
