import { readFileSync } from 'node:fs';
import path from 'node:path';
import { expect, test } from '@playwright/test';
import type { FeatureCollection } from 'geojson';

// Node-only test (no browser) for util/globeGeometry.ts. It lives here rather
// than in Jest because three/examples is ESM-only, which Jest (via next/jest)
// does not transform, while the Playwright runner loads it natively.

const options = {
  polygonRadiusMin: 2,
  polygonRadiusMax: 2.02,
  borderLineRadius: 2.025,
};

const countryData = JSON.parse(
  readFileSync(
    path.join(process.cwd(), 'data/world_countries.geojson'),
    'utf-8',
  ),
) as FeatureCollection;

async function loadModules() {
  // The geometry libraries reference `window` when they are imported
  (globalThis as { window?: unknown }).window ??= globalThis;
  return {
    globeGeometry: await import('../util/globeGeometry'),
    conicPolygon: await import('three-conic-polygon-geometry'),
    geoJson: await import('three-geojson-geometry'),
  };
}

test('globe geometry: one mesh per country, one geometry for all borders, no vertices lost', async () => {
  const { globeGeometry, conicPolygon, geoJson } = await loadModules();

  // Baseline: every polygon part and every border as a separate geometry,
  // as the globe rendered them before
  let partCount = 0;
  let partVertices = 0;
  let borderVertices = 0;
  const polygonFeatures = countryData.features.filter(
    ({ geometry }) =>
      geometry.type === 'Polygon' || geometry.type === 'MultiPolygon',
  );
  for (const { geometry } of polygonFeatures) {
    if (geometry.type !== 'Polygon' && geometry.type !== 'MultiPolygon') {
      continue;
    }
    const parts =
      geometry.type === 'Polygon'
        ? [geometry.coordinates]
        : geometry.coordinates;
    for (const coordinates of parts) {
      const part = new conicPolygon.ConicPolygonGeometry(
        coordinates,
        options.polygonRadiusMin,
        options.polygonRadiusMax,
      );
      partCount++;
      partVertices += part.attributes.position!.count;
      part.dispose();
    }
    const border = new geoJson.GeoJsonGeometry(
      geometry,
      options.borderLineRadius,
    );
    borderVertices += border.attributes.position!.count;
    border.dispose();
  }

  const globe = globeGeometry.buildGlobeGeometry(countryData, options);

  // One geometry per country instead of one per polygon part
  expect(globe.countries).toHaveLength(polygonFeatures.length);
  expect(partCount).toBeGreaterThan(globe.countries.length);

  // Every country keeps its id and name
  for (const [index, country] of globe.countries.entries()) {
    expect(country.adm0A3).toBe(polygonFeatures[index]!.properties?.ADM0_A3);
    expect(country.countryName).toBe(polygonFeatures[index]!.properties?.NAME);
  }

  // Merging loses no polygon vertices
  const mergedPolygonVertices = globe.countries.reduce(
    (sum, country) => sum + country.polygon.attributes.position!.count,
    0,
  );
  expect(mergedPolygonVertices).toBe(partVertices);

  // All borders in one geometry, no vertices lost
  expect(globe.borders).not.toBeNull();
  expect(globe.borders!.attributes.position!.count).toBe(borderVertices);

  // Countries keep the attributes the materials need
  for (const country of globe.countries) {
    expect(Object.keys(country.polygon.attributes).sort()).toEqual([
      'normal',
      'position',
      'uv',
    ]);
  }

  globeGeometry.disposeGlobeGeometry(globe);
});
