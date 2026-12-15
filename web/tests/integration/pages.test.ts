/**
 * Pages against a real local Supabase (D-039): personal pages are private;
 * workspace pages are read by members, edited by editors, shared by owners and
 * admins; a share link shows the page and its linked items (never notes) to
 * anyone, and stops working when turned off.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "../../src/lib/types/database";

const URL = process.env.SUPABASE_TEST_URL;
const PUB = process.env.SUPABASE_TEST_PUBLISHABLE_KEY;
const SERVICE = process.env.SUPABASE_TEST_SERVICE_KEY;
const d = URL && PUB && SERVICE ? describe : describe.skip;

type Client = SupabaseClient<Database>;
const opts = { auth: { persistSession: false, autoRefreshToken: false } };
const run = Date.now().toString(36);

let service: SupabaseClient;
const u: Record<string, { id: string; email: string; c: Client }> = {};

async function makeUser(name: string) {
  const email = `pg-${name}-${run}@example.test`;
  const password = `pw-${run}-${name}-Secure!`;
  const { data, error } = await service.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { full_name: name } });
  if (error) throw error;
  const c = createClient<Database>(URL!, PUB!, opts);
  const { error: e } = await c.auth.signInWithPassword({ email, password });
  if (e) throw e;
  u[name] = { id: data.user.id, email, c };
}

async function join(ws: string, name: string, role: "admin" | "editor" | "viewer") {
  expect((await u.owner.c.rpc("invite_to_workspace", { p_workspace_id: ws, p_email: u[name].email, p_role: role })).error).toBeNull();
  const invite = (await u[name].c.rpc("my_workspace_invites")).data!.find((i) => i.workspace_id === ws)!;
  expect((await u[name].c.rpc("respond_workspace_invite", { p_invite_id: invite.id, p_accept: true })).error).toBeNull();
}

const anon = () => createClient<Database>(URL!, PUB!, opts);

d("pages", () => {
  let ws: string;

  beforeAll(async () => {
    service = createClient(URL!, SERVICE!, opts);
    for (const n of ["owner", "admin", "editor", "viewer", "outsider"]) await makeUser(n);
    ws = (await u.owner.c.rpc("create_workspace", { p_name: "Pages team", p_kind: "research" })).data!;
    await join(ws, "admin", "admin");
    await join(ws, "editor", "editor");
    await join(ws, "viewer", "viewer");
  });

  afterAll(async () => {
    if (!service) return;
    await Promise.all(Object.values(u).map((x) => service.auth.admin.deleteUser(x.id)));
  });

  it("personal pages are private, and their links show linked items without notes", async () => {
    const post = await u.outsider.c
      .from("saved_posts")
      .insert({ user_id: u.outsider.id, url: `https://example.com/pg-${run}`, canonical_key: `pg-${run}`, title: "Linked post", notes: "secret note" })
      .select("id")
      .single();
    expect(post.error).toBeNull();
    const content = [
      { id: "a1", type: "h1", text: "Heading" },
      { id: "a2", type: "item", text: "why it matters", postId: post.data!.id },
    ];
    const page = await u.outsider.c.from("pages").insert({ user_id: u.outsider.id, title: "My plan", content }).select("id,created_by").single();
    expect(page.error).toBeNull();
    expect(page.data!.created_by).toBe(u.outsider.id);
    const id = page.data!.id;

    expect((await u.owner.c.from("pages").select("id").eq("id", id)).data).toEqual([]);
    expect((await u.owner.c.from("pages").update({ title: "x" }).eq("id", id).select("id")).data).toEqual([]);
    expect((await u.owner.c.rpc("set_page_share_link", { p_page_id: id, p_action: "enable" })).error?.code).toBe("P0002");

    const token = (await u.outsider.c.rpc("set_page_share_link", { p_page_id: id, p_action: "enable" })).data!;
    const shared = (await anon().rpc("get_public_page", { p_token: token })).data as {
      page: { title: string; content: unknown[] };
      items: Record<string, { title: string }>;
    };
    expect(shared.page.title).toBe("My plan");
    expect(shared.page.content).toHaveLength(2);
    expect(shared.items[post.data!.id].title).toBe("Linked post");
    expect(JSON.stringify(shared)).not.toContain("secret note");

    // Turning the link off stops it; a wrong token returns nothing.
    await u.outsider.c.rpc("set_page_share_link", { p_page_id: id, p_action: "disable" });
    expect((await anon().rpc("get_public_page", { p_token: token })).data).toBeNull();
    expect((await anon().rpc("get_public_page", { p_token: "x".repeat(32) })).data).toBeNull();
  });

  it("a shared page never reveals items from another library", async () => {
    const foreign = await u.owner.c
      .from("saved_posts")
      .insert({ user_id: u.owner.id, url: `https://example.com/pg-foreign-${run}`, canonical_key: `pg-foreign-${run}`, title: "Owner's private post" })
      .select("id")
      .single();
    const page = await u.outsider.c
      .from("pages")
      .insert({ user_id: u.outsider.id, title: "Sneaky", content: [{ id: "z", type: "item", text: "", postId: foreign.data!.id }] })
      .select("id")
      .single();
    const token = (await u.outsider.c.rpc("set_page_share_link", { p_page_id: page.data!.id, p_action: "enable" })).data!;
    const shared = (await anon().rpc("get_public_page", { p_token: token })).data as { items: Record<string, unknown> };
    expect(shared.items).toEqual({});
  });

  it("workspace pages: members read, editors write, viewers and outsiders can't", async () => {
    const page = await u.editor.c.from("pages").insert({ user_id: u.editor.id, workspace_id: ws, title: "Team doc" }).select("id,user_id,created_by").single();
    expect(page.error).toBeNull();
    expect(page.data).toMatchObject({ user_id: u.owner.id, created_by: u.editor.id });
    const id = page.data!.id;

    expect((await u.viewer.c.from("pages").select("title").eq("id", id)).data).toEqual([{ title: "Team doc" }]);
    expect((await u.outsider.c.from("pages").select("id").eq("id", id)).data).toEqual([]);
    expect((await u.viewer.c.from("pages").update({ title: "hacked" }).eq("id", id).select("id")).data).toEqual([]);
    expect((await u.viewer.c.from("pages").insert({ user_id: u.viewer.id, workspace_id: ws, title: "nope" })).error).not.toBeNull();
    expect((await u.editor.c.from("pages").update({ title: "Team doc v2" }).eq("id", id).select("title")).data).toEqual([{ title: "Team doc v2" }]);

    // A page can't be moved out of the workspace.
    expect((await u.editor.c.from("pages").update({ workspace_id: null }).eq("id", id)).error).not.toBeNull();

    // Sharing: editors and viewers can't; admins can, and everyone sees it's shared.
    for (const n of ["editor", "viewer", "outsider"]) {
      expect((await u[n].c.rpc("set_page_share_link", { p_page_id: id, p_action: "enable" })).error?.code).toBe("P0002");
    }
    const token = (await u.admin.c.rpc("set_page_share_link", { p_page_id: id, p_action: "enable" })).data!;
    expect(token).toMatch(/^[A-Za-z0-9_-]{32}$/);
    expect((await u.viewer.c.rpc("page_is_shared", { p_page_id: id })).data).toBe(true);
    expect((await u.outsider.c.rpc("page_is_shared", { p_page_id: id })).data).toBe(false);
    expect((await u.viewer.c.from("page_share_links").select("token").eq("page_id", id)).data).toEqual([]);
    const shared = (await anon().rpc("get_public_page", { p_token: token })).data as { page: { title: string }; owner_name: string };
    expect(shared.page.title).toBe("Team doc v2");
    expect(shared.owner_name).toBe("Pages team");

    // Deleting the page deletes its link.
    expect((await u.editor.c.from("pages").delete().eq("id", id).select("id")).data).toHaveLength(1);
    expect((await anon().rpc("get_public_page", { p_token: token })).data).toBeNull();
  });

  it("rejects content that doesn't fit the page's kind", async () => {
    const bad = await u.outsider.c.from("pages").insert({ user_id: u.outsider.id, content: { not: "an array" } });
    expect(bad.error).not.toBeNull();
    expect((await u.outsider.c.from("pages").insert({ user_id: u.outsider.id, kind: "sheet", content: [] })).error).not.toBeNull();
    expect((await u.outsider.c.from("pages").insert({ user_id: u.outsider.id, kind: "slides", content: {} })).error).not.toBeNull();
  });

  it("spreadsheets and calendars: same rules, kind can't change, shared with their kind", async () => {
    const sheet = await u.editor.c
      .from("pages")
      .insert({ user_id: u.editor.id, workspace_id: ws, kind: "sheet", title: "Budget", content: { columns: [{ id: "c1", name: "Item", type: "text" }], rows: [{ id: "r1", cells: { c1: "Rent" } }] } })
      .select("id,kind")
      .single();
    expect(sheet.error).toBeNull();
    expect(sheet.data!.kind).toBe("sheet");
    expect((await u.viewer.c.from("pages").select("kind").eq("id", sheet.data!.id)).data).toEqual([{ kind: "sheet" }]);
    expect((await u.editor.c.from("pages").update({ kind: "doc", content: [] }).eq("id", sheet.data!.id)).error).not.toBeNull();

    const cal = await u.outsider.c
      .from("pages")
      .insert({ user_id: u.outsider.id, kind: "calendar", title: "Plan", content: { events: [{ id: "e1", title: "Launch", date: "2026-12-20" }] } })
      .select("id")
      .single();
    expect(cal.error).toBeNull();
    const token = (await u.outsider.c.rpc("set_page_share_link", { p_page_id: cal.data!.id, p_action: "enable" })).data!;
    const shared = (await anon().rpc("get_public_page", { p_token: token })).data as { page: { kind: string; content: { events: { title: string }[] } }; items: object };
    expect(shared.page.kind).toBe("calendar");
    expect(shared.page.content.events[0].title).toBe("Launch");
    expect(shared.items).toEqual({});
  });
});
