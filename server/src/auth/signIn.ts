import { config } from '../config';
import { db } from '../db';
import { ApiError } from '../errors';
import { verifyGoogleToken } from './google';
import { hashPassword, isPasswordCorrect } from './password';
import { createSession } from './sessions';

const unknownAccountHash = hashPassword('nobody has this password');

/** Signs in and returns the session token. */
export async function signInWithPassword(email: string, password: string): Promise<string> {
  const staff = await db.staff.findUnique({ where: { email } });
  // Always compares, so an unknown email takes as long as a wrong password.
  const correct = await isPasswordCorrect(password, staff?.passwordHash ?? (await unknownAccountHash));
  if (!staff?.passwordHash || !correct) {
    // The same words for both, so nobody can find out which emails have an account.
    throw new ApiError(401, 'WRONG_DETAILS', 'The email or password is wrong.');
  }
  return createSession(staff.id);
}

/** Google proves who someone is. The list in GOOGLE_STAFF_EMAILS decides whether they may come in. */
export async function signInWithGoogle(idToken: string): Promise<string> {
  if (!config.googleClientId) throw new ApiError(404, 'NOT_FOUND', 'Google sign-in is not set up.');

  const account = await verifyGoogleToken(idToken, config.googleClientId);
  if (!account) throw new ApiError(401, 'GOOGLE_REFUSED', 'Google could not confirm this account. Try again.');
  if (!config.googleStaffEmails.includes(account.email)) {
    throw new ApiError(403, 'NOT_STAFF', 'This Google account is not on the team list.');
  }

  const staff = await db.staff.upsert({
    where: { email: account.email },
    create: account,
    update: { name: account.name },
  });
  return createSession(staff.id);
}
