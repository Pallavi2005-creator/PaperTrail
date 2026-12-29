import 'dotenv/config';
import { z } from 'zod';

const envSchema = z.object({
  DATABASE_URL: z.string().min(1, 'is missing. Run `npm run db:prepare` to create server/.env'),
  PORT: z.coerce.number().int().positive().default(4000),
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
  today: parsed.data.TODAY,
};
