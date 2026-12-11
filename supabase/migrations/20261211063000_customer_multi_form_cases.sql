begin;

create table if not exists public.customer_cases (
  id uuid primary key default gen_random_uuid(),
  reference_no text not null unique,
  agent_id uuid not null references public.profiles(id) on delete restrict,
  customer_email text,
  expires_at timestamptz not null,
  creation_idempotency_key text unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint customer_cases_email_length check (customer_email is null or length(customer_email) <= 254)
);

create table if not exists public.customer_case_links (
  id uuid primary key default gen_random_uuid(),
  customer_case_id uuid not null unique references public.customer_cases(id) on delete cascade,
  short_code_hash text not null unique,
  expires_at timestamptz not null,
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);

alter table public.applications
  add column if not exists customer_case_id uuid
  references public.customer_cases(id) on delete restrict;

create unique index if not exists applications_case_insurance_type_uidx
  on public.applications (customer_case_id, insurance_type)
  where customer_case_id is not null;

create index if not exists applications_customer_case_created_idx
  on public.applications (customer_case_id, created_at)
  where customer_case_id is not null;

alter table public.customer_cases enable row level security;
alter table public.customer_case_links enable row level security;

drop policy if exists customer_cases_server_only on public.customer_cases;
create policy customer_cases_server_only
  on public.customer_cases for all to anon, authenticated
  using (false) with check (false);

drop policy if exists customer_case_links_server_only on public.customer_case_links;
create policy customer_case_links_server_only
  on public.customer_case_links for all to anon, authenticated
  using (false) with check (false);

revoke all on public.customer_cases, public.customer_case_links from public, anon, authenticated;
grant all on public.customer_cases, public.customer_case_links to service_role;

create or replace function public.generali_guard_application_case_link()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select auth.role()) = 'service_role' or (select private.is_admin()) then
    return new;
  end if;

  if tg_op = 'INSERT' then
    if new.customer_case_id is not null then
      raise exception 'customer case links are server managed' using errcode = '42501';
    end if;
  elsif new.customer_case_id is distinct from old.customer_case_id then
    raise exception 'customer case links are server managed' using errcode = '42501';
  end if;
  return new;
end;
$$;

drop trigger if exists generali_guard_application_case_link on public.applications;
create trigger generali_guard_application_case_link
before insert or update on public.applications
for each row execute function public.generali_guard_application_case_link();

revoke all on function public.generali_guard_application_case_link() from public, anon, authenticated;

commit;
