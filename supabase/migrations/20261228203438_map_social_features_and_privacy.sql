create table if not exists public.map_privacy_settings (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  share_enabled boolean not null default false,
  visibility text not null default 'mutuals' check (visibility in ('mutuals','selected','nobody')),
  active_until timestamptz,
  updated_at timestamptz not null default now()
);
create table if not exists public.map_location_permissions (
  owner_id uuid not null references public.profiles(id) on delete cascade,
  viewer_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (owner_id, viewer_id),
  check (owner_id <> viewer_id)
);
create table if not exists public.map_saved_places (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  detail text not null default '' check (char_length(detail) <= 300),
  category text not null default 'other' check (category in ('food','coffee','shopping','sightseeing','other')),
  latitude double precision not null check (latitude between -90 and 90),
  longitude double precision not null check (longitude between -180 and 180),
  created_at timestamptz not null default now()
);
create index if not exists map_saved_places_user_created_idx on public.map_saved_places(user_id, created_at desc);
create table if not exists public.map_meetups (
  id uuid primary key default gen_random_uuid(),
  organizer_id uuid not null references public.profiles(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 120),
  place_name text not null check (char_length(place_name) between 1 and 160),
  place_detail text not null default '' check (char_length(place_detail) <= 300),
  latitude double precision not null check (latitude between -90 and 90),
  longitude double precision not null check (longitude between -180 and 180),
  starts_at timestamptz not null,
  created_at timestamptz not null default now()
);
create index if not exists map_meetups_organizer_starts_idx on public.map_meetups(organizer_id, starts_at);
create table if not exists public.map_meetup_invites (
  id uuid primary key default gen_random_uuid(),
  meetup_id uuid not null references public.map_meetups(id) on delete cascade,
  inviter_id uuid not null references public.profiles(id) on delete cascade,
  invitee_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending','accepted','declined')),
  created_at timestamptz not null default now(),
  unique (meetup_id, invitee_id),
  check (inviter_id <> invitee_id)
);
create index if not exists map_meetup_invites_invitee_status_idx on public.map_meetup_invites(invitee_id, status, created_at desc);

alter table public.map_privacy_settings enable row level security;
alter table public.map_location_permissions enable row level security;
alter table public.map_saved_places enable row level security;
alter table public.map_meetups enable row level security;
alter table public.map_meetup_invites enable row level security;

drop policy if exists "Map privacy settings visible to owner and mutuals" on public.map_privacy_settings;
create policy "Map privacy settings visible to owner and mutuals" on public.map_privacy_settings
for select to authenticated using (
  user_id = (select auth.uid()) or exists (
    select 1 from public.follows a join public.follows b
      on b.follower_id = a.following_id and b.following_id = a.follower_id
    where a.follower_id = (select auth.uid()) and a.following_id = map_privacy_settings.user_id
  )
);
drop policy if exists "Users manage own map privacy settings" on public.map_privacy_settings;
create policy "Users manage own map privacy settings" on public.map_privacy_settings
for all to authenticated using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));

drop policy if exists "Map permissions visible to involved users" on public.map_location_permissions;
create policy "Map permissions visible to involved users" on public.map_location_permissions
for select to authenticated using (owner_id = (select auth.uid()) or viewer_id = (select auth.uid()));
drop policy if exists "Users manage own map permissions" on public.map_location_permissions;
create policy "Users manage own map permissions" on public.map_location_permissions
for all to authenticated using (owner_id = (select auth.uid()))
with check (owner_id = (select auth.uid()));

drop policy if exists "Users manage own saved map places" on public.map_saved_places;
create policy "Users manage own saved map places" on public.map_saved_places
for all to authenticated using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));

drop policy if exists "Meetups visible to organizer and invitees" on public.map_meetups;
create policy "Meetups visible to organizer and invitees" on public.map_meetups
for select to authenticated using (
  organizer_id = (select auth.uid()) or exists (
    select 1 from public.map_meetup_invites i
    where i.meetup_id = map_meetups.id and i.invitee_id = (select auth.uid())
  )
);
drop policy if exists "Users create own map meetups" on public.map_meetups;
create policy "Users create own map meetups" on public.map_meetups
for insert to authenticated with check (organizer_id = (select auth.uid()));
drop policy if exists "Organizers update own map meetups" on public.map_meetups;
create policy "Organizers update own map meetups" on public.map_meetups
for update to authenticated using (organizer_id = (select auth.uid()))
with check (organizer_id = (select auth.uid()));
drop policy if exists "Organizers delete own map meetups" on public.map_meetups;
create policy "Organizers delete own map meetups" on public.map_meetups
for delete to authenticated using (organizer_id = (select auth.uid()));

drop policy if exists "Meetup invites visible to participants" on public.map_meetup_invites;
create policy "Meetup invites visible to participants" on public.map_meetup_invites
for select to authenticated using (inviter_id = (select auth.uid()) or invitee_id = (select auth.uid()));
drop policy if exists "Organizers invite mutual friends" on public.map_meetup_invites;
create policy "Organizers invite mutual friends" on public.map_meetup_invites
for insert to authenticated with check (
  inviter_id = (select auth.uid())
  and exists (select 1 from public.map_meetups m where m.id = meetup_id and m.organizer_id = (select auth.uid()))
  and exists (
    select 1 from public.follows a join public.follows b
      on b.follower_id = a.following_id and b.following_id = a.follower_id
    where a.follower_id = (select auth.uid()) and a.following_id = invitee_id
  )
);
drop policy if exists "Invitees respond to own meetup invitations" on public.map_meetup_invites;
create policy "Invitees respond to own meetup invitations" on public.map_meetup_invites
for update to authenticated using (invitee_id = (select auth.uid()))
with check (invitee_id = (select auth.uid()) and status in ('accepted','declined'));

drop policy if exists "Users can read permitted friend locations" on public.friend_locations;
create policy "Users can read permitted friend locations" on public.friend_locations
for select to authenticated using (
  user_id = (select auth.uid()) or (
    updated_at > now() - interval '3 minutes'
    and exists (
      select 1 from public.follows a join public.follows b
        on b.follower_id = a.following_id and b.following_id = a.follower_id
      where a.follower_id = (select auth.uid()) and a.following_id = friend_locations.user_id
    )
    and coalesce((select s.share_enabled from public.map_privacy_settings s where s.user_id = friend_locations.user_id), true)
    and coalesce((select s.active_until is null or s.active_until > now() from public.map_privacy_settings s where s.user_id = friend_locations.user_id), true)
    and (
      coalesce((select s.visibility from public.map_privacy_settings s where s.user_id = friend_locations.user_id), 'mutuals') = 'mutuals'
      or (
        coalesce((select s.visibility from public.map_privacy_settings s where s.user_id = friend_locations.user_id), 'mutuals') = 'selected'
        and exists (
          select 1 from public.map_location_permissions p
          where p.owner_id = friend_locations.user_id and p.viewer_id = (select auth.uid())
        )
      )
    )
  )
);