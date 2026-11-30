-- Generali OneForm: provision the one designated HQ identity safely.
-- Idempotent: can be re-run without creating duplicate profile rows.
-- Does not delete application, customer, or agent data.
-- Run only after reviewing the live role constraint and confirming this exact Auth identity.

DO $provision_hq$
DECLARE
  target_user_id uuid;
  target_email_count integer;
  target_email text := 'terakinabalu@gmail.com';
  target_full_name text;
  role_check_sql text;
  enum_labels text;
  target_role text;
  role_column_type text;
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

  IF strpos(coalesce(role_check_sql, ''), '''admin''') > 0 THEN
    target_role := 'admin';
  ELSIF strpos(coalesce(role_check_sql, ''), '''hq_admin''') > 0 THEN
    target_role := 'hq_admin';
  ELSE
    SELECT format_type(a.atttypid, a.atttypmod)
      INTO role_column_type
    FROM pg_attribute AS a
    WHERE a.attrelid = 'public.profiles'::regclass
      AND a.attname = 'role'
      AND NOT a.attisdropped;

    IF EXISTS (
      SELECT 1
      FROM pg_type AS t
      JOIN pg_enum AS e ON e.enumtypid = t.oid
      JOIN pg_attribute AS a ON a.atttypid = t.oid
      WHERE a.attrelid = 'public.profiles'::regclass
        AND a.attname = 'role'
        AND e.enumlabel = 'admin'
    ) THEN
      target_role := 'admin';
    ELSIF EXISTS (
      SELECT 1
      FROM pg_type AS t
      JOIN pg_enum AS e ON e.enumtypid = t.oid
      JOIN pg_attribute AS a ON a.atttypid = t.oid
      WHERE a.attrelid = 'public.profiles'::regclass
        AND a.attname = 'role'
        AND e.enumlabel = 'hq_admin'
    ) THEN
      target_role := 'hq_admin';
    ELSIF role_check_sql IS NULL AND role_column_type IN ('text', 'character varying', 'character') THEN
      -- Current HQ setup documentation identifies 'admin' as the live role.
      target_role := 'admin';
    ELSE
      RAISE EXCEPTION
        'HQ provisioning stopped: cannot safely determine an allowed HQ role from profiles.role';
    END IF;
  END IF;

  SELECT coalesce(
    nullif(btrim(p.full_name), ''),
    nullif(btrim(u.raw_user_meta_data->>'full_name'), ''),
    nullif(btrim(u.raw_user_meta_data->>'name'), ''),
    nullif(split_part(u.email, '@', 1), ''),
    'Generali HQ'
  )
  INTO target_full_name
  FROM auth.users AS u
  LEFT JOIN public.profiles AS p ON p.id = u.id
  WHERE u.id = target_user_id;

  EXECUTE format($sql$
    INSERT INTO public.profiles (id, full_name, role, is_active)
    VALUES ($1, $2, %L, true)
    ON CONFLICT (id) DO UPDATE
      SET full_name = coalesce(
            nullif(btrim(public.profiles.full_name), ''),
            EXCLUDED.full_name
          ),
          role = EXCLUDED.role,
          is_active = true
  $sql$, target_role)
  USING target_user_id, target_full_name;

  RAISE NOTICE 'Provisioned % as active HQ using role %', target_email, target_role;
END
$provision_hq$;

-- Run after the migration to verify the exact account:
-- SELECT u.email, p.full_name, p.role, p.is_active
-- FROM auth.users AS u
-- JOIN public.profiles AS p ON p.id = u.id
-- WHERE lower(u.email) = lower('terakinabalu@gmail.com');
