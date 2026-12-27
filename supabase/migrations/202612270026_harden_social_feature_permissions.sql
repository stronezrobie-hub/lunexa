-- Restrict table privileges to the exact client operations used by Lunexa.
revoke all on table public.reports from anon, authenticated;
grant select,insert,update on table public.reports to authenticated;

revoke all on table public.story_reactions from anon, authenticated;
grant select,insert,update,delete on table public.story_reactions to authenticated;
revoke all on table public.story_replies from anon, authenticated;
grant select,insert,delete on table public.story_replies to authenticated;

-- Conversation membership must only be provisioned by the trusted RPC.
-- The old self-join policy let a user join any conversation whose UUID they learned.
drop policy if exists "Users can add themselves to conversations" on public.conversation_members;
revoke insert,update,delete on table public.conversation_members from anon,authenticated;
grant select on table public.conversation_members to authenticated;
revoke insert,update,delete on table public.conversations from anon,authenticated;
grant select on table public.conversations to authenticated;

-- Comments inherit visibility from their parent post, rather than exposing
-- comment text for posts hidden by the post's own RLS policy.
drop policy if exists "Comments visible to authenticated users" on public.comments;
drop policy if exists "Users read comments on visible posts" on public.comments;
create policy "Users read comments on visible posts" on public.comments
for select to authenticated using (
  exists (select 1 from public.posts p where p.id=comments.post_id)
);
