'use client';
import type { FeatureCollection } from 'geojson';
import { usePathname } from 'next/navigation';
import { compactLayoutQuery, useMediaQuery } from '../../util/useMediaQuery';
import Space from '../components/Space';

type Props = {
  countryData: FeatureCollection;
};

// const Space = dynamic(() => import('../components/Space'), {
//   ssr: false,
// }) as FunctionComponent<SpaceProps>;

export default function HomeSpace({ countryData }: Props) {
  const isCompact = useMediaQuery(compactLayoutQuery);
  // On small screens the globe is a banner on the landing page only, so the
  // register and log in forms are visible without scrolling
  const isLandingPage = usePathname() === '/';

  // The canvas sets pointer-events itself, so the class below has to override
  // it to let swipes on the banner scroll the page

  return (
    <div
      className={`${isLandingPage ? '' : 'hidden lg:block'} max-lg:[&_*]:!pointer-events-none h-[40dvh] min-h-[220px] w-full shrink-0 bg-[#0f0f0f] lg:h-[calc(100dvh-var(--nav-height))] lg:min-h-[300px] lg:w-8/12 xl:w-9/12`}
    >
      <Space
        earthProps={{ countryData: countryData }}
        paused={isCompact && !isLandingPage}
      />
    </div>
  );
}
