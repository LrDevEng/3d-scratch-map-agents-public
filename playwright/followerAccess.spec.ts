import type { APIRequestContext } from '@playwright/test';
import { expect, request, test } from '@playwright/test';

// Journeys, diaries and photos are only for accepted followers. A follow
// request alone, which anyone can send, must not give access to anything.

const baseURL = 'http://localhost:3000';
const runId = `${Date.now()}-${Math.floor(Math.random() * 1e6)}`;

async function registerUser(name: string) {
  const context = await request.newContext({ baseURL });
  const response = await context.post('/api/register', {
    data: {
      email: `${name}-${runId}@access-test.example`,
      password: 'password123',
      givenName: name,
      familyName: 'Test',
    },
  });
  expect(response.ok()).toBeTruthy();
  const { user } = (await response.json()) as { user: { id: number } };
  return { id: user.id, context };
}

async function post<T>(context: APIRequestContext, url: string, data: object) {
  const response = await context.post(url, { data });
  expect(response.ok()).toBeTruthy();
  return (await response.json()) as T;
}

test('only accepted followers can see journeys and like photos', async () => {
  const owner = await registerUser('owner');
  const follower = await registerUser('follower');

  const { journey } = await post<{ journey: { id: number } }>(
    owner.context,
    '/api/journeys',
    {
      countryAdm0A3: 'CAN',
      title: 'Private journey',
      dateStart: '2024-01-01',
      dateEnd: '2024-01-10',
      summary: 'Private summary',
      imageUrl: null,
    },
  );
  const { diary } = await post<{ diary: { id: number } }>(
    owner.context,
    '/api/diaries',
    {
      journeyId: journey.id,
      title: 'Private diary',
      dateStart: '2024-01-02',
      thoughts: 'Private thoughts',
    },
  );
  const { diaryImage } = await post<{ diaryImage: { id: number } }>(
    owner.context,
    '/api/diaryImages',
    {
      diaryId: diary.id,
      imageUrl: '/images/terra.jpg',
      longitude: null,
      latitude: null,
    },
  );

  const countryPath = `/my-globe/${owner.id}/can`;
  const journeyPath = `${countryPath}/${journey.id}`;
  const readPage = async (path: string) =>
    await (await follower.context.get(path)).text();
  const like = async () =>
    await follower.context.post(`/api/likes/${diaryImage.id}`, {
      data: { journeyUserId: owner.id },
    });

  // Pending request
  await post(follower.context, `/api/followers/following/${owner.id}`, {});
  expect(await readPage(countryPath)).not.toContain('Private');
  expect(await readPage(journeyPath)).not.toContain('Private');
  expect((await like()).ok()).toBe(false);

  // Accepted
  const accepted = await owner.context.put(
    `/api/followers/follower/${follower.id}`,
  );
  expect(accepted.ok()).toBeTruthy();
  expect(await readPage(countryPath)).toContain('Private journey');
  const journeyPage = await readPage(journeyPath);
  expect(journeyPage).toContain('Private summary');
  expect(journeyPage).toContain('Private diary');
  expect((await like()).ok()).toBe(true);
});
