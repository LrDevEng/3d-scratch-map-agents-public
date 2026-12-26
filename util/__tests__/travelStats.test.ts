import { expect, test } from '@jest/globals';
import {
  type Countries,
  countTravelDays,
  getTravelStats,
} from '../travelStats';

function journey(countryAdm0A3: string, start: string, end: string) {
  return { countryAdm0A3, dateStart: new Date(start), dateEnd: new Date(end) };
}

const countries: Countries = new Map([
  ['FRA', { name: 'France', continent: 'Europe' }],
  ['AUT', { name: 'Austria', continent: 'Europe' }],
  ['CAN', { name: 'Canada', continent: 'North America' }],
]);

test('countTravelDays counts every day once', () => {
  expect(countTravelDays([])).toBe(0);
  expect(countTravelDays([journey('FRA', '2024-05-01', '2024-05-01')])).toBe(1);
  expect(countTravelDays([journey('FRA', '2024-05-01', '2024-05-10')])).toBe(
    10,
  );
  // Overlapping, contained, adjacent and separate journeys, in any order
  expect(
    countTravelDays([
      journey('FRA', '2024-06-01', '2024-06-02'),
      journey('FRA', '2024-05-05', '2024-05-12'),
      journey('AUT', '2024-05-01', '2024-05-10'),
      journey('AUT', '2024-05-02', '2024-05-03'),
      journey('AUT', '2024-05-13', '2024-05-14'),
    ]),
  ).toBe(16);
  // End before start
  expect(countTravelDays([journey('FRA', '2024-05-10', '2024-05-01')])).toBe(
    10,
  );
});

test('getTravelStats counts countries once and ignores unknown ones', () => {
  const stats = getTravelStats(
    [
      journey('FRA', '2024-05-01', '2024-05-02'),
      journey('FRA', '2023-05-01', '2023-05-02'),
      journey('AUT', '2022-05-01', '2022-05-02'),
      journey('XXX', '2021-05-01', '2021-05-02'),
    ],
    countries,
  );
  expect(stats.countriesVisited).toBe(2);
  expect(stats.countriesTotal).toBe(3);
  expect(stats.travelDays).toBe(8);
  expect(stats.continents).toEqual([
    { name: 'Europe', total: 2, visited: ['Austria', 'France'] },
    { name: 'North America', total: 1, visited: [] },
  ]);
});
