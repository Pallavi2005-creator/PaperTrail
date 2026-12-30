import { Router } from 'express';
import { z } from 'zod';
import { changeOrder, getOrder } from '../services/changeOrder';
import { listOrders } from '../services/listOrders';
import { getStaff } from './requireStaff';
import { text } from './text';

const listQuery = z.object({
  stage: z.enum(['RECEIVED', 'DOCS_CHECKED', 'SUBMITTED', 'ISSUED', 'DELIVERED', 'ON_HOLD']).optional(),
  urgency: z.enum(['LATE', 'AT_RISK']).optional(),
  search: text(100).optional(),
});

const orderParams = z.object({ reference: text(50).toUpperCase() });

// Strict: an unknown field, such as "stage" or a name, is an error and not silently ignored.
const changeBody = z.strictObject({
  version: z.int().positive(),
});
const holdBody = changeBody.extend({ reason: text(500).min(1, 'is required') });
const chaseBody = changeBody.extend({ note: text(500).min(1, 'is required') });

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
  const { version } = changeBody.parse(req.body);
  res.json(await changeOrder({ reference, actor: getStaff(res).name, version, action: { type: 'ADVANCED' } }));
});

ordersRouter.post('/:reference/hold', async (req, res) => {
  const { reference } = orderParams.parse(req.params);
  const { version, reason } = holdBody.parse(req.body);
  res.json(await changeOrder({ reference, actor: getStaff(res).name, version, action: { type: 'HELD', reason } }));
});

ordersRouter.post('/:reference/resume', async (req, res) => {
  const { reference } = orderParams.parse(req.params);
  const { version } = changeBody.parse(req.body);
  res.json(await changeOrder({ reference, actor: getStaff(res).name, version, action: { type: 'RESUMED' } }));
});

ordersRouter.post('/:reference/chase', async (req, res) => {
  const { reference } = orderParams.parse(req.params);
  const { version, note } = chaseBody.parse(req.body);
  res.json(await changeOrder({ reference, actor: getStaff(res).name, version, action: { type: 'CHASED', note } }));
});
