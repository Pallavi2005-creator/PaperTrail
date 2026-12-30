import { describe, expect, it } from 'vitest';
import {
  advance,
  chase,
  getAllowedActions,
  hold,
  resume,
  STAGE_FLOW,
  type Stage,
  type StageState,
} from '../../src/rules/stages';

function at(stage: Stage): StageState {
  return { stage, heldFrom: null, holdReason: null };
}

const heldAtSubmitted: StageState = {
  stage: 'ON_HOLD',
  heldFrom: 'SUBMITTED',
  holdReason: 'Waiting for the customer',
};

describe('advance', () => {
  it('goes through all five stages, one step at a time', () => {
    let order = at('RECEIVED');
    const visited = [order.stage];
    while (order.stage !== 'DELIVERED') {
      order = advance(order);
      visited.push(order.stage);
    }
    expect(visited).toEqual(STAGE_FLOW);
  });

  it('rejects a delivered order', () => {
    expect(() => advance(at('DELIVERED'))).toThrow('already delivered');
  });

  it('rejects an order on hold', () => {
    expect(() => advance(heldAtSubmitted)).toThrow('on hold');
  });
});

describe('hold and resume', () => {
  it.each(['RECEIVED', 'DOCS_CHECKED', 'SUBMITTED', 'ISSUED'] as const)(
    'returns to %s after a hold',
    (stage) => {
      const held = hold(at(stage), '  Passport scan unreadable ');
      expect(held).toEqual({
        stage: 'ON_HOLD',
        heldFrom: stage,
        holdReason: 'Passport scan unreadable',
      });
      expect(resume(held)).toEqual(at(stage));
    },
  );

  it.each(['', '   '])('rejects a hold with an empty reason (%j)', (reason) => {
    expect(() => hold(at('RECEIVED'), reason)).toThrow('reason is required');
  });

  it('rejects holding a delivered order', () => {
    expect(() => hold(at('DELIVERED'), 'Any reason')).toThrow('delivered');
  });

  it('rejects holding an order twice, which would lose the stage it left', () => {
    expect(() => hold(heldAtSubmitted, 'Another reason')).toThrow('already on hold');
  });

  it('rejects resuming an order that is not on hold', () => {
    expect(() => resume(at('SUBMITTED'))).toThrow('not on hold');
  });

  it('can resume an order whose hold reason is missing (PT-1009)', () => {
    const order: StageState = { stage: 'ON_HOLD', heldFrom: 'DOCS_CHECKED', holdReason: null };
    expect(resume(order).stage).toBe('DOCS_CHECKED');
  });
});

describe('getAllowedActions', () => {
  // The buttons and the rules must agree, or the page would offer a move the server rejects.
  it.each([...STAGE_FLOW, 'ON_HOLD'] as const)('matches what the rules accept at %s', (stage) => {
    const order: StageState = stage === 'ON_HOLD' ? heldAtSubmitted : at(stage);
    const actions = getAllowedActions(stage);
    const accepts = (move: () => unknown) => {
      try {
        move();
        return true;
      } catch {
        return false;
      }
    };
    expect(actions.advanceTo !== null).toBe(accepts(() => advance(order)));
    expect(actions.canHold).toBe(accepts(() => hold(order, 'A reason')));
    expect(actions.canResume).toBe(accepts(() => resume(order)));
    expect(actions.canChase).toBe(accepts(() => chase(order)));
  });
});
