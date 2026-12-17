import type { FeatureCollection, Position } from 'geojson';
import type { BufferGeometry } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { ConicPolygonGeometry } from 'three-conic-polygon-geometry';
import { GeoJsonGeometry } from 'three-geojson-geometry';

export type CountryGeometry = {
  adm0A3: string;
  countryName: string;
  // All parts of a country (e.g. islands) merged into one geometry,
  // so every country is a single mesh and a single draw call
  polygon: BufferGeometry;
};

export type GlobeGeometry = {
  countries: CountryGeometry[];
  // Borders of all countries in one geometry (one draw call)
  borders: BufferGeometry | null;
};

export function buildGlobeGeometry(
  countryData: FeatureCollection,
  options: {
    polygonRadiusMin: number;
    polygonRadiusMax: number;
    borderLineRadius: number;
  },
): GlobeGeometry {
  const countries: CountryGeometry[] = [];
  const borderGeometries: BufferGeometry[] = [];

  for (const { geometry, properties } of countryData.features) {
    let parts: Position[][][];
    if (geometry.type === 'Polygon') {
      parts = [geometry.coordinates];
    } else if (geometry.type === 'MultiPolygon') {
      parts = geometry.coordinates;
    } else {
      continue;
    }

    const partGeometries: BufferGeometry[] = parts.map(
      (coordinates) =>
        new ConicPolygonGeometry(
          coordinates,
          options.polygonRadiusMin,
          options.polygonRadiusMax,
        ),
    );
    const polygon =
      partGeometries.length === 1
        ? partGeometries[0]
        : mergeGeometries(partGeometries);
    if (partGeometries.length > 1) {
      partGeometries.forEach((partGeometry) => partGeometry.dispose());
    }
    if (!polygon) {
      console.error('Could not merge country polygons: ', properties?.ADM0_A3);
      continue;
    }

    countries.push({
      adm0A3: properties?.ADM0_A3,
      countryName: properties?.NAME ?? '',
      polygon,
    });
    borderGeometries.push(
      new GeoJsonGeometry(geometry, options.borderLineRadius),
    );
  }

  const borders =
    borderGeometries.length > 0 ? mergeGeometries(borderGeometries) : null;
  borderGeometries.forEach((borderGeometry) => borderGeometry.dispose());

  return { countries, borders };
}

export function disposeGlobeGeometry({ countries, borders }: GlobeGeometry) {
  countries.forEach((country) => country.polygon.dispose());
  borders?.dispose();
}
