import { cache } from 'react';
import type { User } from '../migrations/00000-createTableUsers';
import type { Session } from '../migrations/00001-createTableSessions';
import type { Wish } from '../migrations/00010-createTableWishes';
import { sql } from './connect';

export const getWishes = cache(async (sessionToken: Session['token']) => {
  const wishes = await sql<Wish[]>`
    SELECT
      wishes.*
    FROM
      wishes
      JOIN sessions ON (
        sessions.token = ${sessionToken}
        AND sessions.user_id = wishes.user_id
        AND sessions.expiry_timestamp > now()
      )
  `;
  return wishes;
});

// Only accepted followers (status 1) have access, not pending requests
export const getWishesByFollowingId = cache(
  async (sessionToken: Session['token'], followingUserId: User['id']) => {
    const wishes = await sql<Wish[]>`
      SELECT
        w.*
      FROM
        wishes w
        JOIN followers f ON w.user_id = f.user_id2
        JOIN sessions s ON f.user_id1 = s.user_id
      WHERE
        s.token = ${sessionToken}
        AND s.expiry_timestamp > now()
        AND f.status = 1
        AND w.user_id = ${followingUserId}
    `;
    return wishes;
  },
);

// Returns undefined if there is no valid session
export async function createWish(
  sessionToken: Session['token'],
  countryAdm0A3: Wish['countryAdm0A3'],
) {
  const [wish] = await sql<Wish[]>`
    INSERT INTO
      wishes (user_id, country_adm0_a3) (
        SELECT
          sessions.user_id,
          ${countryAdm0A3}
        FROM
          sessions
        WHERE
          sessions.token = ${sessionToken}
          AND sessions.expiry_timestamp > now()
      )
    ON CONFLICT (user_id, country_adm0_a3) DO UPDATE
    SET
      country_adm0_a3 = excluded.country_adm0_a3
    RETURNING
      wishes.*
  `;
  return wish;
}

export async function deleteWish(
  sessionToken: Session['token'],
  countryAdm0A3: Wish['countryAdm0A3'],
) {
  const [wish] = await sql<Wish[]>`
    DELETE FROM wishes USING sessions
    WHERE
      sessions.token = ${sessionToken}
      AND sessions.expiry_timestamp > now()
      AND wishes.user_id = sessions.user_id
      AND wishes.country_adm0_a3 = ${countryAdm0A3}
    RETURNING
      wishes.*
  `;
  return wish;
}
