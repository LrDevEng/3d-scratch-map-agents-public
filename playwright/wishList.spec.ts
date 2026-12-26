import { expect, request, test } from '@playwright/test';

const baseURL = 'http://localhost:3000';
const runId = `${Date.now()}-${Math.floor(Math.random() * 1e6)}`;

test.use({ baseURL });

function registerData(name: string) {
  return {
    data: {
      email: `${name}-${runId}@wish-test.example`,
      password: 'password123',
      givenName: name,
      familyName: 'Test',
    },
  };
}

test('add a country to the wish list and remove it again', async ({ page }) => {
  const response = await page.request.post(
    '/api/register',
    registerData('wisher'),
  );
  expect(response.ok()).toBeTruthy();
  const { user } = (await response.json()) as { user: { id: number } };

  await page.goto(`/my-globe/${user.id}/jpn`);
  const wishButton = page.getByTestId('wish-button');
  await expect(wishButton).toHaveText('Add to wish list');
  await wishButton.click();
  await expect(wishButton).toHaveText('On your wish list');

  await page.goto('/stats');
  await page.getByRole('link', { name: 'Japan' }).click();
  await page.waitForURL(/\/jpn$/);

  await wishButton.click();
  await expect(wishButton).toHaveText('Add to wish list');
  await page.goto('/stats');
  await expect(page.getByRole('link', { name: 'Japan' })).toHaveCount(0);

  // Only countries of the map can be added
  expect((await page.request.put('/api/wishes/XXX')).status()).toBe(400);
});

test('wishes require a session and are only shown to accepted followers', async () => {
  const anonymous = await request.newContext({ baseURL });
  expect((await anonymous.put('/api/wishes/JPN')).status()).toBe(401);
  expect((await anonymous.delete('/api/wishes/JPN')).status()).toBe(404);

  const owner = await request.newContext({ baseURL });
  const follower = await request.newContext({ baseURL });
  const ids = [];
  for (const [name, context] of [
    ['owner', owner],
    ['follower', follower],
  ] as const) {
    const response = await context.post('/api/register', registerData(name));
    const { user } = (await response.json()) as { user: { id: number } };
    ids.push(user.id);
  }
  const [ownerId, followerId] = ids;

  expect((await owner.put('/api/wishes/JPN')).ok()).toBe(true);
  // Adding it twice is not an error
  expect((await owner.put('/api/wishes/JPN')).ok()).toBe(true);

  // The globe receives the wishes as a serialized set of country codes
  const seesWish = async () =>
    /\[\\?"JPN\\?"\]/.test(
      await (await follower.get(`/my-globe/${ownerId}`)).text(),
    );

  await follower.post(`/api/followers/following/${ownerId}`);
  expect(await seesWish()).toBe(false);

  expect((await owner.put(`/api/followers/follower/${followerId}`)).ok()).toBe(
    true,
  );
  expect(await seesWish()).toBe(true);
});
