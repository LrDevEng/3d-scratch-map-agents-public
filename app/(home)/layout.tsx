import { getCountries } from '../../util/localdata';
import HomeSpace from './HomeSpace';

export default async function HomeLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const countryData = await getCountries();

  return (
    <div className="flex h-full w-full flex-col lg:flex-row">
      <HomeSpace countryData={countryData} />
      <div className="flex w-full flex-grow flex-col lg:block lg:w-4/12 lg:flex-grow-0 xl:w-3/12">
        {children}
      </div>
    </div>
  );
}
