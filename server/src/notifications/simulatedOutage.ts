import type { Redis } from 'ioredis';

/**
 * Sending is simulated, so it would never fail by itself. This switch makes it fail on purpose, to
 * show the retries and "Send again". Remove it when a real email service is added.
 */
const KEY = 'simulated-email:down';

/** It ends by itself, so nobody can leave it on by accident. */
const LASTS_SECONDS = 10 * 60;

export async function isEmailDown(redis: Redis): Promise<boolean> {
  return (await redis.exists(KEY)) === 1;
}

export async function setEmailDown(redis: Redis, down: boolean): Promise<void> {
  if (down) await redis.set(KEY, '1', 'EX', LASTS_SECONDS);
  else await redis.del(KEY);
}
