import { describe, expect, it } from "vitest";
import { inboxFor } from "@/lib/webmail";

describe("inboxFor", () => {
  it("links common webmail providers", () => {
    expect(inboxFor("a@gmail.com")?.label).toBe("Open Gmail");
    expect(inboxFor("a@Outlook.com")?.label).toBe("Open Outlook");
    expect(inboxFor("a@yahoo.co.in")?.label).toBe("Open Yahoo Mail");
  });
  it("shows no button for other domains", () => {
    expect(inboxFor("a@university.edu")).toBeNull();
    expect(inboxFor("not-an-email")).toBeNull();
  });
});
