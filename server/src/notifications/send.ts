import type { Redis } from 'ioredis';
import { isEmailDown } from './simulatedOutage';

export interface Notification {
  /** The same for every attempt, so a real email service could ignore a repeat. */
  idempotencyKey: string;
  to: string;
  subject: string;
  body: string;
}

export type SendNotification = (notification: Notification) => Promise<void>;

/** Simulated: writes to the log. A real email service would be called here instead. */
export function createSimulatedSend(redis: Redis): SendNotification {
  return async ({ idempotencyKey, to, subject, body }) => {
    // If Redis cannot answer, the switch counts as off.
    if (await isEmailDown(redis).catch(() => false)) {
      throw new Error('The email service did not answer (simulated).');
    }
    console.log(`[notification ${idempotencyKey}] To: ${to} | ${subject} | ${body}`);
  };
}
