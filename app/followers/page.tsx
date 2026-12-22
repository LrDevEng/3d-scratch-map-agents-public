import { getFollowerUsers, getFollowingUsers } from '../../database/followers';
import { checkAuthentication } from '../../util/auth';
import Footer from '../components/Footer';
import FollowersAccepted from './FollowersAccepted';
import FollowersPending from './FollowersPending';
import FollowingAccepted from './FollowingAccepted';
import FollowingPending from './FollowingPending';
import SearchFollowers from './SearchFollowers';

export const metadata = {
  title: 'Followers',
  description: 'Follow your friends on their travel adventures.',
};

export default async function Followers() {
  const { user, sessionTokenCookie } = await checkAuthentication(`/followers`);

  // Following users
  const followingUsers = await getFollowingUsers(sessionTokenCookie.value);
  // Following users pending
  const followingUsersPending = followingUsers.filter(
    (followingUser) => followingUser.status === 0,
  );
  // Following users accepted
  const followingUsersAccepted = followingUsers.filter(
    (followingUser) => followingUser.status === 1,
  );

  // Follower users
  const followerUsers = await getFollowerUsers(sessionTokenCookie.value);
  // Follower users pending
  const followerUsersPending = followerUsers.filter(
    (followerUser) => followerUser.status === 0,
  );
  // Follower users accepted
  const followerUsersAccepted = followerUsers.filter(
    (followerUser) => followerUser.status === 1,
  );

  return (
    <div className="flex flex-col h-full">
      <div
        className="relative pt-12 pb-8 lg:pt-24 lg:pb-0 flex w-full flex-col items-center px-4 sm:px-8 flex-grow"
        style={{
          backgroundImage: "url('/images/bg-image.webp')",
          backgroundSize: '700px 700px',
          backgroundRepeat: 'repeat',
        }}
      >
        {/* <FollowerUpdates currentUserId={user.id} /> */}
        <div className="mb-8 max-w-full">
          <h2 className="mb-4 text-center">Search friends</h2>
          <SearchFollowers
            followingIds={[
              ...followingUsers.map((followingUser) => followingUser.id),
              user.id,
            ]}
          />
        </div>
        <div className="w-full lg:w-auto">
          <FollowingAccepted followingUsers={followingUsersAccepted} />
          {followingUsersPending.length > 0 && (
            <FollowingPending followingUsers={followingUsersPending} />
          )}

          {followingUsersAccepted.length === 0 &&
            followingUsersPending.length === 0 && (
              <div className="m-4">
                Follow your friends to check out what they are up to.
              </div>
            )}

          <FollowersAccepted
            followerUsers={followerUsersAccepted}
            followingUsers={followingUsers}
          />
          {followerUsersPending.length > 0 && (
            <FollowersPending followerUsers={followerUsersPending} />
          )}
        </div>
      </div>
      <Footer />
    </div>
  );
}
