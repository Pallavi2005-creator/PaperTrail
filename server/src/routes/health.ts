import { Router } from 'express';
import { config } from '../config';
import { db } from '../db';

export const healthRouter = Router();

healthRouter.get('/', async (_req, res) => {
  const orders = await db.order.count();
  res.json({ status: 'ok', today: config.today, orders });
});
