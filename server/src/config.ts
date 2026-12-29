import 'dotenv/config';
import { z } from 'zod';

const envSchema = z.object({
  DATABASE_URL: z.string().min(1, 'is missing. Run `npm run db:prepare` to create server/.env'),
  PORT: z.coerce.number().int().positive().default(4000),
  REDIS_URL: z.string().min(1).default('redis://127.0.0.1:6379'),
  // How many proxies stand in front of the API. Needed to see each visitor's real IP address.
  TRUST_PROXY: z.coerce.number().int().min(0).default(0),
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
  today: parsed.data.TODAY,
};
