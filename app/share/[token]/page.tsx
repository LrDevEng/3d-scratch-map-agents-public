import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  getSharedGlobeCountriesInsecure,
  getSharedGlobeUserInsecure,
} from '../../../database/globeShares';
import { getAuthenticatedUser } from '../../../util/auth';
import { getCountries, getCountryInfos } from '../../../util/localdata';
import { parseGenitive } from '../../../util/parsers';
import { getCountryStats } from '../../../util/travelStats';
import Footer from '../../components/Footer';
import Meter from '../../components/Meter';
import SharedGlobe from './SharedGlobe';

type Props = {
  params: Promise<{ token: string }>;
};

async function getSharedGlobe(token: string) {
  const user = await getSharedGlobeUserInsecure(token);
  if (!user) notFound();
  const countryCodes = await getSharedGlobeCountriesInsecure(token);
  return {
    title: `${parseGenitive(user.givenName)} Globe`,
    countryCodes,
    stats: getCountryStats(countryCodes, await getCountryInfos()),
  };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { title, stats } = await getSharedGlobe((await params).token);
  const description = `${stats.countriesVisited} of ${stats.countriesTotal} countries visited so far.`;

  return {
    title,
    description,
    // Shown in the preview when the link is sent to somebody
    openGraph: { title, description, images: ['/images/terra.jpg'] },
    // Only for people who received the link
    robots: { index: false, follow: false },
  };
}

export default async function SharedGlobePage({ params }: Props) {
  const { title, countryCodes, stats } = await getSharedGlobe(
    (await params).token,
  );
  const currentUser = await getAuthenticatedUser();

  return (
    <div className="flex h-full w-full flex-col lg:flex-row">
      <div className="h-[55dvh] min-h-[220px] w-full shrink-0 bg-[#0f0f0f] lg:h-[calc(100dvh-var(--nav-height))] lg:min-h-[300px] lg:w-8/12 xl:w-9/12">
        <SharedGlobe
          countryData={await getCountries()}
          visitedCountries={new Set(countryCodes)}
        />
      </div>
      <div className="flex w-full flex-grow flex-col border-[#424242] bg-[url('/images/bg-image.webp')] bg-contain lg:h-[calc(100dvh-var(--nav-height))] lg:min-h-[300px] lg:w-4/12 lg:flex-grow-0 lg:overflow-y-auto lg:border-l-2 xl:w-3/12">
        <div className="flex-grow px-4 py-8 sm:px-8 lg:px-4 xl:px-8">
          <h1 className="break-words" data-test-id="shared-globe-title">
            {title}
          </h1>
          <div className="mt-6 flex flex-wrap items-baseline gap-x-3">
            <div
              className="text-6xl font-bold"
              data-test-id="shared-globe-countries-visited"
            >
              {stats.countriesVisited}
            </div>
            <div className="text-lg">
              of {stats.countriesTotal} countries visited
            </div>
          </div>
          <div className="mt-4">
            <Meter
              value={stats.countriesVisited}
              max={stats.countriesTotal}
              label="Countries visited"
            />
          </div>
          <dl className="mt-8">
            {stats.continents
              .filter(({ visited }) => visited.length > 0)
              .map(({ name, visited }) => (
                <div key={`continent-${name}`} className="mt-4">
                  <dt className="text-sm opacity-70">{name}</dt>
                  <dd>{visited.join(', ')}</dd>
                </div>
              ))}
          </dl>
          {currentUser ? (
            <Link
              className="btn btn-primary mt-12 w-full"
              href={`/my-globe/${currentUser.id}`}
            >
              Open my globe
            </Link>
          ) : (
            <Link className="btn btn-primary mt-12 w-full" href="/register">
              Create your own globe
            </Link>
          )}
        </div>
        <Footer />
      </div>
    </div>
  );
}
