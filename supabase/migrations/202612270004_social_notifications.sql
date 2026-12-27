-- Social notification events: likes, comments, follows and direct messages.
create or replace function private.emit_social_notification()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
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
$$;

revoke all on function private.emit_social_notification() from public, anon, authenticated;

drop trigger if exists notify_post_like on public.likes;
create trigger notify_post_like after insert on public.likes
for each row execute function private.emit_social_notification();

drop trigger if exists notify_post_comment on public.comments;
create trigger notify_post_comment after insert on public.comments
for each row execute function private.emit_social_notification();

drop trigger if exists notify_new_follow on public.follows;
create trigger notify_new_follow after insert on public.follows
for each row execute function private.emit_social_notification();

drop trigger if exists notify_new_message on public.messages;
create trigger notify_new_message after insert on public.messages
for each row execute function private.emit_social_notification();

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'notifications'
  ) then
    alter publication supabase_realtime add table public.notifications;
  end if;
end $$;

create index if not exists notifications_recipient_created_idx
on public.notifications(recipient_id, created_at desc);

create index if not exists notifications_unread_idx
on public.notifications(recipient_id, created_at desc)
where read_at is null;
