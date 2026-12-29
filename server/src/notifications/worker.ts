import { Worker } from 'bullmq';
import type { Redis } from 'ioredis';
import { deliver, recordFailure } from './deliver';
import { type NotificationJob, QUEUE_NAME } from './queue';
import type { SendNotification } from './send';

/** Takes jobs from the queue one at a time, which keeps one customer's messages in order. */
export function createNotificationWorker(connection: Redis, send: SendNotification) {
  const worker = new Worker<NotificationJob>(
    QUEUE_NAME,
    async (job) => {
      const { outboxId } = job.data;
      try {
        await deliver(outboxId, send);
      } catch (error) {
        const attempt = job.attemptsMade + 1;
        await recordFailure(outboxId, error, attempt >= (job.opts.attempts ?? 1));
        // Throwing is how BullMQ learns that the job failed and should be tried again.
        throw error;
      }
    },
    { connection, concurrency: 1 },
  );
  worker.on('failed', (job, error) => {
    console.warn(`Notification ${job?.id} failed on attempt ${job?.attemptsMade}: ${error.message}`);
  });
  // Connection problems are logged in redis.ts. Without a listener, Node would stop the process.
  worker.on('error', () => {});
  return worker;
}
