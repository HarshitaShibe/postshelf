-- The extension can save into a workspace (D-041).
-- Every token API function takes an optional p_workspace_id: null is the personal library
-- (so older extension versions keep working unchanged); a workspace id needs the token's
-- user to be its owner, admin or editor. Viewers can't save, so their workspaces aren't offered.

create or replace function public._api_check_space(p_uid uuid, p_workspace_id uuid)
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if p_workspace_id is not null and not exists (
    select 1 from public.workspace_members m
    where m.workspace_id = p_workspace_id and m.user_id = p_uid and m.role in ('owner', 'admin', 'editor')
  ) then
    raise exception 'no workspace access' using errcode = '42501';
  end if;
end;
$$;
revoke execute on function public._api_check_space(uuid, uuid) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Library: who you are, where you can save, and that library's collections and tags.
-- ---------------------------------------------------------------------------
drop function public.api_library(text);
create function public.api_library(p_token text, p_workspace_id uuid default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := public._api_user(p_token);
begin
  perform public._api_check_space(v_uid, p_workspace_id);
  return jsonb_build_object(
    'user', (select jsonb_build_object('email', u.email, 'name', p.display_name)
               from auth.users u left join public.profiles p on p.id = u.id where u.id = v_uid),
    'libraries', jsonb_build_array(jsonb_build_object('id', null, 'name', 'Personal', 'kind', 'personal', 'role', 'owner'))
      || coalesce((select jsonb_agg(jsonb_build_object('id', w.id, 'name', w.name, 'kind', w.kind, 'role', m.role) order by lower(w.name), w.id)
                     from public.workspace_members m join public.workspaces w on w.id = m.workspace_id
                    where m.user_id = v_uid and m.role in ('owner', 'admin', 'editor')), '[]'::jsonb),
    'workspaceId', p_workspace_id,
    'collections', coalesce((select jsonb_agg(jsonb_build_object('id', c.id, 'name', c.name, 'color', c.color, 'icon', c.icon) order by c.position, c.name)
                               from public.collections c
                              where (p_workspace_id is null and c.workspace_id is null and c.user_id = v_uid)
                                 or (p_workspace_id is not null and c.workspace_id = p_workspace_id)), '[]'::jsonb),
    'tags', coalesce((select jsonb_agg(jsonb_build_object('id', t.id, 'name', t.name, 'color', t.color) order by t.name)
                        from public.tags t
                       where (p_workspace_id is null and t.workspace_id is null and t.user_id = v_uid)
                          or (p_workspace_id is not null and t.workspace_id = p_workspace_id)), '[]'::jsonb)
  );
end;
$$;
revoke execute on function public.api_library(text, uuid) from public;
grant execute on function public.api_library(text, uuid) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Already saved in that library?
-- ---------------------------------------------------------------------------
drop function public.api_find_post(text, text);
create function public.api_find_post(p_token text, p_canonical_key text, p_workspace_id uuid default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := public._api_user(p_token);
begin
  perform public._api_check_space(v_uid, p_workspace_id);
  return (select jsonb_build_object('id', p.id, 'title', p.title)
            from public.saved_posts p
           where p.canonical_key = p_canonical_key
             and ((p_workspace_id is null and p.workspace_id is null and p.user_id = v_uid)
               or (p_workspace_id is not null and p.workspace_id = p_workspace_id))
           limit 1);
end;
$$;
revoke execute on function public.api_find_post(text, text, uuid) from public;
grant execute on function public.api_find_post(text, text, uuid) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Save
-- ---------------------------------------------------------------------------
drop function public.api_save_post(text, text, text, text, text, uuid, text[], text);
create function public.api_save_post(
  p_token text,
  p_url text,
  p_canonical_key text,
  p_title text,
  p_notes text default null,
  p_collection_id uuid default null,
  p_tag_names text[] default '{}',
  p_original_url text default null,
  p_workspace_id uuid default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid     uuid := public._api_user(p_token);
  v_post_id uuid;
  v_name    text;
  v_tag_id  uuid;
begin
  perform public._api_check_space(v_uid, p_workspace_id);
  if not public._consume_rate_limit(v_uid, 'api.save', 60, 60) then
    raise exception 'rate limited' using errcode = 'P0001';
  end if;
  if coalesce(array_length(p_tag_names, 1), 0) > 20 then
    raise exception 'too many tags' using errcode = '22023';
  end if;

  select p.id into v_post_id from public.saved_posts p
   where p.canonical_key = p_canonical_key
     and ((p_workspace_id is null and p.workspace_id is null and p.user_id = v_uid)
       or (p_workspace_id is not null and p.workspace_id = p_workspace_id));
  if v_post_id is not null then
    return jsonb_build_object('id', v_post_id, 'duplicate', true);
  end if;

  -- In a workspace, the space guard makes the workspace owner the row's user_id and
  -- rejects a collection from another library; created_by records who saved it.
  insert into public.saved_posts (user_id, workspace_id, created_by, url, original_url, canonical_key, title, notes, collection_id, position)
  values (v_uid, p_workspace_id, v_uid, p_url, nullif(p_original_url, p_url), p_canonical_key, btrim(p_title),
          nullif(btrim(coalesce(p_notes, '')), ''), p_collection_id, -extract(epoch from now()))
  returning id into v_post_id;

  foreach v_name in array coalesce(p_tag_names, '{}') loop
    v_name := btrim(regexp_replace(coalesce(v_name, ''), '^#+', ''));
    continue when v_name = '';
    select t.id into v_tag_id from public.tags t
     where lower(btrim(t.name)) = lower(v_name)
       and ((p_workspace_id is null and t.workspace_id is null and t.user_id = v_uid)
         or (p_workspace_id is not null and t.workspace_id = p_workspace_id));
    if v_tag_id is null then
      insert into public.tags (user_id, workspace_id, created_by, name) values (v_uid, p_workspace_id, v_uid, left(v_name, 40)) returning id into v_tag_id;
    end if;
    insert into public.post_tags (post_id, tag_id, user_id) values (v_post_id, v_tag_id, v_uid) on conflict do nothing;
  end loop;

  return jsonb_build_object('id', v_post_id, 'duplicate', false);
end;
$$;
revoke execute on function public.api_save_post(text, text, text, text, text, uuid, text[], text, uuid) from public;
grant execute on function public.api_save_post(text, text, text, text, text, uuid, text[], text, uuid) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- New collection from the popup
-- ---------------------------------------------------------------------------
drop function public.api_create_collection(text, text, text);
create function public.api_create_collection(p_token text, p_name text, p_color text default 'slate', p_workspace_id uuid default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid  uuid := public._api_user(p_token);
  v_name text := btrim(coalesce(p_name, ''));
  v_row  public.collections;
begin
  perform public._api_check_space(v_uid, p_workspace_id);
  if v_name = '' or char_length(v_name) > 60 then
    raise exception 'invalid name' using errcode = '22023';
  end if;
  if not public._consume_rate_limit(v_uid, 'api.collection', 20, 60) then
    raise exception 'rate limited' using errcode = 'P0001';
  end if;

  select * into v_row from public.collections c
   where lower(btrim(c.name)) = lower(v_name)
     and ((p_workspace_id is null and c.workspace_id is null and c.user_id = v_uid)
       or (p_workspace_id is not null and c.workspace_id = p_workspace_id))
   limit 1;
  if found then
    return jsonb_build_object('id', v_row.id, 'name', v_row.name, 'color', v_row.color, 'icon', v_row.icon, 'existing', true);
  end if;

  insert into public.collections (user_id, workspace_id, created_by, name, color, position)
  values (v_uid, p_workspace_id, v_uid, v_name, coalesce(p_color, 'slate'),
          coalesce((select max(c.position) from public.collections c
                     where (p_workspace_id is null and c.workspace_id is null and c.user_id = v_uid)
                        or (p_workspace_id is not null and c.workspace_id = p_workspace_id)), 0) + 1)
  returning * into v_row;

  return jsonb_build_object('id', v_row.id, 'name', v_row.name, 'color', v_row.color, 'icon', v_row.icon, 'existing', false);
end;
$$;
revoke execute on function public.api_create_collection(text, text, text, uuid) from public;
grant execute on function public.api_create_collection(text, text, text, uuid) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Link preview for a post the token's user saved (personal, or a workspace they edit).
-- ---------------------------------------------------------------------------
create or replace function public.api_set_post_preview(p_token text, p_post_id uuid, p_preview jsonb)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := public._api_user(p_token);
begin
  if not public._consume_rate_limit(v_uid, 'api.preview.write', 60, 60) then
    raise exception 'rate limited' using errcode = 'P0001';
  end if;
  update public.saved_posts p
     set preview = p_preview, preview_fetched_at = now()
   where p.id = p_post_id
     and ((p.workspace_id is null and p.user_id = v_uid)
       or p.workspace_id in (select m.workspace_id from public.workspace_members m
                              where m.user_id = v_uid and m.role in ('owner', 'admin', 'editor')));
  return found;
end;
$$;
