import type { Order, OrderHistory } from '../generated/prisma/client';
import { getDueDate, getUrgency, isNeededBeforeDue } from '../rules/dueDates';
import { getAllowedActions } from '../rules/stages';
import { type IsoDate, toIsoDate } from '../rules/workingDays';

/** An order as the operations pages see it: what is stored, plus everything the rules work out. */
export function toOrderView(order: Order, today: IsoDate) {
  const receivedOn = toIsoDate(order.receivedOn);
  const neededBy = order.neededBy && toIsoDate(order.neededBy);
  const dueOn = getDueDate(order.service, receivedOn);

  return {
    reference: order.reference,
    customerName: order.customerName,
    email: order.email,
    service: order.service,
    stage: order.stage,
    stageSince: toIsoDate(order.stageSince),
    heldFrom: order.heldFrom,
    holdReason: order.holdReason,
    receivedOn,
    dueOn,
    neededBy,
    urgency: getUrgency(order.stage, dueOn, today),
    neededBeforeDue: isNeededBeforeDue(order.stage, neededBy, dueOn),
    chasedOn: order.chasedOn && toIsoDate(order.chasedOn),
    possibleDuplicate: order.possibleDuplicate,
    version: order.version,
  };
}

export type OrderView = ReturnType<typeof toOrderView>;

/** One order with its history (newest first) and the actions allowed now. */
export function toOrderDetail(order: Order & { history: OrderHistory[] }, today: IsoDate) {
  return {
    ...toOrderView(order, today),
    actions: getAllowedActions(order.stage),
    history: order.history.map((entry) => ({
      id: entry.id,
      type: entry.type,
      fromStage: entry.fromStage,
      toStage: entry.toStage,
      reason: entry.reason,
      changedBy: entry.changedBy,
      changedOn: toIsoDate(entry.changedOn),
      createdAt: entry.createdAt.toISOString(),
    })),
  };
}
