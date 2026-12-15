import { afterEach, describe, expect, it } from "vitest";
import { buildInviteEmail, escapeHtml, inviteMessage, oneLine } from "@/lib/invite-email";
import { isMailConfigured, sendMail } from "@/server/mailer";

const base = { siteUrl: "https://postshelf.vercel.app", inviterName: "Ada", inviterEmail: "ada@example.com" };

describe("buildInviteEmail", () => {
  it("describes a workspace invite with the role and the accept link", () => {
    const m = buildInviteEmail({ ...base, kind: "workspace", spaceName: "Research", role: "editor" });
    expect(m.subject).toBe("Ada invited you to “Research” on Postshelf");
    expect(m.text).toContain("Ada (ada@example.com) invited you to the workspace “Research”");
    expect(m.text).toContain("You'll join as an editor");
    expect(m.text).toContain("https://postshelf.vercel.app/shared");
    expect(m.html).toContain('href="https://postshelf.vercel.app/shared"');
  });

  it("describes a collection invite as view-only", () => {
    const m = buildInviteEmail({ ...base, kind: "collection", spaceName: "Reading list" });
    expect(m.text).toContain("the collection “Reading list”");
    expect(m.text).toContain("view it (not edit it)");
  });

  it("falls back to the email, then 'Someone', when there's no display name", () => {
    expect(buildInviteEmail({ ...base, inviterName: null, kind: "collection", spaceName: "X" }).subject).toMatch(/^ada@example.com invited/);
    expect(buildInviteEmail({ ...base, inviterName: null, inviterEmail: null, kind: "collection", spaceName: "X" }).subject).toMatch(/^Someone invited/);
  });

  it("escapes user-written names in the HTML and keeps the subject on one line", () => {
    const m = buildInviteEmail({ ...base, inviterName: "<b>Eve</b>", kind: "workspace", spaceName: 'Q3 "plans"\r\nBcc: victim@example.com', role: "viewer" });
    expect(m.html).not.toContain("<b>Eve</b>");
    expect(m.html).toContain("&lt;b&gt;Eve&lt;/b&gt;");
    expect(m.html).toContain("Q3 &quot;plans&quot;");
    expect(m.subject).not.toMatch(/[\r\n]/);
  });
});

describe("helpers", () => {
  it("oneLine strips control characters and truncates", () => {
    expect(oneLine("a\nb\tc")).toBe("a b c");
    expect(oneLine("x".repeat(200), 10)).toHaveLength(10);
  });
  it("escapeHtml escapes the five special characters", () => {
    expect(escapeHtml(`<a href="x">'&'</a>`)).toBe("&lt;a href=&quot;x&quot;&gt;&#39;&amp;&#39;&lt;/a&gt;");
  });
});

describe("invite email delivery status", () => {
  const saved = { ...process.env };
  afterEach(() => {
    process.env = { ...saved };
  });

  it("sends nothing and says so when SMTP isn't configured", async () => {
    delete process.env.SMTP_HOST;
    expect(isMailConfigured()).toBe(false);
    expect(await sendMail({ to: "a@example.com", subject: "s", text: "t", html: "h" })).toEqual({ sent: false, reason: "not_configured" });
  });

  it("toast text never claims an email went out when it didn't", () => {
    expect(inviteMessage("a@x.com", { sent: true })).toBe("Invited a@x.com and emailed them the invitation.");
    expect(inviteMessage("a@x.com", { sent: false, reason: "failed" })).toMatch(/email couldn't be sent/);
    expect(inviteMessage("a@x.com", { sent: false, reason: "not_configured" })).toMatch(/No email was sent/);
  });
});
