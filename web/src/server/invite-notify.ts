import "server-only";
import { createClient } from "@/lib/supabase/server";
import { publicEnv } from "@/lib/env";
import { buildInviteEmail } from "@/lib/invite-email";
export { inviteMessage } from "@/lib/invite-email";
import type { SessionUser } from "@/server/auth";
import { sendMail, type SendResult } from "@/server/mailer";

type Target = { kind: "workspace"; id: string; role: "admin" | "editor" | "viewer" } | { kind: "collection"; id: string };

/**
 * Emails the invitee after the invitation row was created. Names are read with the
 * inviter's own session (RLS), so nothing is revealed that the inviter can't already see.
 */
export async function emailInvite(user: SessionUser, to: string, target: Target): Promise<SendResult> {
  const supabase = await createClient();
  const table = target.kind === "workspace" ? "workspaces" : "collections";
  const [space, profile] = await Promise.all([
    supabase.from(table).select("name").eq("id", target.id).maybeSingle(),
    supabase.from("profiles").select("display_name").eq("id", user.id).maybeSingle(),
  ]);
  const mail = buildInviteEmail({
    kind: target.kind,
    spaceName: space.data?.name ?? "",
    inviterName: profile.data?.display_name ?? null,
    inviterEmail: user.email,
    role: target.kind === "workspace" ? target.role : undefined,
    siteUrl: publicEnv.siteUrl,
  });
  return sendMail({ to, ...mail });
}

