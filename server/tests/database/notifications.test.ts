import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { db } from '../../src/db';
import { deliver } from '../../src/notifications/deliver';
import { createNotificationQueue } from '../../src/notifications/queue';
import { enqueuePending, startRelay } from '../../src/notifications/relay';
import { createSimulatedSend, type Notification } from '../../src/notifications/send';
import { createNotificationWorker } from '../../src/notifications/worker';
import { connectForQueue } from '../../src/redis';
import { requestRedis } from '../../src/routes/requestRedis';
import { loadSampleOrders } from '../../src/services/loadSampleOrders';
import { createRedisSwitch } from './redisSwitch';
import { signedInAgent } from './signedInAgent';

const RETRY_DELAY_MS = 50;
const api = await signedInAgent('Ravi');
const redis = connectForQueue();
const queue = createNotificationQueue(redis, RETRY_DELAY_MS);

let sent: Notification[] = [];
const cleanups: (() => unknown)[] = [];

beforeEach(async () => {
  sent = [];
  await redis.flushdb();
  await loadSampleOrders();
});
afterEach(async () => {
  for (const cleanup of cleanups.splice(0).reverse()) await cleanup();
});
afterAll(async () => {
  redis.disconnect();
  requestRedis.disconnect();
  await db.$disconnect();
});

const send = async (notification: Notification) => {
  sent.push(notification);
};

function startWorker(sender = send, connection = redis) {
  const worker = createNotificationWorker(connection, sender);
  cleanups.push(() => worker.close());
  return worker;
}

async function change(reference: string, action: string, version: number, extra = {}) {
  await api
    .post(`/api/orders/${reference}/${action}`)
    .send({ version, ...extra })
    .expect(200);
}

const waitForStatus = (status: string) =>
  vi.waitFor(async () => expect(await db.outbox.findFirstOrThrow()).toMatchObject({ status }), {
    timeout: 10_000,
    interval: 50,
  });

/** Gives an unwanted extra message time to arrive before we check that it did not. */
const settle = () => new Promise((resolve) => setTimeout(resolve, 400));

describe('saving notifications', () => {
  it('saves one pending notification for each change', async () => {
    await change('PT-1001', 'hold', 1, { reason: 'Form missing' });
    await change('PT-1001', 'resume', 2);
    await change('PT-1001', 'advance', 3);
    const rows = await db.outbox.findMany({ include: { history: true }, orderBy: { id: 'asc' } });
    expect(rows.map((row) => row.history.type)).toEqual(['HELD', 'RESUMED', 'ADVANCED']);
    expect(rows.every((row) => row.status === 'PENDING')).toBe(true);
  });

  it('saves nothing when a change is rejected', async () => {
    await api.post('/api/orders/PT-1005/advance').send({ version: 1 }).expect(422);
    expect(await db.outbox.count()).toBe(0);
  });
});

describe('sending notifications', () => {
  it('tells the customer about a hold without giving the reason', async () => {
    startWorker();
    await change('PT-1001', 'hold', 1, { reason: 'Secret reason' });
    await enqueuePending(queue);
    await waitForStatus('SENT');
    expect(sent).toHaveLength(1);
    expect(sent[0]).toMatchObject({ to: 'asha.menon@example.com', subject: 'PT-1001: Your order is paused' });
    expect(JSON.stringify(sent)).not.toMatch(/secret|ravi/i);
  });

  it('tries again after a failure, waiting longer each time', async () => {
    const attemptTimes: number[] = [];
    startWorker(async (notification) => {
      attemptTimes.push(Date.now());
      if (attemptTimes.length < 4) throw new Error('Email service is busy');
      await send(notification);
    });
    await change('PT-1001', 'advance', 1);
    await enqueuePending(queue);
    await waitForStatus('SENT');

    expect(await db.outbox.findFirst()).toMatchObject({ attempts: 4, lastError: null });
    expect(sent).toHaveLength(1);
    const waits = attemptTimes.slice(1).map((time, i) => time - attemptTimes[i]!);
    // At least 1x, 2x and 4x the delay. No upper limit, because a busy computer may be slower.
    waits.forEach((wait, i) => expect(wait).toBeGreaterThanOrEqual(RETRY_DELAY_MS * 2 ** i - 5));
  });

  it('gives up after 5 attempts and keeps the error', async () => {
    let attempts = 0;
    startWorker(async () => {
      attempts += 1;
      throw new Error('Address rejected');
    });
    await change('PT-1001', 'advance', 1);
    await enqueuePending(queue);
    await waitForStatus('FAILED');
    await enqueuePending(queue); // A failed row is not picked up again.
    await settle();
    expect(attempts).toBe(5);
    expect(await db.outbox.findFirst()).toMatchObject({ attempts: 5, lastError: 'Address rejected' });
  });
});

