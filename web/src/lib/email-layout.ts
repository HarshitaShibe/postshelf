/**
 * Shared HTML shell for the emails the app sends itself (pure, no I/O).
 * Table layout and inline styles, because email clients ignore most CSS.
 * The Supabase auth templates in supabase/templates/ use the same design.
 *
 * Every string passed in as `*Html` must already be escaped by the caller.
 */
import { APP_NAME } from "@/lib/site";

export type EmailLayoutInput = {
  siteUrl: string;
  /** Hidden preview line shown next to the subject in the inbox. Plain text. */
  preheader: string;
  /** Small label above the heading, e.g. "Invitation". Plain text. */
  eyebrow?: string;
  headingHtml: string;
  /** Paragraphs and blocks between the heading and the button. */
  bodyHtml: string;
  button: { href: string; label: string };
  /** Muted small print at the bottom of the card. */
  afterHtml?: string;
  /** Why the reader got this email. */
  footnoteHtml: string;
};

const FONT = "-apple-system,BlinkMacSystemFont,'Segoe UI',Inter,Roboto,Helvetica,Arial,sans-serif";
const esc = (v: string) => v.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export function emailLayout(i: EmailLayoutInput): string {
  const href = esc(i.button.href);
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>${esc(APP_NAME)}</title></head>
<body style="margin:0;padding:0;background:#f4f4f7;-webkit-font-smoothing:antialiased">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent">${esc(i.preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#f4f4f7">
<tr><td align="center" style="padding:40px 16px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:520px;font-family:${FONT};color:#18181b">
  <tr><td style="padding:0 4px 22px">
    <a href="${esc(i.siteUrl)}" style="text-decoration:none;color:#18181b">
      <img src="${esc(i.siteUrl)}/email/logo.png" width="32" height="32" alt="" style="display:inline-block;vertical-align:middle;border:0;border-radius:8px">
      <span style="display:inline-block;vertical-align:middle;margin-left:10px;font-size:18px;font-weight:700;letter-spacing:-0.4px">${esc(APP_NAME)}</span>
    </a>
  </td></tr>
  <tr><td style="background:#ffffff;border:1px solid #e7e7ec;border-radius:18px;padding:36px 32px">
    ${i.eyebrow ? `<p style="margin:0 0 10px;font-size:12px;font-weight:600;letter-spacing:0.6px;text-transform:uppercase;color:#4f46e5">${esc(i.eyebrow)}</p>` : ""}
    <h1 style="margin:0 0 14px;font-size:24px;line-height:1.25;font-weight:700;letter-spacing:-0.5px;color:#18181b">${i.headingHtml}</h1>
    ${i.bodyHtml}
    <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:28px 0 8px"><tr>
      <td style="border-radius:12px;background:#4f46e5;background-image:linear-gradient(135deg,#6d5efc,#4f46e5)">
        <a href="${href}" style="display:inline-block;padding:14px 26px;font-size:15px;font-weight:600;color:#ffffff;text-decoration:none;border-radius:12px">${esc(i.button.label)} &rarr;</a>
      </td>
    </tr></table>
    ${i.afterHtml ?? ""}
    <p style="margin:26px 0 0;padding-top:20px;border-top:1px solid #efeff3;font-size:12.5px;line-height:1.6;color:#8a8a94">Button not working? Paste this link into your browser:<br><a href="${href}" style="color:#4f46e5;word-break:break-all">${href}</a></p>
  </td></tr>
  <tr><td style="padding:22px 8px 0;font-size:12.5px;line-height:1.6;color:#8a8a94">
    ${i.footnoteHtml}
    <p style="margin:14px 0 0">${esc(APP_NAME)} &middot; Never lose an idea worth keeping &middot; <a href="${esc(i.siteUrl)}" style="color:#8a8a94">${esc(i.siteUrl.replace(/^https?:\/\//, ""))}</a></p>
  </td></tr>
</table>
</td></tr>
</table>
</body></html>`;
}

export const emailText = {
  p: (html: string) => `<p style="margin:0 0 12px;font-size:15px;line-height:1.6;color:#52525b">${html}</p>`,
};
