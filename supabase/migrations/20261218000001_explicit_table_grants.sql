-- Explicit table privileges for the tables that relied on Supabase's automatic grants.
--
-- Older Supabase projects (and the local CLI stack) grant every new table in `public`
-- to anon / authenticated / service_role by default. New hosted projects no longer do,
-- so in production these tables answered "permission denied" (403) for signed-in users.
-- Row-level security still decides WHICH rows a user can touch; these grants only allow
-- the statements the app actually issues. TRUNCATE / REFERENCES / TRIGGER are not granted.

grant select, insert, update, delete
  on public.profiles, public.collections, public.saved_posts, public.tags, public.post_tags
  to authenticated;

-- api_tokens: listing is column-limited (20261206000002); owners may delete (revoke) tokens.
grant delete on public.api_tokens to authenticated;

-- Server-side role (never shipped to the browser); keeps parity with the local stack.
grant select, insert, update, delete on all tables in schema public to service_role;

-- Make the local stack behave like production from now on: future tables get no automatic
-- grants, so a migration that forgets its grant fails in local tests instead of in production.
alter default privileges in schema public revoke all on tables from anon, authenticated;
