-- Provision the single primary Generali OneForm HQ identity.
-- This migration is idempotent and intentionally changes no customer/application data.
-- Public signup remains inactive agent-only; no browser-supplied role is trusted.

DO $provision_hq$
DECLARE
  target_email text := 'terakinabalu@gmail.com';
  target_user_id uuid;
  target_email_count integer;
  target_full_name text;
  role_check_sql text;
  role_column_type text;
  target_role text;
  enum_has_admin boolean := false;
  enum_has_hq_admin boolean := false;
BEGIN
  SELECT count(*), (array_agg(u.id ORDER BY u.created_at))[1]
    INTO target_email_count, target_user_id
  FROM auth.users AS u
  WHERE lower(u.email) = lower(target_email);

  IF target_email_count <> 1 OR target_user_id IS NULL THEN
    RAISE EXCEPTION
      'HQ provisioning stopped: expected exactly one Auth user for %, found %',
      target_email, target_email_count;
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'profiles'
      AND column_name IN ('id', 'full_name', 'role', 'is_active')
    GROUP BY table_name
    HAVING count(*) = 4
  ) THEN
    RAISE EXCEPTION
      'HQ provisioning stopped: public.profiles must contain id, full_name, role and is_active';
  END IF;

  SELECT string_agg(pg_get_constraintdef(c.oid), ' ')
    INTO role_check_sql
  FROM pg_constraint AS c
  WHERE c.conrelid = 'public.profiles'::regclass
    AND c.contype = 'c'
    AND EXISTS (
      SELECT 1
      FROM unnest(c.conkey) AS key(attnum)
      JOIN pg_attribute AS a
        ON a.attrelid = c.conrelid
       AND a.attnum = key.attnum
      WHERE a.attname = 'role'
    );

  SELECT format_type(a.atttypid, a.atttypmod)
    INTO role_column_type
  FROM pg_attribute AS a
  WHERE a.attrelid = 'public.profiles'::regclass
    AND a.attname = 'role'
    AND NOT a.attisdropped;

  SELECT
    coalesce(bool_or(e.enumlabel = 'admin'), false),
    coalesce(bool_or(e.enumlabel = 'hq_admin'), false)
  INTO enum_has_admin, enum_has_hq_admin
  FROM pg_attribute AS a
  JOIN pg_type AS t ON t.oid = a.atttypid
  JOIN pg_enum AS e ON e.enumtypid = t.oid
  WHERE a.attrelid = 'public.profiles'::regclass
    AND a.attname = 'role'
    AND NOT a.attisdropped;

  IF strpos(coalesce(role_check_sql, ''), '''admin''') > 0 OR enum_has_admin THEN
    target_role := 'admin';
  ELSIF strpos(coalesce(role_check_sql, ''), '''hq_admin''') > 0 OR enum_has_hq_admin THEN
    target_role := 'hq_admin';
  ELSIF role_column_type IN ('text', 'character varying', 'character') THEN
    target_role := 'admin';
  ELSE
    RAISE EXCEPTION
      'HQ provisioning stopped: cannot safely determine an allowed HQ role from profiles.role';
  END IF;

  SELECT coalesce(
    nullif(btrim(p.full_name), ''),
    nullif(btrim(u.raw_user_meta_data->>'full_name'), ''),
    nullif(btrim(u.raw_user_meta_data->>'name'), ''),
    nullif(btrim(u.raw_user_meta_data->>'display_name'), ''),
    nullif(split_part(u.email, '@', 1), ''),
    'TERA KINABALU SDN BHD'
  )
  INTO target_full_name
  FROM auth.users AS u
  LEFT JOIN public.profiles AS p ON p.id = u.id
  WHERE u.id = target_user_id;

  EXECUTE format($sql$
    INSERT INTO public.profiles (id, full_name, role, is_active)
    VALUES ($1, $2, %L, true)
    ON CONFLICT (id) DO UPDATE
      SET full_name = CASE
            WHEN nullif(btrim(public.profiles.full_name), '') IS NULL
              THEN EXCLUDED.full_name
            ELSE public.profiles.full_name
          END,
          role = EXCLUDED.role,
          is_active = true
  $sql$, target_role)
  USING target_user_id, target_full_name;

  RAISE NOTICE 'Provisioned % as active HQ using role %', target_email, target_role;
END
$provision_hq$;

-- Verification:
-- SELECT u.email, p.full_name, p.role, p.is_active
-- FROM auth.users AS u
-- JOIN public.profiles AS p ON p.id = u.id
-- WHERE lower(u.email) = lower('terakinabalu@gmail.com');
