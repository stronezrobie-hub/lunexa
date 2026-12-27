alter table public.notifications
  drop constraint if exists notifications_kind_check;
alter table public.notifications
  add constraint notifications_kind_check
  check (kind in ('follow','follow_request','like','comment','message'));

create or replace function private.emit_social_notification()
returns trigger
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_recipient uuid;
  v_actor uuid;
  v_post uuid;
  v_kind text;
begin
  if tg_table_name = 'likes' then
    v_actor := new.user_id;
    select p.user_id into v_recipient from public.posts p where p.id = new.post_id;
    v_post := new.post_id;
    v_kind := 'like';
  elsif tg_table_name = 'comments' then
    v_actor := new.user_id;
    select p.user_id into v_recipient from public.posts p where p.id = new.post_id;
    v_post := new.post_id;
    v_kind := 'comment';
  elsif tg_table_name = 'follows' then
    v_actor := new.follower_id;
    v_recipient := new.following_id;
    v_kind := 'follow';
  elsif tg_table_name = 'follow_requests' then
    v_actor := new.requester_id;
    v_recipient := new.target_id;
    v_kind := 'follow_request';
  elsif tg_table_name = 'messages' then
    v_actor := new.sender_id;
    select cm.user_id into v_recipient
    from public.conversation_members cm
    where cm.conversation_id = new.conversation_id
      and cm.user_id <> new.sender_id
    order by cm.joined_at asc
    limit 1;
    v_kind := 'message';
  else
    return new;
  end if;

  if v_recipient is not null and v_actor is not null and v_recipient <> v_actor then
    insert into public.notifications(recipient_id, actor_id, kind, post_id)
    values (v_recipient, v_actor, v_kind, v_post);
  end if;
  return new;
end;
$function$;

revoke all on function private.emit_social_notification() from public, anon, authenticated;

drop trigger if exists notify_follow_request on public.follow_requests;
create trigger notify_follow_request
after insert on public.follow_requests
for each row execute function private.emit_social_notification();

insert into public.notifications(recipient_id, actor_id, kind, post_id)
select fr.target_id, fr.requester_id, 'follow_request', null
from public.follow_requests fr
where fr.status = 'pending'
  and not exists (
    select 1
    from public.notifications n
    where n.recipient_id = fr.target_id
      and n.actor_id = fr.requester_id
      and n.kind = 'follow_request'
  );
