import type { APIRequestContext } from '@playwright/test';
import { expect, request, test } from '@playwright/test';

// API-level tests for the follower updates stream (Server-Sent Events) at
// /api/followers/updates/[currentUserId]

const baseURL = 'http://localhost:3000';
const runId = `${Date.now()}-${Math.floor(Math.random() * 1e6)}`;

type TestUser = { id: number; context: APIRequestContext; cookie: string };

async function registerUser(name: string): Promise<TestUser> {
  const context = await request.newContext({ baseURL });
  const response = await context.post('/api/register', {
    data: {
      email: `${name}-${runId}@follower-updates-test.example`,
      password: 'password123',
      givenName: name,
      familyName: 'Test',
    },
  });
  expect(response.ok()).toBeTruthy();
  const { user } = (await response.json()) as { user: { id: number } };
  const { cookies } = await context.storageState();
  const cookie = cookies
    .map((storedCookie) => `${storedCookie.name}=${storedCookie.value}`)
    .join('; ');
  return { id: user.id, context, cookie };
}

// Opens an event stream and collects everything it receives
async function openStream(user: TestUser, userId = user.id) {
  const controller = new AbortController();
  const response = await fetch(`${baseURL}/api/followers/updates/${userId}`, {
    headers: { cookie: user.cookie, accept: 'text/event-stream' },
    signal: controller.signal,
  });
  let received = '';
  const reading = (async () => {
    const reader = response.body!.getReader();
    const decoder = new TextDecoder();
    try {
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        received += decoder.decode(value);
      }
    } catch {
      // Aborted
    }
  })();
  return {
    response,
    received: () => received,
    close: async () => {
      controller.abort();
      await reading;
    },
  };
}

let alice: TestUser;
let bob: TestUser;
let carol: TestUser;

test.describe.configure({ mode: 'serial' });

test.beforeAll(async () => {
  alice = await registerUser('alice');
  bob = await registerUser('bob');
  carol = await registerUser('carol');
});

test.afterAll(async () => {
  await Promise.all([alice, bob, carol].map((user) => user.context.dispose()));
});

test('stream is only available for the logged-in user', async () => {
  const response = await alice.context.get(`/api/followers/updates/${bob.id}`);
  expect(response.status()).toBe(403);
});

test('follower updates reach only the users concerned', async () => {
  const aliceStream = await openStream(alice);
  const bobStream = await openStream(bob);
  const carolStream = await openStream(carol);
  expect(aliceStream.response.status).toBe(200);
  expect(aliceStream.response.headers.get('content-type')).toContain(
    'text/event-stream',
  );

  // Wait until all streams are subscribed
  await expect
    .poll(() =>
      [aliceStream, bobStream, carolStream].every((stream) =>
        stream.received().includes(': connected'),
      ),
    )
    .toBe(true);

  // Bob requests to follow Alice
  const followResponse = await bob.context.post(
    `/api/followers/following/${alice.id}`,
  );
  expect(followResponse.ok()).toBeTruthy();

  const event = 'data: Event {"followerStatusChange":"INSERT"}';
  await expect.poll(() => aliceStream.received()).toContain(event);
  await expect.poll(() => bobStream.received()).toContain(event);

  // Alice accepts
  const acceptResponse = await alice.context.put(
    `/api/followers/follower/${bob.id}`,
  );
  expect(acceptResponse.ok()).toBeTruthy();
  await expect
    .poll(() => aliceStream.received())
    .toContain('data: Event {"followerStatusChange":"UPDATE"}');

  // Carol is not involved and receives nothing
  expect(carolStream.received()).not.toContain('data:');

  await Promise.all(
    [aliceStream, bobStream, carolStream].map((stream) => stream.close()),
  );
});

test('reconnecting many times still delivers exactly one event', async () => {
  // Open and close many streams, as the client does every 55 seconds
  for (let i = 0; i < 20; i++) {
    const stream = await openStream(carol);
    await expect.poll(() => stream.received()).toContain(': connected');
    await stream.close();
  }

  const carolStream = await openStream(carol);
  await expect.poll(() => carolStream.received()).toContain(': connected');

  const followResponse = await carol.context.post(
    `/api/followers/following/${alice.id}`,
  );
  expect(followResponse.ok()).toBeTruthy();

  const event = 'data: Event {"followerStatusChange":"INSERT"}';
  await expect.poll(() => carolStream.received()).toContain(event);
  // Give stale listeners (if any) time to deliver duplicates
  await new Promise((resolve) => {
    setTimeout(resolve, 500);
  });
  expect(carolStream.received().split(event).length - 1).toBe(1);

  await carolStream.close();
});
