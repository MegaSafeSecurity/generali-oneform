begin;
revoke all on function public.generali_guard_application_write() from public, anon, authenticated;
grant execute on function public.generali_guard_application_write() to service_role;
commit;;
