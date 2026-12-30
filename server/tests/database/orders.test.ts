import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { app } from '../../src/app';
import { db } from '../../src/db';
import { changeOrder } from '../../src/services/changeOrder';
import { loadSampleOrders } from '../../src/services/loadSampleOrders';

beforeEach(loadSampleOrders);
afterAll(() => db.$disconnect());

const api = request(app);
const actor = 'Ravi';

async function listReferences(query: string): Promise<string[]> {
  const response = await api.get(`/api/orders${query}`).expect(200);
  return response.body.orders.map((order: { reference: string }) => order.reference);
}

async function getOrder(reference: string) {
  return (await api.get(`/api/orders/${reference}`).expect(200)).body;
}

function post(reference: string, action: string, body: object) {
  return api.post(`/api/orders/${reference}/${action}`).send(body);
}

/** Sends a bad request, checks the error, and checks that nothing was saved. */
async function expectRejected(
  [reference, action, body]: [string, string, object],
  status: number,
  code: string,
) {
  const before = await getOrder(reference);
  const response = await post(reference, action, body);
  expect(response.status).toBe(status);
  expect(response.body.error.code).toBe(code);
  expect(await getOrder(reference)).toEqual(before);
}

describe('GET /api/orders', () => {
  it('lists open orders by due date, then delivered ones', async () => {
    const references = await listReferences('');
    expect(references).toHaveLength(12);
    expect(references[0]).toBe('PT-1009');
    expect(references.at(-1)).toBe('PT-1005');
  });

  it('filters by late and at risk', async () => {
    expect((await listReferences('?urgency=LATE')).sort()).toEqual(['PT-1001', 'PT-1009', 'PT-1010', 'PT-1012']);
    expect((await listReferences('?urgency=AT_RISK')).sort()).toEqual(['PT-1002', 'PT-1003', 'PT-1007', 'PT-1008']);
  });

  it('combines filters, and counts before the late or at-risk filter', async () => {
    const { body } = await api.get('/api/orders?stage=ON_HOLD&urgency=LATE').expect(200);
    expect(body.orders).toHaveLength(1);
    expect(body.orders[0]).toMatchObject({ reference: 'PT-1009', holdReason: null });
    expect(body.counts).toEqual({ all: 2, late: 1, atRisk: 0 });
  });

  it('searches reference, name and email, ignoring capitals', async () => {
    expect(await listReferences('?search=pt-1004')).toEqual(['PT-1004']);
    expect(await listReferences('?search=priya')).toEqual(['PT-1007', 'PT-1008']);
    expect(await listReferences('?search=mei.tanaka%40')).toEqual(['PT-1003']);
    expect(await listReferences('?search=%25')).toEqual([]); // % is not a wildcard
  });

  it('warns only when an order is needed before it is due', async () => {
    const { body } = await api.get('/api/orders').expect(200);
    const warned = body.orders.filter((order: { neededBeforeDue: boolean }) => order.neededBeforeDue);
    expect(warned.map((order: { reference: string }) => order.reference)).toEqual(['PT-1007', 'PT-1008', 'PT-1011']);
  });

  it.each(['?stage=LOST', '?urgency=SOON', '?search=a&search=b'])('rejects %s', async (query) => {
    const response = await api.get(`/api/orders${query}`);
    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('INVALID_REQUEST');
  });
});

describe('GET /api/today', () => {
  it('gives the picks with their scores, and changes when an order moves', async () => {
    const before = await api.get('/api/today').expect(200);
    expect(before.body).toMatchObject({ openCount: 11, nextCount: 0, nothingToDo: ['PT-1006'] });
    expect(before.body.picks).toHaveLength(10);
    expect(before.body.picks[0]).toMatchObject({ reference: 'PT-1010', priority: { score: 75 } });

    await post('PT-1010', 'advance', { actor, version: 1 }).expect(200); // Delivered.
    const after = await api.get('/api/today').expect(200);
    expect(after.body.picks[0].reference).toBe('PT-1012');
    expect(after.body.openCount).toBe(10);
  });
});

describe('changing an order', () => {
  it('advances one stage and records who did it', async () => {
    const response = await post('PT-1001', 'advance', { actor: ' Ravi ', version: 1 }).expect(200);
    expect(response.body).toMatchObject({ stage: 'ISSUED', stageSince: '2027-01-11', version: 2 });
    expect(response.body.history).toHaveLength(1);
    expect(response.body.history[0]).toMatchObject({
      type: 'ADVANCED',
      fromStage: 'SUBMITTED',
      toStage: 'ISSUED',
      changedBy: 'Ravi',
      changedOn: '2027-01-11',
    });
  });

  it('holds an order, then returns it to the stage it left', async () => {
    const held = await post('PT-1001', 'hold', { actor, version: 1, reason: 'Form missing' }).expect(200);
    expect(held.body).toMatchObject({ stage: 'ON_HOLD', heldFrom: 'SUBMITTED', holdReason: 'Form missing' });

    const resumed = await post('PT-1001', 'resume', { actor, version: 2 }).expect(200);
    expect(resumed.body).toMatchObject({ stage: 'SUBMITTED', heldFrom: null, holdReason: null });
    // The reason is still in the history, newest first.
    expect(resumed.body.history.map((entry: { reason: string | null }) => entry.reason)).toEqual([null, 'Form missing']);
  });
});

