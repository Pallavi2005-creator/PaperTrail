import { Router } from 'express';
import { z } from 'zod';
import { ApiError } from '../errors';
import { isEmailDown, setEmailDown } from '../notifications/simulatedOutage';
import { listNotifications, sendAgain } from '../services/notifications';
import { requestRedis } from './requestRedis';
import { text } from './text';

const listQuery = z.object({ reference: text(50).toUpperCase().optional() });
const idParams = z.object({ id: z.coerce.number().int().positive().max(2_147_483_647) });
const outageBody = z.strictObject({ down: z.boolean() });

export const notificationsRouter = Router();

notificationsRouter.get('/', async (req, res) => {
  const { reference } = listQuery.parse(req.query);
  const [notifications, emailDown] = await Promise.all([
    listNotifications(reference),
    // Null means unknown: Redis is down, but the list comes from PostgreSQL and still works.
    isEmailDown(requestRedis).catch(() => null),
  ]);
  res.json({ emailDown, notifications });
});

notificationsRouter.post('/simulated-outage', async (req, res) => {
  const { down } = outageBody.parse(req.body);
  try {
    await setEmailDown(requestRedis, down);
  } catch {
    throw new ApiError(503, 'REDIS_DOWN', 'This switch needs Redis, which is not available now.');
  }
  res.json({ emailDown: down });
});

notificationsRouter.post('/:id/send-again', async (req, res) => {
  const { id } = idParams.parse(req.params);
  res.json(await sendAgain(id));
});
