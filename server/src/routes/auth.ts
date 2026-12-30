import { type Request, type Response, Router } from 'express';
import { z } from 'zod';
import { DEMO_ACCOUNT } from '../auth/demoStaff';
import { endSession, SESSION_HOURS } from '../auth/sessions';
import { signInWithGoogle, signInWithPassword } from '../auth/signIn';
import { config } from '../config';
import { rateLimit } from './rateLimit';
import { requestRedis } from './requestRedis';
import { getSessionToken, getStaff, requireStaff, SESSION_COOKIE } from './requireStaff';
import { text } from './text';

export const SIGN_IN_LIMIT = { name: 'sign-in', max: 10, windowSeconds: 60 };

const passwordBody = z.strictObject({
  email: text(254).min(1, 'is required').toLowerCase(),
  password: z.string().min(1, 'is required').max(200),
});
const googleBody = z.strictObject({ credential: z.string().min(1).max(5000) });

function setSessionCookie(req: Request, res: Response, token: string) {
  res.cookie(SESSION_COOKIE, token, {
    httpOnly: true, // Scripts on the page cannot read it.
    sameSite: 'strict', // Other websites cannot make the browser send it.
    secure: req.secure, // Only sent over HTTPS, when the app is on HTTPS.
    maxAge: SESSION_HOURS * 60 * 60 * 1000,
  });
}

export const authRouter = Router();

/** What the sign-in page should offer. A Google client ID is public by design. */
authRouter.get('/options', (_req, res) => {
  res.json({
    googleClientId: config.googleClientId || null,
    demoAccount: config.demoLogin ? DEMO_ACCOUNT : null,
  });
});

authRouter.get('/me', requireStaff, (_req, res) => {
  res.json(getStaff(res));
});

authRouter.post('/sign-in', rateLimit(requestRedis, SIGN_IN_LIMIT), async (req, res) => {
  const { email, password } = passwordBody.parse(req.body);
  setSessionCookie(req, res, await signInWithPassword(email, password));
  res.json({ signedIn: true });
});

authRouter.post('/google', rateLimit(requestRedis, SIGN_IN_LIMIT), async (req, res) => {
  const { credential } = googleBody.parse(req.body);
  setSessionCookie(req, res, await signInWithGoogle(credential));
  res.json({ signedIn: true });
});

authRouter.post('/sign-out', async (req, res) => {
  const token = getSessionToken(req);
  if (token) await endSession(token);
  res.clearCookie(SESSION_COOKIE);
  res.json({ signedIn: false });
});
