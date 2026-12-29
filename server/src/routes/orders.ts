import { Router } from 'express';
import { z } from 'zod';
import { changeOrder, getOrder } from '../services/changeOrder';
import { listOrders } from '../services/listOrders';

/** PostgreSQL cannot store the null character, so refuse it here with a clear message. */
function text(maxLength: number) {
  return z
    .string()
    .trim()
    .max(maxLength, `must be ${maxLength} characters or fewer`)
    .refine((value) => !value.includes('\0'), 'contains a character that is not allowed');
}

const listQuery = z.object({
  stage: z.enum(['RECEIVED', 'DOCS_CHECKED', 'SUBMITTED', 'ISSUED', 'DELIVERED', 'ON_HOLD']).optional(),
  urgency: z.enum(['LATE', 'AT_RISK']).optional(),
  search: text(100).optional(),
});

const orderParams = z.object({ reference: text(50).toUpperCase() });

// Strict: an unknown field, such as "stage", is an error and not silently ignored.
const changeBody = z.strictObject({
  actor: text(80).min(1, 'is required'),
  version: z.int().positive(),
});
const holdBody = changeBody.extend({ reason: text(500).min(1, 'is required') });

export const ordersRouter = Router();

ordersRouter.get('/', async (req, res) => {
  res.json(await listOrders(listQuery.parse(req.query)));
});

ordersRouter.get('/:reference', async (req, res) => {
  const { reference } = orderParams.parse(req.params);
  res.json(await getOrder(reference));
});

ordersRouter.post('/:reference/advance', async (req, res) => {
  const { reference } = orderParams.parse(req.params);
  const { actor, version } = changeBody.parse(req.body);
  res.json(await changeOrder({ reference, actor, version, action: { type: 'ADVANCED' } }));
});

ordersRouter.post('/:reference/hold', async (req, res) => {
  const { reference } = orderParams.parse(req.params);
  const { actor, version, reason } = holdBody.parse(req.body);
  res.json(await changeOrder({ reference, actor, version, action: { type: 'HELD', reason } }));
});

ordersRouter.post('/:reference/resume', async (req, res) => {
  const { reference } = orderParams.parse(req.params);
  const { actor, version } = changeBody.parse(req.body);
  res.json(await changeOrder({ reference, actor, version, action: { type: 'RESUMED' } }));
});
