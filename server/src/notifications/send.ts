export interface Notification {
  /** The same for every attempt, so a real email service could ignore a repeat. */
  idempotencyKey: string;
  to: string;
  subject: string;
  body: string;
}

export type SendNotification = (notification: Notification) => Promise<void>;

/** Simulated: writes to the log. A real email service would be called here instead. */
export const logNotification: SendNotification = async ({ idempotencyKey, to, subject, body }) => {
  console.log(`[notification ${idempotencyKey}] To: ${to} | ${subject} | ${body}`);
};
