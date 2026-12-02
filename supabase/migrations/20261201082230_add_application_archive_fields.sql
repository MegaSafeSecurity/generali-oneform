-- Reversible archive metadata for insurance applications.
-- Never hard-delete submitted insurance application records from the portal.
alter table public.applications
  add column if not exists archived_at timestamptz,
  add column if not exists archived_by uuid references public.profiles(id) on delete set null,
  add column if not exists archive_reason text,
  add column if not exists creation_idempotency_key text;

create index if not exists applications_active_created_at_idx
  on public.applications (created_at desc)
  where archived_at is null;

create index if not exists applications_archived_created_at_idx
  on public.applications (archived_at desc, created_at desc)
  where archived_at is not null;

create unique index if not exists applications_creation_idempotency_key_uidx
  on public.applications (creation_idempotency_key)
  where creation_idempotency_key is not null;
