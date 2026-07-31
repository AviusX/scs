# Database (Drizzle)

Schema source of truth: [`schema.ts`](./schema.ts).  
Migrations live in [`../drizzle/`](../drizzle/) and are applied with the Drizzle migrator.

## Layout

| Path | Role |
|------|------|
| `db/schema.ts` | Tables, enums, indexes, checks (TypeScript) |
| `db/index.ts` | Server-only Drizzle client (`getDb()`) — bypasses RLS |
| `db/migrate.ts` | Applies pending files in `drizzle/` |
| `drizzle/0000_init.sql` | Generated from schema |
| `drizzle/0001_functions_triggers.sql` | Custom SQL: functions, triggers, auth FK |
| `drizzle/0002_rls_storage.sql` | Custom SQL: RLS + storage bucket |
| `drizzle/0003_seed.sql` | Custom SQL: seed data |

Public catalogue reads use the Supabase anon client (RLS enforced).  
Admin / payments / scripts use `getDb()` with `DATABASE_URL` (service Postgres).

## Commands

```bash
# After editing db/schema.ts — generate a new table migration
bun run db:generate

# After writing functions/RLS/seed that Drizzle cannot model
bun run db:generate:custom
# then edit the empty SQL file under drizzle/

# Apply pending migrations (requires DATABASE_URL)
bun run db:migrate

bun run db:studio   # browse
bun run db:check    # validate journal/snapshots
```

## Env

```bash
# Supabase → Project Settings → Database → Connect → URI (direct, port 5432)
# Prefer the "Session mode" pooler URI if the direct host is unreachable.
DATABASE_URL=postgresql://postgres.[ref]:[password]@aws-0-[region].pooler.supabase.com:5432/postgres
```