describe('chasing an order', () => {
  it('saves the note, keeps the stage and sends the customer nothing', async () => {
    const note = 'Office says Thursday';
    const { body } = await post('PT-1001', 'chase', { actor, version: 1, note }).expect(200);
    expect(body).toMatchObject({
      stage: 'SUBMITTED',
      stageSince: '2026-12-30',
      chasedOn: '2027-01-11',
      version: 2,
    });
    expect(body.history[0]).toMatchObject({ type: 'CHASED', reason: note, changedBy: actor });
    expect(await db.outbox.count()).toBe(0);
  });

  it("takes the order off Today's 10", async () => {
    await post('PT-1001', 'chase', { actor, version: 1, note: 'Called' }).expect(200);
    const { body } = await api.get('/api/today').expect(200);
    expect(body.picks.map((pick: { reference: string }) => pick.reference)).not.toContain('PT-1001');
    expect(body.nothingToDo).toEqual(['PT-1001', 'PT-1006']);
  });

  it('keeps the hold and its reason when an order on hold is chased', async () => {
    const { body } = await post('PT-1004', 'chase', { actor, version: 1, note: 'Emailed' }).expect(200);
    expect(body).toMatchObject({
      stage: 'ON_HOLD',
      heldFrom: 'RECEIVED',
      holdReason: 'Passport scan unreadable',
      stageSince: '2027-01-06',
    });
  });

  it('forgets the chase when the order moves', async () => {
    await post('PT-1001', 'chase', { actor, version: 1, note: 'Called' }).expect(200);
    const { body } = await post('PT-1001', 'advance', { actor, version: 2 }).expect(200);
    expect(body).toMatchObject({ stage: 'ISSUED', chasedOn: null });
  });
});

describe('invalid calls change nothing', () => {
  it.each([
    ['advancing a delivered order', 'PT-1005', 'advance', {}],
    ['advancing an order on hold', 'PT-1004', 'advance', {}],
    ['holding a delivered order', 'PT-1005', 'hold', { reason: 'Why not' }],
    ['holding an order twice', 'PT-1004', 'hold', { reason: 'Again' }],
    ['resuming an order that is not on hold', 'PT-1001', 'resume', {}],
    ['chasing an order the team can move itself', 'PT-1002', 'chase', { note: 'Called' }],
    ['chasing a delivered order', 'PT-1005', 'chase', { note: 'Called' }],
  ])('rule broken: %s', async (_case, reference, action, extra) => {
    await expectRejected([reference, action, { actor, version: 1, ...extra }], 422, 'RULE_BROKEN');
  });

  it.each([
    ['hold without a reason', 'hold', { actor, version: 1 }],
    ['hold with a blank reason', 'hold', { actor, version: 1, reason: '   ' }],
    ['chase without a note', 'chase', { actor, version: 1 }],
    ['no actor', 'advance', { version: 1 }],
    ['a blank actor', 'advance', { actor: ' ', version: 1 }],
    ['no version', 'advance', { actor }],
    ['a version sent as text', 'advance', { actor, version: '1' }],
    ['trying to choose the stage', 'advance', { actor, version: 1, stage: 'DELIVERED' }],
    ['a null character in the reason', 'hold', { actor, version: 1, reason: 'a\0b' }],
  ])('bad request: %s', async (_case, action, body) => {
    await expectRejected(['PT-1001', action, body], 400, 'INVALID_REQUEST');
  });

  it('rejects broken JSON and a missing body', async () => {
    const broken = await api.post('/api/orders/PT-1001/advance').type('json').send('{oops');
    expect(broken.status).toBe(400);
    const missing = await api.post('/api/orders/PT-1001/advance');
    expect(missing.status).toBe(400);
  });

  it('answers 404 for an unknown order', async () => {
    await api.get('/api/orders/PT-9999').expect(404);
    await post('PT-9999', 'advance', { actor, version: 1 }).expect(404);
  });
});

describe('stale and repeated changes', () => {
  it('rejects a change made from an out-of-date page', async () => {
    await post('PT-1002', 'advance', { actor, version: 1 }).expect(200);
    await expectRejected(['PT-1002', 'advance', { actor, version: 1 }], 409, 'STALE_ORDER');
  });

  it('accepts only one of several clicks sent at the same moment', async () => {
    const clicks = Array.from({ length: 5 }, () => post('PT-1002', 'advance', { actor, version: 1 }));
    const statuses = (await Promise.all(clicks)).map((response) => response.status);
    expect(statuses.sort()).toEqual([200, 409, 409, 409, 409]);

    const order = await getOrder('PT-1002');
    expect(order.stage).toBe('SUBMITTED');
    expect(order.history).toHaveLength(1);
  });

  it('does not move the order or queue a notification if the history cannot be saved', async () => {
    // The database refuses a blank name in the history, after the order was already updated.
    const change = changeOrder({ reference: 'PT-1002', action: { type: 'ADVANCED' }, version: 1, actor: ' ' });
    await expect(change).rejects.toThrow('history_changed_by_not_blank');
    expect(await getOrder('PT-1002')).toMatchObject({ stage: 'DOCS_CHECKED', version: 1, history: [] });
    expect(await db.outbox.count()).toBe(0);
  });
});
