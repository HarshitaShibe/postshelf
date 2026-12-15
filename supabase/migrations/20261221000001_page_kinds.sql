-- =============================================================================
-- Spreadsheets and calendars as kinds of page (D-040).
--
-- A page is now a document ('doc', content = array of blocks), a spreadsheet
-- ('sheet', content = { columns, rows }) or a calendar ('calendar', content =
-- { events }). Same table, libraries, roles and share links as documents.
-- A page's kind is fixed when it is created.
-- =============================================================================

alter table public.pages
  add column kind text not null default 'doc' check (kind in ('doc', 'sheet', 'calendar'));

alter table public.pages drop constraint pages_content_check;
alter table public.pages add constraint pages_content_check check (
  pg_column_size(content) <= 524288
  and case kind when 'doc' then jsonb_typeof(content) = 'array' else jsonb_typeof(content) = 'object' end
);

create or replace function public._page_kind_guard()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.kind is distinct from old.kind then
    raise exception 'a page''s kind cannot change' using errcode = '42501';
  end if;
  return new;
end;
$$;
revoke execute on function public._page_kind_guard() from public, anon, authenticated;
create trigger pages_kind_guard before update on public.pages
  for each row execute function public._page_kind_guard();

-- The shared view now says which kind of page it is. Linked saved items exist
-- only in documents.
create or replace function public.get_public_page(p_token text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_page public.pages;
  v_blocks jsonb;
begin
  if p_token is null or p_token !~ '^[A-Za-z0-9_-]{32}$' then
    return null;
  end if;
  select p.* into v_page from public.page_share_links l join public.pages p on p.id = l.page_id where l.token = p_token;
  if v_page.id is null then
    return null;
  end if;
  v_blocks := case when v_page.kind = 'doc' and jsonb_typeof(v_page.content) = 'array' then v_page.content else '[]'::jsonb end;
  return jsonb_build_object(
    'page', jsonb_build_object('kind', v_page.kind, 'title', v_page.title, 'icon', v_page.icon, 'content', v_page.content, 'updated_at', v_page.updated_at),
    'owner_name', coalesce((select nullif(btrim(w.name), '') from public.workspaces w where w.id = v_page.workspace_id),
                           (select nullif(btrim(pr.display_name), '') from public.profiles pr where pr.id = v_page.user_id),
                           'A Postshelf user'),
    'items', coalesce((
      select jsonb_object_agg(sp.id, jsonb_build_object('title', sp.title, 'url', sp.url, 'author_name', sp.author_name))
      from public.saved_posts sp
      where sp.id in (
              select (b->>'postId')::uuid
              from jsonb_array_elements(v_blocks) b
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
