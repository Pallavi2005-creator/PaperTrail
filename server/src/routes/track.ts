import { Router } from 'express';
import { z } from 'zod';
import { connectForRequests } from '../redis';
import { trackOrder } from '../services/trackOrder';
import { rateLimit } from './rateLimit';
import { text } from './text';

export const TRACK_LIMIT = { name: 'track', max: 10, windowSeconds: 60 };

export const trackRedis = connectForRequests();

const trackBody = z.strictObject({
  reference: text(50).min(1, 'is required').toUpperCase(),
  email: text(254).min(1, 'is required').toLowerCase(),
});

export const trackRouter = Router();

// POST, not GET, so the email never appears in an address, a browser history or a server log.
trackRouter.post('/', rateLimit(trackRedis, TRACK_LIMIT), async (req, res) => {
  const { reference, email } = trackBody.parse(req.body);
  res.json(await trackOrder(reference, email));
});
