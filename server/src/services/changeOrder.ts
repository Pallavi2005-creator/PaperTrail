import { config } from '../config';
import { db } from '../db';
import { ApiError } from '../errors';
import { advance, chase, hold, resume, type StageState } from '../rules/stages';
import { fromIsoDate } from '../rules/workingDays';
import { toOrderDetail } from './orderView';

export type OrderAction =
  | { type: 'ADVANCED' }
  | { type: 'HELD'; reason: string }
  | { type: 'RESUMED' }
  | { type: 'CHASED'; note: string };

export interface ChangeRequest {
  reference: string;
  action: OrderAction;
  /** The version of the order the person was looking at. */
  version: number;
  /** The name of the signed-in person. */
  actor: string;
}

const withHistory = { history: { orderBy: { id: 'desc' } } } as const;

function applyRules(order: StageState, action: OrderAction): StageState {
  switch (action.type) {
    case 'ADVANCED':
      return advance(order);
    case 'HELD':
      return hold(order, action.reason);
    case 'RESUMED':
      return resume(order);
    case 'CHASED':
      return chase(order);
  }
}

/** What the person typed, for the changes that need it. */
function getReason(action: OrderAction): string | null {
  if (action.type === 'HELD') return action.reason;
  if (action.type === 'CHASED') return action.note;
  return null;
}

function notFound(): ApiError {
  return new ApiError(404, 'NOT_FOUND', 'There is no order with this reference.');
}

function staleOrder(): ApiError {
  return new ApiError(
    409,
    'STALE_ORDER',
    'This order has changed since you opened it. Check its current stage and try again.',
  );
}

export async function getOrder(reference: string) {
  const order = await db.order.findUnique({ where: { reference }, include: withHistory });
  if (!order) throw notFound();
  return toOrderDetail(order, config.today);
}

/**
 * Changes the order, writes its history and queues the customer's notification together:
 * either all three are saved or none is. Only PostgreSQL is used here, never Redis, so
 * orders can still be changed when Redis is down.
 */
export async function changeOrder({ reference, action, version, actor }: ChangeRequest) {
  return db.$transaction(async (tx) => {
    const order = await tx.order.findUnique({ where: { reference } });
    if (!order) throw notFound();
    if (order.version !== version) throw staleOrder();

    const next = applyRules(order, action);
    const today = fromIsoDate(config.today);
    const isChase = action.type === 'CHASED';

    // Two requests can both pass the check above at the same moment. Only one of them can
    // match the version here, because the first one to finish changes it.
    const { count } = await tx.order.updateMany({
      where: { id: order.id, version },
      data: {
        stage: next.stage,
        heldFrom: next.heldFrom,
        holdReason: next.holdReason,
        stageSince: isChase ? order.stageSince : today,
        chasedOn: isChase ? today : null,
        version: { increment: 1 },
      },
    });
    if (count === 0) throw staleOrder();

    await tx.orderHistory.create({
      data: {
        orderId: order.id,
        type: action.type,
        fromStage: order.stage,
        toStage: next.stage,
        reason: getReason(action),
        changedBy: actor,
        changedOn: today,
        // The worker finds this row and sends the notification. See src/notifications.
        // Nothing changes for the customer when we chase, so they get no message.
        outbox: isChase ? undefined : { create: {} },
      },
    });

    const updated = await tx.order.findUniqueOrThrow({ where: { id: order.id }, include: withHistory });
    return toOrderDetail(updated, config.today);
  });
}
