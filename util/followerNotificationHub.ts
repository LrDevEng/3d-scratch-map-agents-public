// Shares one Postgres LISTEN connection between all open follower update
// streams. Each notification is delivered only to the streams of the two users
// it concerns. The connection is opened when the first stream subscribes,
// reconnected with backoff if it drops, and closed when the last one leaves.

export const followerUpdatesChannel = 'follower_updates';

export type FollowerNotification = {
  operation: string;
  id: number;
  userId1: number;
  userId2: number;
  status: number;
};

// The subset of a 'pg' Client that the hub needs (lets tests pass a fake)
export type ListenClient = {
  connect: () => Promise<unknown>;
  query: (text: string) => Promise<unknown>;
  end: () => Promise<unknown>;
  on(
    event: 'notification',
    listener: (message: { payload?: string }) => void,
  ): unknown;
  on(event: 'error', listener: (error: Error) => void): unknown;
  on(event: 'end', listener: () => void): unknown;
  removeAllListeners: () => unknown;
};

type Listener = (notification: FollowerNotification) => void;

// Parses a payload from the notify_follower_update() trigger, see
// migrations/00005-createTableFollowers.ts. Returns undefined if invalid.
export function parseFollowerNotification(
  payload: string | undefined,
): FollowerNotification | undefined {
  if (!payload) return undefined;
  let data: unknown;
  try {
    data = JSON.parse(payload);
  } catch {
    return undefined;
  }
  if (typeof data !== 'object' || data === null) return undefined;
  const record = data as Record<string, unknown>;
  const { operation, id, status } = record;
  const userId1 = record['user_id1'];
  const userId2 = record['user_id2'];
  if (
    typeof operation !== 'string' ||
    typeof id !== 'number' ||
    typeof userId1 !== 'number' ||
    typeof userId2 !== 'number' ||
    typeof status !== 'number'
  ) {
    return undefined;
  }
  return { operation, id, userId1, userId2, status };
}

export function createFollowerNotificationHub(
  createClient: () => ListenClient,
  options: { maxReconnectDelayMs?: number } = {},
) {
  const maxReconnectDelayMs = options.maxReconnectDelayMs ?? 30_000;
  const listenersByUser = new Map<number, Set<Listener>>();
  let client: ListenClient | undefined;
  let connecting: Promise<void> | undefined;
  let reconnectTimer: ReturnType<typeof setTimeout> | undefined;
  let reconnectAttempt = 0;

  function listenerCount() {
    let count = 0;
    for (const listeners of listenersByUser.values()) count += listeners.size;
    return count;
  }

  function dispatch(notification: FollowerNotification) {
    const userIds = new Set([notification.userId1, notification.userId2]);
    for (const userId of userIds) {
      for (const listener of listenersByUser.get(userId) ?? []) {
        try {
          listener(notification);
        } catch (error) {
          console.log('Follower notification listener error: ', error);
        }
      }
    }
  }

  function dropClient() {
    const oldClient = client;
    client = undefined;
    if (oldClient) {
      oldClient.removeAllListeners();
      // Swallow errors from an already broken connection
      oldClient.on('error', () => {});
      oldClient.end().catch(() => {});
    }
  }

  function scheduleReconnect() {
    if (reconnectTimer || listenerCount() === 0) return;
    const delay = Math.min(1000 * 2 ** reconnectAttempt, maxReconnectDelayMs);
    reconnectAttempt++;
    reconnectTimer = setTimeout(() => {
      reconnectTimer = undefined;
      if (listenerCount() > 0) {
        ensureConnected().catch((error) => {
          console.log('Follower notifications reconnect failed: ', error);
          scheduleReconnect();
        });
      }
    }, delay);
  }

  function ensureConnected(): Promise<void> {
    if (client) return Promise.resolve();
    if (connecting) return connecting;

    const newClient = createClient();
    connecting = (async () => {
      try {
        newClient.on('notification', (message) => {
          const notification = parseFollowerNotification(message.payload);
          if (notification) dispatch(notification);
        });
        newClient.on('error', (error) => {
          console.log('Follower notifications connection error: ', error);
          if (client === newClient) {
            dropClient();
            scheduleReconnect();
          }
        });
        newClient.on('end', () => {
          if (client === newClient) {
            dropClient();
            scheduleReconnect();
          }
        });
        await newClient.connect();
        await newClient.query(`LISTEN ${followerUpdatesChannel}`);
        client = newClient;
        reconnectAttempt = 0;
        // Everyone may have left while connecting
        if (listenerCount() === 0) dropClient();
      } catch (error) {
        newClient.removeAllListeners();
        newClient.on('error', () => {});
        newClient.end().catch(() => {});
        throw error;
      } finally {
        connecting = undefined;
      }
    })();
    return connecting;
  }

  function unsubscribe(userId: number, listener: Listener) {
    const listeners = listenersByUser.get(userId);
    if (!listeners) return;
    listeners.delete(listener);
    if (listeners.size === 0) listenersByUser.delete(userId);
    if (listenerCount() === 0) {
      if (reconnectTimer) {
        clearTimeout(reconnectTimer);
        reconnectTimer = undefined;
      }
      dropClient();
    }
  }

  // Subscribes to notifications for one user. Resolves with an unsubscribe
  // function once the LISTEN connection is ready; rejects if it can't connect.
  async function subscribe(
    userId: number,
    listener: Listener,
  ): Promise<() => void> {
    let listeners = listenersByUser.get(userId);
    if (!listeners) {
      listeners = new Set();
      listenersByUser.set(userId, listeners);
    }
    listeners.add(listener);

    try {
      await ensureConnected();
    } catch (error) {
      unsubscribe(userId, listener);
      throw error;
    }

    let subscribed = true;
    return () => {
      if (!subscribed) return;
      subscribed = false;
      unsubscribe(userId, listener);
    };
  }

  return { subscribe, listenerCount, isConnected: () => Boolean(client) };
}
