-- One secure customer link can contain three independent PI, PL and GPA applications.
-- Existing applications, guest_links and legacy single-form links remain untouched.
create table if not exists public.application_packs (
  id uuid primary key default gen_random_uuid(),
  agent_id uuid not null references public.profiles(id) on delete restrict,
  customer_email text,
  company_profile jsonb not null default '{}'::jsonb,
  status text not null default 'open'
    check (status in ('open','completed','cancelled','expired')),
  creation_idempotency_key text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  completed_at timestamptz
);

create unique index if not exists application_packs_agent_idempotency_uidx
  on public.application_packs(agent_id, creation_idempotency_key)
  where creation_idempotency_key is not null;
create index if not exists application_packs_agent_created_idx
  on public.application_packs(agent_id, created_at desc);
create index if not exists application_packs_status_created_idx
  on public.application_packs(status, created_at desc);

create table if not exists public.application_pack_items (
  id uuid primary key default gen_random_uuid(),
  pack_id uuid not null references public.application_packs(id) on delete cascade,
  application_id uuid not null unique references public.applications(id) on delete cascade,
  form_type text not null check (form_type in ('PI','PL','GPA')),
  position smallint not null check (position between 1 and 3),
  created_at timestamptz not null default now(),
  constraint application_pack_items_pack_form_unique unique(pack_id, form_type),
  constraint application_pack_items_pack_position_unique unique(pack_id, position)
);
create index if not exists application_pack_items_pack_position_idx
  on public.application_pack_items(pack_id, position);

create table if not exists public.guest_pack_links (
  id uuid primary key default gen_random_uuid(),
  pack_id uuid not null references public.application_packs(id) on delete cascade,
  token_hash text not null unique,
  short_code_hash text unique,
  expires_at timestamptz not null,
  max_uses integer not null default 5 check (max_uses between 1 and 10),
  use_count integer not null default 0 check (use_count >= 0),
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists guest_pack_links_pack_idx
  on public.guest_pack_links(pack_id);
create index if not exists guest_pack_links_expiry_idx
  on public.guest_pack_links(expires_at)
  where revoked_at is null;

alter table public.application_packs enable row level security;
alter table public.application_pack_items enable row level security;
alter table public.guest_pack_links enable row level security;

drop policy if exists application_packs_server_only on public.application_packs;
create policy application_packs_server_only on public.application_packs
  for all to anon, authenticated using (false) with check (false);
drop policy if exists application_pack_items_server_only on public.application_pack_items;
create policy application_pack_items_server_only on public.application_pack_items
  for all to anon, authenticated using (false) with check (false);
drop policy if exists guest_pack_links_server_only on public.guest_pack_links;
create policy guest_pack_links_server_only on public.guest_pack_links
  for all to anon, authenticated using (false) with check (false);

revoke all on public.application_packs from anon, authenticated;
revoke all on public.application_pack_items from anon, authenticated;
revoke all on public.guest_pack_links from anon, authenticated;
grant all on public.application_packs to service_role;
grant all on public.application_pack_items to service_role;
grant all on public.guest_pack_links to service_role;
