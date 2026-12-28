-- Consolidate permissive policies without changing their effective access rules.
-- PostgreSQL combines permissive policies with OR, so duplicates with different
-- predicates can unintentionally widen access. Each replacement below is the
-- exact union of the previously active policies for that table/action.

drop policy if exists "Posts visible according to post and account privacy" on public.posts;
drop policy if exists "Users read visible posts" on public.posts;
create policy "Posts visible according to post and account privacy"
on public.posts for select to authenticated
using (
  user_id = (select auth.uid())
  or (
    visibility = 'public'
    and not exists (
      select 1 from public.profiles p
      where p.id = posts.user_id and p.is_private
    )
  )
  or (
    visibility = 'followers'
    and exists (
      select 1 from public.follows f
      where f.follower_id = (select auth.uid())
        and f.following_id = posts.user_id
    )
  )
  or (
    visibility = 'close_friends'
    and private.is_close_friend(user_id, (select auth.uid()))
  )
);

drop policy if exists "Comments visible with their post" on public.comments;
drop policy if exists "Users read comments on visible posts" on public.comments;
create policy "Users read comments on visible posts"
on public.comments for select to authenticated
using (
  exists (select 1 from public.posts p where p.id = comments.post_id)
);

drop policy if exists "Conversation members can read conversations" on public.conversations;
drop policy if exists "Members can read conversations" on public.conversations;
create policy "Members can read conversations"
on public.conversations for select to authenticated
using (private.is_conversation_member(id));

drop policy if exists "Mutual followers can see fresh shared locations" on public.friend_locations;
drop policy if exists "Users can read their own location" on public.friend_locations;
create policy "Users can read permitted friend locations"
on public.friend_locations for select to authenticated
using (
  user_id = (select auth.uid())
  or (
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
  )
);

drop policy if exists "Moderators review reports" on public.reports;
drop policy if exists "Users view their own reports" on public.reports;
create policy "Reporters and moderators can read reports"
on public.reports for select to authenticated
using (
  reporter_id = (select auth.uid())
  or (select (auth.jwt() -> 'app_metadata' ->> 'role')) = 'moderator'
);

-- This RPC intentionally remains SECURITY DEFINER: table privileges and RLS
-- prevent clients from inserting other members directly. The function pins
-- search_path, requires auth.uid(), validates every participant, caps groups,
-- and is executable only by authenticated/service_role (never PUBLIC or anon).
revoke all on function public.create_conversation(uuid[], text) from public, anon;
grant execute on function public.create_conversation(uuid[], text) to authenticated, service_role;
comment on function public.create_conversation(uuid[], text) is
  'Authenticated-only conversation creation RPC. SECURITY DEFINER is required because direct membership writes are revoked; validates auth.uid(), participant existence and group size, with an empty pinned search_path.';
