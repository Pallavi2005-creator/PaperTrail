import sampleOrders from '../../prisma/data/orders.json';
import { db } from '../db';
import { fromIsoDate } from '../rules/workingDays';
import { prepareOrders } from './prepareOrders';

/** Replaces everything in the database with the sample orders. */
export async function loadSampleOrders(): Promise<void> {
  const orders = prepareOrders(sampleOrders);

  await db.$transaction([
    db.orderHistory.deleteMany(),
    db.order.deleteMany(),
    db.order.createMany({
      data: orders.map((order) => ({
        ...order,
        receivedOn: fromIsoDate(order.receivedOn),
        stageSince: fromIsoDate(order.stageSince),
        neededBy: order.neededBy ? fromIsoDate(order.neededBy) : null,
      })),
    }),
  ]);
}
