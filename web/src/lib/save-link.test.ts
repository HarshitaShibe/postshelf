import { describe, expect, it } from "vitest";
import { bookmarkletFor, linkToSave } from "./save-link";

describe("linkToSave", () => {
  it("accepts http and https links", () => {
    expect(linkToSave("https://www.linkedin.com/posts/jane_ai-activity-1234567890123456789-abcd")).toBe(
      "https://www.linkedin.com/posts/jane_ai-activity-1234567890123456789-abcd",
    );
    expect(linkToSave("  http://example.com/a?b=1  ")).toBe("http://example.com/a?b=1");
  });

  it("rejects anything else", () => {
    for (const bad of [undefined, null, 1, ["https://a.com"], "", "not a url", "javascript:alert(1)", "data:text/html,hi", "file:///c:/x", "https://user:pw@example.com/", `https://a.com/${"x".repeat(2100)}`]) {
      expect(linkToSave(bad)).toBeNull();
    }
  });
});

describe("bookmarkletFor", () => {
  it("opens the dashboard save dialog with the current page's address", () => {
    const code = bookmarkletFor("https://postshelf.vercel.app");
    expect(code.startsWith("javascript:")).toBe(true);
    expect(code).toContain('"https://postshelf.vercel.app/dashboard?save="+encodeURIComponent(location.href)');
    // Only the address is read: no page content, cookies or storage.
    expect(code).not.toMatch(/document|cookie|Storage|innerText|textContent/);
  });
});
