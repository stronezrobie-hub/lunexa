alter table public.posts add column if not exists client_id uuid;
create unique index if not exists posts_client_id_unique on public.posts(client_id) where client_id is not null;
