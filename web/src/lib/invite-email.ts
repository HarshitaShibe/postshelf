/**
 * Builds the "you've been invited" email (pure: no I/O, so it is unit-tested).
 * Every value that comes from a user (names, emails) is escaped for HTML and
 * stripped of line breaks, so it can't inject markup or extra mail headers.
 */
import { APP_NAME } from "@/lib/site";

export type InviteEmailInput = {
  kind: "workspace" | "collection";
  /** Name of the workspace or collection. */
  spaceName: string;
  /** Display name of the person inviting, if they set one. */
  inviterName: string | null;
  inviterEmail: string | null;
  /** Workspace role ("admin" | "editor" | "viewer"); collections are view-only. */
  role?: "admin" | "editor" | "viewer";
  /** Public app URL without a trailing slash, e.g. https://postshelf.vercel.app */
  siteUrl: string;
};

export type InviteEmail = { subject: string; text: string; html: string };

const ROLE_TEXT = {
  admin: "an admin (manage members and content)",
  editor: "an editor (add, edit and delete posts, collections and tags)",
  viewer: "a viewer (read only)",
} as const;

/** One line, no control characters, trimmed to a sane length. */
export function oneLine(value: string, max = 120): string {
  const clean = value.replace(/[\u0000-\u001f\u007f]+/g, " ").replace(/\s+/g, " ").trim();
  return clean.length > max ? `${clean.slice(0, max - 1)}…` : clean;
}

export function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

export function buildInviteEmail(input: InviteEmailInput): InviteEmail {
  const space = oneLine(input.spaceName, 80) || (input.kind === "workspace" ? "a workspace" : "a collection");
  const name = input.inviterName ? oneLine(input.inviterName, 60) : "";
  const email = input.inviterEmail ? oneLine(input.inviterEmail, 120) : "";
  const who = name && email ? `${name} (${email})` : name || email || "Someone";
  const link = `${input.siteUrl}/shared`;
  const what = input.kind === "workspace" ? `the workspace “${space}”` : `the collection “${space}”`;
  const access =
    input.kind === "workspace" ? `You'll join as ${ROLE_TEXT[input.role ?? "viewer"]}.` : "You'll be able to view it (not edit it).";

  const subject = oneLine(`${name || email || "Someone"} invited you to “${space}” on ${APP_NAME}`, 150);
  const text = [
    `${who} invited you to ${what} on ${APP_NAME}.`,
    access,
    "",
    "To accept:",
    `1. Open ${link}`,
    "2. Sign in with this email address, or create an account with it if you don't have one.",
    "3. Accept the invitation under “Shared with you”.",
    "",
    `If you weren't expecting this, you can ignore this email. Nothing happens unless you accept.`,
  ].join("\n");

  const e = escapeHtml;
  const html = `<!doctype html><html><body style="margin:0;background:#f6f6f4;font-family:-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#18181b">
<div style="max-width:480px;margin:0 auto;padding:32px 20px">
<p style="font-weight:600;font-size:15px;margin:0 0 24px">${e(APP_NAME)}</p>
<div style="background:#fff;border:1px solid #e4e4e7;border-radius:14px;padding:24px">
<p style="font-size:16px;line-height:1.5;margin:0 0 8px"><strong>${e(who)}</strong> invited you to ${input.kind === "workspace" ? "the workspace" : "the collection"} <strong>“${e(space)}”</strong>.</p>
<p style="font-size:14px;line-height:1.5;color:#52525b;margin:0 0 20px">${e(access)}</p>
<a href="${e(link)}" style="display:inline-block;background:#18181b;color:#fff;text-decoration:none;font-weight:600;font-size:14px;padding:11px 18px;border-radius:9px">Open invitation</a>
<p style="font-size:13px;line-height:1.5;color:#52525b;margin:20px 0 0">Sign in with this email address (or create an account with it), then accept under “Shared with you”.</p>
</div>
<p style="font-size:12px;line-height:1.5;color:#a1a1aa;margin:16px 4px 0">If you weren't expecting this, ignore this email. Nothing happens unless you accept.</p>
</div></body></html>`;

  return { subject, text, html };
}

/** The toast text after an invite, honest about whether the email went out. */
export function inviteMessage(email: string, result: { sent: true } | { sent: false; reason: "not_configured" | "failed" }): string {
  if (result.sent) return `Invited ${email} and emailed them the invitation.`;
  const how = "Tell them to sign in with that address and open “Shared with you”.";
  return result.reason === "failed"
    ? `Invited ${email}, but the email couldn't be sent. ${how}`
    : `Invited ${email}. No email was sent. ${how}`;
}
