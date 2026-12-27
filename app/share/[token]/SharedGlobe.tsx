'use client';

import type { FeatureCollection } from 'geojson';
import dynamic from 'next/dynamic';
import type { FunctionComponent } from 'react';
import type { Props as SpaceProps } from '../../components/Space';

const Space = dynamic(() => import('../../components/Space'), {
  ssr: false,
}) as FunctionComponent<SpaceProps>;

type Props = {
  countryData: FeatureCollection;
  visitedCountries: Set<string>;
};

export default function SharedGlobe({ countryData, visitedCountries }: Props) {
  return (
    <Space
      earthProps={{
        countryData: countryData,
        visitedCountries: visitedCountries,
        orbitControlsEnableZoom: true,
        orbitControlsEnableRotate: true,
        showCountryText: true,
      }}
      showHeroText={false}
    />
  );
}
