alter table public.user_themes
  add column if not exists preferences jsonb not null default '{"density":"comfortable","contentWidth":"standard","feedLayout":"single","sidebarPosition":"left","showStories":true,"showSuggestions":true,"showRightPanel":true,"postStyle":"classic","fontFamily":"system","cornerRadius":"medium","profileLayout":"grid","profileHeaderStyle":"cover","profileShowBio":true,"profileShowLinks":true}'::jsonb;
alter table public.user_themes drop constraint if exists user_themes_mode_check;
alter table public.user_themes add constraint user_themes_mode_check check (mode in ('dark','light','system'));
alter table public.user_themes drop constraint if exists user_themes_preferences_object_check;
alter table public.user_themes add constraint user_themes_preferences_object_check check (jsonb_typeof(preferences) = 'object');
comment on column public.user_themes.preferences is 'Per-user Lunexa interface and profile customization preferences.';