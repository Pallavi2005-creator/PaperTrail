import { config } from '../config';
import { db } from '../db';
import type { Stage } from '../rules/stages';
import { type OrderView, toOrderView } from './orderView';

export interface OrderFilters {
  stage?: Stage;
  urgency?: 'LATE' | 'AT_RISK';
  search?: string;
}

function matchesSearch(order: OrderView, search: string): boolean {
  const text = `${order.reference} ${order.customerName} ${order.email}`.toLowerCase();
  return text.includes(search.toLowerCase());
}

/** Open orders first, then the earliest due date. */
function compareOrders(a: OrderView, b: OrderView): number {
  return (
    Number(a.stage === 'DELIVERED') - Number(b.stage === 'DELIVERED') ||
    a.dueOn.localeCompare(b.dueOn) ||
    a.reference.localeCompare(b.reference)
  );
}

/**
 * Due dates are worked out, not stored, so late and at risk are filtered here and not in SQL.
 * That is fine for hundreds of orders. For many thousands, store the due date instead.
 */
export async function listOrders({ stage, urgency, search = '' }: OrderFilters) {
  const rows = await db.order.findMany({ where: { stage } });
  const matching = rows
    .map((order) => toOrderView(order, config.today))
    .filter((order) => matchesSearch(order, search));

  return {
    today: config.today,
    // Counted before the late or at-risk filter, so each filter button can show its number.
    counts: {
      all: matching.length,
      late: matching.filter((order) => order.urgency === 'LATE').length,
      atRisk: matching.filter((order) => order.urgency === 'AT_RISK').length,
    },
    orders: matching.filter((order) => !urgency || order.urgency === urgency).sort(compareOrders),
  };
}
