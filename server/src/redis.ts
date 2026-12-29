import { Redis } from 'ioredis';
import { config } from './config';

/** Reports an outage once, not on every failed attempt to reconnect. */
function logOutages(redis: Redis): Redis {
  let down = false;
  redis.on('error', (error) => {
    if (!down) console.warn(`Redis is not available (${error.message || 'no connection'}). Retrying.`);
    down = true;
  });
  redis.on('ready', () => {
    if (down) console.log('Redis is available again.');
    down = false;
  });
  return redis;
}

/** For web requests: when Redis is down, fail at once and do not keep a person waiting. */
export function connectForRequests(url = config.redisUrl): Redis {
  return logOutages(
    new Redis(url, { enableOfflineQueue: false, maxRetriesPerRequest: 1, commandTimeout: 1000 }),
  );
}

/** For BullMQ: when Redis is down, wait for as long as it takes. BullMQ requires the null. */
export function connectForQueue(url = config.redisUrl): Redis {
  return logOutages(
    new Redis(url, {
      maxRetriesPerRequest: null,
      retryStrategy: (attempt) => Math.min(attempt * 200, 2000),
    }),
  );
}
