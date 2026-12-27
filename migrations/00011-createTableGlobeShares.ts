import type { Sql } from 'postgres';
import type { User } from './00000-createTableUsers';

// Public link to a user's globe. Whoever knows the token can see the globe,
// deleting the row turns the link off.
export type GlobeShare = {
  userId: User['id'];
  token: string;
};

export async function up(sql: Sql) {
  await sql`
    CREATE TABLE globe_shares (
      user_id integer PRIMARY KEY REFERENCES users (id) ON DELETE CASCADE,
      token varchar(64) NOT NULL UNIQUE
    )
  `;
}

export async function down(sql: Sql) {
  await sql`DROP TABLE globe_shares`;
}
