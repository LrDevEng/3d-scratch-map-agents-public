import { expect, request, test } from '@playwright/test';

const baseURL = 'http://localhost:3000';

test.use({ baseURL });

test('a shared globe is public until the link is turned off', async ({
  page,
}) => {
  test.setTimeout(120_000);
  const response = await page.request.post('/api/register', {
    data: {
      email: `share-${Date.now()}-${Math.floor(Math.random() * 1e6)}@share-test.example`,
      password: 'password123',
      givenName: 'Sharon',
      familyName: 'Secretname',
    },
  });
  expect(response.ok()).toBeTruthy();
  await page.request.post('/api/journeys', {
    data: {
      countryAdm0A3: 'CAN',
      title: 'Private title',
      dateStart: '2024-01-01',
      dateEnd: '2024-01-10',
      summary: 'Private summary',
      imageUrl: null,
    },
  });
  await page.request.put('/api/wishes/JPN');

  await page.goto('/profile');
  await page.getByTestId('share-globe-create').click();
  const linkField = page.getByTestId('share-globe-link');
  await expect(linkField).toHaveValue(
    /^http:\/\/localhost:3000\/share\/[\w-]{24}$/,
  );
  const link = await linkField.inputValue();

  // Creating it again keeps the link that was already sent to friends
  const again = await page.request.post('/api/globeShare');
  const { globeShare } = (await again.json()) as {
    globeShare: { token: string };
  };
  expect(link.endsWith(globeShare.token)).toBe(true);

  // Without an account
  const visitor = await request.newContext({ baseURL });
  const visit = await visitor.get(link);
  expect(visit.status()).toBe(200);
  const html = await visit.text();
  expect(html).toContain('Sharon');
  expect(html).toContain('noindex');
  for (const secret of ['Secretname', 'share-test.example', 'Private']) {
    expect(html).not.toContain(secret);
  }

  await page.goto(link);
  await expect(page.getByTestId('shared-globe-title')).toHaveText(
    "Sharon's Globe",
  );
  await expect(page.getByTestId('shared-globe-countries-visited')).toHaveText(
    '1',
  );
  await expect(page.getByText('Canada', { exact: true })).toBeVisible();
  await expect(page.getByText('Japan', { exact: true })).toHaveCount(0);
  await expect(page.locator('canvas')).toBeVisible();

  await page.goto('/profile');
  await page.getByTestId('share-globe-stop').click();
  await expect(page.getByTestId('share-globe-create')).toBeVisible();
  expect((await visitor.get(link)).status()).toBe(404);
  await page.goto(link);
  await expect(page.getByText('This globe is not available')).toBeVisible();
  expect((await visitor.post('/api/globeShare')).status()).toBe(401);
});
