import type { Route } from 'next';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { getUser } from '../database/users';

export async function checkAuthentication(returnTo: string | undefined) {
  // 1. Check if the sessionToken cookie exists
  const sessionTokenCookie = (await cookies()).get('sessionToken');

  // 2. Query the current user with the sessionToken
  const user = sessionTokenCookie && (await getUser(sessionTokenCookie.value));

  // 3. If user doesn't exist, redirect to login page
  const redirectionPath = returnTo ? `/log-in?returnTo=${returnTo}` : '/log-in';
  if (!user) {
    redirect(redirectionPath as Route);
  }

  return { user, sessionTokenCookie };
}

// For Server Actions and other callers that must not redirect: returns the
// logged-in user, or undefined if there is no valid session.
export async function getAuthenticatedUser() {
  const sessionTokenCookie = (await cookies()).get('sessionToken');
  if (!sessionTokenCookie) {
    return undefined;
  }
  return await getUser(sessionTokenCookie.value);
}
