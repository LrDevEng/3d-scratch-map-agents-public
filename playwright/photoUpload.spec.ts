import { expect, test } from '@playwright/test';

// Photos larger than the 1 MB request limit are shrunk in the browser. The
// upload request is intercepted, so nothing is sent to Cloudinary.

test.use({ baseURL: 'http://localhost:3000' });

test('large photos are shrunk before the upload', async ({ page }) => {
  test.setTimeout(120_000);
  const response = await page.request.post('/api/register', {
    data: {
      email: `photo-${Date.now()}-${Math.floor(Math.random() * 1e6)}@photo-test.example`,
      password: 'password123',
      givenName: 'Photo',
      familyName: 'Test',
    },
  });
  expect(response.ok()).toBeTruthy();
  await page.goto('/profile');

  // A photo with a lot of detail, like one from a phone camera
  const photo = await page.evaluate(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 4000;
    canvas.height = 3000;
    const context = canvas.getContext('2d')!;
    const imageData = context.createImageData(canvas.width, canvas.height);
    for (let i = 0; i < imageData.data.length; i += 4) {
      const noise = Math.random() * 60;
      imageData.data[i] = ((i / 16000 / 12) % 200) + noise;
      imageData.data[i + 1] = 100 + noise;
      imageData.data[i + 2] = 60 + noise;
      imageData.data[i + 3] = 255;
    }
    context.putImageData(imageData, 0, 0);
    return canvas.toDataURL('image/jpeg', 0.95).split(',')[1]!;
  });
  const buffer = Buffer.from(photo, 'base64');
  expect(buffer.length).toBeGreaterThan(3 * 1024 * 1024);

  let uploadBody: Buffer | null = null;
  await page.route('/profile', async (route) => {
    if (route.request().method() === 'POST') {
      uploadBody = route.request().postDataBuffer();
      await route.abort();
    } else {
      await route.continue();
    }
  });

  await page
    .getByRole('button')
    .filter({ has: page.locator('polygon') })
    .first()
    .click();
  await page
    .locator('input[type="file"]')
    .setInputFiles({ name: 'holiday.jpeg', mimeType: 'image/jpeg', buffer });
  await page.getByRole('button', { name: 'save' }).click();

  // The aborted request ends in an error message instead of an endless wait
  await expect(page.getByText('Failed to upload holiday.jpeg.')).toBeVisible({
    timeout: 30_000,
  });
  const body = uploadBody as Buffer | null;
  expect(body).not.toBeNull();
  expect(body!.length).toBeLessThan(1024 * 1024);
  expect(body!.length).toBeGreaterThan(50 * 1024);
  expect(body!.toString('latin1')).toContain('filename="holiday.jpg"');
});
