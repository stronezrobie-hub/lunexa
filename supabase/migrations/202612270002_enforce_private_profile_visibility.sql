-- Enforce profile privacy for profile and post reads.

drop policy if exists "Profiles are visible to authenticated users" on public.profiles;
create policy "Profiles are visible according to privacy" on public.profiles
for select to authenticated using (
  id = (select auth.uid())
  or is_private = false
  or exists (
    select 1 from public.follows f
    where f.follower_id = (select auth.uid()) and f.following_id = profiles.id
  )
);

drop policy if exists "Posts visible to authenticated users" on public.posts;
create policy "Posts visible according to profile privacy" on public.posts
for select to authenticated using (
  exists (
    select 1 from public.profiles p
    where p.id = posts.user_id
      and (
        p.id = (select auth.uid())
        or p.is_private = false
        or exists (
          select 1 from public.follows f
          where f.follower_id = (select auth.uid()) and f.following_id = p.id
        )
      )
  )
);

drop policy if exists "Likes visible to authenticated users" on public.likes;
create policy "Likes visible with their post" on public.likes
for select to authenticated using (
  exists (select 1 from public.posts p where p.id = likes.post_id)
);

drop policy if exists "Comments visible to authenticated users" on public.comments;
create policy "Comments visible with their post" on public.comments
for select to authenticated using (
  exists (select 1 from public.posts p where p.id = comments.post_id)
);
