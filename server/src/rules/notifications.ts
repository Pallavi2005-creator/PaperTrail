import { describeStage } from './customerWording';
import type { Stage } from './stages';

/** How often a message is tried before it counts as failed. */
export const MAX_ATTEMPTS = 5;

interface NotifiedChange {
  type: 'ADVANCED' | 'HELD' | 'RESUMED' | 'CHASED';
  toStage: Stage;
  order: { reference: string; email: string };
}

/** The message a customer gets about a change. */
export function buildMessage({ type, toStage, order }: NotifiedChange) {
  const { headline, message } = describeStage(toStage);
  return {
    to: order.email,
    subject: `${order.reference}: ${headline}`,
    body: type === 'RESUMED' ? `Your order is moving again. ${message}` : message,
  };
}

/** Only an order's newest message can be sent again. An older one would be out-of-date news. */
export function canSendAgain(status: 'PENDING' | 'SENT' | 'FAILED', isNewest: boolean): boolean {
  return status === 'FAILED' && isNewest;
}
