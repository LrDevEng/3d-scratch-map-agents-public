import { randomBytes } from 'node:crypto';
import { NextResponse } from 'next/server';
import {
  createGlobeShare,
  deleteGlobeShare,
} from '../../../database/globeShares';
import type { GlobeShare } from '../../../migrations/00011-createTableGlobeShares';
import { getCookie } from '../../../util/cookies';

export type GlobeShareResponseBodyCud =
  | {
      globeShare: GlobeShare;
    }
  | {
      error: string;
    };

export async function POST(): Promise<NextResponse<GlobeShareResponseBodyCud>> {
  const sessionToken = await getCookie('sessionToken');
  const globeShare =
    sessionToken &&
    (await createGlobeShare(
      sessionToken,
      randomBytes(18).toString('base64url'),
    ));

  if (!globeShare) {
    return NextResponse.json({ error: 'Access denied.' }, { status: 401 });
  }

  return NextResponse.json({ globeShare });
}

export async function DELETE(): Promise<
  NextResponse<GlobeShareResponseBodyCud>
> {
  const sessionToken = await getCookie('sessionToken');
  const globeShare = sessionToken && (await deleteGlobeShare(sessionToken));

  if (!globeShare) {
    return NextResponse.json(
      { error: 'Link not found or access denied.' },
      { status: 404 },
    );
  }

  return NextResponse.json({ globeShare });
}
