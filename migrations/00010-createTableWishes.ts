import type { Sql } from 'postgres';
import type { User } from './00000-createTableUsers';
import type { Journey } from './00002-createTableJourneys';

// Countries a user wants to visit
export type Wish = {
  userId: User['id'];
  countryAdm0A3: Journey['countryAdm0A3'];
};

export async function up(sql: Sql) {
  await sql`
    CREATE TABLE wishes (
      user_id integer NOT NULL REFERENCES users (id) ON DELETE CASCADE,
      country_adm0_a3 varchar(3) NOT NULL,
      PRIMARY KEY (user_id, country_adm0_a3)
    )
  `;
}

export async function down(sql: Sql) {
  await sql`DROP TABLE wishes`;
}
