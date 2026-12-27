import { expect, test } from '@jest/globals';
import { getGlobePosition, getPhotoPins } from '../photoPins';

test('getPhotoPins creates one pin per location', () => {
  const createPhoto = (id: number, longitude: number, latitude: number) => ({
    id,
    imageUrl: `/${id}.jpg`,
    longitude,
    latitude,
    journeyId: 1,
    journeyTitle: 'Journey',
    countryAdm0A3: 'FRA',
  });
  const pins = getPhotoPins([
    createPhoto(3, 7.27, 43.7),
    createPhoto(2, 5.37, 43.3),
    createPhoto(1, 7.27, 43.7),
  ]);

  expect(pins.map(({ photos }) => photos.map(({ id }) => id))).toEqual([
    [3, 1],
    [2],
  ]);
  expect(pins[0]).toMatchObject({ longitude: 7.27, latitude: 43.7 });
});

test('getGlobePosition matches the orientation of the globe', () => {
  const expectPosition = (position: number[], expected: number[]) =>
    position.forEach((value, i) => expect(value).toBeCloseTo(expected[i]!));

  expectPosition(getGlobePosition(0, 0, 2), [0, 0, 2]);
  expectPosition(getGlobePosition(90, 0, 2), [2, 0, 0]);
  expectPosition(getGlobePosition(-90, 0, 2), [-2, 0, 0]);
  expectPosition(getGlobePosition(45, 90, 2), [0, 2, 0]);
});
