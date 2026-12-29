// Creates server/.env from the example on first run. Never overwrites an existing one.
import { copyFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const example = fileURLToPath(new URL('../server/.env.example', import.meta.url));
const target = fileURLToPath(new URL('../server/.env', import.meta.url));

if (!existsSync(target)) {
  copyFileSync(example, target);
  console.log('Created server/.env');
}
