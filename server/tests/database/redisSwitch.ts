import net from 'node:net';
import { config } from '../../src/config';

/**
 * Stands between the code and the real Redis, so a test can switch Redis off and on.
 * Turning it off drops every connection and refuses new ones, like a real outage.
 */
export async function createRedisSwitch() {
  const real = new URL(config.redisUrl);
  const sockets = new Set<net.Socket>();

  const server = net.createServer((client) => {
    const upstream = net.connect(Number(real.port || 6379), real.hostname);
    for (const socket of [client, upstream]) {
      sockets.add(socket);
      socket.on('error', () => {});
      socket.on('close', () => {
        sockets.delete(socket);
        client.destroy();
        upstream.destroy();
      });
    }
    client.pipe(upstream).pipe(client);
  });

  const listen = (port: number) => new Promise<void>((resolve) => server.listen(port, '127.0.0.1', resolve));
  await listen(0);
  const { port } = server.address() as net.AddressInfo;

  const proxied = new URL(real);
  proxied.hostname = '127.0.0.1';
  proxied.port = String(port);

  return {
    url: proxied.href,
    turnOn: () => listen(port),
    turnOff: () =>
      new Promise<void>((resolve) => {
        server.close(() => resolve());
        for (const socket of sockets) socket.destroy();
      }),
  };
}
