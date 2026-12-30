import { OAuth2Client } from 'google-auth-library';

export interface GoogleAccount {
  email: string;
  name: string;
}

const client = new OAuth2Client();

/**
 * Checks the signed token that Google's button gives the browser. The library checks that Google
 * signed it, that it was made for this app (`audience`) and that it has not expired.
 */
export async function verifyGoogleToken(idToken: string, clientId: string): Promise<GoogleAccount | null> {
  try {
    const ticket = await client.verifyIdToken({ idToken, audience: clientId });
    const account = ticket.getPayload();
    if (!account?.email || !account.email_verified) return null;
    const email = account.email.toLowerCase();
    return { email, name: account.name?.trim() || email };
  } catch (error) {
    console.warn('A Google sign-in was refused:', error instanceof Error ? error.message.split('\n')[0] : error);
    return null;
  }
}
