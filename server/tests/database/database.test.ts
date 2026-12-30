import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { app } from '../../src/app';
import { db } from '../../src/db';
import { fromIsoDate, toIsoDate } from '../../src/rules/workingDays';
import { loadSampleOrders } from '../../src/services/loadSampleOrders';

beforeEach(loadSampleOrders);
afterAll(() => db.$disconnect());

const findOrder = (reference: string) => db.order.findUniqueOrThrow({ where: { reference } });

describe('loading the sample orders', () => {
  it('can run twice without creating copies', async () => {
    await loadSampleOrders();
    expect(await db.order.count()).toBe(12);
  });

  it('stores dates without shifting them by a day', async () => {
    const order = await findOrder('PT-1002');
    expect(toIsoDate(order.receivedOn)).toBe('2026-12-31');
    // Ask PostgreSQL directly too, in case writing and reading shift by the same amount.
    const rows = await db.$queryRaw`SELECT received_on::text FROM orders WHERE reference = 'PT-1002'`;
    expect(rows).toEqual([{ received_on: '2026-12-31' }]);
  });
});

describe('database constraints', () => {
  const update = (reference: string, data: Parameters<typeof db.order.update>[0]['data']) =>
    db.order.update({ where: { reference }, data });

  it('rejects a hold that does not say which stage the order left', async () => {
    await expect(update('PT-1001', { stage: 'ON_HOLD' })).rejects.toThrow('orders_held_from_only_on_hold');
  });

  it('rejects an email that was not cleaned', async () => {
    await expect(update('PT-1001', { email: ' Asha@Example.com' })).rejects.toThrow('orders_email_is_clean');
  });

  it('rejects a hold without a reason in the history', async () => {
    const order = await findOrder('PT-1001');
    const entry = {
      orderId: order.id,
      type: 'HELD',
      fromStage: 'SUBMITTED',
      toStage: 'ON_HOLD',
      changedBy: 'Test',
      changedOn: fromIsoDate('2027-01-11'),
    } as const;
    await expect(db.orderHistory.create({ data: entry })).rejects.toThrow('history_reason_for_holds_and_chases');
    await expect(db.orderHistory.create({ data: { ...entry, reason: 'Missing form' } })).resolves.toBeTruthy();
  });
});

describe('GET /api/health', () => {
  it('reports the date in use and the number of orders', async () => {
    const response = await request(app).get('/api/health');
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: 'ok', today: '2027-01-11', orders: 12 });
  });

  it('answers 404 in JSON for an unknown address', async () => {
    const response = await request(app).get('/api/nope');
    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe('NOT_FOUND');
  });
});
