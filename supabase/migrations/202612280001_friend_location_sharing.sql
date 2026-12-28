create table if not exists public.friend_locations (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  latitude double precision not null check (latitude between -90 and 90),
  longitude double precision not null check (longitude between -180 and 180),
  updated_at timestamptz not null default now()
);

create index if not exists friend_locations_updated_at_idx
  on public.friend_locations (updated_at desc);

alter table public.friend_locations enable row level security;

revoke all on table public.friend_locations from anon, authenticated;
grant select, insert, update, delete on table public.friend_locations to authenticated;

create policy "Users can read their own location"
  on public.friend_locations for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "Mutual followers can see fresh shared locations"
  on public.friend_locations for select
  to authenticated
  using (
    updated_at > now() - interval '3 minutes'
    and exists (
      select 1
      from public.follows outgoing
      join public.follows incoming
        on incoming.follower_id = outgoing.following_id
       and incoming.following_id = outgoing.follower_id
      where outgoing.follower_id = (select auth.uid())
        and outgoing.following_id = friend_locations.user_id
    )
  );

create policy "Users can publish their own location"
  on public.friend_locations for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Users can update their own location"
  on public.friend_locations for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Users can stop sharing their own location"
  on public.friend_locations for delete
  to authenticated
  using ((select auth.uid()) = user_id);
