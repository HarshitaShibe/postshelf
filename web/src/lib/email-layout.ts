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
  const site = esc(i.siteUrl);
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light only"><meta name="supported-color-schemes" content="light"><title>${esc(APP_NAME)}</title></head>
<body style="margin:0;padding:0;background:#f5f5f5;-webkit-font-smoothing:antialiased">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent">${esc(i.preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#f5f5f5">
<tr><td align="center" style="padding:40px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;font-family:${FONT};color:#0a0a0a">
  <tr><td style="background:#ffffff;border:1px solid #e5e5e5;border-radius:16px">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
      <tr><td style="padding:22px 40px;border-bottom:1px solid #eeeeee">
        <a href="${site}" style="text-decoration:none;color:#0a0a0a">
          <img src="${site}/email/logo.png" width="28" height="28" alt="" style="display:inline-block;vertical-align:middle;border:0;border-radius:7px">
          <span style="display:inline-block;vertical-align:middle;margin-left:10px;font-size:17px;font-weight:700;letter-spacing:-0.4px;color:#0a0a0a">Post<span style="color:#737373">shelf</span></span>
        </a>
      </td></tr>
      <tr><td style="padding:40px 40px 36px">
        ${i.eyebrow ? `<p style="margin:0 0 12px;font-size:12px;font-weight:600;letter-spacing:1px;text-transform:uppercase;color:#737373">${esc(i.eyebrow)}</p>` : ""}
        <h1 style="margin:0 0 16px;font-size:26px;line-height:1.25;font-weight:700;letter-spacing:-0.6px;color:#0a0a0a">${i.headingHtml}</h1>
        ${i.bodyHtml}
        <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:30px 0 6px"><tr>
          <td style="border-radius:10px;background:#0a0a0a">
            <a href="${href}" style="display:inline-block;padding:15px 30px;font-size:15px;font-weight:600;color:#ffffff;text-decoration:none;border-radius:10px">${esc(i.button.label)}</a>
          </td>
        </tr></table>
        ${i.afterHtml ?? ""}
      </td></tr>
      <tr><td style="padding:20px 40px 26px;border-top:1px solid #eeeeee;background:#fafafa;border-radius:0 0 16px 16px;font-size:12.5px;line-height:1.6;color:#737373">
        Button not working? Copy this link into your browser:<br><a href="${href}" style="color:#0a0a0a;word-break:break-all">${href}</a>
      </td></tr>
    </table>
  </td></tr>
  <tr><td align="center" style="padding:24px 24px 0;font-size:12.5px;line-height:1.65;color:#737373">
    ${i.footnoteHtml}
    <p style="margin:14px 0 0;color:#a3a3a3">${esc(APP_NAME)} &middot; Never lose an idea worth keeping &middot; <a href="${site}" style="color:#a3a3a3">${esc(i.siteUrl.replace(/^https?:\/\//, ""))}</a></p>
  </td></tr>
</table>
</td></tr>
</table>
</body></html>`;
}

export const emailText = {
  p: (html: string) => `<p style="margin:0 0 14px;font-size:16px;line-height:1.65;color:#404040">${html}</p>`,
  /** A one-time code in a large, easy-to-copy box. `codeHtml` is already escaped (or a template placeholder). */
  code: (label: string, codeHtml: string) =>
    `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:22px 0 4px"><tr><td style="padding:16px 22px;background:#f5f5f5;border:1px solid #e5e5e5;border-radius:12px">` +
    `<p style="margin:0 0 6px;font-size:12px;font-weight:600;letter-spacing:1px;text-transform:uppercase;color:#737373">${esc(label)}</p>` +
    `<p style="margin:0;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:30px;font-weight:700;letter-spacing:6px;color:#0a0a0a">${codeHtml}</p>` +
    `</td></tr></table>`,
};
