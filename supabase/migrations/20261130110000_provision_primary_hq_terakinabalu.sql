-- Generali OneForm live repair (2026-11-30)
-- This migration matches the actual production schema fetched from Supabase.
-- It provisions the requested HQ and two agents, then removes legacy permissive
-- policies that OR-bypass the newer owner/admin RLS policies.
-- No customer/application rows are deleted or truncated.

BEGIN;

DO $provision_accounts$
DECLARE
  hq_id uuid;
  agent_one_id uuid;
  agent_two_id uuid;
  matches integer;
BEGIN
  SELECT count(*), (array_agg(id ORDER BY created_at))[1]
    INTO matches, hq_id
  FROM auth.users
  WHERE lower(email) = lower('terakinabalu@gmail.com');

  IF matches <> 1 OR hq_id IS NULL THEN
    RAISE EXCEPTION 'Expected exactly one Auth account for terakinabalu@gmail.com; found %', matches;
  END IF;

  SELECT count(*), (array_agg(id ORDER BY created_at))[1]
    INTO matches, agent_one_id
  FROM auth.users
  WHERE lower(email) = lower('megasafe.my@gmail.com');

  IF matches <> 1 OR agent_one_id IS NULL THEN
    RAISE EXCEPTION 'Expected exactly one Auth account for megasafe.my@gmail.com; found %', matches;
  END IF;

  SELECT count(*), (array_agg(id ORDER BY created_at))[1]
    INTO matches, agent_two_id
  FROM auth.users
  WHERE lower(email) = lower('mymegasafe.security@gmail.com');

  IF matches <> 1 OR agent_two_id IS NULL THEN
    RAISE EXCEPTION 'Expected exactly one Auth account for mymegasafe.security@gmail.com; found %', matches;
  END IF;

  -- Sole primary HQ account.
  INSERT INTO public.profiles (id, full_name, role, is_active)
  VALUES (hq_id, 'TERA KINABALU SDN BHD', 'admin', true)
  ON CONFLICT (id) DO UPDATE
    SET full_name = 'TERA KINABALU SDN BHD',
        role = 'admin',
        is_active = true,
        updated_at = now();

  -- The two explicitly designated Mega Safe agent accounts.
  INSERT INTO public.profiles (id, full_name, role, is_active)
  SELECT
    u.id,
    coalesce(
      nullif(btrim(p.full_name), ''),
      nullif(btrim(u.raw_user_meta_data->>'full_name'), ''),
      nullif(btrim(u.raw_user_meta_data->>'name'), ''),
      'Mega Safe Security Agent'
    ),
    'agent',
    true
  FROM auth.users u
  LEFT JOIN public.profiles p ON p.id = u.id
  WHERE u.id = agent_one_id
  ON CONFLICT (id) DO UPDATE
    SET full_name = coalesce(
          nullif(btrim(public.profiles.full_name), ''),
          EXCLUDED.full_name
        ),
        role = 'agent',
        is_active = true,
        updated_at = now();

  INSERT INTO public.profiles (id, full_name, role, is_active)
  SELECT
    u.id,
    coalesce(
      nullif(btrim(p.full_name), ''),
      nullif(btrim(u.raw_user_meta_data->>'full_name'), ''),
      nullif(btrim(u.raw_user_meta_data->>'name'), ''),
      'Mega Safe Security Agent'
    ),
    'agent',
    true
  FROM auth.users u
  LEFT JOIN public.profiles p ON p.id = u.id
  WHERE u.id = agent_two_id
  ON CONFLICT (id) DO UPDATE
    SET full_name = coalesce(
          nullif(btrim(public.profiles.full_name), ''),
          EXCLUDED.full_name
        ),
        role = 'agent',
        is_active = true,
        updated_at = now();
END
$provision_accounts$;

-- Remove permissive policies left over from the first schema scaffold.
-- PostgreSQL combines permissive policies with OR, so these legacy policies
-- could bypass the stricter authenticated-only owner/admin policies.
DROP POLICY IF EXISTS "profile self or HQ read" ON public.profiles;

DROP POLICY IF EXISTS "agent reads own or HQ reads all applications" ON public.applications;
DROP POLICY IF EXISTS "agent creates own application" ON public.applications;
DROP POLICY IF EXISTS "agent updates own drafts or HQ updates all" ON public.applications;

DROP POLICY IF EXISTS "file access via owned application or HQ" ON public.application_files;
DROP POLICY IF EXISTS "agent uploads own file metadata" ON public.application_files;

DROP POLICY IF EXISTS "agent reads own links or HQ" ON public.customer_links;
DROP POLICY IF EXISTS "agent creates own links" ON public.customer_links;

COMMIT;

-- Verification after applying:
-- SELECT u.email, p.full_name, p.role, p.is_active
-- FROM auth.users u JOIN public.profiles p ON p.id = u.id
-- WHERE lower(u.email) IN (
--   'terakinabalu@gmail.com',
--   'megasafe.my@gmail.com',
--   'mymegasafe.security@gmail.com'
-- )
-- ORDER BY u.email;
