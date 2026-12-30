import { describe, expect, it } from 'vitest';
import sampleOrders from '../../prisma/data/orders.json';
import { getDueDate } from '../../src/rules/dueDates';
import { type RankableOrder, rankOrders } from '../../src/rules/priority';
import { prepareOrders } from '../../src/services/prepareOrders';

const today = '2027-01-11'; // Monday

const samples: RankableOrder[] = prepareOrders(sampleOrders).map((order) => ({
  ...order,
  chasedOn: null,
  dueOn: getDueDate(order.service, order.receivedOn),
}));

/** An order the team can act on, due far in the future, unless a test says otherwise. */
function makeOrder(changes: Partial<RankableOrder> = {}): RankableOrder {
  return {
    reference: 'PT-1',
    stage: 'RECEIVED',
    receivedOn: '2027-01-11',
    dueOn: '2027-01-25',
    neededBy: null,
    stageSince: '2027-01-11',
    holdReason: null,
    chasedOn: null,
    possibleDuplicate: false,
    ...changes,
  };
}

function rankOne(changes: Partial<RankableOrder>, on = today) {
  return rankOrders([makeOrder(changes)], on).picks[0]?.priority;
}

describe('the sample orders', () => {
  const { picks, nextCount, nothingToDo } = rankOrders(samples, today);

  it('are picked in the agreed order, with the agreed scores', () => {
    expect(picks.map(({ order, priority }) => [order.reference, priority.score])).toEqual([
      ['PT-1010', 75],
      ['PT-1012', 70],
      ['PT-1009', 65],
      ['PT-1001', 60],
      ['PT-1002', 55],
      ['PT-1003', 50],
      ['PT-1007', 50],
      ['PT-1008', 50],
      ['PT-1011', 30],
      ['PT-1004', 15],
    ]);
  });

  it('leave out the one that is waiting on the outside office', () => {
    expect(nothingToDo.map((order) => order.reference)).toEqual(['PT-1006']);
    expect(nextCount).toBe(0);
  });

  it('give the same list whatever order they arrive in', () => {
    expect(rankOrders([...samples].reverse(), today).picks).toEqual(picks);
  });

  it('all have a reason and something to do', () => {
    for (const { priority } of picks) {
      expect(priority.reason).not.toBe('');
      expect(priority.action).not.toBe('');
      expect(priority.score).toBe(priority.urgencyPoints + priority.actionPoints);
    }
  });
});

describe('urgency points', () => {
  it.each([
    ['2027-01-08', 55, '1 working day late'],
    ['2027-01-01', 75, '6 working days late'], // 6 days would be 30 extra, but the most is 25
    ['2027-01-11', 40, 'Due today'],
    ['2027-01-12', 35, 'Due in 1 working day'],
    ['2027-01-13', 30, 'Due in 2 working days'],
    ['2027-01-14', 15, 'Due in 3 working days'],
    ['2027-01-18', 15, 'Due in 5 working days'],
    ['2027-01-19', 5, 'Due in 6 working days'],
  ])('due %s gives %i', (dueOn, points, reason) => {
    expect(rankOne({ dueOn })).toMatchObject({ urgencyPoints: points, reason });
  });

  it("uses the customer's date only when it is earlier", () => {
    expect(rankOne({ dueOn: '2027-01-25', neededBy: '2027-01-12' })).toMatchObject({
      urgencyPoints: 35,
      reason: 'The customer needs it in 1 working day',
    });
    expect(rankOne({ dueOn: '2027-01-12', neededBy: '2027-01-25' })).toMatchObject({
      urgencyPoints: 35,
      reason: 'Due in 1 working day',
    });
  });

  it('treats a weekend date as today when no working day is left before it', () => {
    const friday = '2027-01-15';
    expect(rankOne({ neededBy: '2027-01-16' }, friday)).toMatchObject({
      urgencyPoints: 40,
      reason: 'The customer needs it this weekend',
    });
  });
});

describe('what the team can do today', () => {
  it('puts an order that is ready to deliver above one that only needs chasing', () => {
    const chase = makeOrder({ reference: 'PT-1', stage: 'SUBMITTED', dueOn: '2027-01-08' });
    const deliver = makeOrder({ reference: 'PT-2', stage: 'ISSUED', dueOn: '2027-01-08' });
    const { picks } = rankOrders([chase, deliver], today);
    expect(picks.map(({ order }) => order.reference)).toEqual(['PT-2', 'PT-1']);
  });

  it.each([
    ['submitted, deadline 2 days away', { stage: 'SUBMITTED', dueOn: '2027-01-13' }, true],
    ['submitted, deadline 3 days away', { stage: 'SUBMITTED', dueOn: '2027-01-14' }, false],
    ['held for 3 days', { stage: 'ON_HOLD', holdReason: 'Scan', stageSince: '2027-01-06' }, true],
    ['held for 2 days', { stage: 'ON_HOLD', holdReason: 'Scan', stageSince: '2027-01-07' }, false],
    ['held today with no reason', { stage: 'ON_HOLD', holdReason: null }, true],
    ['held today, deadline passed', { stage: 'ON_HOLD', holdReason: 'Scan', dueOn: '2027-01-08' }, true],
    ['delivered late', { stage: 'DELIVERED', dueOn: '2027-01-08' }, false],
  ] as const)('%s', (_case, changes, expected) => {
    expect(rankOne(changes) !== undefined).toBe(expected);
  });

  it.each([
    ['chased today', '2027-01-11', false],
    ['chased 1 working day ago, over a weekend', '2027-01-08', false],
    ['chased 2 working days ago', '2027-01-07', true],
  ])('a late submitted order %s', (_case, chasedOn, expected) => {
    const priority = rankOne({ stage: 'SUBMITTED', dueOn: '2027-01-06', chasedOn });
    expect(priority !== undefined).toBe(expected);
    if (priority) expect(priority.action).toMatch(/Last asked 2 working days ago/);
  });

  it('warns about a possible duplicate before asking for work on it', () => {
    expect(rankOne({ possibleDuplicate: true })?.action).toMatch(/^Possible duplicate/);
  });
});

describe('the length of the list', () => {
  it('stops at 10 and says how many are next', () => {
    const many = Array.from({ length: 14 }, (_, i) => makeOrder({ reference: `PT-${10 + i}` }));
    const { picks, nextCount } = rankOrders(many, today);
    expect(picks).toHaveLength(10);
    expect(nextCount).toBe(4);
  });

  it('breaks ties by deadline, then received date, then reference', () => {
    const orders = [
      makeOrder({ reference: 'PT-4', dueOn: '2027-01-15' }),
      makeOrder({ reference: 'PT-3', dueOn: '2027-01-14' }),
      makeOrder({ reference: 'PT-2', dueOn: '2027-01-14' }),
      makeOrder({ reference: 'PT-1', dueOn: '2027-01-15', receivedOn: '2027-01-08' }),
    ];
    const references = rankOrders(orders, today).picks.map(({ order }) => order.reference);
    expect(references).toEqual(['PT-2', 'PT-3', 'PT-1', 'PT-4']);
  });

  it('can be empty', () => {
    expect(rankOrders([], today)).toEqual({ picks: [], nextCount: 0, nothingToDo: [] });
  });
});
