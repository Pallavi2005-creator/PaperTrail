import express from 'express';
import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { app } from '../../src/app';
import { db } from '../../src/db';
import { connectForQueue, connectForRequests } from '../../src/redis';
import { rateLimit } from '../../src/routes/rateLimit';
import { requestRedis } from '../../src/routes/requestRedis';
import { TRACK_LIMIT } from '../../src/routes/track';
import { loadSampleOrders } from '../../src/services/loadSampleOrders';
import { signedInAgent } from './signedInAgent';

const redis = connectForQueue();

beforeEach(async () => {
  await redis.flushdb();
  await loadSampleOrders();
});
afterAll(async () => {
  redis.disconnect();
  requestRedis.disconnect();
  await db.$disconnect();
});

const track = (reference: string, email: string) => request(app).post('/api/track').send({ reference, email });

describe('POST /api/track', () => {
  it('shows exactly these fields and nothing else', async () => {
    const { body } = await track('PT-1006', 'tom.becker@example.com').expect(200);
    expect(body).toEqual({
      reference: 'PT-1006',
      service: 'Police certificate',
      headline: 'Your application has been sent',
      message: expect.any(String),
      steps: expect.any(Array),
      updatedOn: '2027-01-08',
      expectedBy: '2027-01-15',
    });
  });

  it('accepts extra spaces and capitals', async () => {
    await track(' pt-1003 ', ' Mei.Tanaka@EXAMPLE.com').expect(200);
  });

  it('never shows the hold reason or who changed the order', async () => {
    const staff = await signedInAgent('Secret Staff');
    await staff
      .post('/api/orders/PT-1006/hold')
      .send({ version: 1, reason: 'Secret reason' })
      .expect(200);

    const response = await track('PT-1006', 'tom.becker@example.com').expect(200);
    expect(response.body.headline).toBe('Your order is paused');
    expect(response.text).not.toMatch(/secret/i);
  });

  it('gives no date when the due date has passed or the order is paused', async () => {
    const late = await track('PT-1001', 'asha.menon@example.com').expect(200);
    const paused = await track('PT-1004', 'lucas.pereira@example.com').expect(200);
    expect(late.body.expectedBy).toBeNull();
    expect(paused.body.expectedBy).toBeNull();
  });

  it('gives the same answer for a wrong reference and a wrong email', async () => {
    const wrongReference = await track('PT-9999', 'tom.becker@example.com');
    const wrongEmail = await track('PT-1006', 'someone.else@example.com');
    const otherCustomer = await track('PT-1006', 'asha.menon@example.com');
    expect(wrongReference.status).toBe(404);
    for (const other of [wrongEmail, otherCustomer]) {
      expect(other.status).toBe(404);
      expect(other.body).toEqual(wrongReference.body);
    }
  });

  it.each([{}, { reference: 'PT-1006' }, { reference: 'PT-1006', email: ' ' }, { reference: ['PT-1006'], email: 'a' }])(
    'rejects an incomplete request: %j',
    async (body) => {
      await request(app).post('/api/track').send(body).expect(400);
    },
  );
});

describe('rate limit', () => {
  it('refuses the lookup after the limit, even with the right details', async () => {
    for (let i = 0; i < TRACK_LIMIT.max; i += 1) {
      await track('PT-1006', 'guess@example.com').expect(404);
    }
    const response = await track('PT-1006', 'tom.becker@example.com').expect(429);
    expect(response.body.error.code).toBe('TOO_MANY_REQUESTS');
    expect(Number(response.headers['retry-after'])).toBeGreaterThan(0);
    expect(Number(response.headers['retry-after'])).toBeLessThanOrEqual(TRACK_LIMIT.windowSeconds);
  });

  it('lets customers through quickly when Redis is down', async () => {
    const noRedis = connectForRequests('redis://127.0.0.1:1');
    const testApp = express().get('/', rateLimit(noRedis, TRACK_LIMIT), (_req, res) => void res.send('ok'));
    const started = Date.now();
    await request(testApp).get('/').expect(200);
    expect(Date.now() - started).toBeLessThan(1000);
    noRedis.disconnect();
  });
});
