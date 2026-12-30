import demoStaff from '../../prisma/data/demoStaff.json';
import { db } from '../db';
import { hashPassword } from './password';

/** Shown on the sign-in page when DEMO_LOGIN is on. */
export const DEMO_ACCOUNT = { email: demoStaff[0]!.email, password: demoStaff[0]!.password };

/** Creates the demo accounts, or removes them when DEMO_LOGIN is off. */
export async function prepareDemoStaff(enabled: boolean): Promise<void> {
  if (!enabled) {
    await db.staff.deleteMany({ where: { email: { in: demoStaff.map(({ email }) => email) } } });
    return;
  }
  for (const { name, email, password } of demoStaff) {
    const passwordHash = await hashPassword(password);
    await db.staff.upsert({
      where: { email },
      create: { name, email, passwordHash },
      update: { name, passwordHash },
    });
  }
}
