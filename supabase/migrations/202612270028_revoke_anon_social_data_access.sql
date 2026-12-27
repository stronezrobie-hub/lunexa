-- Lunexa is an authenticated social network: no public anon table access.
revoke all on all tables in schema public from anon;
alter default privileges in schema public revoke all on tables from anon;

-- Ensure the group-chat RPC remains the only client path that creates members.
revoke all on table public.conversation_members from anon, authenticated;
grant select on table public.conversation_members to authenticated;
revoke all on table public.conversations from anon, authenticated;
grant select on table public.conversations to authenticated;
