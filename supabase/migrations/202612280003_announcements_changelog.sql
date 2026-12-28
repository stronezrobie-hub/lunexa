create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 3 and 120),
  summary text not null check (char_length(summary) between 3 and 240),
  body text not null default '',
  category text not null default 'update' check (category in ('feature','improvement','fix','update')),
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  published_at timestamptz
);

create table if not exists public.announcement_reads (
  announcement_id uuid not null references public.announcements(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  read_at timestamptz not null default now(),
  primary key (announcement_id, user_id)
);

create index if not exists announcements_published_idx
  on public.announcements(published_at desc)
  where published_at is not null;
create index if not exists announcement_reads_user_idx
  on public.announcement_reads(user_id, announcement_id);

alter table public.announcements enable row level security;
alter table public.announcement_reads enable row level security;

revoke all on table public.announcements from anon, authenticated;
revoke all on table public.announcement_reads from anon, authenticated;

drop policy if exists "Users can read published announcements" on public.announcements;
create policy "Users can read published announcements"
  on public.announcements for select to authenticated
  using (published_at is not null or (auth.jwt() -> 'app_metadata' ->> 'role') = 'moderator');

drop policy if exists "Moderators can create announcements" on public.announcements;
create policy "Moderators can create announcements"
  on public.announcements for insert to authenticated
  with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'moderator' and created_by = auth.uid());

drop policy if exists "Moderators can update announcements" on public.announcements;
create policy "Moderators can update announcements"
  on public.announcements for update to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'moderator')
  with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'moderator');

drop policy if exists "Moderators can delete announcements" on public.announcements;
create policy "Moderators can delete announcements"
  on public.announcements for delete to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'moderator');

drop policy if exists "Users can read own announcement receipts" on public.announcement_reads;
create policy "Users can read own announcement receipts"
  on public.announcement_reads for select to authenticated
  using (user_id = auth.uid());

drop policy if exists "Users can mark own announcements as read" on public.announcement_reads;
create policy "Users can mark own announcements as read"
  on public.announcement_reads for insert to authenticated
  with check (user_id = auth.uid());

drop policy if exists "Users can update own announcement receipts" on public.announcement_reads;
create policy "Users can update own announcement receipts"
  on public.announcement_reads for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

grant select, insert, update, delete on public.announcements to authenticated;
grant select, insert, update on public.announcement_reads to authenticated;
