drop policy if exists "Profiles are visible according to privacy" on public.profiles;
create policy "Profiles are visible to authenticated users" on public.profiles
for select to authenticated using (true);