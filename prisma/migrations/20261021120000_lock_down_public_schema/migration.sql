-- Lock the public schema away from Supabase's Data API (PostgREST).
--
-- Supabase grants the `anon` and `authenticated` roles full DML (and
-- TRUNCATE) on every table created in `public`, and the anon key ships
-- in every browser bundle. With RLS off, anyone holding that key could
-- read, rewrite or wipe every table through /rest/v1 whenever the Data
-- API is enabled.
--
-- The app never talks to tables through supabase-js — all data access
-- goes through Prisma, which connects as `postgres` (table owner +
-- BYPASSRLS), so none of the statements below affect it.
--
-- Two independent layers:
--   1. RLS on with zero policies → PostgREST roles see no rows.
--   2. Table grants for anon/authenticated revoked, now and for any
--      table Prisma creates in future migrations.

-- 1. Enable RLS on every table currently in public (incl. _prisma_migrations).
DO $$
DECLARE
  t record;
BEGIN
  FOR t IN SELECT tablename FROM pg_tables WHERE schemaname = 'public' LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t.tablename);
  END LOOP;
END
$$;

-- 2. Drop the Data API roles' privileges on existing objects …
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon, authenticated;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM anon, authenticated;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA public FROM anon, authenticated;

-- … and stop them being re-granted on objects postgres creates later.
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  REVOKE ALL ON TABLES FROM anon, authenticated;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  REVOKE ALL ON SEQUENCES FROM anon, authenticated;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  REVOKE ALL ON FUNCTIONS FROM anon, authenticated;
