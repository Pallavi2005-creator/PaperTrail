import { createHash, randomBytes } from 'node:crypto';
import { db } from '../db';

export const SESSION_HOURS = 12;

/** The signed-in person, as the pages see them. */
export interface StaffMember {
  name: string;
  email: string;
}

function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

/** Returns the token for the browser's cookie. Only its hash is saved. */
export async function createSession(staffId: number): Promise<string> {
  await db.session.deleteMany({ where: { expiresAt: { lt: new Date() } } });

  const token = randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + SESSION_HOURS * 60 * 60 * 1000);
  await db.session.create({ data: { tokenHash: hashToken(token), staffId, expiresAt } });
  return token;
}

export async function findSession(token: string): Promise<StaffMember | null> {
  const session = await db.session.findFirst({
    where: { tokenHash: hashToken(token), expiresAt: { gt: new Date() } },
    select: { staff: { select: { name: true, email: true } } },
  });
  return session?.staff ?? null;
}

export async function endSession(token: string): Promise<void> {
  await db.session.deleteMany({ where: { tokenHash: hashToken(token) } });
}