describe('the notifications API', () => {
  const list = async (query = '') => (await api.get(`/api/notifications${query}`).expect(200)).body;

  /** Changes an order while sending fails, until its message has been given up. */
  async function failOne(reference: string, version: number) {
    const worker = createNotificationWorker(redis, async () => {
      throw new Error('Address rejected');
    });
    await change(reference, 'advance', version);
    await enqueuePending(queue);
    await vi.waitFor(async () => expect((await list()).notifications[0].status).toBe('FAILED'), {
      timeout: 10_000,
      interval: 50,
    });
    await worker.close();
  }

  it('lists messages newest first, for all orders or for one', async () => {
    await change('PT-1001', 'advance', 1);
    await change('PT-1002', 'advance', 1);
    const { notifications } = await list();
    expect(notifications.map((item: { reference: string }) => item.reference)).toEqual(['PT-1002', 'PT-1001']);
    expect(notifications[1]).toMatchObject({
      to: 'asha.menon@example.com',
      subject: 'PT-1001: Your document is ready',
      status: 'PENDING',
      attempts: 0,
      sentAt: null,
      canSendAgain: false,
    });
    expect((await list('?reference=pt-1001')).notifications).toHaveLength(1);
  });

  it('sends a failed message again, once', async () => {
    await failOne('PT-1001', 1);
    const [failed] = (await list()).notifications;
    expect(failed).toMatchObject({ attempts: 5, lastError: 'Address rejected', canSendAgain: true });

    const url = `/api/notifications/${failed.id}/send-again`;
    const answers = await Promise.all([api.post(url), api.post(url)]);
    expect(answers.map((answer) => answer.status).sort()).toEqual([200, 409]);

    startWorker();
    await enqueuePending(queue);
    await waitForStatus('SENT');
    await settle();
    expect(sent.map((item) => item.subject)).toEqual(['PT-1001: Your document is ready']);
    await api.post(url).expect(409);
  });

  it('does not send old news again, but a chase does not count as news', async () => {
    await failOne('PT-1002', 1);
    await change('PT-1002', 'chase', 2, { note: 'Called' });
    const [failed] = (await list()).notifications;
    expect(failed.canSendAgain).toBe(true);

    await change('PT-1002', 'advance', 3);
    expect((await list()).notifications[1]).toMatchObject({ id: failed.id, canSendAgain: false });
    await api.post(`/api/notifications/${failed.id}/send-again`).expect(409);
  });

  it('answers 404 for a message that does not exist and 400 for a bad id', async () => {
    await api.post('/api/notifications/999999/send-again').expect(404);
    await api.post('/api/notifications/abc/send-again').expect(400);
  });

  it('fails on purpose while the simulated email service is off', async () => {
    const simulatedSend = createSimulatedSend(requestRedis);
    const message = { idempotencyKey: 'x', to: 'a@example.com', subject: 'Test', body: 'Test' };
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});
    cleanups.push(() => log.mockRestore());

    await api.post('/api/notifications/simulated-outage').send({ down: true }).expect(200);
    expect((await list()).emailDown).toBe(true);
    await expect(simulatedSend(message)).rejects.toThrow('did not answer');
    expect(await redis.ttl('simulated-email:down')).toBeGreaterThan(0);

    await api.post('/api/notifications/simulated-outage').send({ down: false }).expect(200);
    expect((await list()).emailDown).toBe(false);
    await simulatedSend(message);
    expect(log).toHaveBeenCalledOnce();
  });
});

describe('protection against duplicates', () => {
  it('queues a notification once, however often the relay finds it', async () => {
    await change('PT-1001', 'advance', 1);
    await enqueuePending(queue);
    await enqueuePending(queue);
    expect(await queue.getJobCounts('waiting')).toEqual({ waiting: 1 });
  });

  it('sends once when several workers get the same notification at the same moment', async () => {
    await change('PT-1001', 'advance', 1);
    const { id } = await db.outbox.findFirstOrThrow();
    const slowSend = async (notification: Notification) => {
      await new Promise((resolve) => setTimeout(resolve, 100));
      await send(notification);
    };
    const results = await Promise.all([deliver(id, slowSend), deliver(id, slowSend), deliver(id, slowSend)]);
    expect(results.sort()).toEqual(['sent', 'skipped', 'skipped']);
    expect(sent).toHaveLength(1);
  });

  it('sends once when Redis loses its data and the relay adds the job again', async () => {
    await change('PT-1001', 'advance', 1);
    await enqueuePending(queue);
    await redis.flushdb();
    startWorker();
    await enqueuePending(queue);
    await waitForStatus('SENT');
    await enqueuePending(queue);
    await settle();
    expect(sent).toHaveLength(1);
  });
});

describe('when Redis goes down', () => {
  it('still changes orders, and sends each notification once after Redis is back', async () => {
    const redisSwitch = await createRedisSwitch();
    const connection = connectForQueue(redisSwitch.url);
    cleanups.push(async () => {
      connection.disconnect();
      await redisSwitch.turnOff();
    });
    const switchedQueue = createNotificationQueue(connection);
    switchedQueue.on('error', () => {});
    startWorker(send, connection);
    const relay = startRelay(switchedQueue, 50);
    cleanups.push(() => relay.stop());

    // First prove that it works, so the silence below really is caused by the outage.
    await change('PT-1001', 'advance', 1);
    await waitForStatus('SENT');

    await redisSwitch.turnOff();
    await change('PT-1002', 'advance', 1);
    await change('PT-1002', 'advance', 2);
    await settle();
    expect(sent).toHaveLength(1);
    expect(await db.outbox.count({ where: { status: 'PENDING' } })).toBe(2);

    await redisSwitch.turnOn();
    await vi.waitFor(async () => expect(await db.outbox.count({ where: { status: 'SENT' } })).toBe(3), {
      timeout: 15_000,
      interval: 100,
    });
    await settle();
    expect(sent.map((notification) => notification.subject)).toEqual([
      'PT-1001: Your document is ready',
      'PT-1002: Your application has been sent',
      'PT-1002: Your document is ready',
    ]);
  }, 30_000);
});
