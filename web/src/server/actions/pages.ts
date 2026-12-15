"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { fail, ok, type ActionResult } from "@/lib/action-result";
import { logger } from "@/lib/logger";
import { MAX_TITLE } from "@/lib/pages";
import { isPageKind, templateById, validateContent, type PageKind } from "@/lib/page-templates";
import { getSessionUser } from "@/server/auth";
import { consumeRateLimit } from "@/server/rate-limit";
import { getPageShareToken } from "@/server/pages";
import { getCurrentSpace, inSpace, VIEW_ONLY } from "@/server/workspace";

const idSchema = z.uuid();
const SIGNED_OUT = "You're signed out. Sign in again.";
const TOO_FAST = "Too many changes at once. Wait a minute and try again.";
const metaSchema = z.object({ title: z.string().trim().max(MAX_TITLE), icon: z.string().trim().max(16).nullable() });
const todaySchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

export interface PageSaveInput {
  title: string;
  icon: string | null;
  content: unknown;
}

/** `today` is the browser's local date, so calendar templates start in the right week. */
export async function createPage(templateId: string, today?: string): Promise<ActionResult<{ id: string }>> {
  const user = await getSessionUser();
  if (!user) return fail(SIGNED_OUT, { code: "unauthorized" });
  const space = await getCurrentSpace();
  if (!space.canEdit) return fail(VIEW_ONLY, { code: "unauthorized" });
  const supabase = await createClient();
  if (!(await consumeRateLimit(supabase, "page.create"))) return fail(TOO_FAST, { code: "rate_limited" });
  const t = templateById(templateId);
  const { data, error } = await supabase
    .from("pages")
    .insert({
      user_id: user.id,
      workspace_id: space.id,
      kind: t.kind,
      title: t.title,
      icon: t.id === "blank" ? null : t.icon,
      content: t.content(todaySchema.safeParse(today).success ? today! : new Date().toISOString().slice(0, 10)) as never,
    })
    .select("id")
    .single();
  if (error) {
    logger.error("pages.create_failed", error, { userId: user.id });
    return fail("Could not create the page.", { code: "server" });
  }
  revalidatePath("/pages");
  return ok({ id: data.id });
}

/** Autosave. Returns the saved time so the editor can show "Saved". */
export async function savePage(id: string, kind: PageKind, input: PageSaveInput): Promise<ActionResult<{ updated_at: string }>> {
  const user = await getSessionUser();
  if (!user) return fail(SIGNED_OUT, { code: "unauthorized" });
  if (!idSchema.safeParse(id).success) return fail("Invalid page.", { code: "validation" });
  const meta = metaSchema.safeParse({ title: input?.title, icon: input?.icon ?? null });
  const content = isPageKind(kind) ? validateContent(kind, input?.content) : { ok: false as const };
  if (!meta.success || !content.ok) return fail("This page has something we can't save. Undo the last change and try again.", { code: "validation" });
  if (JSON.stringify(content.value).length > 450_000) return fail("This page is too long. Split it into two pages.", { code: "validation" });
  const supabase = await createClient();
  if (!(await consumeRateLimit(supabase, "page.write"))) return fail(TOO_FAST, { code: "rate_limited" });
  const { data, error } = await supabase
    .from("pages")
    .update({ title: meta.data.title, icon: meta.data.icon || null, content: content.value as never })
    .eq("id", id)
    .eq("kind", kind)
    .select("updated_at")
    .maybeSingle();
  if (error) {
    logger.error("pages.save_failed", error, { userId: user.id });
    return fail("Couldn't save. Check your connection; your changes are still here.", { code: "server" });
  }
  // No row: not found, or view-only (RLS).
  if (!data) return fail("You can't edit this page.", { code: "unauthorized" });
  return ok({ updated_at: data.updated_at });
}

