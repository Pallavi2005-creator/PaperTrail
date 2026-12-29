import 'dotenv/config';
import { defineConfig } from 'vitest/config';

// Database tests use their own database, so they never touch your development data.
const testDatabase = new URL(
  process.env.DATABASE_URL ?? 'postgresql://papertrail:papertrail@127.0.0.1:5432/papertrail',
);
testDatabase.pathname = '/papertrail_test';

// Redis keeps numbered databases apart. Tests use number 15 and empty it, so nothing else should.
const testRedis = new URL(process.env.REDIS_URL ?? 'redis://127.0.0.1:6379');
testRedis.pathname = '/15';

// Fixed here so a TODAY in your .env cannot change the expected results.
const env = { DATABASE_URL: testDatabase.href, REDIS_URL: testRedis.href, TODAY: '2027-01-11' };

export default defineConfig({
  test: {
    projects: [
      { test: { name: 'rules', include: ['tests/rules/**/*.test.ts'], env } },
      {
        test: {
          name: 'database',
          include: ['tests/database/**/*.test.ts'],
          env,
          globalSetup: 'tests/database/globalSetup.ts',
          fileParallelism: false,
        },
      },
    ],
  },
});
