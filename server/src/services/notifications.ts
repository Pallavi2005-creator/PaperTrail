import type { Prisma } from '../generated/prisma/client';
import { db } from '../db';
import { ApiError } from '../errors';
import { buildMessage, canSendAgain, MAX_ATTEMPTS } from '../rules/notifications';

const LIST_SIZE = 50;

const withOrder = {
  history: {
    include: {
      order: {
        include: {
          // The order's newest change that has a message.
          history: { where: { outbox: { isNot: null } }, orderBy: { id: 'desc' }, take: 1, select: { id: true } },
        },
      },
    },
  },
} as const satisfies Prisma.OutboxInclude;

type Row = Prisma.OutboxGetPayload<{ include: typeof withOrder }>;

function toView({ history, ...row }: Row) {
  return {
    id: row.id,
    reference: history.order.reference,
    ...buildMessage(history),
    status: row.status,
    attempts: row.attempts,
    maxAttempts: MAX_ATTEMPTS,
    lastError: row.lastError,
    createdAt: row.createdAt.toISOString(),
    sentAt: row.sentAt?.toISOString() ?? null,
    canSendAgain: canSendAgain(row.status, history.order.history[0]?.id === history.id),
  };
}

/** The newest notifications first: for one order, or for all of them. */
export async function listNotifications(reference?: string) {
  const rows = await db.outbox.findMany({
    where: { history: { order: { reference } } },
    include: withOrder,
    orderBy: { id: 'desc' },
    take: LIST_SIZE,
  });
  return rows.map(toView);
}

/** Makes a failed notification pending. The relay then finds it and queues it, like a new one. */
export async function sendAgain(id: number) {
  const row = await db.outbox.findUnique({ where: { id }, include: withOrder });
  if (!row) throw new ApiError(404, 'NOT_FOUND', 'This notification does not exist.');

  // The status is checked again in the update, so a double click cannot restart it twice.
  const { count } = toView(row).canSendAgain
    ? await db.outbox.updateMany({
        where: { id, status: 'FAILED' },
        data: { status: 'PENDING', attempts: 0, lastError: null },
      })
    : { count: 0 };
  if (count === 0) {
    throw new ApiError(
      409,
      'CANNOT_SEND_AGAIN',
      "Only an order's newest message can be sent again, and only if it failed.",
    );
  }
  return toView(await db.outbox.findUniqueOrThrow({ where: { id }, include: withOrder }));
}
