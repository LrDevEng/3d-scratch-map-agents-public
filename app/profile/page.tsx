import { getGlobeShare } from '../../database/globeShares';
import { checkAuthentication } from '../../util/auth';
import Footer from '../components/Footer';
import ChangePassword from './ChangePassword';
import DeleteAccount from './DeleteAccount';
import Logout from './Logout';
import ProfilePicture from './ProfilePicture';
import ShareGlobe from './ShareGlobe';
import UserInfo from './UserInfo';

export const metadata = {
  title: 'Profile',
  description:
    'Your personal profile page to edit settings and update account related information.',
};

export default async function Profile() {
  const { user, sessionTokenCookie } = await checkAuthentication(`/profile`);
  const globeShare = await getGlobeShare(sessionTokenCookie.value);
  const profileImgSrc = user.imageUrl ? user.imageUrl : '/icons/userIcon.svg';

  return (
    <div className="flex flex-col h-full">
      <div
        className="relative px-4 pt-12 sm:px-8 lg:pt-24 flex flex-col items-center flex-grow"
        style={{
          backgroundImage: "url('/images/bg-image.webp')",
          backgroundSize: '700px 700px',
          backgroundRepeat: 'repeat',
        }}
      >
        <ProfilePicture profileImgSrc={profileImgSrc} />
        <div className="max-w-full">
          <UserInfo user={user} />
          <div className="mt-8">
            <ShareGlobe shareToken={globeShare?.token} />
            <Logout />
            <ChangePassword />
            <DeleteAccount />
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
}
