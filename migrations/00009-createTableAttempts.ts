import type { Sql } from 'postgres';

// Attempts that count towards a rate limit, e.g. failed log ins. The key is a
// hash, so the table contains neither emails nor ip addresses.
export type Attempt = {
  id: number;
  key: string;
  expiryTimestamp: Date;
};

export async function up(sql: Sql) {
  await sql`
    CREATE TABLE attempts (
      id integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
      key varchar(64) NOT NULL,
      expiry_timestamp timestamp NOT NULL
    )
  `;

  await sql`CREATE INDEX attempts_key_idx ON attempts (key)`;
}

export async function down(sql: Sql) {
  await sql`DROP TABLE attempts`;
}
