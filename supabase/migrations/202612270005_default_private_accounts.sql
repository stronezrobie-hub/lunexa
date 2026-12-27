-- New Lunexa accounts are private by default.
-- Existing profiles keep their current visibility choice.

alter table public.profiles
  alter column is_private set default true;
