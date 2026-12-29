/**
 * npm run redis:local: runs Memurai (Redis for Windows) without Docker or an installer.
 * The README says how to unpack it. Keep it open in its own terminal; Ctrl+C stops it.
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const folder = path.join(os.homedir(), '.papertrail', 'memurai', 'Memurai');
const program = path.join(folder, 'memurai.exe');

if (!fs.existsSync(program)) {
  console.error(`Memurai was not found in ${folder}. See "Without Docker" in the README.`);
  process.exit(1);
}

// Only this computer can connect. BullMQ needs noeviction, so that no job is ever thrown away.
const options = ['--port', '6379', '--bind', '127.0.0.1', '--maxmemory-policy', 'noeviction'];
const memurai = spawn(program, options, { cwd: folder, stdio: 'inherit' });
memurai.on('exit', (code) => process.exit(code ?? 0));

// Ctrl+C reaches Memurai too. Stay alive until it has saved its data and stopped.
process.on('SIGINT', () => {});
process.on('SIGTERM', () => memurai.kill());