export async function deletePage(id: string): Promise<ActionResult> {
  const user = await getSessionUser();
  if (!user) return fail(SIGNED_OUT, { code: "unauthorized" });
  if (!idSchema.safeParse(id).success) return fail("Invalid page.", { code: "validation" });
  const supabase = await createClient();
  const { data, error } = await supabase.from("pages").delete().eq("id", id).select("id").maybeSingle();
  if (error) {
    logger.error("pages.delete_failed", error, { userId: user.id });
    return fail("Could not delete the page.", { code: "server" });
  }
  if (!data) return fail("You can't delete this page.", { code: "unauthorized" });
  revalidatePath("/pages");
  return ok(undefined, "Page deleted");
}

export async function duplicatePage(id: string): Promise<ActionResult<{ id: string }>> {
  const user = await getSessionUser();
  if (!user) return fail(SIGNED_OUT, { code: "unauthorized" });
  if (!idSchema.safeParse(id).success) return fail("Invalid page.", { code: "validation" });
  const space = await getCurrentSpace();
  if (!space.canEdit) return fail(VIEW_ONLY, { code: "unauthorized" });
  const supabase = await createClient();
  if (!(await consumeRateLimit(supabase, "page.create"))) return fail(TOO_FAST, { code: "rate_limited" });
  const { data: src } = await inSpace(supabase.from("pages").select("kind,title,icon,content"), space).eq("id", id).maybeSingle();
  if (!src) return fail("Page not found.", { code: "not_found" });
  const { data, error } = await supabase
    .from("pages")
    .insert({ user_id: user.id, workspace_id: space.id, kind: src.kind, title: `${src.title || "Untitled"} (copy)`.slice(0, 200), icon: src.icon, content: src.content })
    .select("id")
    .single();
  if (error) {
    logger.error("pages.duplicate_failed", error, { userId: user.id });
    return fail("Could not duplicate the page.", { code: "server" });
  }
  revalidatePath("/pages");
  return ok({ id: data.id }, "Page duplicated");
}

export async function loadPageShareLink(id: string): Promise<ActionResult<{ token: string | null }>> {
  if (!(await getSessionUser())) return fail(SIGNED_OUT, { code: "unauthorized" });
  if (!idSchema.safeParse(id).success) return fail("Invalid page.", { code: "validation" });
  return ok({ token: await getPageShareToken(id) });
}

export async function setPageShareLink(id: string, action: "enable" | "reset" | "disable"): Promise<ActionResult<{ token: string | null }>> {
  const user = await getSessionUser();
  if (!user) return fail(SIGNED_OUT, { code: "unauthorized" });
  if (!idSchema.safeParse(id).success || !["enable", "reset", "disable"].includes(action)) return fail("Invalid request.", { code: "validation" });
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("set_page_share_link", { p_page_id: id, p_action: action });
  if (error) {
    if (error.code === "P0002") return fail("Only the page's owner, or a workspace owner or admin, can share it.", { code: "unauthorized" });
    if (error.message === "rate limited") return fail("Too many changes at once. Try again later.", { code: "rate_limited" });
    logger.error("pages.share_failed", error, { userId: user.id });
    return fail("Could not change the link.", { code: "server" });
  }
  revalidatePath("/pages");
  const message = action === "disable" ? "Link turned off" : action === "reset" ? "New link created. The old one no longer works." : "Link sharing on";
  return ok({ token: data ?? null }, message);
}

/** Saved items in the current library matching a search, for linking from a page. */
export async function findItemsForPage(q: string): Promise<ActionResult<{ id: string; title: string | null; url: string; author_name: string | null }[]>> {
  if (!(await getSessionUser())) return fail(SIGNED_OUT, { code: "unauthorized" });
  const term = q.trim().slice(0, 100).replace(/[%_,()\\]/g, " ");
  const space = await getCurrentSpace();
  const supabase = await createClient();
  let query = inSpace(supabase.from("saved_posts").select("id,title,url,author_name"), space).eq("is_archived", false);
  if (term) query = query.or(`title.ilike.%${term}%,url.ilike.%${term}%,author_name.ilike.%${term}%`);
  const { data, error } = await query.order("created_at", { ascending: false }).limit(8);
  if (error) {
    logger.error("pages.find_items_failed", error);
    return fail("Search failed.", { code: "server" });
  }
  return ok(data ?? []);
}
