-- Consolidate overlapping map policies, optimize auth.uid() evaluation, and index all uncovered foreign keys.
drop policy if exists "Map permissions visible to involved users" on public.map_location_permissions;
drop policy if exists "Users manage own map permissions" on public.map_location_permissions;
create policy "Map permissions visible to involved users" on public.map_location_permissions
for select to authenticated using (owner_id = (select auth.uid()) or viewer_id = (select auth.uid()));
create policy "Users create own map permissions" on public.map_location_permissions
for insert to authenticated with check (owner_id = (select auth.uid()));
create policy "Users update own map permissions" on public.map_location_permissions
for update to authenticated using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy "Users delete own map permissions" on public.map_location_permissions
for delete to authenticated using (owner_id = (select auth.uid()));

drop policy if exists "Map privacy settings visible to owner and mutuals" on public.map_privacy_settings;
drop policy if exists "Users manage own map privacy settings" on public.map_privacy_settings;
create policy "Map privacy settings visible to owner and mutuals" on public.map_privacy_settings
for select to authenticated using (
  user_id = (select auth.uid())
  or exists (
    select 1 from public.follows a
    join public.follows b on b.follower_id = a.following_id and b.following_id = a.follower_id
    where a.follower_id = (select auth.uid()) and a.following_id = map_privacy_settings.user_id
  )
);
create policy "Users create own map privacy settings" on public.map_privacy_settings
for insert to authenticated with check (user_id = (select auth.uid()));
create policy "Users update own map privacy settings" on public.map_privacy_settings
for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "Users delete own map privacy settings" on public.map_privacy_settings
for delete to authenticated using (user_id = (select auth.uid()));

-- Convert raw auth.uid() calls in policies to initplan-friendly scalar subqueries.
do $$
declare p record; q text; w text; roles_sql text; create_sql text;
begin
  for p in select schemaname, tablename, policyname, permissive, roles, cmd, qual, with_check
           from pg_policies where schemaname = 'public'
  loop
    q := p.qual; w := p.with_check;
    if q is not null and q ~* 'auth\\.uid\\(\\)' and q !~* 'select[[:space:]]+auth\\.uid\\(\\)' then
      q := regexp_replace(q, 'auth\\.uid\\(\\)', '(select auth.uid())', 'gi');
    end if;
    if w is not null and w ~* 'auth\\.uid\\(\\)' and w !~* 'select[[:space:]]+auth\\.uid\\(\\)' then
      w := regexp_replace(w, 'auth\\.uid\\(\\)', '(select auth.uid())', 'gi');
    end if;
    if q is not distinct from p.qual and w is not distinct from p.with_check then continue; end if;
    select string_agg(quote_ident(r), ', ') into roles_sql from unnest(p.roles) r;
    execute format('drop policy %I on %I.%I', p.policyname, p.schemaname, p.tablename);
    create_sql := format('create policy %I on %I.%I as %s for %s to %s',
      p.policyname, p.schemaname, p.tablename, lower(p.permissive), p.cmd, roles_sql);
    if q is not null then create_sql := create_sql || format(' using (%s)', q); end if;
    if w is not null then create_sql := create_sql || format(' with check (%s)', w); end if;
    execute create_sql;
  end loop;
end $$;

create index if not exists announcements_created_by_idx on public.announcements (created_by);
create index if not exists close_friends_friend_id_idx on public.close_friends (friend_id);
create index if not exists comments_user_id_idx on public.comments (user_id);
create index if not exists communities_owner_id_idx on public.communities (owner_id);
create index if not exists community_members_user_id_idx on public.community_members (user_id);
create index if not exists community_posts_author_id_idx on public.community_posts (author_id);
create index if not exists community_posts_community_id_idx on public.community_posts (community_id);
create index if not exists conversations_created_by_idx on public.conversations (created_by);
create index if not exists likes_post_id_idx on public.likes (post_id);
create index if not exists map_location_permissions_viewer_id_idx on public.map_location_permissions (viewer_id);
create index if not exists map_meetup_invites_inviter_id_idx on public.map_meetup_invites (inviter_id);
create index if not exists messages_sender_id_idx on public.messages (sender_id);
create index if not exists notifications_actor_id_idx on public.notifications (actor_id);
create index if not exists notifications_post_id_idx on public.notifications (post_id);
create index if not exists notifications_related_id_idx on public.notifications (related_id);
create index if not exists profiles_pinned_post_id_idx on public.profiles (pinned_post_id);
create index if not exists reports_comment_id_idx on public.reports (comment_id);
create index if not exists reports_post_id_idx on public.reports (post_id);
create index if not exists reports_reporter_id_idx on public.reports (reporter_id);
create index if not exists reports_target_user_id_idx on public.reports (target_user_id);
create index if not exists reposts_post_id_idx on public.reposts (post_id);
create index if not exists saved_posts_post_id_idx on public.saved_posts (post_id);
create index if not exists story_reactions_user_id_idx on public.story_reactions (user_id);
create index if not exists story_replies_user_id_idx on public.story_replies (user_id);
