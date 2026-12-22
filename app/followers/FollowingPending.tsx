'use client';

import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import type { FollowingUser } from '../../migrations/00000-createTableUsers';
import type { FollowResponseBodyCud } from '../api/followers/following/[followingId]/route';
import UserRow from './UserRow';

type Props = {
  followingUsers: FollowingUser[];
};

export default function FollowingPending({ followingUsers }: Props) {
  const router = useRouter();

  return (
    <div className="flex w-full flex-col">
      <ul>
        {followingUsers.map((followingUser) => (
          <UserRow
            key={`found-user-${followingUser.id}`}
            user={followingUser}
            pending
          >
            <button
              className="btn btn-ghost"
              onClick={async () => {
                const response = await fetch(
                  `/api/followers/following/${followingUser.id}`,
                  {
                    method: 'DELETE',
                  },
                );

                const responseBody: FollowResponseBodyCud =
                  await response.json();

                if ('error' in responseBody) {
                  toast.error('Error: Revoking request failed.');
                } else if ('follower' in responseBody) {
                  toast.success('Success: Revoked follower request.');
                }

                router.refresh();
              }}
            >
              revoke request
            </button>
          </UserRow>
        ))}
      </ul>
    </div>
  );
}
