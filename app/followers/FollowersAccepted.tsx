'use client';

import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import type { FollowerUser } from '../../migrations/00000-createTableUsers';
import { type FollowingUser } from '../../migrations/00000-createTableUsers';
import type { FollowResponseBodyCud } from '../api/followers/following/[followingId]/route';
import HorizontalDivider from '../components/HorizontalDivider';
import UserRow from './UserRow';

type Props = {
  followerUsers: FollowerUser[];
  followingUsers: FollowingUser[];
};

export default function FollowersAccepted({
  followerUsers,
  followingUsers,
}: Props) {
  const router = useRouter();

  return (
    <div className="flex w-full flex-col">
      <div className="flex w-full items-center">
        <HorizontalDivider />
        <h3 className="mx-4 text-nowrap">Your followers</h3>
        <HorizontalDivider />
      </div>
      <ul>
        {followerUsers.map((followerUser) => (
          <UserRow key={`found-user-${followerUser.id}`} user={followerUser}>
            <div className="md:w-36">
              {' '}
              <button
                className="btn btn-ghost"
                onClick={async () => {
                  const response = await fetch(
                    `/api/followers/follower/${followerUser.id}`,
                    {
                      method: 'DELETE',
                    },
                  );

                  const responseBody: FollowResponseBodyCud =
                    await response.json();

                  if ('error' in responseBody) {
                    toast.error('Error: Removing follower failed.');
                  } else if ('follower' in responseBody) {
                    toast.success('Success: Follower removed.');
                  }

                  router.refresh();
                }}
              >
                remove
              </button>
            </div>
            {!followingUsers.some(
              (followingUser) => followingUser.id === followerUser.id,
            ) && (
              <button
                className="btn btn-ghost"
                onClick={async () => {
                  const response = await fetch(
                    `/api/followers/following/${followerUser.id}`,
                    {
                      method: 'POST',
                    },
                  );

                  const responseBody: FollowResponseBodyCud =
                    await response.json();

                  if ('error' in responseBody) {
                    toast.error('Error: Follow request failed.');
                  } else if ('follower' in responseBody) {
                    toast.success('Success: Follow request send.');
                  }

                  router.refresh();
                }}
              >
                follow
              </button>
            )}
          </UserRow>
        ))}
      </ul>
    </div>
  );
}
