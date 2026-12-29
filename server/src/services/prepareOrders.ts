import { z } from 'zod';

const service = z.enum(['POLICE_CERT', 'APOSTILLE', 'FINGERPRINT']);
const flowStage = z.enum(['RECEIVED', 'DOCS_CHECKED', 'SUBMITTED', 'ISSUED', 'DELIVERED']);

const rawOrderSchema = z.object({
  reference: z.string().trim().min(1),
  customerName: z.string().trim().min(1),
  email: z.string().trim().toLowerCase().pipe(z.email()),
  service,
  receivedOn: z.iso.date(),
  stage: z.enum([...flowStage.options, 'ON_HOLD']),
  stageSince: z.iso.date(),
  neededBy: z.iso.date().nullable(),
  heldFrom: flowStage.exclude(['DELIVERED']).nullable(),
  // May be missing on an on-hold order. We keep it missing; we never make one up.
  holdReason: z.string().trim().min(1).nullable(),
});

type CleanOrder = z.infer<typeof rawOrderSchema>;
export type PreparedOrder = CleanOrder & { possibleDuplicate: boolean };

/** Orders that share all three of these are probably the same request entered twice. */
function duplicateKey(order: CleanOrder): string {
  return [order.email, order.service, order.receivedOn].join('|');
}

/** Checks and tidies raw orders, and flags possible duplicates. Never drops an order. */
export function prepareOrders(raw: unknown): PreparedOrder[] {
  const orders = z.array(rawOrderSchema).parse(raw);

  const counts = new Map<string, number>();
  for (const order of orders) {
    const key = duplicateKey(order);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }

  return orders.map((order) => ({
    ...order,
    possibleDuplicate: (counts.get(duplicateKey(order)) ?? 0) > 1,
  }));
}
