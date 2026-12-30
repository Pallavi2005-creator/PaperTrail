/**
 * The background process: `npm run dev` starts it beside the API.
 * It moves pending notifications from PostgreSQL to the queue, and sends them.
 */
import { db } from './db';
import { createNotificationQueue } from './notifications/queue';
import { startRelay } from './notifications/relay';
import { createSimulatedSend } from './notifications/send';
import { createNotificationWorker } from './notifications/worker';
import { connectForQueue, connectForRequests } from './redis';

const redis = connectForQueue();
// Separate, because this one answers at once when Redis is down and does not wait.
const switchRedis = connectForRequests();
const queue = createNotificationQueue(redis);
queue.on('error', () => {}); // Logged in redis.ts.

const relay = startRelay(queue);
const worker = createNotificationWorker(redis, createSimulatedSend(switchRedis));
console.log('Notification worker started');

async function stop() {
  relay.stop();
  // Let the current job finish, but do not wait for ever if Redis is down.
  await Promise.race([worker.close(), new Promise((resolve) => setTimeout(resolve, 3000))]);
  redis.disconnect();
  switchRedis.disconnect();
  await db.$disconnect();
  process.exit(0);
}
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
