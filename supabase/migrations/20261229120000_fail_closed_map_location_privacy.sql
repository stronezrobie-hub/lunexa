-- Fail closed: users without an explicit map privacy row must never expose location.
-- Existing UI creates/updates this row before publishing a location.
drop policy if exists "Users can read permitted friend locations" on public.friend_locations;
create policy "Users can read permitted friend locations"
on public.friend_locations
for select
to authenticated
using (
  user_id = (select auth.uid())
  or (
    updated_at > now() - interval '3 minutes'
    and exists (
      select 1
      from public.follows a
      join public.follows b
        on b.follower_id = a.following_id
       and b.following_id = a.follower_id
      where a.follower_id = (select auth.uid())
        and a.following_id = friend_locations.user_id
    )
    and coalesce(
      (select s.share_enabled
       from public.map_privacy_settings s
       where s.user_id = friend_locations.user_id),
      false
    )
    and coalesce(
      (select s.active_until is null or s.active_until > now()
       from public.map_privacy_settings s
       where s.user_id = friend_locations.user_id),
      false
    )
    and (
      coalesce(
        (select s.visibility
         from public.map_privacy_settings s
         where s.user_id = friend_locations.user_id),
        'nobody'
      ) = 'mutuals'
      or (
        coalesce(
          (select s.visibility
           from public.map_privacy_settings s
           where s.user_id = friend_locations.user_id),
          'nobody'
        ) = 'selected'
        and exists (
          select 1
          from public.map_location_permissions p
          where p.owner_id = friend_locations.user_id
            and p.viewer_id = (select auth.uid())
        )
      )
    )
  )
);
