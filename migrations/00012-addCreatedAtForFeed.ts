import type { Sql } from 'postgres';

// When journeys, diaries and likes were created, for the activity feed.
// Unknown (null) for everything that existed before this migration, because
// the default is only set after the columns were added.
export async function up(sql: Sql) {
  await sql`
    ALTER TABLE journeys
    ADD COLUMN created_at timestamptz
  `;
  await sql`
    ALTER TABLE journeys
    ALTER COLUMN created_at
    SET DEFAULT now()
  `;
  await sql`
    ALTER TABLE diaries
    ADD COLUMN created_at timestamptz
  `;
  await sql`
    ALTER TABLE diaries
    ALTER COLUMN created_at
    SET DEFAULT now()
  `;
  await sql`
    ALTER TABLE likes
    ADD COLUMN created_at timestamptz
  `;
  await sql`
    ALTER TABLE likes
    ALTER COLUMN created_at
    SET DEFAULT now()
  `;
}

export async function down(sql: Sql) {
  await sql`
    ALTER TABLE journeys
    DROP COLUMN created_at
  `;
  await sql`
    ALTER TABLE diaries
    DROP COLUMN created_at
  `;
  await sql`
    ALTER TABLE likes
    DROP COLUMN created_at
  `;
}
