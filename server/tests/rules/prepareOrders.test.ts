import { describe, expect, it } from 'vitest';
import sampleOrders from '../../prisma/data/orders.json';
import { prepareOrders } from '../../src/services/prepareOrders';

const orders = prepareOrders(sampleOrders);
const find = (reference: string) => orders.find((order) => order.reference === reference);

describe('prepareOrders', () => {
  it('keeps all 12 orders', () => {
    expect(orders).toHaveLength(12);
  });

  it('trims and lowercases emails', () => {
    expect(find('PT-1003')?.email).toBe('mei.tanaka@example.com');
  });

  it('flags only PT-1007 and PT-1008 as possible duplicates', () => {
    const flagged = orders.filter((order) => order.possibleDuplicate);
    expect(flagged.map((order) => order.reference)).toEqual(['PT-1007', 'PT-1008']);
  });

  it('leaves the hold reason of PT-1009 missing', () => {
    expect(find('PT-1009')).toMatchObject({ stage: 'ON_HOLD', holdReason: null });
  });

  it('rejects a date that does not exist', () => {
    expect(() => prepareOrders([{ ...sampleOrders[0], receivedOn: '2027-02-30' }])).toThrow();
  });
});
