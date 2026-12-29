import { execSync } from 'node:child_process';
import type { TestProject } from 'vitest/node';

/** Creates the test database if needed and brings its tables up to date. */
export default function setup(project: TestProject) {
  execSync('npx prisma migrate deploy', {
    env: { ...process.env, ...project.config.env },
    stdio: ['ignore', 'ignore', 'inherit'],
  });
}
