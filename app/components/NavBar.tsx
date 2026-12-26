import { cookies } from 'next/headers';
import Image from 'next/image';
import Link from 'next/link';
import { getFollowerUsers } from '../../database/followers';
import { getUser } from '../../database/users';
import FollowerUpdates from '../followers/FollowerUpdates';
import NavMenu from './NavMenu';

export default async function NavBar() {
  // 1. Checking if the sessionToken cookie exists
  const sessionTokenCookie = (await cookies()).get('sessionToken');

  // 2. Get the current logged in user from the database using the sessionToken value
  const user = sessionTokenCookie && (await getUser(sessionTokenCookie.value));

  let followerUsersPending = undefined;
  if (sessionTokenCookie) {
    // Follower users
    const followerUsers = await getFollowerUsers(sessionTokenCookie.value);
    // Follower users pending
    followerUsersPending = followerUsers.filter(
      (followerUser) => followerUser.status === 0,
    );
  }

  return (
    <nav className="relative flex h-[var(--nav-height)] w-full items-center justify-between bg-black px-4 lg:px-8 border-b-2 border-[#424242]">
      <Link
        className="w-fit"
        href={user ? `/my-globe/${user.id}` : '/'}
        data-test-id="nav-bar-home"
      >
        <Image
          className="h-auto w-12 md:w-[60px]"
          src="/images/logo-terra-scratch-4.png"
          alt="logo"
          height={60}
          width={60}
        />
      </Link>
      {user && <FollowerUpdates currentUserId={user.id} />}
      <div className="flex h-full items-center">
        <NavMenu
          showIndicator={
            !!followerUsersPending && followerUsersPending.length > 0
          }
        >
          {user && (
            <Link
              className="px-4 py-3 transition-all duration-500 hover:-translate-y-1 hover:underline lg:px-5 xl:px-8"
              href={`/my-globe/${user.id}`}
              data-test-id="nav-bar-my-globe"
            >
              My Globe
            </Link>
          )}
          {user && (
            <Link
              className="px-4 py-3 transition-all duration-500 hover:-translate-y-1 hover:underline lg:px-5 xl:px-8"
              href="/feed"
              data-test-id="nav-bar-feed"
            >
              Feed
            </Link>
          )}
          {user && (
            <Link
              className="px-4 py-3 transition-all duration-500 hover:-translate-y-1 hover:underline lg:px-5 xl:px-8"
              href="/stats"
              data-test-id="nav-bar-stats"
            >
              Stats
            </Link>
          )}
          {user && (
            <Link
              className="relative py-3 pl-4 pr-11 transition-all duration-500 hover:-translate-y-1 hover:underline lg:px-5 xl:px-8"
              href="/followers"
              data-test-id="nav-bar-followers"
            >
              Followers
              {followerUsersPending && followerUsersPending.length > 0 && (
                <div className="absolute right-2 top-2 lg:-right-2 lg:top-0 xl:right-0 flex h-7 w-7 items-center rounded-full bg-[#66b14e]">
                  <div className="m-auto w-fit text-base">
                    {followerUsersPending.length}
                  </div>
                </div>
              )}
            </Link>
          )}
          <Link
            className="px-4 py-3 transition-all duration-500 hover:-translate-y-1 hover:underline lg:px-5 xl:px-8"
            href="/about"
            data-test-id="nav-bar-about"
          >
            About
          </Link>
        </NavMenu>
        {user ? (
          <div className="duration-250 relative h-11 w-11 rounded-full md:h-[60px] md:w-[60px] border-2 border-white transition-all hover:shadow-[0_0_10px_3px_rgba(255,255,255,0.5)]">
            <Link href="/profile" data-test-id="nav-bar-profile">
              <Image
                className="rounded-full object-contain"
                src={user.imageUrl ? user.imageUrl : '/icons/userIcon.svg'}
                alt="profile picture"
                height={60}
                width={60}
              />
            </Link>
          </div>
        ) : (
          <Link
            className="px-4 transition-all duration-500 hover:-translate-y-1 hover:underline lg:px-8"
            href="/log-in"
            data-test-id="nav-bar-login"
          >
            Log In
          </Link>
        )}
      </div>
    </nav>
  );
}
