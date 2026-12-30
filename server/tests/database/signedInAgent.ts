import request from 'supertest';
import { app } from '../../src/app';
import { createSession } from '../../src/auth/sessions';
import { db } from '../../src/db';
import { SESSION_COOKIE } from '../../src/routes/requireStaff';

/** Calls the API as a signed-in member of staff. */
export async function signedInAgent(name: string) {
  const email = `${name.toLowerCase().replaceAll(' ', '.')}@test.example`;
  const { id } = await db.staff.upsert({ where: { email }, create: { name, email }, update: {} });
  return request.agent(app).set('Cookie', `${SESSION_COOKIE}=${await createSession(id)}`);
}
