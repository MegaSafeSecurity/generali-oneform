begin;

create table if not exists public.monitor_alert_state (
  metric text primary key check (metric in ('database', 'storage')),
  last_sent_at timestamptz,
  last_alert_level integer not null default 0 check (last_alert_level in (0, 80, 95))
);

alter table public.monitor_alert_state enable row level security;

drop policy if exists monitor_alert_state_server_only on public.monitor_alert_state;
create policy monitor_alert_state_server_only
  on public.monitor_alert_state for all to anon, authenticated
  using (false) with check (false);

revoke all on public.monitor_alert_state from public, anon, authenticated;
grant all on public.monitor_alert_state to service_role;

create or replace function public.generali_monitor_usage()
returns jsonb
language sql
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'database_bytes', pg_catalog.pg_database_size(pg_catalog.current_database()),
    'storage_bytes', coalesce(sum(
      case
        when o.metadata->>'size' ~ '^[0-9]+$' then (o.metadata->>'size')::bigint
        else 0
      end
    ), 0)
  )
  from storage.objects o;
$$;

create or replace function public.generali_monitor_orphan_storage(
  p_cutoff timestamptz,
  p_limit integer default 100
)
returns table(bucket_id text, object_name text)
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_cutoff is null or p_limit is null or p_limit < 1 or p_limit > 100 then
    raise exception 'invalid cleanup arguments' using errcode = '22023';
  end if;

  if pg_catalog.to_regclass('public.application_files') is not null then
    return query execute
      'select o.bucket_id::text, o.name::text
       from storage.objects o
       where o.bucket_id = ''private-application-files''
         and o.created_at < $1
         and not exists (
           select 1 from public.application_documents d
           where d.storage_bucket = o.bucket_id and d.storage_path = o.name
         )
         and not exists (
           select 1
           from public.application_files af
           cross join lateral pg_catalog.jsonb_each_text(pg_catalog.to_jsonb(af)) field
           where field.value in (o.name, o.bucket_id || ''/'' || o.name)
              or pg_catalog.strpos(pg_catalog.to_jsonb(af)::text, o.name) > 0
         )
       order by o.created_at asc
       limit $2'
      using p_cutoff, p_limit;
  else
    return query
      select o.bucket_id::text, o.name::text
      from storage.objects o
      where o.bucket_id = 'private-application-files'
        and o.created_at < p_cutoff
        and not exists (
          select 1 from public.application_documents d
          where d.storage_bucket = o.bucket_id and d.storage_path = o.name
        )
      order by o.created_at asc
      limit p_limit;
  end if;
end;
$$;

revoke all on function public.generali_monitor_usage() from public, anon, authenticated;
revoke all on function public.generali_monitor_orphan_storage(timestamptz, integer) from public, anon, authenticated;
grant execute on function public.generali_monitor_usage() to service_role;
grant execute on function public.generali_monitor_orphan_storage(timestamptz, integer) to service_role;

commit;
