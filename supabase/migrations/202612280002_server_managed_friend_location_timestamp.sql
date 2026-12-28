create schema if not exists private;

create or replace function private.set_friend_location_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := pg_catalog.now();
  return new;
end;
$$;

revoke all on function private.set_friend_location_updated_at() from public, anon, authenticated;

drop trigger if exists set_friend_location_updated_at on public.friend_locations;
create trigger set_friend_location_updated_at
before insert or update on public.friend_locations
for each row execute function private.set_friend_location_updated_at();
