import { Router } from 'express';
import { getTodaysPicks } from '../services/getTodaysPicks';

export const todayRouter = Router();

todayRouter.get('/', async (_req, res) => {
  res.json(await getTodaysPicks());
});
