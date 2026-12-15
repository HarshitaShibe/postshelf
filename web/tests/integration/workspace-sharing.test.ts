/**
 * Sharing a WORKSPACE collection, against a real local Supabase (D-038):
 * the workspace's owner and admins can turn on a link and invite people;
 * editors, viewers and outsiders can't. The shared view never includes notes.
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
  const email = `wss-${name}-${run}@example.test`;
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

d("sharing workspace collections", () => {
  let ws: string;
  let col: string;

  beforeAll(async () => {
    service = createClient(URL!, SERVICE!, opts);
    for (const n of ["owner", "admin", "editor", "viewer", "outsider", "guest"]) await makeUser(n);
    ws = (await u.owner.c.rpc("create_workspace", { p_name: "Sharing team", p_kind: "research" })).data!;
    await join(ws, "admin", "admin");
    await join(ws, "editor", "editor");
    await join(ws, "viewer", "viewer");
    const c = await u.editor.c.from("collections").insert({ name: "Team reading", user_id: u.editor.id, workspace_id: ws }).select("id").single();
    expect(c.error).toBeNull();
    col = c.data!.id;
    const p = await u.editor.c.from("saved_posts").insert({
      user_id: u.editor.id,
      workspace_id: ws,
      collection_id: col,
      url: `https://example.com/wss-${run}`,
      canonical_key: `wss-${run}`,
      title: "Team pick",
      notes: "team note, never shared",
    });
    expect(p.error).toBeNull();
  });

  afterAll(async () => {
    if (!service) return;
    await Promise.all(Object.values(u).map((x) => service.auth.admin.deleteUser(x.id)));
  });

  it("editors, viewers and outsiders can't turn on a link or invite", async () => {
    for (const n of ["editor", "viewer", "outsider"]) {
      expect((await u[n].c.rpc("set_collection_share_link", { p_collection_id: col, p_action: "enable" })).error?.code).toBe("P0002");
      expect((await u[n].c.rpc("invite_to_collection", { p_collection_id: col, p_email: u.guest.email })).error?.code).toBe("P0002");
    }
  });

  it("an admin turns on a link; anyone can open it, without notes", async () => {
    const link = await u.admin.c.rpc("set_collection_share_link", { p_collection_id: col, p_action: "enable" });
    expect(link.error).toBeNull();
    const token = link.data!;
    const anon = createClient<Database>(URL!, PUB!, opts);
    const shared = (await anon.rpc("get_public_collection", { p_token: token })).data as { collection: { name: string }; posts: Record<string, unknown>[] };
    expect(shared.collection.name).toBe("Team reading");
    expect(shared.posts.map((p) => p.title)).toEqual(["Team pick"]);
    expect(JSON.stringify(shared)).not.toContain("team note");

    // The owner and admins see the link; editors and viewers don't.
    for (const n of ["owner", "admin"]) expect((await u[n].c.from("collection_share_links").select("token").eq("collection_id", col)).data).toEqual([{ token }]);
    for (const n of ["editor", "viewer", "outsider"]) expect((await u[n].c.from("collection_share_links").select("token").eq("collection_id", col)).data).toEqual([]);

    // The owner turns it off: the link stops working.
    expect((await u.owner.c.rpc("set_collection_share_link", { p_collection_id: col, p_action: "disable" })).error).toBeNull();
    expect((await anon.rpc("get_public_collection", { p_token: token })).data).toBeNull();
  });

  it("an admin invites someone outside the workspace, who can then view it", async () => {
    expect((await u.admin.c.rpc("invite_to_collection", { p_collection_id: col, p_email: u.guest.email })).error).toBeNull();
    // Inviting the workspace owner is a no-op: they already have it.
    expect((await u.admin.c.rpc("invite_to_collection", { p_collection_id: col, p_email: u.owner.email })).error).toBeNull();
    expect((await u.owner.c.from("collection_invites").select("email").eq("collection_id", col)).data).toEqual([{ email: u.guest.email }]);

    const invite = (await u.guest.c.rpc("my_collection_invites")).data!.find((i) => i.collection_id === col)!;
    expect((await u.guest.c.rpc("respond_collection_invite", { p_invite_id: invite.id, p_accept: true })).error).toBeNull();
    const view = (await u.guest.c.rpc("get_shared_collection", { p_collection_id: col })).data as { posts: Record<string, unknown>[] } | null;
    expect(view?.posts.map((p) => p.title)).toEqual(["Team pick"]);
    expect(JSON.stringify(view)).not.toContain("team note");

    // Sharing doesn't open the rest of the workspace to the guest.
    expect((await u.guest.c.from("saved_posts").select("id").eq("workspace_id", ws)).data).toEqual([]);

    // Admins can remove the guest; editors can't.
    const byEditor = await u.editor.c.from("collection_members").delete().eq("collection_id", col).eq("user_id", u.guest.id).select("user_id");
    expect(byEditor.data).toEqual([]);
    const byAdmin = await u.admin.c.from("collection_members").delete().eq("collection_id", col).eq("user_id", u.guest.id).select("user_id");
    expect(byAdmin.data).toEqual([{ user_id: u.guest.id }]);
    expect((await u.guest.c.rpc("get_shared_collection", { p_collection_id: col })).data).toBeNull();
  });
});
