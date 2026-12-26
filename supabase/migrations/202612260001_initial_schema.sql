-- Lunexa initial database schema
-- Run this migration in the dedicated Lunexa Supabase project.

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null unique check (char_length(username) between 3 and 24),
  display_name text check (display_name is null or char_length(display_name) <= 60),
  bio text check (bio is null or char_length(bio) <= 160),
  avatar_url text,
  is_private boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.user_themes (
  user_id uuid primary key references auth.users(id) on delete cascade,
  theme_name text not null default 'Aurora',
  mode text not null default 'dark' check (mode in ('dark', 'light')),
  background_color text not null default '#0b0a10',
  surface_color text not null default '#181521',
  text_color text not null default '#f7f4fb',
  accent_color text not null default '#bd8cff',
  secondary_color text not null default '#71cfff',
  tertiary_color text not null default '#ff8fc7',
  gradient jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  caption text check (caption is null or char_length(caption) <= 2200),
  media_path text,
  media_type text check (media_type is null or media_type in ('image', 'video')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.follows (
  follower_id uuid not null references public.profiles(id) on delete cascade,
  following_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower_id, following_id),
  check (follower_id <> following_id)
);

create table if not exists public.likes (
  user_id uuid not null references public.profiles(id) on delete cascade,
  post_id uuid not null references public.posts(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, post_id)
);

create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 1200),
  created_at timestamptz not null default now()
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid not null references public.profiles(id) on delete cascade,
  actor_id uuid references public.profiles(id) on delete set null,
  kind text not null check (kind in ('follow', 'like', 'comment', 'message')),
  post_id uuid references public.posts(id) on delete cascade,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now()
);

create table if not exists public.conversation_members (
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (conversation_id, user_id)
);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 5000),
  created_at timestamptz not null default now(),
  read_at timestamptz
);

create index if not exists posts_user_created_idx on public.posts(user_id, created_at desc);
create index if not exists comments_post_created_idx on public.comments(post_id, created_at asc);
create index if not exists messages_conversation_created_idx on public.messages(conversation_id, created_at asc);
create index if not exists notifications_recipient_created_idx on public.notifications(recipient_id, created_at desc);
create index if not exists follows_following_idx on public.follows(following_id);

alter table public.profiles enable row level security;
alter table public.user_themes enable row level security;
alter table public.posts enable row level security;
alter table public.follows enable row level security;
alter table public.likes enable row level security;
alter table public.comments enable row level security;
alter table public.notifications enable row level security;
alter table public.conversations enable row level security;
alter table public.conversation_members enable row level security;
alter table public.messages enable row level security;

-- SECURITY DEFINER avoids recursive RLS evaluation when checking membership.
create or replace function public.is_conversation_member(p_conversation_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.conversation_members cm
    where cm.conversation_id = p_conversation_id and cm.user_id = auth.uid()
  );
$$;


-- Profiles are readable by authenticated users; each user controls their own profile.
create policy "Profiles are visible to authenticated users" on public.profiles
for select to authenticated using (true);
create policy "Users create their own profile" on public.profiles
for insert to authenticated with check (auth.uid() = id);
create policy "Users update their own profile" on public.profiles
for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);

create policy "Users read their own theme" on public.user_themes
for select to authenticated using (auth.uid() = user_id);
create policy "Users create their own theme" on public.user_themes
for insert to authenticated with check (auth.uid() = user_id);
create policy "Users update their own theme" on public.user_themes
for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Posts visible to authenticated users" on public.posts
for select to authenticated using (true);
create policy "Users create their own posts" on public.posts
for insert to authenticated with check (auth.uid() = user_id);
create policy "Users update their own posts" on public.posts
for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users delete their own posts" on public.posts
for delete to authenticated using (auth.uid() = user_id);

