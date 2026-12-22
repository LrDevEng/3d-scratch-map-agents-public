'use client';

import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import type { FollowingUser } from '../../migrations/00000-createTableUsers';
import type { FollowResponseBodyCud } from '../api/followers/following/[followingId]/route';
import HorizontalDivider from '../components/HorizontalDivider';
import UserRow from './UserRow';

type Props = {
  followingUsers: FollowingUser[];
};

export default function FollowingAccepted({ followingUsers }: Props) {
  const router = useRouter();

  return (
    <div className="flex w-full flex-col">
      <div className="flex w-full items-center">
        <HorizontalDivider />
        <h3 className="mx-4 text-nowrap">You are following</h3>
        <HorizontalDivider />
      </div>
      <ul>
        {followingUsers.map((followingUser) => (
          <UserRow
            key={`found-user-${followingUser.id}`}
            user={followingUser}
            linkToGlobe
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
                  toast.error('Error: Stop following failed.');
                } else if ('follower' in responseBody) {
                  toast.success('Success: Stoped following user.');
                }

                router.refresh();
              }}
            >
              stop following
            </button>
          </UserRow>
        ))}
      </ul>
    </div>
  );
}
