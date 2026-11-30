-- Provision additional HQ accounts when they accept their Supabase invitation.
-- Public signup remains inactive agent-only; only these exact allowlisted emails get HQ access.
begin;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_full_name text;
  v_is_hq boolean;
begin
  v_is_hq := lower(coalesce(new.email, '')) in (
    'terakinabalu@gmail.com',
    'kevinlim9909@gmail.com',
    'cyndyliew@gmail.com'
  );

  v_full_name := case lower(coalesce(new.email, ''))
    when 'terakinabalu@gmail.com' then 'TERA KINABALU SDN BHD'
    when 'kevinlim9909@gmail.com' then 'KEVIN LIM'
    when 'cyndyliew@gmail.com' then 'CYNDY LIEW'
    else coalesce(
      nullif(trim(new.raw_user_meta_data->>'full_name'), ''),
      nullif(trim(new.raw_user_meta_data->>'name'), ''),
      nullif(trim(new.raw_user_meta_data->>'display_name'), ''),
      nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
      'New agent'
    )
  end;

  insert into public.profiles (id, full_name, role, is_active)
  values (new.id, v_full_name, case when v_is_hq then 'admin' else 'agent' end, v_is_hq)
  on conflict (id) do update
    set full_name = case when v_is_hq then excluded.full_name else public.profiles.full_name end,
        role = case when v_is_hq then 'admin' else public.profiles.role end,
        is_active = case when v_is_hq then true else public.profiles.is_active end;

  return new;
end;
$$;

-- Promote only matching existing allowlisted profiles if those accounts already exist.
update public.profiles p
set full_name = case lower(u.email)
      when 'terakinabalu@gmail.com' then 'TERA KINABALU SDN BHD'
      when 'kevinlim9909@gmail.com' then 'KEVIN LIM'
      when 'cyndyliew@gmail.com' then 'CYNDY LIEW'
    end,
    role = 'admin',
    is_active = true,
    updated_at = now()
from auth.users u
where u.id = p.id
  and lower(u.email) in (
    'terakinabalu@gmail.com',
    'kevinlim9909@gmail.com',
    'cyndyliew@gmail.com'
  );

commit;
