import Image from 'next/image';
import Link from 'next/link';
import { getActivities } from '../../database/activities';
import { describeActivity, formatTimeAgo } from '../../util/activityFeed';
import { checkAuthentication } from '../../util/auth';
import { getCountryInfos } from '../../util/localdata';
import Footer from '../components/Footer';

export const metadata = {
  title: 'Feed',
  description: 'News from the people you follow.',
};

export default async function Feed() {
  const { sessionTokenCookie } = await checkAuthentication('/feed');
  const activities = await getActivities(sessionTokenCookie.value);
  const countries = await getCountryInfos();
  const now = new Date();

  return (
    <div className="flex h-full flex-col">
      <div
        className="flex flex-grow flex-col items-center px-4 py-12 sm:px-8"
        style={{
          backgroundImage: "url('/images/bg-image.webp')",
          backgroundSize: '700px 700px',
          backgroundRepeat: 'repeat',
        }}
      >
        <div className="w-full max-w-2xl">
          <h1>What is new</h1>

          {activities.length === 0 ? (
            <div className="mt-12 text-center">
              <h3>Nothing new yet</h3>
              <p className="mt-2">
                New journeys and diaries of people you follow show up here, and
                comments and likes on your own journeys.
              </p>
              <Link className="btn btn-primary mt-4" href="/followers">
                Find friends
              </Link>
            </div>
          ) : (
            <ul className="mt-6 flex flex-col gap-4" data-test-id="feed">
              {activities.map((activity) => (
                <li
                  key={`activity-${activity.type}-${activity.userId}-${activity.journeyId}-${activity.createdAt?.getTime()}`}
                  className="flex gap-4 rounded-xl bg-neutral p-4"
                >
                  <Image
                    className="h-12 w-12 shrink-0 rounded-full border border-white object-cover"
                    src={activity.imageUrl || '/icons/userIcon.svg'}
                    alt=""
                    height={48}
                    width={48}
                  />
                  <div className="min-w-0 break-words">
                    <div>
                      <span className="font-bold">{activity.givenName}</span>{' '}
                      {describeActivity(
                        activity,
                        countries.get(activity.countryAdm0A3)?.name ??
                          activity.countryAdm0A3,
                      )}{' '}
                      <Link
                        className="font-bold underline"
                        href={`/my-globe/${activity.journeyUserId}/${activity.countryAdm0A3.toLowerCase()}/${activity.journeyId}`}
                      >
                        {activity.journeyTitle}
                      </Link>
                    </div>
                    {activity.type === 'comment' && (
                      <blockquote className="mt-2 border-l-2 border-[#66b14e] pl-3">
                        {activity.detail}
                      </blockquote>
                    )}
                    {activity.createdAt && (
                      <time
                        className="mt-1 block text-sm opacity-70"
                        dateTime={activity.createdAt.toISOString()}
                      >
                        {formatTimeAgo(activity.createdAt, now)}
                      </time>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
      <Footer />
    </div>
  );
}
