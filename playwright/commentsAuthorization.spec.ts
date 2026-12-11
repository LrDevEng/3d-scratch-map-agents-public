import type { APIRequestContext } from '@playwright/test';
import { expect, request, test } from '@playwright/test';

// API-level regression tests for POST /api/comments/[journeyUserId]:
// comments must always be created as the session user, and only on diaries
// that belong to the journey user, by that user or an accepted follower.

const baseURL = 'http://localhost:3000';
const runId = `${Date.now()}-${Math.floor(Math.random() * 1e6)}`;

type TestUser = { id: number; context: APIRequestContext };

type CommentResponse = { comment: { userId: number; diaryId: number } };

async function registerUser(name: string): Promise<TestUser> {
  const context = await request.newContext({ baseURL });
  const response = await context.post('/api/register', {
    data: {
      email: `${name}-${runId}@comments-test.example`,
      password: 'password123',
      givenName: name,
      familyName: 'Test',
    },
  });
  expect(response.ok()).toBeTruthy();
  const { user } = (await response.json()) as { user: { id: number } };
  return { id: user.id, context };
}

let owner: TestUser;
let follower: TestUser;
let stranger: TestUser;
let diaryId: number;

test.describe.configure({ mode: 'serial' });

test.beforeAll(async () => {
  owner = await registerUser('owner');
  follower = await registerUser('follower');
  stranger = await registerUser('stranger');

  // Follower requests to follow the owner, owner accepts
  const followResponse = await follower.context.post(
    `/api/followers/following/${owner.id}`,
  );
  expect(followResponse.ok()).toBeTruthy();
  const acceptResponse = await owner.context.put(
    `/api/followers/follower/${follower.id}`,
  );
  expect(acceptResponse.ok()).toBeTruthy();

  // Owner creates a journey and a diary
  const journeyResponse = await owner.context.post('/api/journeys', {
    data: {
      countryAdm0A3: 'CAN',
      title: 'Comment test journey',
      dateStart: '2024-01-01',
      dateEnd: '2024-01-10',
      summary: 'Summary',
      imageUrl: null,
    },
  });
  expect(journeyResponse.ok()).toBeTruthy();
  const { journey } = (await journeyResponse.json()) as {
    journey: { id: number };
  };

  const diaryResponse = await owner.context.post('/api/diaries', {
    data: {
      journeyId: journey.id,
      title: 'Comment test diary',
      dateStart: '2024-01-02',
      thoughts: 'Thoughts',
    },
  });
  expect(diaryResponse.ok()).toBeTruthy();
  const { diary } = (await diaryResponse.json()) as {
    diary: { id: number };
  };
  diaryId = diary.id;
});

test.afterAll(async () => {
  await Promise.all(
    [owner, follower, stranger].map((user) => user.context.dispose()),
  );
});

test('owner can comment on own diary', async () => {
  const response = await owner.context.post(`/api/comments/${owner.id}`, {
    data: { diaryId, post: 'Owner comment' },
  });
  expect(response.status()).toBe(200);
  const { comment } = (await response.json()) as CommentResponse;
  expect(comment.userId).toBe(owner.id);
  expect(comment.diaryId).toBe(diaryId);
});

test('accepted follower can comment, always as themselves', async () => {
  // Attempt to impersonate the owner by sending their userId in the body
  const response = await follower.context.post(`/api/comments/${owner.id}`, {
    data: { diaryId, userId: owner.id, post: 'Follower comment' },
  });
  expect(response.status()).toBe(200);
  const { comment } = (await response.json()) as CommentResponse;
  expect(comment.userId).toBe(follower.id);
});

test('non-follower cannot comment', async () => {
  const response = await stranger.context.post(`/api/comments/${owner.id}`, {
    data: { diaryId, post: 'Stranger comment' },
  });
  expect(response.status()).toBe(404);
});

test('cannot bypass the check via own user id in the URL', async () => {
  // Stranger passes their own id as journey user, but the diary is the owner's
  const response = await stranger.context.post(`/api/comments/${stranger.id}`, {
    data: { diaryId, post: 'Stranger comment' },
  });
  expect(response.status()).toBe(404);
});

test('unauthenticated request cannot comment', async () => {
  const context = await request.newContext({ baseURL, maxRedirects: 0 });
  const response = await context.post(`/api/comments/${owner.id}`, {
    data: { diaryId, post: 'Anonymous comment' },
  });
  expect(response.ok()).toBeFalsy();
  await context.dispose();
});
