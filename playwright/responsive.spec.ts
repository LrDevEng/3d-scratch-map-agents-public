import { expect, type Page, test } from '@playwright/test';

// Layout and touch behaviour on phones, and the side-by-side layout on desktop

const phone = {
  viewport: { width: 390, height: 740 },
  isMobile: true,
  hasTouch: true,
};

async function registerUser(page: Page) {
  const response = await page.request.post('/api/register', {
    data: {
      email: `mobile-${Date.now()}-${Math.floor(Math.random() * 1e6)}@responsive-test.example`,
      password: 'password123',
      givenName: 'Mobile',
      familyName: 'Test',
    },
  });
  expect(response.ok()).toBeTruthy();
  const { user } = (await response.json()) as { user: { id: number } };
  return user.id;
}

// Elements reaching over the left or right edge of the screen
async function getOverflowingElements(page: Page) {
  return await page.evaluate(() => {
    const screenWidth = document.documentElement.clientWidth;
    return [...document.querySelectorAll('body *')]
      .filter((element) => {
        const { left, right, width } = element.getBoundingClientRect();
        return width > 0 && (left < -1 || right > screenWidth + 1);
      })
      .map((element) => element.outerHTML.slice(0, 100));
  });
}

test.use({ baseURL: 'http://localhost:3000' });

test.describe('phone', () => {
  test.use(phone);

  test('no page is wider than the screen', async ({ page }) => {
    test.setTimeout(120_000);
    await page.setViewportSize({ width: 320, height: 640 });
    for (const path of ['/', '/register', '/log-in', '/about']) {
      await page.goto(path);
      expect(await getOverflowingElements(page), path).toEqual([]);
    }

    const userId = await registerUser(page);
    for (const path of [
      `/my-globe/${userId}`,
      `/my-globe/${userId}/can`,
      '/followers',
      '/profile',
    ]) {
      await page.goto(path);
      expect(await getOverflowingElements(page), path).toEqual([]);
    }
  });

  test('swiping over the globe banner scrolls the landing page', async ({
    page,
  }) => {
    await page.goto('/');
    await expect(page.locator('canvas')).toBeVisible();

    const client = await page.context().newCDPSession(page);
    const touch = async (type: 'touchStart' | 'touchMove', y: number) =>
      await client.send('Input.dispatchTouchEvent', {
        type,
        touchPoints: [{ x: 195, y }],
      });
    await touch('touchStart', 300);
    for (let y = 290; y >= 100; y -= 10) {
      await touch('touchMove', y);
    }
    await client.send('Input.dispatchTouchEvent', {
      type: 'touchEnd',
      touchPoints: [],
    });
    await expect
      .poll(() => page.evaluate(() => window.scrollY))
      .toBeGreaterThan(50);
  });

  test('navigation links are behind a menu button', async ({ page }) => {
    await registerUser(page);
    await page.goto('/about');

    const menuButton = page.getByTestId('nav-bar-menu-button');
    const followersLink = page.getByTestId('nav-bar-followers');
    await expect(followersLink).toBeHidden();
    await expect(page.getByTestId('nav-bar-profile')).toBeVisible();

    await menuButton.tap();
    await expect(followersLink).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(followersLink).toBeHidden();

    await menuButton.tap();
    await followersLink.tap();
    await page.waitForURL('/followers');
    await expect(followersLink).toBeHidden();
  });

  test('tap a country, open it full screen, go back', async ({ page }) => {
    test.setTimeout(120_000);
    const userId = await registerUser(page);
    await page.goto(`/my-globe/${userId}`);
    await expect(page.getByTestId('loading-map')).toBeHidden({
      timeout: 30_000,
    });

    // The camera starts over the Gulf of Guinea, with Africa above and to the
    // right of the center. Tap there until the globe has rendered.
    const canvas = page.locator('canvas');
    const box = (await canvas.boundingBox())!;
    const position = { x: box.width * 0.62, y: box.height * 0.44 };
    const tappedCountry = page.getByTestId('tapped-country');
    await expect(async () => {
      await canvas.tap({ position });
      await expect(tappedCountry).toBeVisible({ timeout: 1000 });
    }).toPass({ timeout: 60_000 });

    // The first tap only selects
    expect(new URL(page.url()).pathname).toBe(`/my-globe/${userId}`);
    const countryName = await tappedCountry.getByRole('heading').innerText();

    await page.getByTestId('open-tapped-country-button').tap();
    await page.waitForURL(/\/my-globe\/\d+\/[a-z]{3}$/);
    const heading = page.getByTestId('country-overview-name');
    await expect(heading).toHaveText(countryName);

    // The country page covers the globe and its controls
    const closeButton = page.getByTestId('close-country-view-button');
    await expect(closeButton).toBeInViewport();
    const countryPage = (await page
      .locator('#my-globe-panel-2')
      .boundingBox())!;
    expect(countryPage.x).toBe(0);
    expect(countryPage.width).toBe(phone.viewport.width);

    await closeButton.tap();
    await page.waitForURL(`/my-globe/${userId}`);
    await expect(heading).toBeHidden();
    await expect(tappedCountry).toBeHidden();
  });
});

test('desktop shows the links, controls and country side by side', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  const userId = await registerUser(page);
  await page.goto(`/my-globe/${userId}/can`);

  await expect(page.getByTestId('nav-bar-menu-button')).toBeHidden();
  await expect(page.getByTestId('nav-bar-followers')).toBeVisible();
  await expect(page.getByTestId('globe-controls-button')).toBeHidden();
  await expect(page.locator('#globe-controls')).toBeVisible();

  const countryPage = (await page.locator('#my-globe-panel-2').boundingBox())!;
  expect(countryPage.x).toBeGreaterThan(600);
  await expect(page.locator('canvas')).toBeInViewport();
});
