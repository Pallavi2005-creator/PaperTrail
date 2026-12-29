import { Queue } from 'bullmq';
import type { Redis } from 'ioredis';

export const QUEUE_NAME = 'notifications';

/** A job only says which outbox row to send. The row in PostgreSQL holds the truth. */
export interface NotificationJob {
  outboxId: number;
}

export function createNotificationQueue(connection: Redis, retryDelayMs = 1000) {
  return new Queue<NotificationJob>(QUEUE_NAME, {
    connection,
    defaultJobOptions: {
      // Try 5 times, waiting 1, 2, 4 and then 8 seconds in between.
      attempts: 5,
      backoff: { type: 'exponential', delay: retryDelayMs },
      // The outbox row already records the result, so Redis does not need to keep the job.
      removeOnComplete: true,
      removeOnFail: true,
    },
  });
}

export type NotificationQueue = ReturnType<typeof createNotificationQueue>;
