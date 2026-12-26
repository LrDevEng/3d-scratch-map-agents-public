import type { Attempt } from '../migrations/00009-createTableAttempts';
import { sql } from './connect';

// Not wrapped in React cache: every call has to reach the database

export async function createAttemptsInsecure(
  keys: Attempt['key'][],
  windowMinutes: number,
) {
  await sql`
    DELETE FROM attempts
    WHERE
      expiry_timestamp < now()
  `;

  return await sql<Pick<Attempt, 'id'>[]>`
    INSERT INTO
      attempts (key, expiry_timestamp)
    SELECT
      unnest(
        ${keys}::VARCHAR[]
      ),
      now() + ${windowMinutes}::integer * interval '1 minute'
    RETURNING
      id
  `;
}

export async function countAttemptsInsecure(keys: Attempt['key'][]) {
  return await sql<{ key: string; count: number }[]>`
    SELECT
      key,
      count(*)::integer AS count
    FROM
      attempts
    WHERE
      key = ANY (
        ${keys}
      )
      AND expiry_timestamp > now()
    GROUP BY
      key
  `;
}

export async function deleteAttemptsInsecure(
  ids: Attempt['id'][],
  key?: Attempt['key'],
) {
  await sql`
    DELETE FROM attempts
    WHERE
      id = ANY (
        ${ids}
      )
      OR key = ${key ?? null}
  `;
}
