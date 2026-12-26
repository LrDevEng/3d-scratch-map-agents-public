import type { Journey } from '../migrations/00002-createTableJourneys';

export type Country = { name: string; continent: string };
export type Countries = Map<string, Country>;

type StatsJourney = Pick<Journey, 'countryAdm0A3' | 'dateStart' | 'dateEnd'>;

export type ContinentStats = {
  name: string;
  total: number;
  visited: string[];
};

const millisecondsPerDay = 24 * 60 * 60 * 1000;

// Number of days covered by at least one journey, so days that belong to two
// journeys count once. Start and end day both count.
export function countTravelDays(
  journeys: Pick<Journey, 'dateStart' | 'dateEnd'>[],
) {
  const ranges = journeys
    .map(({ dateStart, dateEnd }) => {
      const days = [dateStart, dateEnd].map((date) =>
        Math.floor(date.getTime() / millisecondsPerDay),
      );
      // The end can be before the start, the journey form does not prevent it
      return { start: Math.min(...days), end: Math.max(...days) };
    })
    .sort((a, b) => a.start - b.start);

  let total = 0;
  let countedUntil = -Infinity;
  for (const { start, end } of ranges) {
    if (end > countedUntil) {
      total += end - Math.max(start - 1, countedUntil);
      countedUntil = end;
    }
  }
  return total;
}

export function getCountryStats(countryCodes: string[], countries: Countries) {
  const visitedCodes = new Set(
    countryCodes.filter((code) => countries.has(code)),
  );

  const continents = new Map<string, ContinentStats>();
  for (const [code, { name, continent }] of countries) {
    const stats = continents.get(continent) ?? {
      name: continent,
      total: 0,
      visited: [],
    };
    stats.total += 1;
    if (visitedCodes.has(code)) stats.visited.push(name);
    continents.set(continent, stats);
  }

  return {
    countriesVisited: visitedCodes.size,
    countriesTotal: countries.size,
    // Always in the same order, so a continent keeps its place
    continents: [...continents.values()]
      .map((continent) => ({
        ...continent,
        visited: continent.visited.sort((a, b) => a.localeCompare(b)),
      }))
      .sort((a, b) => a.name.localeCompare(b.name)),
  };
}

export function getTravelStats(journeys: StatsJourney[], countries: Countries) {
  return {
    ...getCountryStats(
      journeys.map(({ countryAdm0A3 }) => countryAdm0A3),
      countries,
    ),
    travelDays: countTravelDays(journeys),
  };
}
