update storage.buckets set public=false where id='post-media';
drop policy if exists "Post media files are public" on storage.objects;
create policy "Post media visible to authorized viewers"
on storage.objects for select to authenticated
using (
  bucket_id='post-media'
  and (
    exists (
      select 1 from public.posts p
      where p.media_path=storage.objects.name
        and (
          p.user_id=(select auth.uid())
          or (
            p.visibility='public'
            and exists (select 1 from public.profiles owner where owner.id=p.user_id and owner.is_private=false)
          )
          or exists (
            select 1 from public.follows f
            where f.follower_id=(select auth.uid()) and f.following_id=p.user_id
          )
        )
    )
    or exists (
      select 1 from public.stories s
      where s.media_path=storage.objects.name
        and s.expires_at>now()
        and (
          s.user_id=(select auth.uid())
          or exists (select 1 from public.profiles owner where owner.id=s.user_id and owner.is_private=false)
          or exists (
            select 1 from public.follows f
            where f.follower_id=(select auth.uid()) and f.following_id=s.user_id
          )
        )
    )
  )
);
