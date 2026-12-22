'use client';

import type { GeoJsonProperties } from 'geojson';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import type { Journey } from '../../../../migrations/00002-createTableJourneys';
import CloseButton from '../../../components/CloseButton';
import CountryInfo from './CountryInfo';
import Journeys from './Journeys';

type Props = {
  selectedCountry: GeoJsonProperties | undefined;
  journeys: Journey[];
  userId: string;
  personalGlobe: boolean;
};

export default function CountryOverview({
  selectedCountry,
  journeys,
  userId,
  personalGlobe,
}: Props) {
  const router = useRouter();
  const selectedCountryName = selectedCountry?.NAME as string;
  const selectedCountryIsoA2 = selectedCountry?.ISO_A2 as string;
  const selectedCountryAdm0A3 = selectedCountry?.ADM0_A3 as string;

  // Flag apis
  // https://flagcdn.com/fr.svg
  // https://flagsapi.com/${selectedCountry.isoA2}/flat/64.png

  return (
    <div className="relative mx-4 h-fit w-full min-w-0 sm:mx-8">
      <div className="sticky top-0 z-40 w-fit pb-2 pt-4 lg:static lg:pl-2 lg:pt-6">
        <CloseButton
          className="btn btn-circle border-none bg-black/60 hover:bg-black/60 lg:bg-transparent lg:hover:bg-transparent"
          aria-label="Back to globe"
          onClick={() => router.push(`/my-globe/${userId}`)}
          data-test-id="close-country-view-button"
        />
      </div>
      <div className="mt-2 w-full lg:mt-24">
        <div className="flex items-center">
          <div className="h-[64px] w-[64px] shrink-0">
            {selectedCountryIsoA2.length === 2 && (
              <Image
                className="m-auto"
                src={`https://flagsapi.com/${selectedCountryIsoA2}/flat/64.png`}
                width={64}
                height={64}
                alt="flag"
              />
            )}
          </div>
          <h1
            className="ml-4 min-w-0 break-words sm:ml-8"
            data-test-id="country-overview-name"
          >
            {selectedCountryName}
          </h1>
        </div>
        <CountryInfo countryIsoA2={selectedCountryIsoA2} />
        <Journeys
          journeys={journeys}
          selectedCountryAdm0A3={selectedCountryAdm0A3}
          selectedCountryName={selectedCountryName}
          userId={userId}
          personalGlobe={personalGlobe}
        />
      </div>
    </div>
  );
}
