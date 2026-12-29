import { describe, expect, it } from 'vitest';
import { addWorkingDays, countWorkingDays } from '../../src/rules/workingDays';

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

describe('countWorkingDays', () => {
  it.each([
    ['2027-01-11', '2027-01-11', 0], // same day
    ['2027-01-08', '2027-01-11', 1], // Friday to Monday
    ['2027-01-08', '2027-01-10', 0], // Friday to Sunday
    ['2027-01-12', '2027-01-11', 0], // backwards
  ])('from %s to %s is %i', (start, end, expected) => {
    expect(countWorkingDays(start, end)).toBe(expected);
  });

  it('is the opposite of addWorkingDays', () => {
    expect(countWorkingDays('2026-12-24', addWorkingDays('2026-12-24', 10))).toBe(10);
  });
});
