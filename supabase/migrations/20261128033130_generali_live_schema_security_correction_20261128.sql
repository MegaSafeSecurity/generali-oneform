-- Generali OneForm live-schema security correction (2026-11-28)
-- Reconcile legacy permissive policies with the live schema. No secret values are stored here.
begin;

-- Remove legacy permissive policies that would OR-bypass the newer owner/admin policies.
drop policy if exists "profile self or HQ read" on public.profiles;
drop policy if exists "profiles_read_self_or_admin" on public.profiles;
create policy profiles_select_self_or_admin
on public.profiles for select to authenticated
using (id = (select auth.uid()) or (select private.is_admin()));

drop policy if exists "agent reads own or HQ reads all applications" on public.applications;
drop policy if exists "applications_read_owner_or_admin" on public.applications;
drop policy if exists "agent creates own application" on public.applications;
drop policy if exists "agent updates own drafts or HQ updates all" on public.applications;
create policy applications_select_owner_or_admin
on public.applications for select to authenticated
using (agent_id = (select auth.uid()) or (select private.is_admin()));

create policy applications_insert_owned_draft
on public.applications for insert to authenticated
with check (
  agent_id = (select auth.uid())
  and status = 'draft'
  and submitted_at is null
  and exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid())
      and p.role = 'agent' and p.is_active = true
  )
);

create policy applications_update_draft_or_admin
on public.applications for update to authenticated
using (
  (agent_id = (select auth.uid()) and status = 'draft')
  or (select private.is_admin())
)
with check (
  (agent_id = (select auth.uid()) and status = 'draft')
  or (select private.is_admin())
);

-- Agents may only edit form_data/customer_email while the record remains their draft.
create or replace function public.generali_guard_application_write()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select auth.role()) = 'service_role' or (select private.is_admin()) then
    return new;
  end if;

  if (select auth.uid()) is null then
    raise exception 'not authorized' using errcode = '42501';
  end if;

  if tg_op = 'INSERT' then
    if new.agent_id <> (select auth.uid())
       or new.status <> 'draft'
       or new.submitted_at is not null then
      raise exception 'application must be created as an owned draft' using errcode = '42501';
    end if;
    if not exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.role = 'agent' and p.is_active = true
    ) then
      raise exception 'active agent required' using errcode = '42501';
    end if;
    return new;
  end if;

  if old.agent_id <> (select auth.uid()) or old.status <> 'draft' then
    raise exception 'not authorized' using errcode = '42501';
  end if;

  if new.id is distinct from old.id
     or new.reference_no is distinct from old.reference_no
     or new.agent_id is distinct from old.agent_id
     or new.insurance_type is distinct from old.insurance_type
     or new.form_version is distinct from old.form_version
     or new.status is distinct from old.status
     or new.submitted_at is distinct from old.submitted_at
     or new.created_at is distinct from old.created_at then
    raise exception 'protected application fields cannot be changed by agents' using errcode = '42501';
  end if;
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists generali_guard_application_write on public.applications;
create trigger generali_guard_application_write
before insert or update on public.applications
for each row execute function public.generali_guard_application_write();

-- Do not expose either legacy customer_links or guest_links/token hashes to browser roles.
drop policy if exists "agent reads own links or HQ" on public.customer_links;
drop policy if exists "agent creates own links" on public.customer_links;
drop policy if exists guest_links_deny_all on public.guest_links;
create policy customer_links_server_only
on public.customer_links for all to anon, authenticated
using (false) with check (false);
create policy guest_links_server_only
on public.guest_links for all to anon, authenticated
using (false) with check (false);

-- File metadata follows application ownership, not uploader-supplied IDs.
drop policy if exists "file access via owned application or HQ" on public.application_files;
drop policy if exists "agent uploads own file metadata" on public.application_files;
create policy application_files_select_owner_or_admin
on public.application_files for select to authenticated
using (
  exists (
    select 1 from public.applications a
    where a.id = application_id
      and (a.agent_id = (select auth.uid()) or (select private.is_admin()))
  )
);
create policy application_files_insert_owned_draft
on public.application_files for insert to authenticated
with check (
  uploaded_by = (select auth.uid())
  and exists (
    select 1 from public.applications a
    join public.profiles p on p.id = a.agent_id
    where a.id = application_id and a.agent_id = (select auth.uid())
      and a.status = 'draft' and p.is_active = true and p.role = 'agent'
  )
);

commit;
;
