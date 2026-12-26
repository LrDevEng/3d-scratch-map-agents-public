import { promises as fs } from 'node:fs';
import path from 'node:path';
import type { FeatureCollection } from 'geojson';
import { slimCountryData } from './countryData';
import type { Countries } from './travelStats';

type CountryData = { features: FeatureCollection; countries: Countries };

let cache: CountryData | undefined = undefined;

async function loadCountryData(): Promise<CountryData> {
  if (cache) return cache;

  const filePath = path.join(process.cwd(), 'data/world_countries.geojson');
  const countriesGeoJson = await fs.readFile(filePath, 'utf-8');
  const countryData = JSON.parse(countriesGeoJson) as FeatureCollection;
  cache = {
    // Only send the properties and precision the app needs to the client
    features: slimCountryData(countryData),
    countries: new Map(
      countryData.features.map(({ properties }) => {
        const continent = String(properties?.CONTINENT);
        return [
          String(properties?.ADM0_A3),
          {
            name: String(properties?.NAME),
            // French Southern and Antarctic Lands
            continent: continent.startsWith('Seven seas')
              ? 'Antarctica'
              : continent,
          },
        ];
      }),
    ),
  };
  return cache;
}

export async function getCountries(): Promise<FeatureCollection> {
  return (await loadCountryData()).features;
}

// Name and continent of all countries by their ADM0_A3 code
export async function getCountryInfos(): Promise<Countries> {
  return (await loadCountryData()).countries;
}
