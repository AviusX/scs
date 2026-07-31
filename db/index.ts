import "server-only";

import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

/**
 * Server-side Drizzle client. Uses DATABASE_URL (direct Postgres) and therefore
 * bypasses RLS — only call this from trusted server code (admin actions,
 * payment webhooks, seed/scripts). Public catalogue reads should keep using
 * the Supabase anon client so RLS stays enforced.
 */
const databaseUrl = process.env.DATABASE_URL;

const globalForDb = globalThis as unknown as {
  __scsSql?: ReturnType<typeof postgres>;
};

function getClient() {
  if (!databaseUrl) {
    throw new Error(
      "DATABASE_URL is not set. Add the Supabase direct Postgres URL to .env.local.",
    );
  }
  if (!globalForDb.__scsSql) {
    globalForDb.__scsSql = postgres(databaseUrl, {
      // Supabase pooler + serverless: disable prepared statements.
      prepare: false,
      max: 1,
    });
  }
  return globalForDb.__scsSql;
}

export function getDb() {
  return drizzle(getClient(), { schema });
}

export type Database = ReturnType<typeof getDb>;
export * from "./schema";
