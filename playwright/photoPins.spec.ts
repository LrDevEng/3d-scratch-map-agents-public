import type { APIRequestContext } from '@playwright/test';
import { expect, request, test } from '@playwright/test';
import { createGpsSegment } from '../util/testHelpers/createGpsSegment';

const baseURL = 'http://localhost:3000';
const runId = `${Date.now()}-${Math.floor(Math.random() * 1e6)}`;

test.use({ baseURL });

async function registerUser(context: APIRequestContext, name: string) {
  const response = await context.post('/api/register', {
    data: {
      email: `${name}-${runId}@pin-test.example`,
      password: 'password123',
      givenName: name,
      familyName: 'Test',
    },
  });
  expect(response.ok()).toBeTruthy();
  return ((await response.json()) as { user: { id: number } }).user.id;
}

async function createJourney(context: APIRequestContext, title: string) {
  const response = await context.post('/api/journeys', {
    data: {
      countryAdm0A3: 'GHA',
      title,
      dateStart: '2024-01-01',
      dateEnd: '2024-01-10',
      summary: 'Summary',
      imageUrl: null,
    },
  });
  return ((await response.json()) as { journey: { id: number } }).journey.id;
}

async function createPhoto(
  context: APIRequestContext,
  journeyId: number,
  location: { longitude: number; latitude: number },
) {
  const response = await context.post('/api/diaries', {
    data: {
      journeyId,
      title: 'Diary',
      dateStart: '2024-01-02',
      thoughts: 'Thoughts',
    },
  });
  const { diary } = (await response.json()) as { diary: { id: number } };
  return await context.post('/api/diaryImages', {
    data: { diaryId: diary.id, imageUrl: '/images/terra.jpg', ...location },
  });
}

test('a pin on the globe opens the journey of the photo', async ({ page }) => {
  test.setTimeout(120_000);
  const userId = await registerUser(page.request, 'pin');
  const journeyId = await createJourney(page.request, 'Zero island');
  // Longitude 0 faces the camera when the globe appears
  const location = { longitude: 0, latitude: 0 };
  expect((await createPhoto(page.request, journeyId, location)).ok()).toBe(
    true,
  );
  expect(
    (
      await createPhoto(page.request, journeyId, { longitude: 0, latitude: 91 })
    ).status(),
  ).toBe(400);

  await page.goto(`/my-globe/${userId}`);
  await expect(page.getByTestId('loading-map')).toHaveCount(0, {
    timeout: 60_000,
  });
  const box = (await page.locator('canvas').boundingBox())!;
  const card = page.getByTestId('photo-pin-card');
  // The globe rotates slowly to the right, so search for the pin there
  await expect(async () => {
    for (let x = 0; x < 120 && !(await card.isVisible()); x += 6) {
      await page.mouse.click(box.x + box.width / 2 + x, box.y + box.height / 2);
    }
    await expect(card).toBeVisible({ timeout: 500 });
  }).toPass({ timeout: 60_000 });

  await expect(card).toContainText('Zero island');
  await card.getByRole('link', { name: 'Open' }).click();
  await page.waitForURL(`/my-globe/${userId}/gha/${journeyId}`);
});

test('photo locations are only visible for accepted followers', async () => {
  const owner = await request.newContext({ baseURL });
  const follower = await request.newContext({ baseURL });
  const ownerId = await registerUser(owner, 'owner');
  const followerId = await registerUser(follower, 'follower');
  const journeyId = await createJourney(owner, 'Accra');
  await createPhoto(owner, journeyId, { longitude: -0.19, latitude: 5.56 });

  const seesPin = async (context: APIRequestContext) =>
    (await (await context.get(`/my-globe/${ownerId}`)).text()).includes(
      '-0.19,5.56',
    );
  expect(await seesPin(owner)).toBe(true);
  await follower.post(`/api/followers/following/${ownerId}`);
  expect(await seesPin(follower)).toBe(false);
  await owner.put(`/api/followers/follower/${followerId}`);
  expect(await seesPin(follower)).toBe(true);
});

test('the location of a photo is only saved if the user wants it', async ({
  page,
}) => {
  test.setTimeout(120_000);
  const userId = await registerUser(page.request, 'uploader');
  const journeyId = await createJourney(page.request, 'Sydney');
  const journeyPath = `/my-globe/${userId}/gha/${journeyId}`;
  await page.goto(journeyPath);

  const jpeg = Buffer.from(
    await page.evaluate(() => {
      const canvas = document.createElement('canvas');
      canvas.width = 40;
      canvas.height = 30;
      canvas.getContext('2d')!.fillRect(0, 0, 40, 30);
      return canvas.toDataURL('image/jpeg').split(',')[1]!;
    }),
    'base64',
  );
  const segment = createGpsSegment(
    { reference: 'S', angle: [33, 51, 25.2] },
    { reference: 'E', angle: [151, 12, 57] },
  );
  const buffer = Buffer.concat([
    jpeg.subarray(0, 2),
    segment,
    jpeg.subarray(2),
  ]);

  // Neither the upload nor the new photo reach the server. Uploads are Server
  // Actions, answered here in the format of React.
  const uploads: Buffer[] = [];
  await page.route(`**${journeyPath}`, async (route) => {
    if (route.request().method() !== 'POST') return await route.continue();
    uploads.push(route.request().postDataBuffer()!);
    await route.fulfill({
      contentType: 'text/x-component',
      body: '0:{"a":"$@1","f":"","b":"test"}\n1:"/images/terra.jpg"\n',
    });
  });
  const locations: unknown[] = [];
  await page.route('**/api/diaryImages', async (route) => {
    const { longitude, latitude } = route.request().postDataJSON();
    locations.push([longitude, latitude]);
    await route.fulfill({ json: { diaryImage: {} } });
  });

  for (const saveLocation of [false, true]) {
    await page.getByTestId('add-diary-button').click();
    await page
      .locator('input[type="file"]')
      .setInputFiles({ name: 'beach.jpg', mimeType: 'image/jpeg', buffer });
    const checkbox = page.getByTestId('diary-form-save-locations');
    await expect(checkbox).not.toBeChecked();
    if (saveLocation) await checkbox.check();
    await page.getByTestId('diary-form-title').fill('Beach');
    await page.getByTestId('diary-form-thoughts').fill('Sunny');
    await page.getByTestId('diary-form-save-button').click();
    await expect.poll(() => locations.length).toBe(saveLocation ? 2 : 1);
  }

  expect(locations).toEqual([
    [null, null],
    [151.22, -33.86],
  ]);
  // The exact location is removed from the photo itself in both cases
  expect(uploads).toHaveLength(2);
  for (const upload of uploads) {
    expect(upload.toString('latin1')).toContain('JFIF');
    expect(upload.toString('latin1')).not.toContain('Exif');
  }
});
