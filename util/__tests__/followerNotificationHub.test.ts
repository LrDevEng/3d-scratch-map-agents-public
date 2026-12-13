/**
 * @jest-environment node
 */
import { EventEmitter } from 'node:events';
import { afterEach, beforeEach, expect, jest, test } from '@jest/globals';
import {
  createFollowerNotificationHub,
  type FollowerNotification,
  type ListenClient,
  parseFollowerNotification,
} from '../followerNotificationHub';

class FakeClient extends EventEmitter {
  connected = false;
  ended = false;
  queries: string[] = [];
  failConnect = false;

  connect() {
    if (this.failConnect) return Promise.reject(new Error('connect failed'));
    this.connected = true;
    return Promise.resolve();
  }

  query(text: string) {
    this.queries.push(text);
    return Promise.resolve();
  }

  end() {
    this.ended = true;
    return Promise.resolve();
  }

  notify(data: object | string) {
    this.emit('notification', {
      payload: typeof data === 'string' ? data : JSON.stringify(data),
    });
  }
}

function setup() {
  const clients: FakeClient[] = [];
  let failNextConnects = 0;
  const hub = createFollowerNotificationHub(() => {
    const client = new FakeClient();
    if (failNextConnects > 0) {
      client.failConnect = true;
      failNextConnects--;
    }
    clients.push(client);
    return client as unknown as ListenClient;
  });
  return {
    hub,
    clients,
    failConnects: (count: number) => (failNextConnects = count),
  };
}

function payload(userId1: number, userId2: number, operation = 'INSERT') {
  return { operation, id: 1, user_id1: userId1, user_id2: userId2, status: 0 };
}

beforeEach(() => {
  jest.spyOn(console, 'log').mockImplementation(() => {});
});

afterEach(() => {
  jest.restoreAllMocks();
  jest.useRealTimers();
});

test('Unit: parseFollowerNotification, Testsuit: valid and invalid payloads', () => {
  expect(parseFollowerNotification(JSON.stringify(payload(1, 2)))).toEqual({
    operation: 'INSERT',
    id: 1,
    userId1: 1,
    userId2: 2,
    status: 0,
  });
  expect(parseFollowerNotification(undefined)).toBeUndefined();
  expect(parseFollowerNotification('')).toBeUndefined();
  expect(parseFollowerNotification('not json')).toBeUndefined();
  expect(parseFollowerNotification('null')).toBeUndefined();
  expect(
    parseFollowerNotification(JSON.stringify({ ...payload(1, 2), id: '1' })),
  ).toBeUndefined();
});

test('Unit: hub, Testsuit: connects lazily and only once', async () => {
  const { hub, clients } = setup();
  expect(clients).toHaveLength(0);

  await Promise.all([
    hub.subscribe(1, () => {}),
    hub.subscribe(2, () => {}),
    hub.subscribe(1, () => {}),
  ]);

  expect(clients).toHaveLength(1);
  expect(clients[0]!.queries).toEqual(['LISTEN follower_updates']);
  expect(hub.listenerCount()).toBe(3);
});

test('Unit: hub, Testsuit: delivers only to the users concerned', async () => {
  const { hub, clients } = setup();
  const received: Record<number, FollowerNotification[]> = {
    1: [],
    2: [],
    3: [],
  };
  for (const userId of [1, 2, 3]) {
    await hub.subscribe(userId, (notification) =>
      received[userId]!.push(notification),
    );
  }

  clients[0]!.notify(payload(1, 2));
  clients[0]!.notify('garbage');

  expect(received[1]).toHaveLength(1);
  expect(received[2]).toHaveLength(1);
  expect(received[3]).toHaveLength(0);
});

test('Unit: hub, Testsuit: unsubscribe removes the listener and closes when idle', async () => {
  const { hub, clients } = setup();
  const listener = jest.fn();
  const unsubscribeA = await hub.subscribe(1, listener);
  const unsubscribeB = await hub.subscribe(1, () => {});

  unsubscribeA();
  unsubscribeA(); // calling twice is harmless
  clients[0]!.notify(payload(1, 2));
  expect(listener).not.toHaveBeenCalled();
  expect(hub.listenerCount()).toBe(1);
  expect(clients[0]!.ended).toBe(false);

  unsubscribeB();
  expect(hub.listenerCount()).toBe(0);
  expect(clients[0]!.ended).toBe(true);
  expect(hub.isConnected()).toBe(false);

  // Many short-lived streams never leave listeners behind
  for (let i = 0; i < 100; i++) (await hub.subscribe(1, () => {}))();
  expect(hub.listenerCount()).toBe(0);
});

test('Unit: hub, Testsuit: failed connect rejects and leaves no listener', async () => {
  const { hub, failConnects } = setup();
  failConnects(1);

  await expect(hub.subscribe(1, () => {})).rejects.toThrow('connect failed');
  expect(hub.listenerCount()).toBe(0);

  // Next subscriber gets a fresh connection
  await hub.subscribe(1, () => {});
  expect(hub.isConnected()).toBe(true);
});

test('Unit: hub, Testsuit: reconnects after the connection drops', async () => {
  jest.useFakeTimers();
  const { hub, clients } = setup();
  const listener = jest.fn();
  await hub.subscribe(1, listener);

  clients[0]!.emit('error', new Error('connection lost'));
  expect(hub.isConnected()).toBe(false);
  expect(clients[0]!.ended).toBe(true);

  await jest.advanceTimersByTimeAsync(1000);
  expect(clients).toHaveLength(2);
  expect(hub.isConnected()).toBe(true);

  // Old client is ignored, new client delivers
  clients[0]!.notify(payload(1, 2));
  expect(listener).not.toHaveBeenCalled();
  clients[1]!.notify(payload(1, 2));
  expect(listener).toHaveBeenCalledTimes(1);
});
