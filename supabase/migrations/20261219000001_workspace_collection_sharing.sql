-- =============================================================================
-- Share workspace collections too (D-038).
--
-- Until now only personal collections could get a share link or invitations;
-- workspace collections were shared only through workspace membership. Now any
-- collection can be shared. Who may share:
--   - a personal collection: its owner (unchanged);
--   - a workspace collection: the workspace's owner and admins.
--
-- Workspace rows are stored with user_id = the workspace owner, so share links,
-- invites and memberships of a workspace collection carry the workspace owner as
-- user_id/owner_id, which keeps the existing composite foreign keys valid. The
-- shared view is the same read-only view as for personal collections: links,
-- titles, descriptions and tags only, never notes, team notes or discussions.
-- =============================================================================

-- May the signed-in user manage sharing for this collection?
create or replace function public._can_share_collection(p_collection_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.collections c
    where c.id = p_collection_id
      and (
        (c.workspace_id is null and c.user_id = auth.uid())
        or (c.workspace_id is not null and exists (
              select 1 from public.workspace_members m
              where m.workspace_id = c.workspace_id and m.user_id = auth.uid() and m.role in ('owner', 'admin')))
      )
  );
$$;
revoke execute on function public._can_share_collection(uuid) from public, anon, authenticated;

-- -----------------------------------------------------------------------------
-- Share link
-- -----------------------------------------------------------------------------
create or replace function public.set_collection_share_link(p_collection_id uuid, p_action text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid   uuid := auth.uid();
  v_owner uuid;
  v_token text;
begin
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;
  if p_action not in ('enable', 'reset', 'disable') then
    raise exception 'invalid action' using errcode = '22023';
  end if;
  if not public._can_share_collection(p_collection_id) then
    raise exception 'collection not found' using errcode = 'P0002';
  end if;
  if p_action = 'disable' then
    delete from public.collection_share_links where collection_id = p_collection_id;
    return null;
  end if;
  if not public._consume_rate_limit(v_uid, 'share.link', 30, 3600) then
    raise exception 'rate limited' using errcode = 'P0001';
  end if;
  if p_action = 'enable' then
    select token into v_token from public.collection_share_links where collection_id = p_collection_id;
    if v_token is not null then
      return v_token;
    end if;
  end if;
  select c.user_id into v_owner from public.collections c where c.id = p_collection_id;
  v_token := translate(encode(extensions.gen_random_bytes(24), 'base64'), '+/', '-_');
  insert into public.collection_share_links (collection_id, user_id, token)
  values (p_collection_id, v_owner, v_token)
  on conflict (collection_id) do update set token = excluded.token, created_at = now();
  return v_token;
end;
$$;
revoke execute on function public.set_collection_share_link(uuid, text) from public, anon;
grant execute on function public.set_collection_share_link(uuid, text) to authenticated;

-- -----------------------------------------------------------------------------
-- Invite by email. Same result whether or not the address has an account.
-- -----------------------------------------------------------------------------
create or replace function public.invite_to_collection(p_collection_id uuid, p_email text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid   uuid := auth.uid();
  v_owner uuid;
  v_email text := lower(btrim(coalesce(p_email, '')));
begin
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;
  if not public._can_share_collection(p_collection_id) then
    raise exception 'collection not found' using errcode = 'P0002';
  end if;
  if char_length(v_email) > 254 or v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception 'invalid email' using errcode = '22023';
  end if;
  if v_email = (select lower(u.email) from auth.users u where u.id = v_uid) then
    raise exception 'cannot invite yourself' using errcode = '22023';
  end if;
  if not public._consume_rate_limit(v_uid, 'share.invite', 30, 3600) then
    raise exception 'rate limited' using errcode = 'P0001';
  end if;
  select c.user_id into v_owner from public.collections c where c.id = p_collection_id;
  -- The owner of the collection (for a workspace: the workspace owner) already has it.
  if v_email = (select lower(u.email) from auth.users u where u.id = v_owner) then
    return;
  end if;
  -- Already a member: nothing to do.
  if exists (select 1 from public.collection_members m where m.collection_id = p_collection_id and lower(m.email) = v_email) then
    return;
  end if;
  if (select count(*) from public.collection_invites i where i.collection_id = p_collection_id)
     + (select count(*) from public.collection_members m where m.collection_id = p_collection_id) >= 50 then
    raise exception 'share limit reached' using errcode = 'P0001';
  end if;
  insert into public.collection_invites (collection_id, owner_id, email)
  values (p_collection_id, v_owner, v_email)
  on conflict (collection_id, email) do nothing;
end;
$$;
revoke execute on function public.invite_to_collection(uuid, text) from public, anon;
grant execute on function public.invite_to_collection(uuid, text) to authenticated;

-- -----------------------------------------------------------------------------
-- Workspace owners and admins see and manage a workspace collection's sharing.
-- (The existing policies already cover personal owners and members themselves.)
-- -----------------------------------------------------------------------------
create or replace function public._can_share_collection_rls(p_collection_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public._can_share_collection(p_collection_id);
$$;
revoke execute on function public._can_share_collection_rls(uuid) from public, anon;
grant execute on function public._can_share_collection_rls(uuid) to authenticated;

create policy "share_links_sharer_select" on public.collection_share_links
  for select to authenticated using (public._can_share_collection_rls(collection_id));

create policy "invites_sharer_select" on public.collection_invites
  for select to authenticated using (public._can_share_collection_rls(collection_id));
create policy "invites_sharer_delete" on public.collection_invites
  for delete to authenticated using (public._can_share_collection_rls(collection_id));

create policy "members_sharer_select" on public.collection_members
  for select to authenticated using (public._can_share_collection_rls(collection_id));
create policy "members_sharer_delete" on public.collection_members
  for delete to authenticated using (public._can_share_collection_rls(collection_id));
