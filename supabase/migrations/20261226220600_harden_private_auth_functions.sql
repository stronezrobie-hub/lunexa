create or replace function private.is_conversation_member(p_conversation_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.conversation_members cm
    where cm.conversation_id = p_conversation_id
      and cm.user_id = auth.uid()
  );
$$;

revoke all on function private.is_conversation_member(uuid) from public, anon;
grant usage on schema private to authenticated;
grant execute on function private.is_conversation_member(uuid) to authenticated;

drop policy if exists "Conversation members can read conversations" on public.conversations;
create policy "Conversation members can read conversations" on public.conversations
for select to authenticated using (private.is_conversation_member(id));

drop policy if exists "Members can read conversation membership" on public.conversation_members;
create policy "Members can read conversation membership" on public.conversation_members
for select to authenticated using (private.is_conversation_member(conversation_id));

drop policy if exists "Members can read messages" on public.messages;
create policy "Members can read messages" on public.messages
for select to authenticated using (private.is_conversation_member(conversation_id));

drop policy if exists "Members can send messages as themselves" on public.messages;
create policy "Members can send messages as themselves" on public.messages
for insert to authenticated with check (
  auth.uid() = sender_id and private.is_conversation_member(conversation_id)
);

revoke all on function public.is_conversation_member(uuid) from public, anon, authenticated;
drop function public.is_conversation_member(uuid);
