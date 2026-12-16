import { describe, expect, it } from "vitest";
import type { ErrorEvent } from "@sentry/nextjs";
import { scrubBreadcrumb, scrubEvent, scrubText, scrubUrl } from "./monitoring";

describe("error monitoring never sends private data", () => {
  it("hides emails, API keys, bearer tokens, JWTs and share tokens", () => {
    const t = scrubText("user jane.doe+x@gmail.com used psk_0123456789abcdef with Bearer abc.def-ghi at /s/AbCdEf123456_-xyz and /s/p/QwErTy0987654321");
    expect(t).not.toMatch(/jane|0123456789abcdef|abc\.def|AbCdEf|QwErTy/);
    expect(t).toContain("[email]");
    expect(t).toContain("/s/[token]");
    expect(t).toContain("/s/p/[token]");
    expect(scrubText("eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV")).toBe("[jwt]");
  });

  it("drops query strings and fragments (searches, saved links, sign-in codes)", () => {
    expect(scrubUrl("https://postshelf.vercel.app/posts?q=salary+negotiation&tag=private#x")).toBe("https://postshelf.vercel.app/posts");
    expect(scrubUrl("https://postshelf.vercel.app/auth/callback?code=secret")).toBe("https://postshelf.vercel.app/auth/callback");
  });

  it("strips the user, cookies, headers, body, extras and typed input from an event", () => {
    const event = {
      type: undefined,
      message: "Failed for a@b.co",
      user: { email: "a@b.co", id: "u1" },
      server_name: "host",
      extra: { notes: "my private note" },
      request: {
        url: "https://postshelf.vercel.app/s/AbCdEf123456789?x=1",
        cookies: { sb: "secret" },
        data: { password: "hunter2" },
        query_string: "q=private",
        headers: { authorization: "Bearer psk_abcdef0123456789", cookie: "sb=1", "user-agent": "Edge" },
      },
      exception: { values: [{ type: "Error", value: "could not save https://x.com for a@b.co" }] },
      breadcrumbs: [
        { category: "ui.input", message: "typed secret" },
        { category: "fetch", data: { url: "https://postshelf.vercel.app/api/v1/posts/lookup?url=https://private.link", method: "GET", status_code: 500, body: "x" } },
        { category: "navigation", data: { from: "/s/p/AbCdEf1234567890", to: "/posts?q=me" } },
      ],
    } as unknown as ErrorEvent;
    const out = scrubEvent(event);
    const json = JSON.stringify(out);
    for (const secret of ["a@b.co", "hunter2", "my private note", "AbCdEf", "private.link", "q=", "psk_abcdef", "typed secret", "sb=1"]) expect(json).not.toContain(secret);
    expect(out.request?.headers).toEqual({ "user-agent": "Edge" });
    expect(out.request?.url).toBe("https://postshelf.vercel.app/s/[token]");
    expect(out.breadcrumbs).toHaveLength(2);
    expect(out.breadcrumbs?.[0].data).toEqual({ url: "https://postshelf.vercel.app/api/v1/posts/lookup", method: "GET", status_code: 500 });
  });

  it("keeps clicks but never typed text", () => {
    expect(scrubBreadcrumb({ category: "ui.input", message: "x" })).toBeNull();
    expect(scrubBreadcrumb({ category: "ui.click", message: "button.save" })?.message).toBe("button.save");
  });
});