create policy "Follows visible to authenticated users" on public.follows
for select to authenticated using (true);
create policy "Users follow as themselves" on public.follows
for insert to authenticated with check (auth.uid() = follower_id);
create policy "Users unfollow as themselves" on public.follows
for delete to authenticated using (auth.uid() = follower_id);

create policy "Likes visible to authenticated users" on public.likes
for select to authenticated using (true);
create policy "Users like as themselves" on public.likes
for insert to authenticated with check (auth.uid() = user_id);
create policy "Users remove their own likes" on public.likes
for delete to authenticated using (auth.uid() = user_id);

create policy "Comments visible to authenticated users" on public.comments
for select to authenticated using (true);
create policy "Users create comments as themselves" on public.comments
for insert to authenticated with check (auth.uid() = user_id);
create policy "Users delete their own comments" on public.comments
for delete to authenticated using (auth.uid() = user_id);

create policy "Users read their own notifications" on public.notifications
for select to authenticated using (auth.uid() = recipient_id);
create policy "Users mark their notifications read" on public.notifications
for update to authenticated using (auth.uid() = recipient_id) with check (auth.uid() = recipient_id);

create policy "Conversation members can read conversations" on public.conversations
for select to authenticated using (public.is_conversation_member(id));
create policy "Authenticated users can create conversations" on public.conversations
for insert to authenticated with check (true);

create policy "Members can read conversation membership" on public.conversation_members
for select to authenticated using (public.is_conversation_member(conversation_id));
create policy "Users can add themselves to conversations" on public.conversation_members
for insert to authenticated with check (auth.uid() = user_id);

create policy "Members can read messages" on public.messages
for select to authenticated using (public.is_conversation_member(conversation_id));
create policy "Members can send messages as themselves" on public.messages
for insert to authenticated with check (
  auth.uid() = sender_id and public.is_conversation_member(conversation_id)
);
create policy "Senders can delete their own messages" on public.messages
for delete to authenticated using (auth.uid() = sender_id);

-- Public profile and post media buckets. Restrict writes to the authenticated user's folder.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('avatars', 'avatars', true, 5242880, array['image/jpeg','image/png','image/webp']),
  ('post-media', 'post-media', true, 52428800, array['image/jpeg','image/png','image/webp','video/mp4','video/webm'])
on conflict (id) do nothing;

create policy "Avatar files are public" on storage.objects
for select using (bucket_id = 'avatars');
create policy "Users upload their own avatar" on storage.objects
for insert to authenticated with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "Users update their own avatar" on storage.objects
for update to authenticated using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text)
with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "Users delete their own avatar" on storage.objects
for delete to authenticated using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "Post media files are public" on storage.objects
for select using (bucket_id = 'post-media');
create policy "Users upload their own post media" on storage.objects
for insert to authenticated with check (bucket_id = 'post-media' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "Users update their own post media" on storage.objects
for update to authenticated using (bucket_id = 'post-media' and (storage.foldername(name))[1] = auth.uid()::text)
with check (bucket_id = 'post-media' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "Users delete their own post media" on storage.objects
for delete to authenticated using (bucket_id = 'post-media' and (storage.foldername(name))[1] = auth.uid()::text);


-- Internal signup trigger: create a profile and default theme for every new Auth user.
create schema if not exists private;
create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  requested_username text;
begin
  requested_username := lower(coalesce(new.raw_user_meta_data ->> 'username', split_part(new.email, '@', 1)));
  requested_username := regexp_replace(requested_username, '[^a-z0-9_.]', '', 'g');
  if char_length(requested_username) < 3 then
    requested_username := 'user_' || substr(replace(new.id::text, '-', ''), 1, 12);
  end if;
  requested_username := left(requested_username, 24);
  insert into public.profiles (id, username, display_name)
  values (new.id, requested_username, requested_username);
  insert into public.user_themes (user_id) values (new.id);
  return new;
end;
$$;
revoke all on function private.handle_new_user() from public, anon, authenticated;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
for each row execute function private.handle_new_user();
