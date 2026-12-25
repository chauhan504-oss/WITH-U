-- Keep matching and discovery data accessible only through the Firebase-token-verified Edge Functions.
-- The functions use the server-side Supabase secret and enforce each caller's Firebase UID.
drop policy if exists "Public can view opted-in discover profiles" on public.discover_profiles;

revoke all privileges on table
  public.discover_profiles,
  public.profile_likes,
  public.profile_passes,
  public.matches,
  public.match_messages,
  public.user_blocks,
  public.user_reports
from anon, authenticated;
