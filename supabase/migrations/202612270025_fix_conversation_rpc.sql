create or replace function public.create_conversation(p_member_ids uuid[], p_title text default null)
returns uuid language plpgsql security definer set search_path = ''
as $$
declare v_user uuid := auth.uid(); v_conversation uuid; v_ids uuid[]; v_count integer;
begin
  if v_user is null then raise exception 'Authentication required'; end if;
  if p_member_ids is null then raise exception 'Participants are required'; end if;
  select array_agg(distinct members.member_id) into v_ids
  from unnest(p_member_ids || array[v_user]) as members(member_id);
  select count(*) into v_count from unnest(v_ids) as members(member_id);
  if v_count < 2 or v_count > 20 then raise exception 'A conversation must have between 2 and 20 members'; end if;
  if exists (select 1 from unnest(v_ids) as members(member_id) where not exists (select 1 from public.profiles p where p.id=members.member_id)) then
    raise exception 'Unknown participant';
  end if;
  if p_title is not null and char_length(trim(p_title)) > 80 then raise exception 'Group title is too long'; end if;
  insert into public.conversations(created_by,title) values(v_user,nullif(trim(p_title),'')) returning id into v_conversation;
  insert into public.conversation_members(conversation_id,user_id)
  select v_conversation,members.member_id from unnest(v_ids) as members(member_id);
  return v_conversation;
end;
$$;
revoke all on function public.create_conversation(uuid[],text) from public,anon;
grant execute on function public.create_conversation(uuid[],text) to authenticated;
