import { NextResponse } from 'next/server';
import { createWish, deleteWish } from '../../../../database/wishes';
import type { Wish } from '../../../../migrations/00010-createTableWishes';
import { getCookie } from '../../../../util/cookies';
import { getCountryInfos } from '../../../../util/localdata';

type WishParams = {
  params: Promise<{
    countryAdm0A3: string;
  }>;
};

export type WishResponseBodyCud =
  | {
      wish: Wish;
    }
  | {
      error: string;
    };

export async function PUT(
  request: Request,
  { params }: WishParams,
): Promise<NextResponse<WishResponseBodyCud>> {
  // 1. Validate the country
  const { countryAdm0A3 } = await params;
  if (!(await getCountryInfos()).has(countryAdm0A3)) {
    return NextResponse.json({ error: 'Unknown country.' }, { status: 400 });
  }

  // 2. Create the wish for the user of the session
  const sessionToken = await getCookie('sessionToken');
  const wish = sessionToken && (await createWish(sessionToken, countryAdm0A3));

  if (!wish) {
    return NextResponse.json({ error: 'Access denied.' }, { status: 401 });
  }

  return NextResponse.json({ wish });
}

export async function DELETE(
  request: Request,
  { params }: WishParams,
): Promise<NextResponse<WishResponseBodyCud>> {
  const { countryAdm0A3 } = await params;
  const sessionToken = await getCookie('sessionToken');
  const wish = sessionToken && (await deleteWish(sessionToken, countryAdm0A3));

  if (!wish) {
    return NextResponse.json(
      { error: 'Wish not found or access denied.' },
      { status: 404 },
    );
  }

  return NextResponse.json({ wish });
}
