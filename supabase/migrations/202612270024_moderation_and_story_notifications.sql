alter table public.notifications drop constraint if exists notifications_kind_check;
alter table public.notifications add constraint notifications_kind_check
check (kind in ('follow','follow_request','like','comment','message','story_reply','story_reaction'));

create or replace function private.emit_social_notification()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare v_recipient uuid; v_actor uuid; v_post uuid; v_kind text;
begin
  if tg_table_name = 'likes' then
    v_actor:=new.user_id; select p.user_id into v_recipient from public.posts p where p.id=new.post_id; v_post:=new.post_id; v_kind:='like';
  elsif tg_table_name = 'comments' then
    v_actor:=new.user_id; select p.user_id into v_recipient from public.posts p where p.id=new.post_id; v_post:=new.post_id; v_kind:='comment';
  elsif tg_table_name = 'follows' then
    v_actor:=new.follower_id; v_recipient:=new.following_id; v_kind:='follow';
  elsif tg_table_name = 'follow_requests' then
    v_actor:=new.requester_id; v_recipient:=new.target_id; v_kind:='follow_request';
  elsif tg_table_name = 'messages' then
    v_actor:=new.sender_id; v_kind:='message';
    for v_recipient in select cm.user_id from public.conversation_members cm where cm.conversation_id=new.conversation_id and cm.user_id<>new.sender_id
    loop insert into public.notifications(recipient_id,actor_id,kind) values(v_recipient,v_actor,v_kind); end loop;
    return new;
  elsif tg_table_name = 'story_replies' then
    v_actor:=new.user_id; select s.user_id into v_recipient from public.stories s where s.id=new.story_id; v_kind:='story_reply';
  elsif tg_table_name = 'story_reactions' then
    v_actor:=new.user_id; select s.user_id into v_recipient from public.stories s where s.id=new.story_id; v_kind:='story_reaction';
  else return new;
  end if;
  if v_recipient is not null and v_actor is not null and v_recipient<>v_actor then
    insert into public.notifications(recipient_id,actor_id,kind,post_id) values(v_recipient,v_actor,v_kind,v_post);
  end if;
  return new;
end;
$$;
revoke all on function private.emit_social_notification() from public,anon,authenticated;
drop trigger if exists notify_story_reply on public.story_replies;
create trigger notify_story_reply after insert on public.story_replies for each row execute function private.emit_social_notification();
drop trigger if exists notify_story_reaction on public.story_reactions;
create trigger notify_story_reaction after insert on public.story_reactions for each row execute function private.emit_social_notification();

drop policy if exists "Moderators review reports" on public.reports;
create policy "Moderators review reports" on public.reports for select to authenticated
using ((select auth.jwt()->'app_metadata'->>'role')='moderator');
drop policy if exists "Moderators update reports" on public.reports;
create policy "Moderators update reports" on public.reports for update to authenticated
using ((select auth.jwt()->'app_metadata'->>'role')='moderator')
with check ((select auth.jwt()->'app_metadata'->>'role')='moderator');
grant update on public.reports to authenticated;
