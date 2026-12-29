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

/** Thrown when a move breaks a rule. The message is safe to show to the operations team. */
export class StageRuleError extends Error {
  override name = 'StageRuleError';
}

/** Moves an order to the next stage. */
export function advance(order: StageState): StageState {
  if (order.stage === 'ON_HOLD') {
    throw new StageRuleError('This order is on hold. Take it off hold before moving it.');
  }
  const next = STAGE_FLOW[STAGE_FLOW.indexOf(order.stage) + 1];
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
