-- Lunexa social expansion: threaded comments, group conversation metadata and private reports.
alter table public.comments
  add column if not exists parent_comment_id uuid references public.comments(id) on delete cascade;
create index if not exists comments_parent_created_idx on public.comments(parent_comment_id, created_at asc);

create or replace function private.validate_comment_parent()
returns trigger language plpgsql set search_path = ''
as $$
begin
  if new.parent_comment_id is not null and not exists (
    select 1 from public.comments parent
    where parent.id = new.parent_comment_id and parent.post_id = new.post_id
  ) then
    raise exception 'Parent comment must belong to the same post';
  end if;
  return new;
end;
$$;
revoke all on function private.validate_comment_parent() from public, anon, authenticated;
drop trigger if exists comments_validate_parent on public.comments;
create trigger comments_validate_parent before insert or update of parent_comment_id, post_id
on public.comments for each row execute function private.validate_comment_parent();

alter table public.conversations add column if not exists title text check (title is null or char_length(title) between 1 and 80);
create index if not exists conversation_members_user_idx on public.conversation_members(user_id, joined_at desc);

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  target_type text not null check (target_type in ('post','profile','comment')),
  post_id uuid references public.posts(id) on delete cascade,
  target_user_id uuid references public.profiles(id) on delete cascade,
  comment_id uuid references public.comments(id) on delete cascade,
  reason text not null check (reason in ('spam','harassment','hate','nudity','violence','scam','copyright','other')),
  details text check (details is null or char_length(details) <= 1200),
  status text not null default 'open' check (status in ('open','reviewed','actioned','dismissed')),
  created_at timestamptz not null default now(),
  constraint reports_target_check check (
    (target_type='post' and post_id is not null and target_user_id is null and comment_id is null)
    or (target_type='profile' and target_user_id is not null and post_id is null and comment_id is null)
    or (target_type='comment' and comment_id is not null and post_id is null and target_user_id is null)
  ),
  constraint reports_no_self_report check (
    (target_type <> 'profile' or target_user_id <> reporter_id)
  )
);
alter table public.reports enable row level security;
drop policy if exists "Users submit reports as themselves" on public.reports;
create policy "Users submit reports as themselves" on public.reports
for insert to authenticated with check ((select auth.uid())=reporter_id);
drop policy if exists "Users view their own reports" on public.reports;
create policy "Users view their own reports" on public.reports
for select to authenticated using ((select auth.uid())=reporter_id);
grant select,insert on public.reports to authenticated;
create index if not exists reports_status_created_idx on public.reports(status, created_at desc);

-- Message notifications fan out to every other conversation member, including group chats.
create or replace function private.emit_social_notification()
returns trigger language plpgsql security definer set search_path = ''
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
    v_post := new.post_id; v_kind := 'like';
  elsif tg_table_name = 'comments' then
    v_actor := new.user_id;
    select p.user_id into v_recipient from public.posts p where p.id = new.post_id;
    v_post := new.post_id; v_kind := 'comment';
  elsif tg_table_name = 'follows' then
    v_actor := new.follower_id; v_recipient := new.following_id; v_kind := 'follow';
  elsif tg_table_name = 'messages' then
    v_actor := new.sender_id; v_kind := 'message';
    for v_recipient in
      select cm.user_id from public.conversation_members cm
      where cm.conversation_id = new.conversation_id and cm.user_id <> new.sender_id
    loop
      insert into public.notifications(recipient_id, actor_id, kind)
      values (v_recipient, v_actor, v_kind);
    end loop;
    return new;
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

do $$
begin
  if not exists (select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='messages') then
    alter publication supabase_realtime add table public.messages;
  end if;
end $$;
