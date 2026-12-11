-- Atomic creation of PI + PL + GPA packs. Existing single-form applications remain compatible.
-- FGI is a standalone product and must remain valid in the applications table.
alter table public.applications
  drop constraint if exists applications_insurance_type_check;
alter table public.applications
  add constraint applications_insurance_type_check
  check (insurance_type in ('PI', 'PL', 'GPA', 'FGI'));

alter table public.application_pack_items
  add column if not exists link_version integer not null default 1
  check (link_version >= 1);

create or replace function public.create_customer_application_pack(
  p_pack_id uuid,
  p_agent_id uuid,
  p_actor_role text,
  p_customer_email text,
  p_idempotency_key text,
  p_company_profile jsonb,
  p_pack_token_hash text,
  p_pack_short_code_hash text,
  p_expires_at timestamptz,
  p_items jsonb
)
returns jsonb
language plpgsql
security invoker
set search_path = pg_catalog, public
as $function$
declare
  v_existing_pack_id uuid;
  v_item jsonb;
  v_form_type text;
  v_position integer;
  v_application_id uuid;
  v_reference_no text;
  v_form_version text;
  v_child_token_hash text;
begin
  if p_actor_role is null or p_actor_role not in ('agent', 'admin') then
    raise exception 'STAFF_ROLE_REQUIRED';
  end if;
  if p_pack_id is null or p_agent_id is null then
    raise exception 'INVALID_PACK_OWNER';
  end if;
  if p_company_profile is not null and jsonb_typeof(p_company_profile) <> 'object' then
    raise exception 'INVALID_COMPANY_PROFILE';
  end if;
  if p_idempotency_key is null or length(p_idempotency_key) < 16 or length(p_idempotency_key) > 100 then
    raise exception 'INVALID_IDEMPOTENCY_KEY';
  end if;
  if p_customer_email is not null and length(p_customer_email) > 254 then
    raise exception 'INVALID_CUSTOMER_EMAIL';
  end if;
  if p_expires_at is null or p_expires_at <= now() or p_expires_at > now() + interval '8 days' then
    raise exception 'INVALID_PACK_EXPIRY';
  end if;
  if p_pack_token_hash is null or p_pack_token_hash !~ '^[a-f0-9]{64}$'
     or p_pack_short_code_hash is null or p_pack_short_code_hash !~ '^[a-f0-9]{64}$' then
    raise exception 'INVALID_PACK_TOKEN_HASH';
  end if;
  if p_items is null or jsonb_typeof(p_items) is distinct from 'array' or jsonb_array_length(p_items) <> 3 then
    raise exception 'PACK_REQUIRES_THREE_FORMS';
  end if;
  if (select count(distinct value->>'form_type') from jsonb_array_elements(p_items)) <> 3
     or exists (
       select 1 from jsonb_array_elements(p_items) as items(value)
       where value->>'form_type' is null
          or value->>'form_type' not in ('PI', 'PL', 'GPA')
          or value->>'position' is null
          or (value->>'position')::integer not between 1 and 3
          or value->>'application_id' is null
          or value->>'reference_no' is null
          or value->>'form_version' is null
          or value->>'child_token_hash' is null
          or value->>'child_token_hash' !~ '^[a-f0-9]{64}$'
     ) then
    raise exception 'INVALID_PACK_ITEMS';
  end if;
  if not exists (
    select 1 from public.profiles p
    where p.id = p_agent_id
      and p.is_active = true
      and p.role = p_actor_role
      and p.role in ('agent', 'admin')
  ) then
    raise exception 'STAFF_ACCESS_REQUIRED';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(p_agent_id::text || ':' || p_idempotency_key, 0));

  select id into v_existing_pack_id
  from public.application_packs
  where agent_id = p_agent_id
    and creation_idempotency_key = p_idempotency_key
  for update;

  if v_existing_pack_id is not null then
    if not exists (
      select 1 from public.guest_pack_links l
      where l.pack_id = v_existing_pack_id
        and l.revoked_at is null
        and l.expires_at > now()
    ) then
      raise exception 'PACK_IDEMPOTENCY_KEY_ALREADY_USED';
    end if;
    return jsonb_build_object('pack_id', v_existing_pack_id, 'reused', true);
  end if;

  insert into public.application_packs (
    id, agent_id, customer_email, company_profile, status, creation_idempotency_key
  ) values (
    p_pack_id, p_agent_id, nullif(trim(p_customer_email), ''),
    coalesce(p_company_profile, '{}'::jsonb), 'open', p_idempotency_key
  );

  for v_item in
    select value from jsonb_array_elements(p_items)
    order by (value->>'position')::integer
  loop
    v_application_id := (v_item->>'application_id')::uuid;
    v_reference_no := v_item->>'reference_no';
    v_form_type := v_item->>'form_type';
    v_form_version := v_item->>'form_version';
    v_position := (v_item->>'position')::integer;
    v_child_token_hash := v_item->>'child_token_hash';

    insert into public.applications (
      id, reference_no, agent_id, insurance_type, form_version,
      form_data, status, customer_email
    ) values (
      v_application_id, v_reference_no, p_agent_id, v_form_type, v_form_version,
      '{}'::jsonb, 'draft', nullif(trim(p_customer_email), '')
    );

    insert into public.application_pack_items (
      pack_id, application_id, form_type, position, link_version
    ) values (
      p_pack_id, v_application_id, v_form_type, v_position, 1
    );

    insert into public.guest_links (
      application_id, token_hash, expires_at, max_uses, use_count
    ) values (
      v_application_id, v_child_token_hash, p_expires_at, 5, 0
    );

    insert into public.application_events (
      application_id, actor_id, actor_type, event_type, metadata
    ) values (
      v_application_id, p_agent_id, p_actor_role,
      'customer_pack_link_created',
      jsonb_build_object('pack_id', p_pack_id, 'form_type', v_form_type, 'expires_at', p_expires_at)
    );
  end loop;

  insert into public.guest_pack_links (
    pack_id, token_hash, short_code_hash, expires_at, max_uses, use_count
  ) values (
    p_pack_id, p_pack_token_hash, p_pack_short_code_hash, p_expires_at, 10, 0
  );

  return jsonb_build_object('pack_id', p_pack_id, 'reused', false);
end;
$function$;

revoke all on function public.create_customer_application_pack(
  uuid, uuid, text, text, text, jsonb, text, text, timestamptz, jsonb
) from public, anon, authenticated;
grant execute on function public.create_customer_application_pack(
  uuid, uuid, text, text, text, jsonb, text, text, timestamptz, jsonb
) to service_role;
