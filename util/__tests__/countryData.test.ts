/**
 * @jest-environment node
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { expect, test } from '@jest/globals';
import type { FeatureCollection, Position } from 'geojson';
import { slimCountryData } from '../countryData';

const countryData = JSON.parse(
  readFileSync(
    path.join(process.cwd(), 'data/world_countries.geojson'),
    'utf-8',
  ),
) as FeatureCollection;

function rings(collection: FeatureCollection): Position[][] {
  return collection.features.flatMap(({ geometry }) =>
    geometry.type === 'Polygon'
      ? geometry.coordinates
      : geometry.type === 'MultiPolygon'
        ? geometry.coordinates.flat()
        : [],
  );
}

test('Unit: slimCountryData, Testsuit: real country data', () => {
  const slim = slimCountryData(countryData);

  // Same countries, in the same order, with only the properties the app uses
  expect(slim.features).toHaveLength(countryData.features.length);
  slim.features.forEach((feature, index) => {
    const original = countryData.features[index]!;
    expect(feature.properties).toEqual({
      NAME: original.properties?.NAME,
      ADM0_A3: original.properties?.ADM0_A3,
      ISO_A2: original.properties?.ISO_A2,
    });
    expect(feature.geometry.type).toBe(original.geometry.type);
  });

  // Same polygon structure; every ring stays a valid closed ring and no
  // point moves by more than half the rounding step
  const slimRings = rings(slim);
  const originalRings = rings(countryData);
  expect(slimRings).toHaveLength(originalRings.length);
  slimRings.forEach((ring, ringIndex) => {
    expect(ring.length).toBeGreaterThanOrEqual(4);
    expect(ring[0]).toEqual(ring.at(-1));
    for (const [longitude, latitude] of ring) {
      expect(Number.isFinite(longitude)).toBe(true);
      expect(Number.isFinite(latitude)).toBe(true);
    }
    if (ring.length === originalRings[ringIndex]!.length) {
      ring.forEach((position, index) => {
        const originalPosition = originalRings[ringIndex]![index]!;
        expect(Math.abs(position[0]! - originalPosition[0]!)).toBeLessThan(
          0.00005 + 1e-9,
        );
        expect(Math.abs(position[1]! - originalPosition[1]!)).toBeLessThan(
          0.00005 + 1e-9,
        );
      });
    }
  });

  // The data sent to the client is much smaller
  const originalBytes = JSON.stringify(countryData).length;
  const slimBytes = JSON.stringify(slim).length;
  expect(slimBytes).toBeLessThan(originalBytes / 2);
});

test('Unit: slimCountryData, Testsuit: rounding never breaks a ring', () => {
  const tinyRing: Position[] = [
    [10.00001, 20.00001],
    [10.00002, 20.00001],
    [10.00002, 20.00002],
    [10.00001, 20.00001],
  ];
  const slim = slimCountryData({
    type: 'FeatureCollection',
    features: [
      {
        type: 'Feature',
        properties: { NAME: 'Tiny', ADM0_A3: 'TNY', ISO_A2: 'TN', OTHER: 1 },
        geometry: { type: 'Polygon', coordinates: [tinyRing] },
      },
    ],
  });
  // All points round to the same position, so the original ring is kept
  expect(slim.features[0]!.geometry).toEqual({
    type: 'Polygon',
    coordinates: [tinyRing],
  });
  expect(slim.features[0]!.properties).toEqual({
    NAME: 'Tiny',
    ADM0_A3: 'TNY',
    ISO_A2: 'TN',
  });
});
