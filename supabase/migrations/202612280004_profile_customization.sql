-- Lunexa 2.0: bezpieczne, rozszerzalne ustawienia wyglądu profilu.
-- Migracja jest addytywna: nie usuwa ani nie modyfikuje istniejących danych i nie dotyka RLS.
alter table public.profiles
  add column if not exists customization jsonb not null default '{}'::jsonb;

comment on column public.profiles.customization is
  'Ustawienia wyglądu profilu Lunexa 2.0; walidowane i uzupełniane wartościami domyślnymi po stronie aplikacji.';
