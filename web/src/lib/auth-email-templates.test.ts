import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { authEmailTemplates } from "./auth-email-templates";

const dir = path.resolve(__dirname, "../../../supabase/templates");

describe("Supabase auth email templates", () => {
  const templates = authEmailTemplates();

  it("use token-hash links that work in any browser", () => {
    const [confirm, signIn, recovery] = templates;
    expect(confirm.html).toContain('href="{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&amp;type=email&amp;next=/dashboard"');
    expect(signIn.html).toContain('href="{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&amp;type=email&amp;next=/dashboard"');
    expect(recovery.html).toContain('href="{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&amp;type=recovery"');
    for (const t of templates) expect(t.html).not.toContain("ConfirmationURL");
  });

  it("show the one-time code in the confirmation and sign-in emails", () => {
    const [confirm, signIn, recovery] = templates;
    expect(confirm.html).toContain("{{ .Token }}");
    expect(signIn.html).toContain("{{ .Token }}");
    expect(recovery.html).not.toContain("{{ .Token }}");
  });

  it("match the files in supabase/templates", () => {
    for (const t of templates) {
      const file = path.join(dir, t.file);
      if (process.env.UPDATE_EMAIL_TEMPLATES) {
        mkdirSync(dir, { recursive: true });
        writeFileSync(file, t.html);
      }
      expect(existsSync(file), `${t.file} missing: regenerate with UPDATE_EMAIL_TEMPLATES=1`).toBe(true);
      expect(readFileSync(file, "utf8")).toBe(t.html);
    }
  });
});
