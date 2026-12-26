import type { APIRequestContext } from '@playwright/test';
import { expect, request, test } from '@playwright/test';

const baseURL = 'http://localhost:3000';
const runId = `${Date.now()}-${Math.floor(Math.random() * 1e6)}`;

test.use({ baseURL });

async function registerUser(context: APIRequestContext, name: string) {
  const response = await context.post('/api/register', {
    data: {
      email: `${name}-${runId}@feed-test.example`,
      password: 'password123',
      givenName: name,
      familyName: 'Test',
    },
  });
  expect(response.ok()).toBeTruthy();
  return ((await response.json()) as { user: { id: number } }).user.id;
}

async function post<T>(context: APIRequestContext, url: string, data: object) {
  const response = await context.post(url, { data });
  expect(response.ok(), url).toBeTruthy();
  return (await response.json()) as T;
}

test('the feed shows news of followed users and reactions to own journeys', async ({
  page,
}) => {
  const follower = page.request;
  const owner = await request.newContext({ baseURL });
  const followerId = await registerUser(follower, 'Felix');
  const ownerId = await registerUser(owner, 'Olivia');

  const { journey } = await post<{ journey: { id: number } }>(
    owner,
    '/api/journeys',
    {
      countryAdm0A3: 'ESP',
      title: 'Camino',
      dateStart: '2024-01-01',
      dateEnd: '2024-01-10',
      summary: 'Summary',
      imageUrl: null,
    },
  );
  const { diary } = await post<{ diary: { id: number } }>(
    owner,
    '/api/diaries',
    {
      journeyId: journey.id,
      title: 'First steps',
      dateStart: '2024-01-02',
      thoughts: 'Thoughts',
    },
  );
  const photoIds = [];
  for (let i = 0; i < 2; i++) {
    const { diaryImage } = await post<{ diaryImage: { id: number } }>(
      owner,
      '/api/diaryImages',
      {
        diaryId: diary.id,
        imageUrl: '/images/terra.jpg',
        longitude: null,
        latitude: null,
      },
    );
    photoIds.push(diaryImage.id);
  }

  // Not following, and only a pending request
  await page.goto('/feed');
  await expect(page.getByText('Nothing new yet')).toBeVisible();
  await post(follower, `/api/followers/following/${ownerId}`, {});
  await page.reload();
  await expect(page.getByText('Nothing new yet')).toBeVisible();

  // Accepted, newest first
  const accepted = await owner.put(`/api/followers/follower/${followerId}`);
  expect(accepted.ok()).toBeTruthy();
  await page.reload();
  const entries = page.getByTestId('feed').getByRole('listitem');
  await expect(entries).toHaveCount(2);
  await expect(entries.nth(0)).toContainText(
    'Olivia wrote the diary "First steps" in Camino',
  );
  await expect(entries.nth(1)).toContainText(
    'Olivia added a journey in Spain: Camino',
  );

  // Reactions show up for the owner, but not the owner's own ones
  await post(follower, `/api/comments/${ownerId}`, {
    diaryId: diary.id,
    post: 'Looks great!',
  });
  await post(owner, `/api/comments/${ownerId}`, {
    diaryId: diary.id,
    post: 'Thank you!',
  });
  for (const photoId of photoIds) {
    await post(follower, `/api/likes/${photoId}`, { journeyUserId: ownerId });
  }
  await post(owner, `/api/likes/${photoIds[0]}`, { journeyUserId: ownerId });

  const ownerPage = await page
    .context()
    .browser()!
    .newPage({
      baseURL,
      storageState: await owner.storageState(),
    });
  await ownerPage.goto('/feed');
  const ownerEntries = ownerPage.getByTestId('feed').getByRole('listitem');
  await expect(ownerEntries).toHaveCount(2);
  await expect(ownerEntries.nth(0)).toContainText(
    'Felix liked 2 photos of Camino',
  );
  await expect(ownerEntries.nth(1)).toContainText('Looks great!');
  await ownerPage.close();

  await entries.nth(1).getByRole('link', { name: 'Camino' }).click();
  await page.waitForURL(`/my-globe/${ownerId}/esp/${journey.id}`);
});
