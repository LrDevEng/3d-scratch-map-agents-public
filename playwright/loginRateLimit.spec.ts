import type { APIRequestContext } from '@playwright/test';
import { expect, test } from '@playwright/test';

test.use({ baseURL: 'http://localhost:3000' });

const password = 'password123';

function randomIp() {
  return Array.from({ length: 4 }, () => Math.floor(Math.random() * 256)).join(
    '.',
  );
}

async function registerUser(request: APIRequestContext) {
  const email = `login-${Date.now()}-${Math.floor(Math.random() * 1e6)}@rate-limit-test.example`;
  const response = await request.post('/api/register', {
    data: { email, password, givenName: 'Login', familyName: 'Test' },
  });
  expect(response.ok()).toBeTruthy();
  return email;
}

async function logIn(
  request: APIRequestContext,
  email: string,
  passwordGuess: string,
  ip: string,
) {
  const response = await request.post('/api/log-in', {
    data: { email, password: passwordGuess },
    headers: { 'X-Forwarded-For': ip },
  });
  return response.status();
}

test('blocks log ins after 10 failed attempts', async ({ request }) => {
  const email = await registerUser(request);
  const otherEmail = await registerUser(request);
  const ip = randomIp();

  for (let i = 0; i < 10; i++) {
    expect(await logIn(request, email, 'wrong-password', ip)).toBe(400);
  }

  // Now even the correct password is rejected, so guessing is pointless
  expect(await logIn(request, email, password, ip)).toBe(429);

  // Other users, and the owner at another address, are not locked out
  expect(await logIn(request, otherEmail, password, ip)).toBe(200);
  expect(await logIn(request, email, password, randomIp())).toBe(200);
});

test('a successful log in resets the failed attempts', async ({ request }) => {
  const email = await registerUser(request);
  const ip = randomIp();

  for (let round = 0; round < 2; round++) {
    for (let i = 0; i < 9; i++) {
      expect(await logIn(request, email, 'wrong-password', ip)).toBe(400);
    }
    expect(await logIn(request, email, password, ip)).toBe(200);
  }
});

test('requests at the same time can not bypass the limit', async ({
  request,
}) => {
  const email = await registerUser(request);
  const ip = randomIp();

  const statuses = await Promise.all(
    Array.from({ length: 30 }, () =>
      logIn(request, email, 'wrong-password', ip),
    ),
  );
  expect(statuses.filter((status) => status === 400).length).toBeLessThan(11);
  expect(statuses.every((status) => status === 400 || status === 429)).toBe(
    true,
  );
});
