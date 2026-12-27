-- Follow requests for private accounts and per-post visibility.
create table if not exists public.follow_requests (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid not null references public.profiles(id) on delete cascade,
  target_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending','accepted','declined')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint follow_requests_not_self check (requester_id <> target_id)
);
create unique index if not exists follow_requests_one_pending_pair
  on public.follow_requests(requester_id,target_id) where status='pending';
create index if not exists follow_requests_target_pending
  on public.follow_requests(target_id,created_at desc) where status='pending';
alter table public.follow_requests enable row level security;
create policy "Participants can read their follow requests"
  on public.follow_requests for select to authenticated
  using ((select auth.uid())=requester_id or (select auth.uid())=target_id);
create policy "Users can request private profiles"
  on public.follow_requests for insert to authenticated
  with check (
    (select auth.uid())=requester_id
    and exists (select 1 from public.profiles p where p.id=target_id and p.is_private=true)
    and not exists (select 1 from public.follows f where f.follower_id=requester_id and f.following_id=target_id)
  );
create policy "Targets can decide pending requests"
  on public.follow_requests for update to authenticated
  using ((select auth.uid())=target_id and status='pending')
  with check ((select auth.uid())=target_id and status in ('accepted','declined'));
create policy "Requesters can cancel pending requests"
  on public.follow_requests for delete to authenticated
  using ((select auth.uid())=requester_id and status='pending');

create or replace function private.materialize_accepted_follow()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if old.status='pending' and new.status='accepted' then
    insert into public.follows(follower_id,following_id)
    values (new.requester_id,new.target_id)
    on conflict (follower_id,following_id) do nothing;
  end if;
  return new;
end;
$$;
revoke all on function private.materialize_accepted_follow() from public, anon, authenticated;
drop trigger if exists follow_request_accepted on public.follow_requests;
create trigger follow_request_accepted after update of status on public.follow_requests
for each row execute function private.materialize_accepted_follow();

alter table public.posts
  add column if not exists visibility text not null default 'followers';
alter table public.posts
  drop constraint if exists posts_visibility_check;
alter table public.posts
  add constraint posts_visibility_check check (visibility in ('public','followers','private'));
update public.posts set visibility='public' where visibility='followers' and created_at < now();

drop policy if exists "Posts visible according to profile privacy" on public.posts;
create policy "Posts visible according to post and account privacy"
on public.posts for select to authenticated
using (
  user_id=(select auth.uid())
  or (
    visibility='public'
    and exists (select 1 from public.profiles p where p.id=posts.user_id and p.is_private=false)
  )
  or (
    visibility='followers'
    and exists (select 1 from public.follows f where f.follower_id=(select auth.uid()) and f.following_id=posts.user_id)
  )
);
