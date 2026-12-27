create table if not exists public.story_reactions (
  id uuid primary key default gen_random_uuid(),
  story_id uuid not null references public.stories(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  reaction text not null check (reaction in ('like','love','fire','laugh','wow')),
  created_at timestamptz not null default now(),
  unique(story_id,user_id)
);
create table if not exists public.story_replies (
  id uuid primary key default gen_random_uuid(),
  story_id uuid not null references public.stories(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 1000),
  created_at timestamptz not null default now()
);
alter table public.story_reactions enable row level security;
alter table public.story_replies enable row level security;
create policy "Story owners and viewers read reactions" on public.story_reactions for select to authenticated
using (exists(select 1 from public.stories s where s.id=story_id and (s.user_id=(select auth.uid()) or s.expires_at>now())));
create policy "Users react as themselves" on public.story_reactions for insert to authenticated
with check ((select auth.uid())=user_id and exists(select 1 from public.stories s where s.id=story_id and s.expires_at>now() and s.user_id<>(select auth.uid())));
create policy "Users change own story reaction" on public.story_reactions for update to authenticated
using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
create policy "Users remove own story reaction" on public.story_reactions for delete to authenticated
using ((select auth.uid())=user_id);
create policy "Story owners and authors read replies" on public.story_replies for select to authenticated
using (user_id=(select auth.uid()) or exists(select 1 from public.stories s where s.id=story_id and s.user_id=(select auth.uid())));
create policy "Users reply to active stories" on public.story_replies for insert to authenticated
with check ((select auth.uid())=user_id and exists(select 1 from public.stories s where s.id=story_id and s.expires_at>now() and s.user_id<>(select auth.uid())));
create policy "Authors delete own story replies" on public.story_replies for delete to authenticated
using ((select auth.uid())=user_id);
grant select,insert,update,delete on public.story_reactions to authenticated;
grant select,insert,delete on public.story_replies to authenticated;
create index if not exists story_reactions_story_idx on public.story_reactions(story_id,created_at desc);
create index if not exists story_replies_story_idx on public.story_replies(story_id,created_at asc);
