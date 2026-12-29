import { describe, expect, it } from 'vitest';
import sampleOrders from '../../prisma/data/orders.json';
import { config } from '../../src/config';
import { getDueDate, getUrgency, isNeededBeforeDue } from '../../src/rules/dueDates';
import { prepareOrders } from '../../src/services/prepareOrders';

describe('getDueDate', () => {
  it('uses the target of each service', () => {
    expect(getDueDate('FINGERPRINT', '2027-01-11')).toBe('2027-01-14');
    expect(getDueDate('APOSTILLE', '2027-01-11')).toBe('2027-01-20');
    expect(getDueDate('POLICE_CERT', '2027-01-11')).toBe('2027-01-25');
  });

  it('handles an order received at the weekend (PT-1006, a Saturday)', () => {
    expect(getDueDate('POLICE_CERT', '2027-01-02')).toBe('2027-01-15');
  });
});

describe('getUrgency', () => {
  const today = '2027-01-11'; // Monday

  it.each([
    ['2027-01-08', 'LATE'], // the last working day before today
    ['2027-01-11', 'AT_RISK'], // today
    ['2027-01-13', 'AT_RISK'], // 2 working days away
    ['2027-01-14', 'ON_TRACK'], // 3 working days away
  ])('an open order due on %s is %s', (dueOn, expected) => {
    expect(getUrgency('RECEIVED', dueOn, today)).toBe(expected);
  });

  it('counts working days, not calendar days, for at risk', () => {
    const friday = '2027-01-15';
    expect(getUrgency('RECEIVED', '2027-01-19', friday)).toBe('AT_RISK'); // Tuesday
    expect(getUrgency('RECEIVED', '2027-01-20', friday)).toBe('ON_TRACK'); // Wednesday
  });

  it('is never late once delivered', () => {
    expect(getUrgency('DELIVERED', '2026-12-30', today)).toBe('DELIVERED');
  });

  it('still counts an order on hold as late', () => {
    expect(getUrgency('ON_HOLD', '2027-01-06', today)).toBe('LATE');
  });
});

describe('sample orders on 11 January 2027', () => {
  const orders = prepareOrders(sampleOrders);

  function referencesWith(urgency: string) {
    return orders
      .filter((o) => getUrgency(o.stage, getDueDate(o.service, o.receivedOn), config.today) === urgency)
      .map((o) => o.reference);
  }

  it('sorts every order into the expected group', () => {
    expect(config.today).toBe('2027-01-11');
    expect(referencesWith('LATE')).toEqual(['PT-1001', 'PT-1009', 'PT-1010', 'PT-1012']);
    expect(referencesWith('AT_RISK')).toEqual(['PT-1002', 'PT-1003', 'PT-1007', 'PT-1008']);
    expect(referencesWith('ON_TRACK')).toEqual(['PT-1004', 'PT-1006', 'PT-1011']);
    expect(referencesWith('DELIVERED')).toEqual(['PT-1005']);
  });
});

describe('isNeededBeforeDue', () => {
  it.each([
    ['the day before the due date', 'RECEIVED', '2027-01-12', true],
    ['on the due date', 'RECEIVED', '2027-01-13', false],
    ['no needed-by date', 'RECEIVED', null, false],
    ['already delivered', 'DELIVERED', '2027-01-12', false],
  ] as const)('%s', (_case, stage, neededBy, expected) => {
    expect(isNeededBeforeDue(stage, neededBy, '2027-01-13')).toBe(expected);
  });
});
