-- Prevent direct follows of private accounts and make request identity immutable.
drop policy if exists "Users follow as themselves" on public.follows;
create policy "Users follow public profiles directly"
on public.follows for insert to authenticated
with check (
  follower_id=(select auth.uid())
  and exists (
    select 1 from public.profiles p
    where p.id=following_id and p.is_private=false
  )
);

create or replace function private.guard_follow_request_update()
returns trigger language plpgsql set search_path = ''
as $$
begin
  if old.requester_id is distinct from new.requester_id
     or old.target_id is distinct from new.target_id
     or old.status <> 'pending'
     or new.status not in ('accepted','declined')
     or old.target_id <> (select auth.uid()) then
    raise exception 'Invalid follow request transition';
  end if;
  new.updated_at := now();
  return new;
end;
$$;
revoke all on function private.guard_follow_request_update() from public, anon, authenticated;
drop trigger if exists guard_follow_request_update on public.follow_requests;
create trigger guard_follow_request_update
before update on public.follow_requests
for each row execute function private.guard_follow_request_update();
