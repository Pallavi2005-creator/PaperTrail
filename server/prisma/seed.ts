import { config } from '../src/config';
import { db } from '../src/db';
import { getDueDate, getUrgency } from '../src/rules/dueDates';
import { toIsoDate } from '../src/rules/workingDays';
import { loadSampleOrders } from '../src/services/loadSampleOrders';

try {
  await loadSampleOrders();

  // Read the orders back and print them, so the result is easy to check by eye.
  const orders = await db.order.findMany({ orderBy: { reference: 'asc' } });
  console.log(`Loaded ${orders.length} orders. Today is ${config.today}.`);
  console.table(
    orders.map((order) => {
      const dueOn = getDueDate(order.service, toIsoDate(order.receivedOn));
      const notes = [];
      if (order.stage === 'ON_HOLD') notes.push(`Hold reason: ${order.holdReason ?? 'MISSING'}`);
      if (order.possibleDuplicate) notes.push('Possible duplicate');
      return {
        reference: order.reference,
        service: order.service,
        stage: order.stage,
        dueOn,
        status: getUrgency(order.stage, dueOn, config.today),
        notes: notes.join('; '),
      };
    }),
  );
} finally {
  await db.$disconnect();
}
