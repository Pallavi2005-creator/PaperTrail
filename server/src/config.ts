import 'dotenv/config';
import { z } from 'zod';

const envSchema = z.object({
  DATABASE_URL: z.string().min(1, 'is missing. Run `npm run db:prepare` to create server/.env'),
  PORT: z.coerce.number().int().positive().default(4000),
  REDIS_URL: z.string().min(1).default('redis://127.0.0.1:6379'),
  // How many proxies stand in front of the API. Needed to see each visitor's real IP address.
  TRUST_PROXY: z.coerce.number().int().min(0).default(0),
  // Creates the demo accounts and shows one on the sign-in page. Never turn on with real orders.
  DEMO_LOGIN: z.enum(['true', 'false']).default('false'),
  // Google sign-in stays hidden until there is a client ID. Only the listed emails may come in.
  GOOGLE_CLIENT_ID: z.string().trim().default(''),
  GOOGLE_STAFF_EMAILS: z.string().default(''),
  // The one place that decides what "today" is, for the whole app.
  TODAY: z.iso.date().default('2027-01-11'),
});

const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
  throw new Error(`Invalid configuration:\n${z.prettifyError(parsed.error)}`);
}

export const config = {
  databaseUrl: parsed.data.DATABASE_URL,
  port: parsed.data.PORT,
  redisUrl: parsed.data.REDIS_URL,
  trustProxy: parsed.data.TRUST_PROXY,
  demoLogin: parsed.data.DEMO_LOGIN === 'true',
  googleClientId: parsed.data.GOOGLE_CLIENT_ID,
  googleStaffEmails: parsed.data.GOOGLE_STAFF_EMAILS.toLowerCase()
    .split(',')
    .map((email) => email.trim())
    .filter(Boolean),
  today: parsed.data.TODAY,
};
