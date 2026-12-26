import { expect, test } from '@playwright/test';

test.use({ baseURL: 'http://localhost:3000' });

test('stats page shows countries, continents and the timeline', async ({
  page,
}) => {
  const response = await page.request.post('/api/register', {
    data: {
      email: `stats-${Date.now()}-${Math.floor(Math.random() * 1e6)}@stats-test.example`,
      password: 'password123',
      givenName: 'Stats',
      familyName: 'Test',
    },
  });
  expect(response.ok()).toBeTruthy();

  await page.goto('/stats');
  await expect(page.getByText('No journeys yet')).toBeVisible();

  for (const [countryAdm0A3, title, dateStart, dateEnd] of [
    ['FRA', 'Paris', '2024-05-01', '2024-05-10'],
    ['FRA', 'Lyon', '2023-05-01', '2023-05-05'],
    ['CAN', 'Whistler', '2023-07-01', '2023-07-05'],
  ]) {
    const journeyResponse = await page.request.post('/api/journeys', {
      data: {
        countryAdm0A3,
        title,
        dateStart,
        dateEnd,
        summary: 'Summary',
        imageUrl: null,
      },
    });
    expect(journeyResponse.ok()).toBeTruthy();
  }

  await page.goto('/stats');
  await expect(page.getByTestId('stats-countries-visited')).toHaveText('2');
  await expect(
    page.getByRole('meter', { name: 'Countries visited in Europe' }),
  ).toHaveAttribute('aria-valuenow', '1');
  await expect(page.getByText('Days travelled').locator('..')).toContainText(
    '20',
  );
  await expect(page.getByRole('heading', { name: '2023' })).toBeVisible();

  await page.getByRole('link', { name: 'Paris' }).click();
  await page.waitForURL(/\/fra\/\d+$/);
});
