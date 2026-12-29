/**
 * The background process: `npm run dev` starts it beside the API.
 * It moves pending notifications from PostgreSQL to the queue, and sends them.
 */
import { db } from './db';
import { createNotificationQueue } from './notifications/queue';
import { startRelay } from './notifications/relay';
import { logNotification } from './notifications/send';
import { createNotificationWorker } from './notifications/worker';
import { connectForQueue } from './redis';

const redis = connectForQueue();
const queue = createNotificationQueue(redis);
queue.on('error', () => {}); // Logged in redis.ts.

const relay = startRelay(queue);
const worker = createNotificationWorker(redis, logNotification);
console.log('Notification worker started');

async function stop() {
  relay.stop();
  // Let the current job finish, but do not wait for ever if Redis is down.
  await Promise.race([worker.close(), new Promise((resolve) => setTimeout(resolve, 3000))]);
  redis.disconnect();
  await db.$disconnect();
  process.exit(0);
}
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
