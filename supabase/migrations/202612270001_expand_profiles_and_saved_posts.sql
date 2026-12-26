alter table public.profiles
  add column if not exists website text check (website is null or char_length(website) <= 200),
  add column if not exists location text check (location is null or char_length(location) <= 80),
  add column if not exists pronouns text check (pronouns is null or char_length(pronouns) <= 40),
  add column if not exists cover_url text,
  add column if not exists profile_theme jsonb not null default '{}'::jsonb,
  add column if not exists pinned_post_id uuid references public.posts(id) on delete set null;

create index if not exists posts_created_at_idx on public.posts(created_at desc);
create index if not exists profiles_username_lower_idx on public.profiles(lower(username));

create table if not exists public.saved_posts (
  user_id uuid not null references public.profiles(id) on delete cascade,
  post_id uuid not null references public.posts(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, post_id)
);
alter table public.saved_posts enable row level security;
drop policy if exists "Users read their saved posts" on public.saved_posts;
create policy "Users read their saved posts" on public.saved_posts for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "Users save posts as themselves" on public.saved_posts;
create policy "Users save posts as themselves" on public.saved_posts for insert to authenticated with check ((select auth.uid()) = user_id);
drop policy if exists "Users unsave their own posts" on public.saved_posts;
create policy "Users unsave their own posts" on public.saved_posts for delete to authenticated using ((select auth.uid()) = user_id);
comment on table public.saved_posts is 'Private per-user saved posts collection.';
comment on column public.profiles.profile_theme is 'User-defined public profile presentation settings.';
