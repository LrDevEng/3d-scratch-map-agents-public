'use client';

import type { FeatureCollection } from 'geojson';
import dynamic from 'next/dynamic';
import Image from 'next/image';
import { useParams, useRouter } from 'next/navigation';
import { type FunctionComponent, useState } from 'react';
import type { FollowingUser } from '../../../migrations/00000-createTableUsers';
import { globeColors } from '../../../util/globeColors';
import { parseGenitive } from '../../../util/parsers';
import type { PhotoPin } from '../../../util/photoPins';
import { compactLayoutQuery, useMediaQuery } from '../../../util/useMediaQuery';
import type { TappedCountry } from '../../components/EarthOptimized';
import { type Props as SpaceProps } from '../../components/Space';
import {
  useAutoRotateGlobe,
  useAutoRotateStars,
  useCameraZoom,
} from '../../stores/useControls';
import PhotoPinCard from './PhotoPinCard';

const Space = dynamic(() => import('../../components/Space'), {
  ssr: false,
}) as FunctionComponent<SpaceProps>;

type Props = {
  countryData: FeatureCollection;
  visitedCountries: Set<string>;
  wishedCountries: Set<string>;
  photoPins: PhotoPin[];
  personalGlobe: boolean;
  followingUser: FollowingUser | undefined;
};

