import { config } from 'dotenv';
import { defineConfig } from 'drizzle-kit';

// drizzle-kit does not read .env.local on its own.
config({ path: '.env.local' });

export default defineConfig({
  dialect: 'postgresql',
  schema: './db/schema.ts',
  out: './drizzle',
  dbCredentials: {
    url: process.env.DATABASE_URL!,
  },
  strict: true,
  verbose: true,
});
