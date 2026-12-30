import { config } from '../config';
import { db } from '../db';
import { rankOrders } from '../rules/priority';
import { getAllowedActions } from '../rules/stages';
import { toOrderView } from './orderView';

export async function getTodaysPicks() {
  const open = await db.order.findMany({ where: { stage: { not: 'DELIVERED' } } });
  const { picks, nextCount, nothingToDo } = rankOrders(
    open.map((order) => toOrderView(order, config.today)),
    config.today,
  );
  return {
    today: config.today,
    openCount: open.length,
    picks: picks.map(({ order, priority }) => ({
      ...order,
      actions: getAllowedActions(order.stage),
      priority,
    })),
    nextCount,
    nothingToDo: nothingToDo.map((order) => order.reference).sort(),
  };
}
