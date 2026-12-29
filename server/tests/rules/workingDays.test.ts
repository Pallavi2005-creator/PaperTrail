import { describe, expect, it } from 'vitest';
import { addWorkingDays } from '../../src/rules/workingDays';

describe('addWorkingDays', () => {
  it('counts the next working day as day 1', () => {
    expect(addWorkingDays('2027-01-11', 1)).toBe('2027-01-12'); // Monday to Tuesday
  });

  it('skips the weekend', () => {
    expect(addWorkingDays('2027-01-08', 1)).toBe('2027-01-11'); // Friday to Monday
  });

  it.each([
    ['Friday', '2027-01-01'],
    ['Saturday', '2027-01-02'],
    ['Sunday', '2027-01-03'],
  ])('makes Monday day 1 for an order received on a %s', (_day, receivedOn) => {
    expect(addWorkingDays(receivedOn, 1)).toBe('2027-01-04');
  });

  it('does not skip public holidays', () => {
    expect(addWorkingDays('2026-12-24', 1)).toBe('2026-12-25');
  });
});
