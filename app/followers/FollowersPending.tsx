'use client';

import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import type { FollowerUser } from '../../migrations/00000-createTableUsers';
import { type FollowResponseBodyCud } from '../api/followers/following/[followingId]/route';
import UserRow from './UserRow';

type Props = {
  followerUsers: FollowerUser[];
};

export default function FollowersPending({ followerUsers }: Props) {
  const router = useRouter();

  return (
    <div className="flex w-full flex-col">
      <ul>
        {followerUsers.map((followerUser) => (
          <UserRow
            key={`found-user-${followerUser.id}`}
            user={followerUser}
            pending
          >
            <div className="md:w-36">
              {' '}
              <button
                className="btn btn-ghost"
                onClick={async () => {
                  const response = await fetch(
                    `/api/followers/follower/${followerUser.id}`,
                    {
                      method: 'PUT',
                    },
                  );

                  const responseBody: FollowResponseBodyCud =
                    await response.json();

                  if ('error' in responseBody) {
                    toast.error('Error: Accepting follower request failed.');
                  } else if ('follower' in responseBody) {
                    toast.success('Success: Follower request accepted.');
                  }

                  router.refresh();
                }}
              >
                accept
              </button>
            </div>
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
                    toast.error('Error: Rejecting follower failed.');
                  } else if ('follower' in responseBody) {
                    toast.success('Success: Follower rejected.');
                  }

                  router.refresh();
                }}
              >
                reject
              </button>
            </div>
          </UserRow>
        ))}
      </ul>
    </div>
  );
}
