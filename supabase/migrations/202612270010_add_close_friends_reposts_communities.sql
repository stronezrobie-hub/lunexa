-- Close friends, reposts and communities for Lunexa.
create table if not exists public.close_friends (
 owner_id uuid not null references public.profiles(id) on delete cascade,
 friend_id uuid not null references public.profiles(id) on delete cascade,
 created_at timestamptz not null default now(),
 primary key(owner_id,friend_id), check(owner_id<>friend_id)
);
alter table public.close_friends enable row level security;
create policy "Users manage their close friends" on public.close_friends for all to authenticated
using((select auth.uid())=owner_id) with check((select auth.uid())=owner_id);
create or replace function private.is_close_friend(p_owner_id uuid,p_viewer_id uuid)
returns boolean language sql stable security definer set search_path=''
as $$ select p_viewer_id=auth.uid() and exists(select 1 from public.close_friends cf where cf.owner_id=p_owner_id and cf.friend_id=p_viewer_id); $$;
revoke all on function private.is_close_friend(uuid,uuid) from public,anon;
grant execute on function private.is_close_friend(uuid,uuid) to authenticated;
alter table public.posts drop constraint if exists posts_visibility_check;
alter table public.posts add constraint posts_visibility_check check(visibility in('public','followers','close_friends','private'));
drop policy if exists "Posts visible to authenticated users" on public.posts;
drop policy if exists "Users read visible posts" on public.posts;
create policy "Users read visible posts" on public.posts for select to authenticated using(
 user_id=(select auth.uid()) or
 (visibility='public' and not exists(select 1 from public.profiles p where p.id=posts.user_id and p.is_private)) or
 (visibility='followers' and exists(select 1 from public.follows f where f.follower_id=(select auth.uid()) and f.following_id=posts.user_id)) or
 (visibility='close_friends' and private.is_close_friend(posts.user_id,(select auth.uid())))
);
create table if not exists public.reposts(
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references public.profiles(id) on delete cascade,
 post_id uuid not null references public.posts(id) on delete cascade,
 created_at timestamptz not null default now(), unique(user_id,post_id)
);
alter table public.reposts enable row level security;
create policy "Reposts visible with source post" on public.reposts for select to authenticated using(exists(select 1 from public.posts p where p.id=post_id));
create policy "Users create own reposts" on public.reposts for insert to authenticated with check((select auth.uid())=user_id and exists(select 1 from public.posts p where p.id=post_id and p.user_id<>(select auth.uid())));
create policy "Users delete own reposts" on public.reposts for delete to authenticated using((select auth.uid())=user_id);
create table if not exists public.communities(
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references public.profiles(id) on delete cascade,
 name text not null check(char_length(name) between 3 and 60),
 slug text not null unique check(slug ~ '^[a-z0-9-]{3,60}$'),
 description text not null default '' check(char_length(description)<=500),
 is_private boolean not null default false, created_at timestamptz not null default now()
);
create table if not exists public.community_members(
 community_id uuid not null references public.communities(id) on delete cascade,
 user_id uuid not null references public.profiles(id) on delete cascade,
 role text not null default 'member' check(role in('owner','moderator','member')),
 status text not null default 'active' check(status in('active','pending')),
 joined_at timestamptz not null default now(), primary key(community_id,user_id)
);
create table if not exists public.community_posts(
 id uuid primary key default gen_random_uuid(),
 community_id uuid not null references public.communities(id) on delete cascade,
 author_id uuid not null references public.profiles(id) on delete cascade,
 body text not null check(char_length(body) between 1 and 5000),
 created_at timestamptz not null default now()
);
alter table public.communities enable row level security;
alter table public.community_members enable row level security;
alter table public.community_posts enable row level security;
create or replace function private.is_active_community_member(p_community_id uuid,p_user_id uuid default auth.uid())
returns boolean language sql stable security definer set search_path=''
as $$ select p_user_id=auth.uid() and exists(select 1 from public.community_members cm where cm.community_id=p_community_id and cm.user_id=p_user_id and cm.status='active'); $$;
revoke all on function private.is_active_community_member(uuid,uuid) from public,anon;
grant execute on function private.is_active_community_member(uuid,uuid) to authenticated;
create policy "Public communities or members can view" on public.communities for select to authenticated using(not is_private or private.is_active_community_member(id));
create policy "Users create communities" on public.communities for insert to authenticated with check((select auth.uid())=owner_id);
create policy "Owners update communities" on public.communities for update to authenticated using((select auth.uid())=owner_id) with check((select auth.uid())=owner_id);
create policy "Owners delete communities" on public.communities for delete to authenticated using((select auth.uid())=owner_id);
create policy "Members view own membership" on public.community_members for select to authenticated using((select auth.uid())=user_id or exists(select 1 from public.communities c where c.id=community_id and c.owner_id=(select auth.uid())));
create policy "Users join public communities" on public.community_members for insert to authenticated with check((select auth.uid())=user_id and exists(select 1 from public.communities c where c.id=community_id and not c.is_private));
create policy "Users leave communities" on public.community_members for delete to authenticated using((select auth.uid())=user_id);
create policy "Community members publish" on public.community_posts for insert to authenticated with check((select auth.uid())=author_id and private.is_active_community_member(community_id));
create policy "Members read community posts" on public.community_posts for select to authenticated using(private.is_active_community_member(community_id));
create policy "Authors delete own community posts" on public.community_posts for delete to authenticated using((select auth.uid())=author_id);
grant select,insert,delete on public.close_friends to authenticated;
grant select,insert,delete on public.reposts to authenticated;
grant select,insert,update,delete on public.communities to authenticated;
grant select,insert,delete on public.community_members to authenticated;
grant select,insert,delete on public.community_posts to authenticated;

-- Community owners must be able to create their initial owner membership,
-- including for private communities.
drop policy if exists "Users join public communities" on public.community_members;
create policy "Users join public communities or own new community" on public.community_members
for insert to authenticated with check (
 (select auth.uid())=user_id and (
   exists(select 1 from public.communities c where c.id=community_id and not c.is_private)
   or exists(select 1 from public.communities c where c.id=community_id and c.owner_id=(select auth.uid()))
 )
);

-- Prevent users from assigning themselves moderator/owner roles in public groups.
drop policy if exists "Users join public communities" on public.community_members;
drop policy if exists "Users join public communities or own new community" on public.community_members;
create policy "Users join public communities or own new community" on public.community_members
for insert to authenticated with check (
 (select auth.uid())=user_id and status='active' and (
   (role='member' and exists(select 1 from public.communities c where c.id=community_id and not c.is_private))
   or (role='owner' and exists(select 1 from public.communities c where c.id=community_id and c.owner_id=(select auth.uid())))
 )
);
drop policy if exists "Users leave communities" on public.community_members;
create policy "Members leave communities" on public.community_members for delete to authenticated
using ((select auth.uid())=user_id and role <> 'owner');
