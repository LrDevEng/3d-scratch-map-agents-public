import 'server-only';
import { Client } from 'pg';
import { setEnvironmentVariables, sslConfig } from './config';
import { createFollowerNotificationHub } from './followerNotificationHub';

setEnvironmentVariables();

declare namespace globalThis {
  let followerNotificationHub:
    | ReturnType<typeof createFollowerNotificationHub>
    | undefined;
}

// Postgres.js has no LISTEN support with the options we need, so the hub uses
// a dedicated 'pg' client. It only connects once a stream subscribes.
function createClient() {
  return new Client({
    user: process.env.PGUSERNAME,
    host: process.env.PGHOST,
    database: process.env.PGDATABASE,
    password: process.env.PGPASSWORD,
    port: Number(process.env.PGPORT) || 5432,
    ssl: sslConfig,
  });
}

// One hub per server process (kept on globalThis to survive dev hot reloads)
globalThis.followerNotificationHub ??=
  createFollowerNotificationHub(createClient);

export const followerNotificationHub = globalThis.followerNotificationHub;