export default function UserGlobe({
  countryData,
  visitedCountries,
  wishedCountries,
  photoPins,
  personalGlobe,
  followingUser,
}: Props) {
  // Router
  const router = useRouter();

  // Url state
  const params = useParams();
  const paramsCountry = params?.country || '';
  const selectedCountryAdm0A3 = Array.isArray(paramsCountry)
    ? paramsCountry[0]?.toUpperCase()
    : paramsCountry.toUpperCase();
  const selectedCountry = countryData.features.find(
    ({ properties }) => properties?.ADM0_A3 === selectedCountryAdm0A3,
  ) || { properties: { NAME: '- select country -' } };
  const paramsUserId = params?.userId;
  const userId = Array.isArray(paramsUserId) ? paramsUserId[0] : paramsUserId;

  const updateUrl = (newCountryAdm0A3: string) => {
    if (newCountryAdm0A3.length === 3) {
      router.push(`/my-globe/${userId}/${newCountryAdm0A3.toLowerCase()}`);
    } else {
      router.push(`/my-globe/${userId}`);
    }
  };

  // State
  const [isLoading, setIsLoading] = useState(true);
  const [showControls, setShowControls] = useState(false);
  const [tappedCountry, setTappedCountry] = useState<TappedCountry>();
  const [selectedPhotoPinKey, setSelectedPhotoPinKey] = useState<string>();
  const globeRotation = useAutoRotateGlobe((state) => state.rotate);
  const updateGlobeRotation = useAutoRotateGlobe((state) => state.update);
  const starRotation = useAutoRotateStars((state) => state.rotate);
  const updateStarRotation = useAutoRotateStars((state) => state.update);
  const zoomSlider = useCameraZoom((state) => state.zoomSlider);
  const updateSliderAndInject = useCameraZoom(
    (state) => state.updateSliderAndInject,
  );

  // Derived state
  const selected = selectedCountryAdm0A3?.length === 3;
  const dropDownWidth = selected ? 'w-full' : 'w-full lg:w-[30vw]';
  const selectedPhotoPin = photoPins.find(
    ({ key }) => key === selectedPhotoPinKey,
  );
  const isCompact = useMediaQuery(compactLayoutQuery);

  return (
    <div className="flex h-full w-full">
      <div className="h-[calc(100dvh-var(--nav-height))] lg:min-h-[300px] w-full bg-[#0f0f0f]">
        <div className="relative h-full">
          <Space
            earthProps={{
              countryData: countryData,
              visitedCountries: visitedCountries,
              wishedCountries: wishedCountries,
              rotateSelf: globeRotation,
              orbitControlsEnableZoom: true,
              orbitControlsEnableRotate: true,
              showCountryText: true,
              enableCountryInteraction: true,
              tappedCountryAdm0A3: tappedCountry?.adm0A3,
              onCountryTap: setTappedCountry,
              photoPins: photoPins,
              selectedPhotoPinKey: selectedPhotoPin?.key,
              onPhotoPinSelect: (key) => {
                setSelectedPhotoPinKey(key);
                if (key) setTappedCountry(undefined);
              },
              onMounted: () => {
                console.log('UserGlobe mounted');
                setIsLoading(false);
              },
            }}
            showHeroText={false}
            rotateStars={starRotation}
            // On small screens the country page covers the globe
            paused={isCompact && selected}
          />
          {!isLoading && (selectedPhotoPin || !selected) && (
            <div className="pointer-events-none absolute inset-x-0 bottom-0 z-50 flex justify-center p-4">
              {selectedPhotoPin ? (
                <PhotoPinCard
                  key={`photo-pin-${selectedPhotoPin.key}`}
                  pin={selectedPhotoPin}
                  userId={userId ?? ''}
                  onClose={() => setSelectedPhotoPinKey(undefined)}
                />
              ) : tappedCountry ? (
                <div
                  className="pointer-events-auto flex w-full max-w-sm items-center justify-between rounded-xl border border-white bg-base-100 p-3 pl-4"
                  data-test-id="tapped-country"
                >
                  <h3 className="min-w-0 truncate" aria-live="polite">
                    {tappedCountry.countryName}
                  </h3>
                  <button
                    className="btn btn-primary ml-4"
                    onClick={() => {
                      setTappedCountry(undefined);
                      updateUrl(tappedCountry.adm0A3);
                    }}
                    data-test-id="open-tapped-country-button"
                  >
                    Open
                  </button>
                </div>
              ) : (
                // Only on touch screens, others show country names on hover
                <div className="hidden rounded-full bg-black/60 px-4 py-1 text-sm [@media(hover:none)]:block">
                  Tap a country to select it
                </div>
              )}
            </div>
          )}
        </div>

        {isLoading && (
          <div className="absolute left-0 top-0 z-[60] flex h-full w-full items-center justify-center bg-[#0f0f0f]">
            <h1 data-test-id="loading-map">Loading Interactive 3D Map ...</h1>
          </div>
        )}
      </div>
      <div className="absolute left-16 right-0 top-0 z-50 lg:left-auto">
        <div className={`flex items-center ${dropDownWidth}`}>
          <div className="flex w-full justify-end">
            <select
              data-test-id="my-globe-page-country-dropdown"
              className="select select-bordered m-4 w-full min-w-0 max-w-sm text-base lg:mx-8 lg:w-[25vw] lg:min-w-fit lg:max-w-none lg:text-sm"
              value={selectedCountry.properties?.NAME}
              onChange={(event) => {
                setTappedCountry(undefined);
                const dropDownCountry = countryData.features.find(
                  (country) =>
                    country.properties?.NAME === event.currentTarget.value,
                );
                if (dropDownCountry && dropDownCountry.properties) {
                  updateUrl(dropDownCountry.properties.ADM0_A3);
                } else {
                  updateUrl('');
                }
              }}
            >
              <option className="text-gray-500">- select country -</option>
              {countryData.features.map(({ properties }) => {
                if (properties) {
                  return (
                    <option key={`option-${properties.ADM0_A3}`}>
                      {properties.NAME}
                    </option>
                  );
                } else {
                  return undefined;
                }
              })}
            </select>
          </div>
        </div>
      </div>
      <div className="pointer-events-none absolute left-0 top-0 z-50">
        <button
          className="btn btn-circle pointer-events-auto m-4 border-white bg-base-100 lg:hidden"
          type="button"
          aria-label={showControls ? 'Hide globe controls' : 'Globe controls'}
          aria-expanded={showControls}
          aria-controls="globe-controls"
          onClick={() => setShowControls((prev) => !prev)}
          data-test-id="globe-controls-button"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#ffffff"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6" />
          </svg>
        </button>
        <div
          id="globe-controls"
          className={`${showControls ? '' : 'max-lg:hidden'} pointer-events-auto mx-4 rounded-xl border border-white bg-base-100 px-4 py-4 lg:mx-8 lg:my-4`}
        >
          <h3>Control Center</h3>
          <div className="mt-2 flex">
            <div className="mr-4">Zoom:</div>
            <input
              type="range"
              min="-15"
              max="-2.5"
              step="0.1"
              value={-zoomSlider}
              className="range"
              onChange={(event) => {
                updateSliderAndInject(-Number(event.target.value));
              }}
            />
          </div>
          <div className="mt-2 flex w-full justify-between">
            <div className="mr-4">Auto rotate (globe):</div>
            <input
              type="checkbox"
              checked={globeRotation}
              onChange={() => updateGlobeRotation(!globeRotation)}
              className="checkbox"
            />
          </div>
          <div className="mt-2 flex w-full justify-between">
            <div className="mr-4">Auto rotate (stars):</div>
            <input
              type="checkbox"
              checked={starRotation}
              onChange={() => updateStarRotation(!starRotation)}
              className="checkbox"
            />
          </div>
          <ul
            className={`${selected ? 'hidden' : ''} mt-4 border-t border-white/30 pt-3 text-sm`}
          >
            {[
              {
                name: 'Visited',
                background: 'url(/textures/texture_earth_map_4k.webp) 52% 25%',
              },
              { name: 'Wish list', background: globeColors.wished },
              { name: 'Not visited', background: globeColors.notVisited },
              ...(photoPins.length > 0
                ? [{ name: 'Photos', background: globeColors.photo }]
                : []),
            ].map(({ name, background }) => (
              <li key={`legend-${name}`} className="mt-1 flex items-center">
                <span
                  className="mr-2 h-3 w-3 rounded-full border border-white/50"
                  style={{ background }}
                />
                {name}
              </li>
            ))}
          </ul>
        </div>
      </div>
      {!personalGlobe && followingUser && (
        <div
          className={`pointer-events-none absolute left-0 z-40 flex items-center p-4 lg:p-8 ${tappedCountry || selectedPhotoPin ? 'bottom-24' : 'bottom-8 lg:bottom-0'}`}
        >
          <div className="rounded-full border-2 border-white">
            <Image
              className="rounded-full object-contain"
              src={
                followingUser.imageUrl
                  ? followingUser.imageUrl
                  : '/icons/userIcon.svg'
              }
              alt="profile picture"
              height={60}
              width={60}
            />
          </div>
          <div className="pl-4">
            {parseGenitive(followingUser.givenName)} Globe
          </div>
        </div>
      )}
    </div>
  );
}
