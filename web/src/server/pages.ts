import "server-only";
import { createClient } from "@/lib/supabase/server";
import { logger } from "@/lib/logger";
import { parseContent, type Block } from "@/lib/pages";
import { isPageKind, type PageKind } from "@/lib/page-templates";
import { getCurrentSpace, inSpace } from "@/server/workspace";

export interface PageSummary {
  id: string;
  kind: PageKind;
  title: string;
  icon: string | null;
  updated_at: string;
  shared: boolean;
}

export interface PageDoc extends PageSummary {
  workspace_id: string | null;
  /** Blocks, for documents (empty for other kinds). */
  content: Block[];
  /** The stored content, for spreadsheets and calendars (parsed by their editors). */
  raw: unknown;
  created_at: string;
}

export type LinkedItems = Record<string, { title: string | null; url: string; author_name: string | null }>;

/** Pages in the current library, most recently edited first (RLS decides visibility). */
export async function listPages(): Promise<PageSummary[]> {
  const space = await getCurrentSpace();
  const supabase = await createClient();
  const { data, error } = await inSpace(supabase.from("pages").select("id,kind,title,icon,updated_at,page_share_links(page_id)"), space)
    .order("updated_at", { ascending: false })
    .limit(500);
  if (error) logger.error("pages.list_failed", error);
  return (data ?? []).map(({ page_share_links, kind, ...p }) => ({
    ...p,
    kind: isPageKind(kind) ? kind : "doc",
    // Only owners and admins can read links (RLS); for everyone else this is false.
    shared: Array.isArray(page_share_links) ? page_share_links.length > 0 : Boolean(page_share_links),
  }));
}

/** One page, if it's in the current library. */
export async function getPage(id: string): Promise<PageDoc | null> {
  const space = await getCurrentSpace();
  const supabase = await createClient();
  const { data, error } = await inSpace(supabase.from("pages").select("id,kind,title,icon,updated_at,created_at,workspace_id,content"), space)
    .eq("id", id)
    .maybeSingle();
  if (error) logger.error("pages.get_failed", error);
  if (!data) return null;
  const { data: shared } = await supabase.rpc("page_is_shared", { p_page_id: id });
  const kind: PageKind = isPageKind(data.kind) ? data.kind : "doc";
  return { ...data, kind, content: kind === "doc" ? parseContent(data.content) : [], raw: data.content, shared: shared === true };
}

/** Title and link of the saved items a page links to (same library only, via RLS). */
export async function getLinkedItems(blocks: Block[]): Promise<LinkedItems> {
  const ids = [...new Set(blocks.filter((b) => b.type === "item" && b.postId).map((b) => b.postId!))].slice(0, 500);
  if (ids.length === 0) return {};
  const space = await getCurrentSpace();
  const supabase = await createClient();
  const { data, error } = await inSpace(supabase.from("saved_posts").select("id,title,url,author_name"), space).in("id", ids);
  if (error) logger.error("pages.items_failed", error);
  return Object.fromEntries((data ?? []).map((p) => [p.id, { title: p.title, url: p.url, author_name: p.author_name }]));
}

export async function getPageShareToken(id: string): Promise<string | null> {
  const supabase = await createClient();
  const { data } = await supabase.from("page_share_links").select("token").eq("page_id", id).maybeSingle();
  return data?.token ?? null;
}

export interface PublicPage {
  kind: PageKind;
  raw: unknown;
  title: string;
  icon: string | null;
  content: Block[];
  updated_at: string;
  owner_name: string;
  items: LinkedItems;
}

/** A page by its secret link (works signed out). Null when the link is off or wrong. */
export async function getPublicPage(token: string): Promise<PublicPage | null> {
  if (!/^[A-Za-z0-9_-]{32}$/.test(token)) return null;
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_public_page", { p_token: token });
  if (error) logger.error("pages.public_get_failed", error);
  if (!data || typeof data !== "object") return null;
  const d = data as { page?: { kind?: unknown; title?: unknown; icon?: unknown; content?: unknown; updated_at?: unknown }; owner_name?: unknown; items?: unknown };
  if (!d.page) return null;
  const items: LinkedItems = {};
  if (d.items && typeof d.items === "object") {
    for (const [k, v] of Object.entries(d.items as Record<string, { title?: unknown; url?: unknown; author_name?: unknown }>)) {
      if (typeof v?.url === "string") items[k] = { title: typeof v.title === "string" ? v.title : null, url: v.url, author_name: typeof v.author_name === "string" ? v.author_name : null };
    }
  }
  const kind: PageKind = isPageKind(d.page.kind) ? d.page.kind : "doc";
  return {
    kind,
    raw: d.page.content,
    title: typeof d.page.title === "string" ? d.page.title : "",
    icon: typeof d.page.icon === "string" ? d.page.icon : null,
    content: kind === "doc" ? parseContent(d.page.content) : [],
    updated_at: typeof d.page.updated_at === "string" ? d.page.updated_at : "",
    owner_name: typeof d.owner_name === "string" ? d.owner_name : "A Postshelf user",
    items,
  };
}
