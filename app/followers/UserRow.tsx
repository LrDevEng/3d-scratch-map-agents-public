import Image from 'next/image';
import Link from 'next/link';

type Props = {
  user: {
    id: number;
    givenName: string;
    email: string;
    imageUrl: string | null;
  };
  linkToGlobe?: boolean;
  pending?: boolean;
  children: React.ReactNode;
};

// One user in the lists on the followers page. The actions (children) are
// below the name on phones and in columns next to it on larger screens.
export default function UserRow({
  user,
  linkToGlobe = false,
  pending = false,
  children,
}: Props) {
  const picture = (
    <Image
      className="rounded-full object-contain"
      src={user.imageUrl ? user.imageUrl : '/icons/userIcon.svg'}
      alt="profile picture"
      height={50}
      width={50}
    />
  );

  return (
    <li className="flex flex-wrap items-center py-2 md:flex-nowrap">
      {linkToGlobe ? (
        <Link
          className="duration-250 h-[50px] w-[50px] shrink-0 rounded-full border-2 border-white transition-all hover:shadow-[0_0_20px_3px_rgba(255,255,255,0.5)]"
          href={`/my-globe/${user.id}`}
        >
          {picture}
        </Link>
      ) : (
        <div className="h-[50px] w-[50px] shrink-0 rounded-full border-2 border-white">
          {picture}
        </div>
      )}
      <div className="ml-4 min-w-0 flex-1 lg:ml-6 lg:flex lg:flex-none lg:gap-4">
        <div className="truncate lg:w-24">{user.givenName}</div>
        <div className="truncate max-lg:text-sm max-lg:opacity-70 lg:w-48">
          {user.email}
        </div>
      </div>
      <div className="flex w-full items-center pl-[50px] md:w-96 md:pl-4">
        {children}
        {pending && <div className="ml-auto text-[#66b14e]">pending</div>}
      </div>
    </li>
  );
}
