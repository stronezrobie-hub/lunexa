-- Restrict private profile discovery at the database boundary.
-- Public profiles remain discoverable; private profiles are visible only to their owner
-- and accepted followers. RLS protects rows, while public profile fields remain part
-- of the public profile product experience.
drop policy if exists "Profiles are visible to authenticated users" on public.profiles;
create policy "Profiles are visible according to privacy"
on public.profiles
for select
to authenticated
using (
  id = (select auth.uid())
  or is_private = false
  or exists (
    select 1
    from public.follows f
    where f.follower_id = (select auth.uid())
      and f.following_id = profiles.id
  )
);
