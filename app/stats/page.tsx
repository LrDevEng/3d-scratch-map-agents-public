import Link from 'next/link';
import { getJourneys } from '../../database/journeys';
import { getWishes } from '../../database/wishes';
import type { Journey } from '../../migrations/00002-createTableJourneys';
import { checkAuthentication } from '../../util/auth';
import { getCountryInfos } from '../../util/localdata';
import { getTravelStats } from '../../util/travelStats';
import Footer from '../components/Footer';

export const metadata = {
  title: 'Travel Stats',
  description: 'Your travels in numbers.',
};

type MeterProps = { value: number; max: number; label: string };

function Meter({ value, max, label }: MeterProps) {
  return (
    <div
      className="h-2 w-full overflow-hidden rounded-full bg-[#66b14e]/25"
      role="meter"
      aria-label={label}
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={max}
    >
      <div
        className="h-full rounded-full bg-[#66b14e]"
        style={{ width: `${(value / max) * 100}%` }}
      />
    </div>
  );
}

type TileProps = { label: string; value: number; note?: string };

function StatTile({ label, value, note }: TileProps) {
  return (
    <div className="rounded-xl bg-neutral p-3 sm:p-4">
      <dt className="text-sm opacity-70">{label}</dt>
      <dd className="text-3xl font-bold">{value.toLocaleString('en')}</dd>
      {!!note && <dd className="text-sm opacity-70">{note}</dd>}
    </div>
  );
}

// Journey dates have no time and are read as UTC
function formatDate(date: Date) {
  return date.toLocaleDateString('en', {
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  });
}

function groupByYear(journeys: Journey[]) {
  const years = new Map<number, Journey[]>();
  for (const journey of journeys) {
    const year = journey.dateStart.getUTCFullYear();
    years.set(year, [...(years.get(year) ?? []), journey]);
  }
  return [...years];
}

export default async function Stats() {
  const { user, sessionTokenCookie } = await checkAuthentication('/stats');
  // Newest first
  const journeys = await getJourneys(sessionTokenCookie.value);
  const countries = await getCountryInfos();
  const stats = getTravelStats(journeys, countries);
  const visitedCodes = new Set(
    journeys.map(({ countryAdm0A3 }) => countryAdm0A3),
  );
  const wishes = (await getWishes(sessionTokenCookie.value))
    .filter(({ countryAdm0A3 }) => !visitedCodes.has(countryAdm0A3))
    .map(({ countryAdm0A3 }) => ({
      countryAdm0A3,
      name: countries.get(countryAdm0A3)?.name ?? countryAdm0A3,
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
  const percentage = Math.round(
    (stats.countriesVisited / stats.countriesTotal) * 100,
  );
  const continentsVisited = stats.continents.filter(
    ({ visited }) => visited.length > 0,
  ).length;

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
        <div className="w-full max-w-3xl">
          <h1>Your travels in numbers</h1>

          <section className="mt-6 rounded-xl bg-neutral p-4 sm:p-6">
            <div className="flex flex-wrap items-baseline gap-x-3">
              <div
                className="text-6xl font-bold"
                data-test-id="stats-countries-visited"
              >
                {stats.countriesVisited}
              </div>
              <div className="text-lg">
                of {stats.countriesTotal} countries on the map, {percentage}%
              </div>
            </div>
            <div className="mt-4">
              <Meter
                value={stats.countriesVisited}
                max={stats.countriesTotal}
                label="Countries visited"
              />
            </div>
          </section>

          <dl className="mt-4 grid grid-cols-3 gap-2 sm:gap-4">
            <StatTile
              label="Continents"
              value={continentsVisited}
              note={`of ${stats.continents.length}`}
            />
            <StatTile label="Journeys" value={journeys.length} />
            <StatTile label="Days travelled" value={stats.travelDays} />
          </dl>

          {wishes.length > 0 && (
            <>
              <h2 className="mt-12">Wish list</h2>
              <ul className="mt-4 flex flex-wrap gap-2">
                {wishes.map(({ countryAdm0A3, name }) => (
                  <li key={`wish-${countryAdm0A3}`}>
                    <Link
                      className="btn btn-sm"
                      href={`/my-globe/${user.id}/${countryAdm0A3.toLowerCase()}`}
                    >
                      {name}
                    </Link>
                  </li>
                ))}
              </ul>
            </>
          )}

          {journeys.length === 0 ? (
            <div className="mt-12 text-center">
              <h3>No journeys yet</h3>
              <p className="mt-2">
                Pick a country on your globe and add your first journey.
              </p>
              <Link
                className="btn btn-primary mt-4"
                href={`/my-globe/${user.id}`}
              >
                Open my globe
              </Link>
            </div>
          ) : (
            <>
              <h2 className="mt-12">Continents</h2>
              <ul className="mt-4 flex flex-col gap-6">
                {stats.continents.map(({ name, total, visited }) => (
                  <li key={`continent-${name}`}>
                    <div className="mb-2 flex justify-between">
                      <span>{name}</span>
                      <span className="tabular-nums">
                        {visited.length} of {total}
                      </span>
                    </div>
                    <Meter
                      value={visited.length}
                      max={total}
                      label={`Countries visited in ${name}`}
                    />
                    {visited.length > 0 && (
                      <div className="mt-2 text-sm opacity-70">
                        {visited.join(', ')}
                      </div>
                    )}
                  </li>
                ))}
              </ul>

              <h2 className="mt-12">Timeline</h2>
              {groupByYear(journeys).map(([year, yearJourneys]) => (
                <section key={`year-${year}`} className="mt-4">
                  <h3>{year}</h3>
                  <ul className="ml-1 mt-2 border-l-2 border-[#66b14e] pl-4">
                    {yearJourneys.map((journey) => (
                      <li key={`journey-${journey.id}`} className="py-2">
                        <Link
                          className="break-words hover:underline"
                          href={`/my-globe/${user.id}/${journey.countryAdm0A3.toLowerCase()}/${journey.id}`}
                        >
                          {journey.title}
                        </Link>
                        <div className="text-sm opacity-70">
                          {countries.get(journey.countryAdm0A3)?.name}
                          {' · '}
                          {formatDate(journey.dateStart)} –{' '}
                          {formatDate(journey.dateEnd)}
                        </div>
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </>
          )}
        </div>
      </div>
      <Footer />
    </div>
  );
}
