/**
 * The Supabase Auth email templates (confirm sign-up, reset password), built
 * from the same layout as the app's own emails. The output contains Supabase's
 * Go-template placeholders ({{ .SiteURL }}, {{ .TokenHash }}, {{ .Email }}).
 *
 * The files in supabase/templates/ are generated from this; the unit test
 * fails when they drift. Regenerate with:
 *   UPDATE_EMAIL_TEMPLATES=1 npx vitest run --project unit src/lib/auth-email-templates.test.ts
 * Then paste each file into Supabase → Authentication → Emails for production.
 */
import { APP_NAME } from "@/lib/site";
import { emailLayout, emailText } from "@/lib/email-layout";

const SITE = "{{ .SiteURL }}";

export type AuthTemplate = { file: string; subject: string; html: string };

export function authEmailTemplates(): AuthTemplate[] {
  return [
    {
      file: "confirmation.html",
      subject: `Confirm your email for ${APP_NAME}`,
      html: emailLayout({
        siteUrl: SITE,
        preheader: `One click and your ${APP_NAME} library is ready.`,
        eyebrow: "Welcome",
        headingHtml: "Confirm your email to open your library",
        bodyHtml:
          emailText.p(`Thanks for signing up for ${APP_NAME}. Confirm <strong style="color:#18181b">{{ .Email }}</strong> and you'll land in your library, signed in.`) +
          emailText.p("Then save your first post, article or paper, add a note on why it matters, and find it again whenever you need it."),
        button: { href: `${SITE}/auth/confirm?token_hash={{ .TokenHash }}&type=email&next=/dashboard`, label: "Confirm my email" },
        afterHtml: `<p style="margin:14px 0 0;font-size:13.5px;line-height:1.6;color:#6b6b75">The link works once and expires after an hour. You can open it in any browser.</p>`,
        footnoteHtml: `You got this because someone signed up for ${APP_NAME} with {{ .Email }}. If that wasn't you, ignore this email and the account won't be activated.`,
      }),
    },
    {
      file: "recovery.html",
      subject: `Reset your ${APP_NAME} password`,
      html: emailLayout({
        siteUrl: SITE,
        preheader: "Choose a new password for your library.",
        eyebrow: "Password reset",
        headingHtml: "Reset your password",
        bodyHtml: emailText.p(`Someone asked to reset the password for <strong style="color:#18181b">{{ .Email }}</strong> on ${APP_NAME}. If that was you, choose a new one below.`),
        button: { href: `${SITE}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery`, label: "Choose a new password" },
        afterHtml: `<p style="margin:14px 0 0;font-size:13.5px;line-height:1.6;color:#6b6b75">The link works once and expires after an hour.</p>`,
        footnoteHtml: "If you didn't ask for this, ignore this email. Your password won't change.",
      }),
    },
  ];
}
