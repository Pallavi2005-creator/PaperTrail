import type { RequestHandler } from 'express';
import type { Redis } from 'ioredis';
import { ApiError } from '../errors';

interface Options {
  name: string;
  max: number;
  windowSeconds: number;
}

/**
 * Counts requests from each IP address in Redis, so the limit still holds with several servers.
 * If Redis is down, requests are let through: customers can still see their orders.
 */
export function rateLimit(redis: Redis, { name, max, windowSeconds }: Options): RequestHandler {
  return async (req, res, next) => {
    const key = `rate:${name}:${req.ip}`;
    let hits = 0;
    let secondsLeft = windowSeconds;
    try {
      // MULTI runs these together. SET ... NX starts the window only if there is not one already.
      const results = await redis.multi().set(key, 0, 'EX', windowSeconds, 'NX').incr(key).ttl(key).exec();
      hits = Number(results?.[1]?.[1] ?? 0);
      secondsLeft = Number(results?.[2]?.[1] ?? windowSeconds);
    } catch {
      // The outage itself is logged in redis.ts.
    }
    if (hits > max) {
      res.set('Retry-After', String(secondsLeft));
      throw new ApiError(429, 'TOO_MANY_REQUESTS', 'Too many tries. Please wait a minute and try again.');
    }
    next();
  };
}
