import { randomBytes } from 'node:crypto';
import bcrypt from 'bcrypt';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { createSessionInsecure } from '../../../../../database/sessions';
import { getUserWithPasswordHashInsecure } from '../../../../../database/users';
import {
  type User,
  userSchemaLogIn,
} from '../../../../../migrations/00000-createTableUsers';
import { secureCookieOptions } from '../../../../../util/cookies';
import {
  getClientIp,
  rateLimitWindowMinutes,
  registerAttempt,
} from '../../../../../util/rateLimit';

export type LoginResponseBody =
  | {
      user: User;
    }
  | {
      errors: { message: string }[];
    };

export async function POST(
  request: Request,
): Promise<NextResponse<LoginResponseBody>> {
  // 1. Get the user data from the request
  const requestBody = await request.json();

  // 2. Validate the user data with zod
  const result = userSchemaLogIn.safeParse(requestBody);

  if (!result.success) {
    const errors = result.error.issues.map((issue) => {
      const field = issue.path[0] ? `${issue.path[0].toString()}: ` : '';
      return {
        message: `${field} ${issue.message}`,
      };
    });

    return NextResponse.json(
      { errors: errors },
      {
        status: 400,
      },
    );
  }

  // 3. Limit failed attempts: per email from one address, per address (guessing
  // for many emails) and per email (guessing from many addresses)
  const { email } = result.data;
  const ip = getClientIp(request);
  const attempt = await registerAttempt([
    { name: `log-in:${email}:${ip}`, max: 10 },
    { name: `log-in:ip:${ip}`, max: 50 },
    { name: `log-in:email:${email}`, max: 100 },
  ]);

  if (!attempt.allowed) {
    return NextResponse.json(
      {
        errors: [
          {
            message: `Too many failed attempts. Please try again in ${rateLimitWindowMinutes} minutes.`,
          },
        ],
      },
      {
        status: 429,
        headers: { 'Retry-After': `${rateLimitWindowMinutes * 60}` },
      },
    );
  }

  // 4. Verify the user credentials
  const userWithPasswordHash = await getUserWithPasswordHashInsecure(
    result.data.email,
  );

  if (!userWithPasswordHash) {
    return NextResponse.json(
      {
        errors: [
          {
            message: `Invalid email or password.`,
          },
        ],
      },
      {
        status: 400,
      },
    );
  }

  // 5. Validate the user password by comparing with hashed password
  const isPasswordValid = await bcrypt.compare(
    result.data.password,
    userWithPasswordHash.passwordHash,
  );

  if (!isPasswordValid) {
    return NextResponse.json(
      {
        errors: [
          {
            message: 'Invalid email or password.',
          },
        ],
      },
      {
        status: 400,
      },
    );
  }

  // 6. The log in succeeded, so it does not count as a failed attempt
  await attempt.clear();

  // 7. Create a token
  const token = randomBytes(100).toString('base64');

  // 8. Create the session record
  const session = await createSessionInsecure(userWithPasswordHash.id, token);

  if (!session) {
    return NextResponse.json(
      {
        errors: [
          {
            message: 'Unable to create session.',
          },
        ],
      },
      {
        status: 400,
      },
    );
  }

  // 9. Send the new cookie in the headers
  (await cookies()).set({
    name: 'sessionToken',
    value: session.token,
    ...secureCookieOptions,
  });

  // 10. Return the user information without password hash
  return NextResponse.json({
    user: {
      id: userWithPasswordHash.id,
      email: userWithPasswordHash.email,
      givenName: userWithPasswordHash.givenName,
      familyName: userWithPasswordHash.familyName,
      imageUrl: userWithPasswordHash.imageUrl,
    },
  });
}
