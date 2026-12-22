import { cookies } from 'next/headers';
import Image from 'next/image';
import { redirect } from 'next/navigation';
import { getUser } from '../../database/users';
import Footer from '../components/Footer';
import CreateAccount from './CreateAccount';

export default async function Home() {
  // 1. Check if the sessionToken cookie exists
  const sessionTokenCookie = (await cookies()).get('sessionToken');

  // 2. Query the current user with the sessionToken
  const user = sessionTokenCookie && (await getUser(sessionTokenCookie.value));

  // 3. Redirect user if already authenticate
  if (user) {
    redirect(`/my-globe/${user.id}`);
  }

  return (
    <div className="flex flex-grow flex-col border-[#424242] lg:h-[calc(100dvh-var(--nav-height))] lg:min-h-[300px] lg:overflow-y-auto lg:overflow-x-hidden lg:border-l-2 bg-[url('/images/bg-image.webp')] bg-contain">
      <div className="flex flex-grow flex-col items-center justify-evenly px-4 sm:px-8 lg:px-4 xl:px-8">
        <div className="flex flex-col items-center text-center my-8 lg:my-24">
          <h3 className="text-3xl">Welcome to</h3>
          <div className="my-4 lg:my-8 flex flex-col items-center">
            <Image
              className="mb-2 h-auto w-24 lg:ml-6 lg:w-[140px]"
              src="/images/logo-terra-scratch-4.png"
              alt="logo"
              width={140}
              height={140}
            />
            <h1
              data-test-id="landing-page-title"
              className="text-4xl sm:text-5xl lg:text-4xl xl:text-5xl"
            >
              Terra Scratch
            </h1>
          </div>
          <h4 className="text-xl">your digital 3D scratch map</h4>
        </div>
        <CreateAccount />

        <div className="mt-12 lg:mt-24 px-4 xl:px-12 w-full max-w-lg flex flex-col items-center">
          <h2 className=" self-start">Create Memories.</h2>
          <h2>Write Journeys.</h2>
          <h2 className=" self-end">Capture Moments.</h2>
          <Image
            className="mb-2 xl:ml-6 rounded-xl mt-8"
            src="/images/journey.png"
            alt="example journey"
            width={400}
            height={400}
          />
        </div>

        <div className="mt-12 lg:mt-24 px-4 xl:px-12 w-full max-w-lg flex flex-col items-center">
          <h2 className=" self-start">Chase Dreams.</h2>
          <h2>Find Yourself.</h2>
          <h2 className=" self-end">Discover Freedom.</h2>
          <Image
            className="mb-2 xl:ml-6 rounded-xl mt-8"
            src="/images/terra.jpg"
            alt="example map"
            width={400}
            height={400}
          />
        </div>

        <div className="mt-12 lg:mt-24 px-4 xl:px-12 w-full max-w-lg flex flex-col items-center mb-8">
          <h2 className=" self-start">Share Your Adventures.</h2>
          <h2>Tell Your Story.</h2>
          <h2 className=" self-end">Follow Your Friends.</h2>
          <Image
            className="mb-2 xl:ml-6 rounded-xl mt-8"
            src="/images/conversation.png"
            alt="example followers"
            width={400}
            height={400}
          />
        </div>
      </div>
      <Footer />
    </div>
  );
}
