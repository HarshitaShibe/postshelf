/**
 * The extension saving into a workspace (D-041): token API functions with p_workspace_id.
 * Real local Supabase, real users.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "../../src/lib/types/database";

const URL = process.env.SUPABASE_TEST_URL;
const PUB = process.env.SUPABASE_TEST_PUBLISHABLE_KEY;
const SERVICE = process.env.SUPABASE_TEST_SERVICE_KEY;
const d = URL && PUB && SERVICE ? describe : describe.skip;

type Client = SupabaseClient<Database>;
type User = { id: string; email: string; c: Client; token: string };
const opts = { auth: { persistSession: false, autoRefreshToken: false } };
const run = Date.now().toString(36);
const KEY = (n: number) => `urn:li:activity:9${String(n).padStart(18, "0")}`;
const LINK = (n: number) => `https://www.linkedin.com/feed/update/${KEY(n)}/`;
type Library = { libraries: { id: string | null; name: string; role: string }[]; workspaceId: string | null; collections: { id: string; name: string }[]; tags: { name: string }[] };

let admin: SupabaseClient;
let anon: Client;
const made: User[] = [];

async function makeUser(name: string): Promise<User> {
  const email = `apiws-${name}-${run}@example.test`;
  const password = `pw-${run}-${name}-Secure!`;
  const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
  if (error) throw error;
  const c = createClient<Database>(URL!, PUB!, opts);
  await c.auth.signInWithPassword({ email, password });
  const token = (await c.rpc("create_api_token", { p_name: "Extension" })).data!;
  const u = { id: data.user.id, email, c, token };
  made.push(u);
  return u;
}

d("extension saving into workspaces", () => {
  let owner: User, editor: User, viewer: User, outsider: User;
  let ws: string;

  beforeAll(async () => {
    admin = createClient(URL!, SERVICE!, opts);
    anon = createClient<Database>(URL!, PUB!, opts);
    [owner, editor, viewer, outsider] = await Promise.all(["owner", "editor", "viewer", "outsider"].map(makeUser));
    ws = (await owner.c.rpc("create_workspace", { p_name: "Team shelf" })).data!;
    const add = await admin.from("workspace_members").insert([
      { workspace_id: ws, user_id: editor.id, email: editor.email, role: "editor" },
      { workspace_id: ws, user_id: viewer.id, email: viewer.email, role: "viewer" },
    ]);
    expect(add.error).toBeNull();
    await owner.c.from("collections").insert({ user_id: owner.id, workspace_id: ws, name: "Team reads" });
  });

  afterAll(async () => {
    await Promise.all(made.map((u) => admin?.auth.admin.deleteUser(u.id)));
  });

  it("lists Personal first, then workspaces you can save to (not ones you only view)", async () => {
    const e = (await anon.rpc("api_library", { p_token: editor.token })).data as unknown as Library;
    expect(e.libraries.map((l) => [l.id, l.name])).toEqual([[null, "Personal"], [ws, "Team shelf"]]);
    expect(e.workspaceId).toBeNull();
    const v = (await anon.rpc("api_library", { p_token: viewer.token })).data as unknown as Library;
    expect(v.libraries.map((l) => l.id)).toEqual([null]);
  });

  it("loads a workspace's collections only for its editors", async () => {
    const e = (await anon.rpc("api_library", { p_token: editor.token, p_workspace_id: ws })).data as unknown as Library;
    expect(e.collections.map((c) => c.name)).toEqual(["Team reads"]);
    for (const u of [viewer, outsider]) {
      const r = await anon.rpc("api_library", { p_token: u.token, p_workspace_id: ws });
      expect(r.error?.code).toBe("42501");
    }
  });

  it("an editor saves into the workspace: owned by the workspace, created by the editor, tags in the workspace", async () => {
    const saved = await anon.rpc("api_save_post", { p_token: editor.token, p_url: LINK(1), p_canonical_key: KEY(1), p_title: "Team post", p_tag_names: ["research"], p_workspace_id: ws });
    expect(saved.error).toBeNull();
    const id = (saved.data as { id: string }).id;
    const row = (await admin.from("saved_posts").select("user_id,workspace_id,created_by").eq("id", id).single()).data;
    expect(row).toEqual({ user_id: owner.id, workspace_id: ws, created_by: editor.id });
    const tag = (await admin.from("tags").select("workspace_id,user_id").eq("name", "research").eq("workspace_id", ws).single()).data;
    expect(tag).toEqual({ workspace_id: ws, user_id: owner.id });
    // The viewer sees it in the workspace; the editor's personal library doesn't have it.
    expect((await viewer.c.from("saved_posts").select("title").eq("id", id)).data).toEqual([{ title: "Team post" }]);
    expect((await anon.rpc("api_find_post", { p_token: editor.token, p_canonical_key: KEY(1) })).data).toBeNull();
    expect(((await anon.rpc("api_find_post", { p_token: owner.token, p_canonical_key: KEY(1), p_workspace_id: ws })).data as { id: string }).id).toBe(id);
    // Same link again in the workspace: a duplicate. In the personal library: a new item.
    expect((await anon.rpc("api_save_post", { p_token: owner.token, p_url: LINK(1), p_canonical_key: KEY(1), p_title: "x", p_workspace_id: ws })).data).toEqual({ id, duplicate: true });
    expect(((await anon.rpc("api_save_post", { p_token: editor.token, p_url: LINK(1), p_canonical_key: KEY(1), p_title: "Mine" })).data as { duplicate: boolean }).duplicate).toBe(false);
  });

  it("viewers and outsiders can't save or make collections there; another library's collection is refused", async () => {
    for (const u of [viewer, outsider]) {
      expect((await anon.rpc("api_save_post", { p_token: u.token, p_url: LINK(2), p_canonical_key: KEY(2), p_title: "No", p_workspace_id: ws })).error?.code).toBe("42501");
      expect((await anon.rpc("api_create_collection", { p_token: u.token, p_name: "No", p_workspace_id: ws })).error?.code).toBe("42501");
    }
    const personal = (await editor.c.from("collections").insert({ user_id: editor.id, name: "Mine" }).select("id").single()).data!.id;
    const r = await anon.rpc("api_save_post", { p_token: editor.token, p_url: LINK(3), p_canonical_key: KEY(3), p_title: "Wrong", p_collection_id: personal, p_workspace_id: ws });
    expect(r.error?.code).toBe("23503");
  });

  it("an editor makes a workspace collection from the popup, and the same name is reused", async () => {
    const a = (await anon.rpc("api_create_collection", { p_token: editor.token, p_name: "From popup", p_workspace_id: ws })).data as { id: string; existing: boolean };
    expect(a.existing).toBe(false);
    expect((await admin.from("collections").select("workspace_id,user_id,created_by").eq("id", a.id).single()).data).toEqual({ workspace_id: ws, user_id: owner.id, created_by: editor.id });
    const b = (await anon.rpc("api_create_collection", { p_token: owner.token, p_name: "from POPUP", p_workspace_id: ws })).data as { id: string; existing: boolean };
    expect(b).toMatchObject({ id: a.id, existing: true });
  });
});
