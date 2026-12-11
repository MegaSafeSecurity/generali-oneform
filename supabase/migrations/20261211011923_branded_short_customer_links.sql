alter table public.guest_links add column if not exists short_code_hash text;  
create unique index if not exists guest_links_short_code_hash_uidx on public.guest_links(short_code_hash) where short_code_hash is not null;  
