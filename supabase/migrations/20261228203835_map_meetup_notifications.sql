alter table public.notifications
  add column if not exists related_id uuid references public.map_meetups(id) on delete cascade;
alter table public.notifications drop constraint if exists notifications_kind_check;
alter table public.notifications add constraint notifications_kind_check
  check (kind = any (array['follow','follow_request','like','comment','message','story_reply','story_reaction','map_meetup']::text[]));
drop policy if exists "Users notify invitees about their own map meetups" on public.notifications;
create policy "Users notify invitees about their own map meetups" on public.notifications
for insert to authenticated with check (
  actor_id = (select auth.uid())
  and kind = 'map_meetup'
  and related_id is not null
  and exists (
    select 1 from public.map_meetup_invites i
    where i.meetup_id = notifications.related_id
      and i.invitee_id = notifications.recipient_id
      and i.inviter_id = (select auth.uid())
  )
);