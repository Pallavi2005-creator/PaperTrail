/**
 * npm run db:local: runs PostgreSQL without Docker, using the same address as
 * docker-compose.yml. Keep it open in its own terminal; Ctrl+C stops it.
 * The data is kept in ~/.papertrail/pgdata.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import EmbeddedPostgres from 'embedded-postgres';

const dataDir = path.join(os.homedir(), '.papertrail', 'pgdata');
const server = new EmbeddedPostgres({
  databaseDir: dataDir,
  user: 'papertrail',
  password: 'papertrail',
  port: 5432,
  persistent: true,
  initdbFlags: ['--encoding=UTF8', '--locale=C'],
  onLog: () => {},
});

if (!fs.existsSync(path.join(dataDir, 'PG_VERSION'))) {
  fs.mkdirSync(path.dirname(dataDir), { recursive: true });
  await server.initialise();
}
await server.start();

const client = server.getPgClient();
await client.connect();
const { rowCount } = await client.query("SELECT 1 FROM pg_database WHERE datname = 'papertrail'");
await client.end();
if (!rowCount) await server.createDatabase('papertrail');

console.log('PostgreSQL is running on port 5432. Press Ctrl+C to stop.');

async function stop() {
  await server.stop();
  process.exit(0);
}
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
