-- Persist reposts of the built-in demo feed without pretending they are real posts.
-- Real reposts continue to reference posts.id; demo reposts store an immutable source snapshot.
alter table public.reposts alter column post_id drop not null;
alter table public.reposts add column if not exists source_demo_id text;
alter table public.reposts add column if not exists source_username text;
alter table public.reposts add column if not exists source_display_name text;
alter table public.reposts add column if not exists source_avatar_url text;
alter table public.reposts add column if not exists source_caption text;
alter table public.reposts add column if not exists source_media_url text;
alter table public.reposts add column if not exists source_media_type text;
create unique index if not exists reposts_user_demo_source_unique on public.reposts(user_id, source_demo_id) where source_demo_id is not null;
alter table public.reposts drop constraint if exists reposts_source_check;
alter table public.reposts add constraint reposts_source_check check (
 (post_id is not null and source_demo_id is null) or
 (post_id is null and source_demo_id is not null and source_username is not null)
);
drop policy if exists "Reposts visible with source post" on public.reposts;
create policy "Users read own reposts or visible source reposts" on public.reposts for select to authenticated
using (user_id=(select auth.uid()) or (post_id is not null and exists(select 1 from public.posts p where p.id=post_id)));
drop policy if exists "Users create own reposts" on public.reposts;
create policy "Users create own reposts" on public.reposts for insert to authenticated
with check (
 (select auth.uid())=user_id and (
  (post_id is not null and source_demo_id is null and exists(select 1 from public.posts p where p.id=post_id and p.user_id<>(select auth.uid())))
  or
  (post_id is null and source_demo_id is not null and source_username is not null and char_length(source_demo_id)<=80 and char_length(source_username)<=40 and char_length(coalesce(source_caption,''))<=2200)
 )
);
