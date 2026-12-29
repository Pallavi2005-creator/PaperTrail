import { db } from '../db';
import type { NotificationQueue } from './queue';

const BATCH_SIZE = 100;

/** Adds a job for every notification that still has to be sent. */
export async function enqueuePending(queue: NotificationQueue): Promise<void> {
  const pending = await db.outbox.findMany({
    where: { status: 'PENDING' },
    orderBy: { id: 'asc' },
    take: BATCH_SIZE,
    select: { id: true },
  });
  if (pending.length === 0) return;

  await queue.addBulk(
    pending.map(({ id }) => ({
      name: 'send',
      data: { outboxId: id },
      // BullMQ ignores a job whose id is already in the queue, so asking again is harmless.
      opts: { jobId: `outbox-${id}` },
    })),
  );
}

/**
 * Looks for pending notifications again and again. If Redis is down, `addBulk` waits until it is
 * back. If Redis lost its jobs, the rows are still pending here, so they are simply added again.
 */
export function startRelay(queue: NotificationQueue, intervalMs = 2000): { stop: () => void } {
  let stopped = false;
  let timer: NodeJS.Timeout | undefined;

  async function tick() {
    try {
      await enqueuePending(queue);
    } catch (error) {
      if (!stopped) console.error('Could not queue notifications. Trying again soon.', error);
    }
    if (!stopped) timer = setTimeout(tick, intervalMs);
  }
  void tick();

  return {
    stop() {
      stopped = true;
      clearTimeout(timer);
    },
  };
}
