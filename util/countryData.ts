import type { Feature, FeatureCollection, Geometry, Position } from 'geojson';

// The only country properties the app reads (globe, dropdown, country page)
export const countryPropertyKeys = ['NAME', 'ADM0_A3', 'ISO_A2'] as const;

// 4 decimal places is about 11 m, far below what the globe can show
export const countryCoordinateDecimals = 4;

function roundPosition(position: Position, factor: number): Position {
  return position.map((value) => Math.round(value * factor) / factor);
}

// Rounds a ring and drops points that became identical to their neighbour.
// Keeps the original ring if rounding would leave fewer than 4 points.
function roundRing(ring: Position[], factor: number): Position[] {
  const rounded: Position[] = [];
  for (const position of ring) {
    const next = roundPosition(position, factor);
    const previous = rounded.at(-1);
    if (!previous || previous[0] !== next[0] || previous[1] !== next[1]) {
      rounded.push(next);
    }
  }
  return rounded.length >= 4 ? rounded : ring;
}

function slimGeometry(geometry: Geometry, factor: number): Geometry {
  if (geometry.type === 'Polygon') {
    return {
      type: 'Polygon',
      coordinates: geometry.coordinates.map((ring) => roundRing(ring, factor)),
    };
  }
  if (geometry.type === 'MultiPolygon') {
    return {
      type: 'MultiPolygon',
      coordinates: geometry.coordinates.map((polygon) =>
        polygon.map((ring) => roundRing(ring, factor)),
      ),
    };
  }
  return geometry;
}

// Reduces the country GeoJSON to what the app uses before it is sent to the
// client: 3 instead of 71 properties per country and rounded coordinates.
export function slimCountryData(
  countryData: FeatureCollection,
  decimals: number = countryCoordinateDecimals,
): FeatureCollection {
  const factor = 10 ** decimals;
  return {
    type: 'FeatureCollection',
    features: countryData.features.map((feature): Feature => ({
      type: 'Feature',
      geometry: slimGeometry(feature.geometry, factor),
      properties: Object.fromEntries(
        countryPropertyKeys.map((key) => [key, feature.properties?.[key]]),
      ),
    })),
  };
}
