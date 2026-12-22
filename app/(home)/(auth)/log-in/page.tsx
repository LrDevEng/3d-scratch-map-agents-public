import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { getValidSessionToken } from '../../../../database/sessions';
import { getUser } from '../../../../database/users';
import { getSafeReturnToPath } from '../../../../util/validation';
import Footer from '../../../components/Footer';
import RegisterLogIn from '../../RegisterLogIn';

type Props = {
  searchParams: Promise<{
    returnTo?: string | string[];
  }>;
};

export default async function LogIn({ searchParams }: Props) {
  const { returnTo } = await searchParams;

  // 1. Check if the sessionToken cookie exists
  const sessionTokenCookie = (await cookies()).get('sessionToken');

  // 2. Check if the sessionToken cookie is still valid
  const session =
    sessionTokenCookie &&
    (await getValidSessionToken(sessionTokenCookie.value));

  // 3. If the sessionToken cookie is valid, redirect to home
  if (session) {
    // Get the current user with the sessionToken
    const user = await getUser(sessionTokenCookie.value);
    redirect(getSafeReturnToPath(returnTo) || `/my-globe/${user?.id}`);
  }

  // Show form if session does not exist or is invalid
  return (
    <div className="flex flex-grow flex-col border-[#424242] lg:h-[calc(100dvh-var(--nav-height))] lg:min-h-[300px] lg:overflow-y-auto lg:overflow-x-hidden lg:border-l-2 bg-[url('/images/bg-image.webp')] bg-contain">
      <div className="flex flex-grow flex-col items-center justify-evenly px-4 sm:px-8 lg:px-4 xl:px-8">
        <RegisterLogIn isLogIn={true} returnTo={returnTo} />
      </div>
      <Footer />
    </div>
  );
}
