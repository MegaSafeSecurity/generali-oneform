SELECT jsonb_pretty(jsonb_build_object(
  'profiles_columns', (
    SELECT jsonb_agg(jsonb_build_object('column', column_name, 'type', data_type, 'nullable', is_nullable, 'default', column_default) ORDER BY ordinal_position)
    FROM information_schema.columns WHERE table_schema='public' AND table_name='profiles'
  ),
  'applications_columns', (
    SELECT jsonb_agg(jsonb_build_object('column', column_name, 'type', data_type, 'nullable', is_nullable, 'default', column_default) ORDER BY ordinal_position)
    FROM information_schema.columns WHERE table_schema='public' AND table_name='applications'
  ),
  'profile_constraints', (
    SELECT jsonb_agg(jsonb_build_object('name', conname, 'definition', pg_get_constraintdef(oid)) ORDER BY conname)
    FROM pg_constraint WHERE conrelid='public.profiles'::regclass
  ),
  'policies', (
    SELECT jsonb_agg(jsonb_build_object('table', tablename, 'name', policyname, 'command', cmd, 'roles', roles, 'using', qual, 'check', with_check) ORDER BY tablename, policyname)
    FROM pg_policies WHERE schemaname='public'
  ),
  'triggers', (
    SELECT jsonb_agg(jsonb_build_object('table', event_object_table, 'name', trigger_name, 'event', event_manipulation, 'action', action_statement) ORDER BY event_object_table, trigger_name)
    FROM information_schema.triggers WHERE trigger_schema IN ('public','auth')
  ),
  'hq_and_agent_accounts', (
    SELECT jsonb_agg(jsonb_build_object('email', u.email, 'user_id', u.id, 'confirmed_at', u.email_confirmed_at, 'profile_name', p.full_name, 'role', p.role, 'is_active', p.is_active) ORDER BY u.email)
    FROM auth.users u LEFT JOIN public.profiles p ON p.id=u.id
    WHERE lower(u.email) IN ('terakinabalu@gmail.com','megasafe.my@gmail.com','mymegasafe.security@gmail.com')
  ),
  'admin_helper', (
    SELECT jsonb_agg(jsonb_build_object('schema', n.nspname, 'name', p.proname, 'security_definer', p.prosecdef, 'definition', pg_get_functiondef(p.oid)) ORDER BY n.nspname, p.proname)
    FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
    WHERE p.proname IN ('is_admin','is_hq_admin','handle_new_user','guard_application_update','guard_application_insert')
  ),
  'storage_buckets', (
    SELECT jsonb_agg(jsonb_build_object('id', id, 'name', name, 'public', public, 'file_size_limit', file_size_limit) ORDER BY id)
    FROM storage.buckets
  ),
  'migration_history_exists', to_regclass('supabase_migrations.schema_migrations') IS NOT NULL
)) AS diagnostic_report;