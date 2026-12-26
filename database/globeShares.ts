import { cache } from 'react';
import type { User } from '../migrations/00000-createTableUsers';
import type { Session } from '../migrations/00001-createTableSessions';
import type { Journey } from '../migrations/00002-createTableJourneys';
import type { GlobeShare } from '../migrations/00011-createTableGlobeShares';
import { sql } from './connect';

export const getGlobeShare = cache(async (sessionToken: Session['token']) => {
  const [globeShare] = await sql<GlobeShare[]>`
    SELECT
      globe_shares.*
    FROM
      globe_shares
      JOIN sessions ON (
        sessions.token = ${sessionToken}
        AND sessions.user_id = globe_shares.user_id
        AND sessions.expiry_timestamp > now()
      )
  `;
  return globeShare;
});

// Keeps the existing link if there already is one. Returns undefined if there
// is no valid session.
export async function createGlobeShare(
  sessionToken: Session['token'],
  shareToken: GlobeShare['token'],
) {
  const [globeShare] = await sql<GlobeShare[]>`
    INSERT INTO
      globe_shares (user_id, token) (
        SELECT
          sessions.user_id,
          ${shareToken}
        FROM
          sessions
        WHERE
          sessions.token = ${sessionToken}
          AND sessions.expiry_timestamp > now()
      )
    ON CONFLICT (user_id) DO UPDATE
    SET
      token = globe_shares.token
    RETURNING
      globe_shares.*
  `;
  return globeShare;
}

export async function deleteGlobeShare(sessionToken: Session['token']) {
  const [globeShare] = await sql<GlobeShare[]>`
    DELETE FROM globe_shares USING sessions
    WHERE
      sessions.token = ${sessionToken}
      AND sessions.expiry_timestamp > now()
      AND globe_shares.user_id = sessions.user_id
    RETURNING
      globe_shares.*
  `;
  return globeShare;
}

// The two queries below are public. They must only return what a shared globe
// shows: the first name and the visited countries.
export const getSharedGlobeUserInsecure = cache(
  async (shareToken: GlobeShare['token']) => {
    const [user] = await sql<Pick<User, 'givenName'>[]>`
      SELECT
        users.given_name
      FROM
        users
        JOIN globe_shares ON users.id = globe_shares.user_id
      WHERE
        globe_shares.token = ${shareToken}
    `;
    return user;
  },
);

export const getSharedGlobeCountriesInsecure = cache(
  async (shareToken: GlobeShare['token']) => {
    const countries = await sql<Pick<Journey, 'countryAdm0A3'>[]>`
      SELECT DISTINCT
        journeys.country_adm0_a3
      FROM
        journeys
        JOIN globe_shares ON journeys.user_id = globe_shares.user_id
      WHERE
        globe_shares.token = ${shareToken}
    `;
    return countries.map(({ countryAdm0A3 }) => countryAdm0A3);
  },
);
