/**
 * Builds the "you've been invited" email (pure: no I/O, so it is unit-tested).
 * Every value that comes from a user (names, emails) is escaped for HTML and
 * stripped of line breaks, so it can't inject markup or extra mail headers.
 */
import { APP_NAME } from "@/lib/site";
import { emailLayout, emailText } from "@/lib/email-layout";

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
  const roleLabel = input.kind === "workspace" ? (input.role ?? "viewer") : "viewer";
  const html = emailLayout({
    siteUrl: input.siteUrl,
    preheader: `${who} invited you to ${what}. ${access}`,
    eyebrow: input.kind === "workspace" ? "Workspace invitation" : "Collection invitation",
    headingHtml: `${e(name || email || "Someone")} invited you to “${e(space)}”`,
    bodyHtml:
      emailText.p(`<strong style="color:#18181b">${e(who)}</strong> wants to share ${input.kind === "workspace" ? "a workspace" : "a collection"} with you on ${e(APP_NAME)}, where they keep the posts, articles and papers worth saving.`) +
      `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:18px 0 4px;background:#f7f7fa;border:1px solid #ececf1;border-radius:12px"><tr>
        <td style="padding:14px 16px">
          <p style="margin:0;font-size:12px;color:#8a8a94">${input.kind === "workspace" ? "Workspace" : "Collection"}</p>
          <p style="margin:2px 0 0;font-size:16px;font-weight:600;color:#18181b">${e(space)}</p>
        </td>
        <td align="right" style="padding:14px 16px">
          <span style="display:inline-block;padding:4px 10px;border-radius:999px;background:#eef0ff;color:#4f46e5;font-size:12px;font-weight:600;text-transform:capitalize">${e(roleLabel)}</span>
        </td>
      </tr></table>` +
      `<p style="margin:10px 0 0;font-size:13.5px;line-height:1.6;color:#6b6b75">${e(access)}</p>`,
    button: { href: link, label: "Accept invitation" },
    afterHtml: `<p style="margin:14px 0 0;font-size:13.5px;line-height:1.6;color:#6b6b75">Sign in with this email address, or create a free account with it, then accept under “Shared with you”.</p>`,
    footnoteHtml: `You got this because ${e(who)} invited this address on ${e(APP_NAME)}. If you weren't expecting it, you can ignore this email. Nothing happens unless you accept.`,
  });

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
