/** The stages in the order they happen. An order moves one step at a time. */
export const STAGE_FLOW = ['RECEIVED', 'DOCS_CHECKED', 'SUBMITTED', 'ISSUED', 'DELIVERED'] as const;

export type FlowStage = (typeof STAGE_FLOW)[number];
export type Stage = FlowStage | 'ON_HOLD';

/** The part of an order that changes when it moves. */
export interface StageState {
  stage: Stage;
  heldFrom: Stage | null;
  holdReason: string | null;
}

export interface AllowedActions {
  /** The stage the order can move to now, or null if it cannot move. */
  advanceTo: Stage | null;
  canHold: boolean;
  canResume: boolean;
  /** The order is waiting on someone else, so the team can ask for an update. */
  canChase: boolean;
}

/** Thrown when a move breaks a rule. The message is safe to show to the operations team. */
export class StageRuleError extends Error {
  override name = 'StageRuleError';
}

function nextStage(stage: Stage): Stage | null {
  if (stage === 'ON_HOLD') return null;
  return STAGE_FLOW[STAGE_FLOW.indexOf(stage) + 1] ?? null;
}

/** What can be done with an order now, so the pages know which buttons to show. */
export function getAllowedActions(stage: Stage): AllowedActions {
  return {
    advanceTo: nextStage(stage),
    canHold: stage !== 'ON_HOLD' && stage !== 'DELIVERED',
    canResume: stage === 'ON_HOLD',
    canChase: stage === 'SUBMITTED' || stage === 'ON_HOLD',
  };
}

/** Moves an order to the next stage. */
export function advance(order: StageState): StageState {
  if (order.stage === 'ON_HOLD') {
    throw new StageRuleError('This order is on hold. Take it off hold before moving it.');
  }
  const next = nextStage(order.stage);
  if (!next) {
    throw new StageRuleError('This order is already delivered.');
  }
  return { stage: next, heldFrom: null, holdReason: null };
}

/** Puts an order on hold and remembers the stage it left. */
export function hold(order: StageState, reason: string): StageState {
  if (order.stage === 'ON_HOLD') {
    throw new StageRuleError('This order is already on hold.');
  }
  if (order.stage === 'DELIVERED') {
    throw new StageRuleError('A delivered order cannot be put on hold.');
  }
  const holdReason = reason.trim();
  if (!holdReason) {
    throw new StageRuleError('A reason is required to put an order on hold.');
  }
  return { stage: 'ON_HOLD', heldFrom: order.stage, holdReason };
}

/** Takes an order off hold, back to the stage it left. */
export function resume(order: StageState): StageState {
  if (order.stage !== 'ON_HOLD') {
    throw new StageRuleError('This order is not on hold.');
  }
  if (!order.heldFrom) {
    throw new StageRuleError('The stage this order was held from is unknown.');
  }
  return { stage: order.heldFrom, heldFrom: null, holdReason: null };
}

/** Checks that asking for an update makes sense. The stage does not change. */
export function chase(order: StageState): StageState {
  if (!getAllowedActions(order.stage).canChase) {
    throw new StageRuleError('Only a submitted order or an order on hold can be chased.');
  }
  return order;
}
