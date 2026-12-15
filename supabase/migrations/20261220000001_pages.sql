-- =============================================================================
-- Pages (D-039): documents with headings, lists, to-dos and links to saved
-- items, in the personal library or a workspace, shareable by read-only link.
--
-- Same ownership model as collections: personal pages belong to their user;
-- workspace pages are stored with user_id = the workspace owner (_space_guard)
-- and record created_by. Members read, editors write, owners and admins share.
-- =============================================================================

create table public.pages (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references auth.users (id) on delete cascade,
  workspace_id uuid references public.workspaces (id) on delete cascade,
  created_by   uuid references auth.users (id) on delete set null,
  title        text not null default '' check (char_length(title) <= 200),
  icon         text check (icon is null or char_length(icon) <= 16),
  content      jsonb not null default '[]'::jsonb
               check (jsonb_typeof(content) = 'array' and pg_column_size(content) <= 524288),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  unique (id, user_id)
);
create index pages_personal_idx on public.pages (user_id, updated_at desc) where workspace_id is null;
create index pages_workspace_idx on public.pages (workspace_id, updated_at desc) where workspace_id is not null;

create trigger pages_set_updated_at before update on public.pages
  for each row execute function public.set_updated_at();
create trigger pages_space_guard before insert or update on public.pages
  for each row execute function public._space_guard();

alter table public.pages enable row level security;

create policy pages_personal_all on public.pages for all to authenticated
  using (workspace_id is null and user_id = (select auth.uid()))
  with check (workspace_id is null and user_id = (select auth.uid()));
create policy pages_workspace_read on public.pages for select to authenticated
  using (workspace_id in (select public._my_workspaces('viewer')));
create policy pages_workspace_insert on public.pages for insert to authenticated
  with check (workspace_id in (select public._my_workspaces('editor')));
create policy pages_workspace_update on public.pages for update to authenticated
  using (workspace_id in (select public._my_workspaces('editor')))
  with check (workspace_id in (select public._my_workspaces('editor')));
create policy pages_workspace_delete on public.pages for delete to authenticated
  using (workspace_id in (select public._my_workspaces('editor')));

grant select, insert, update, delete on public.pages to authenticated;
grant select, insert, update, delete on public.pages to service_role;

-- -----------------------------------------------------------------------------
-- Share links
-- -----------------------------------------------------------------------------
create table public.page_share_links (
  page_id    uuid primary key,
  user_id    uuid not null,
  token      text not null unique check (token ~ '^[A-Za-z0-9_-]{32}$'),
  created_at timestamptz not null default now(),
  foreign key (page_id, user_id) references public.pages (id, user_id) on delete cascade
);
alter table public.page_share_links enable row level security;

-- Personal page: its owner. Workspace page: the workspace's owner and admins.
create or replace function public._can_share_page(p_page_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.pages p
    where p.id = p_page_id
      and (
        (p.workspace_id is null and p.user_id = auth.uid())
        or (p.workspace_id is not null and exists (
              select 1 from public.workspace_members m
              where m.workspace_id = p.workspace_id and m.user_id = auth.uid() and m.role in ('owner', 'admin')))
      )
  );
$$;
revoke execute on function public._can_share_page(uuid) from public, anon;
grant execute on function public._can_share_page(uuid) to authenticated; -- used inside RLS policies

create policy page_share_links_sharer_select on public.page_share_links
  for select to authenticated using (public._can_share_page(page_id));

-- Members can see whether a page is shared (not the token): for the badge.
create or replace function public.page_is_shared(p_page_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.page_share_links l join public.pages p on p.id = l.page_id
                 where l.page_id = p_page_id
                   and ((p.workspace_id is null and p.user_id = auth.uid())
                        or p.workspace_id in (select public._my_workspaces('viewer'))));
$$;
revoke execute on function public.page_is_shared(uuid) from public, anon;
grant execute on function public.page_is_shared(uuid) to authenticated;

grant select on public.page_share_links to authenticated;
grant select, insert, update, delete on public.page_share_links to service_role;

-- p_action: 'enable' (keep an existing link), 'reset' (new token), 'disable'.
create or replace function public.set_page_share_link(p_page_id uuid, p_action text)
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
  if not public._can_share_page(p_page_id) then
    raise exception 'page not found' using errcode = 'P0002';
  end if;
  if p_action = 'disable' then
    delete from public.page_share_links where page_id = p_page_id;
    return null;
  end if;
  if not public._consume_rate_limit(v_uid, 'share.link', 30, 3600) then
    raise exception 'rate limited' using errcode = 'P0001';
  end if;
  if p_action = 'enable' then
    select token into v_token from public.page_share_links where page_id = p_page_id;
    if v_token is not null then
      return v_token;
    end if;
  end if;
  select p.user_id into v_owner from public.pages p where p.id = p_page_id;
  v_token := translate(encode(extensions.gen_random_bytes(24), 'base64'), '+/', '-_');
  insert into public.page_share_links (page_id, user_id, token)
  values (p_page_id, v_owner, v_token)
  on conflict (page_id) do update set token = excluded.token, created_at = now();
  return v_token;
end;
$$;
revoke execute on function public.set_page_share_link(uuid, text) from public, anon;
grant execute on function public.set_page_share_link(uuid, text) to authenticated;

-- The read-only page behind a link (works signed out). Linked saved items are
-- included only if they're in the page's own library and not archived, and
-- only their title, link and author: never notes.
create or replace function public.get_public_page(p_token text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_page public.pages;
begin
  if p_token is null or p_token !~ '^[A-Za-z0-9_-]{32}$' then
    return null;
  end if;
  select p.* into v_page from public.page_share_links l join public.pages p on p.id = l.page_id where l.token = p_token;
  if v_page.id is null then
    return null;
  end if;
  return jsonb_build_object(
    'page', jsonb_build_object('title', v_page.title, 'icon', v_page.icon, 'content', v_page.content, 'updated_at', v_page.updated_at),
    'owner_name', coalesce((select nullif(btrim(w.name), '') from public.workspaces w where w.id = v_page.workspace_id),
                           (select nullif(btrim(pr.display_name), '') from public.profiles pr where pr.id = v_page.user_id),
                           'A Postshelf user'),
    'items', coalesce((
      select jsonb_object_agg(sp.id, jsonb_build_object('title', sp.title, 'url', sp.url, 'author_name', sp.author_name))
      from public.saved_posts sp
      where sp.id in (
              select (b->>'postId')::uuid
              from jsonb_array_elements(v_page.content) b
              where b->>'type' = 'item'
                and b->>'postId' ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
              limit 500)
        and sp.user_id = v_page.user_id
        and sp.workspace_id is not distinct from v_page.workspace_id
        and not sp.is_archived
    ), '{}'::jsonb)
  );
end;
$$;
revoke execute on function public.get_public_page(text) from public;
grant execute on function public.get_public_page(text) to anon, authenticated;
