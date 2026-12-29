import { db } from '../db';
import { describeStage } from '../rules/customerWording';
import type { SendNotification } from './send';

/**
 * Sends one notification, unless it was already sent.
 *
 * Marking the row first locks it. If two workers get the same job, the second waits here, then
 * finds the row is no longer pending and stops. If sending fails, the transaction is undone and
 * the row is pending again.
 */
export async function deliver(outboxId: number, send: SendNotification): Promise<'sent' | 'skipped'> {
  return db.$transaction(async (tx) => {
    const { count } = await tx.outbox.updateMany({
      where: { id: outboxId, status: 'PENDING' },
      data: { status: 'SENT', sentAt: new Date(), attempts: { increment: 1 }, lastError: null },
    });
    if (count === 0) return 'skipped';

    const { history } = await tx.outbox.findUniqueOrThrow({
      where: { id: outboxId },
      include: { history: { include: { order: true } } },
    });
    const { headline, message } = describeStage(history.toStage);
    const restarted = history.type === 'RESUMED' ? 'Your order is moving again. ' : '';

    await send({
      idempotencyKey: `outbox-${outboxId}`,
      to: history.order.email,
      subject: `${history.order.reference}: ${headline}`,
      body: `${restarted}${message}`,
    });
    return 'sent';
  });
}

/** Records a failed attempt. After the last one the row is FAILED, and is no longer tried. */
export async function recordFailure(outboxId: number, error: unknown, isLastAttempt: boolean) {
  await db.outbox.updateMany({
    where: { id: outboxId, status: 'PENDING' },
    data: {
      status: isLastAttempt ? 'FAILED' : 'PENDING',
      attempts: { increment: 1 },
      lastError: error instanceof Error ? error.message : String(error),
    },
  });
}
