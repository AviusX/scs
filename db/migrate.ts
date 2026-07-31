/**
 * Applies any pending migrations in ./drizzle.
 *
 * Run with: bun run db:migrate
 *
 * Uses a dedicated single connection with prepared statements disabled, which
 * is what Supabase's pooler expects and what the migrator needs anyway (it
 * runs everything on one connection inside a transaction).
 */

import { config } from 'dotenv';
import { drizzle } from 'drizzle-orm/postgres-js';
import { migrate } from 'drizzle-orm/postgres-js/migrator';
import postgres from 'postgres';

config({ path: '.env.local' });

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  console.error(
    'DATABASE_URL is not set. Add it to .env.local before running migrations.',
  );
  process.exit(1);
}

const client = postgres(databaseUrl, { max: 1, prepare: false });

try {
  await migrate(drizzle(client), { migrationsFolder: './drizzle' });
  console.log('Migrations applied.');
} catch (error) {
  console.error('Migration failed:', error);
  process.exitCode = 1;
} finally {
  await client.end();
}
