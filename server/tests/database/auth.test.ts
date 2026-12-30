import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { app } from '../../src/app';
import { DEMO_ACCOUNT, prepareDemoStaff } from '../../src/auth/demoStaff';
import { verifyGoogleToken } from '../../src/auth/google';
import { config } from '../../src/config';
import { db } from '../../src/db';
import { connectForQueue } from '../../src/redis';
import { SIGN_IN_LIMIT } from '../../src/routes/auth';
import { requestRedis } from '../../src/routes/requestRedis';
import { loadSampleOrders } from '../../src/services/loadSampleOrders';

// Google itself cannot be called from a test, so its answer is replaced.
vi.mock('../../src/auth/google', () => ({ verifyGoogleToken: vi.fn() }));

const redis = connectForQueue();

beforeEach(async () => {
  await redis.flushdb();
  await db.staff.deleteMany();
  await prepareDemoStaff(true);
  await loadSampleOrders();
  config.googleClientId = 'test-client';
  config.googleStaffEmails = ['asha@gmail.com'];
});
afterAll(async () => {
  redis.disconnect();
  requestRedis.disconnect();
  await db.$disconnect();
});

const signIn = (body: object, agent = request.agent(app)) => agent.post('/api/auth/sign-in').send(body);

describe('without signing in', () => {
  it.each([
    ['get', '/api/orders'],
    ['get', '/api/orders/PT-1001'],
    ['post', '/api/orders/PT-1001/advance'],
    ['get', '/api/today'],
    ['get', '/api/notifications'],
    ['post', '/api/notifications/1/send-again'],
    ['post', '/api/notifications/simulated-outage'],
    ['get', '/api/auth/me'],
  ] as const)('refuses %s %s', async (method, path) => {
    const response = await request(app)[method](path);
    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe('NOT_SIGNED_IN');
  });

  it('still lets a customer look up their order', async () => {
    const details = { reference: 'PT-1006', email: 'tom.becker@example.com' };
    await request(app).post('/api/track').send(details).expect(200);
  });
});

describe('signing in with a password', () => {
  it('saves changes under the name of the account, and stops after signing out', async () => {
    const agent = request.agent(app);
    const response = await signIn({ ...DEMO_ACCOUNT, email: ` ${DEMO_ACCOUNT.email.toUpperCase()} ` }, agent);
    expect(response.status).toBe(200);
    expect(response.headers['set-cookie']?.[0]).toMatch(/HttpOnly; SameSite=Strict/);

    const { body } = await agent.post('/api/orders/PT-1001/advance').send({ version: 1 }).expect(200);
    expect(body.history[0].changedBy).toBe('Demo Lead');

    // The old cookie must stop working too, not only disappear from the browser.
    const cookie = response.headers['set-cookie']![0]!.split(';')[0]!;
    await request(app).get('/api/auth/me').set('Cookie', cookie).expect(200);
    await agent.post('/api/auth/sign-out').expect(200);
    await request(app).get('/api/auth/me').set('Cookie', cookie).expect(401);
  });

  it('gives the same answer for a wrong email and a wrong password', async () => {
    const wrongPassword = await signIn({ ...DEMO_ACCOUNT, password: 'wrong' });
    const wrongEmail = await signIn({ ...DEMO_ACCOUNT, email: 'nobody@example.com' });
    expect(wrongPassword.status).toBe(401);
    expect(wrongEmail.status).toBe(401);
    expect(wrongEmail.body).toEqual(wrongPassword.body);
  });

  it('stores neither the password nor the session token', async () => {
    const response = await signIn(DEMO_ACCOUNT).expect(200);
    const token = response.headers['set-cookie']![0]!.split(/[=;]/)[1]!;
    const stored = JSON.stringify([await db.staff.findMany(), await db.session.findMany()]);
    expect(stored).not.toContain(DEMO_ACCOUNT.password);
    expect(stored).not.toContain(token);
  });

  it('refuses a session that has expired', async () => {
    const agent = request.agent(app);
    await signIn(DEMO_ACCOUNT, agent).expect(200);
    await db.session.updateMany({ data: { expiresAt: new Date(Date.now() - 1000) } });
    await agent.get('/api/orders').expect(401);
  });

  it('refuses more tries after the limit, even with the right password', async () => {
    for (let i = 0; i < SIGN_IN_LIMIT.max; i += 1) await signIn({ ...DEMO_ACCOUNT, password: 'guess' }).expect(401);
    await signIn(DEMO_ACCOUNT).expect(429);
  });

  it('has no demo accounts when they are turned off', async () => {
    await prepareDemoStaff(false);
    await signIn(DEMO_ACCOUNT).expect(401);
  });
});

describe('signing in with Google', () => {
  const google = (agent = request.agent(app)) => agent.post('/api/auth/google').send({ credential: 'token' });

  it('lets in someone on the team list', async () => {
    vi.mocked(verifyGoogleToken).mockResolvedValue({ email: 'asha@gmail.com', name: 'Asha' });
    const agent = request.agent(app);
    await google(agent).expect(200);
    await google(agent).expect(200); // The second time, the account already exists.
    const { body } = await agent.get('/api/auth/me').expect(200);
    expect(body).toEqual({ name: 'Asha', email: 'asha@gmail.com' });
    expect(verifyGoogleToken).toHaveBeenLastCalledWith('token', 'test-client');
  });

  it('refuses a real Google account that is not on the list', async () => {
    vi.mocked(verifyGoogleToken).mockResolvedValue({ email: 'stranger@gmail.com', name: 'Stranger' });
    await google().expect(403);
    expect(await db.staff.count({ where: { email: 'stranger@gmail.com' } })).toBe(0);
  });

  it('refuses a token that Google did not confirm, and everything when it is not set up', async () => {
    vi.mocked(verifyGoogleToken).mockResolvedValue(null);
    await google().expect(401);
    config.googleClientId = '';
    await google().expect(404);
  });
});
