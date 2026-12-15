import { describe, expect, it } from "vitest";
import { cn } from "./utils";

describe("cn", () => {
  it("treats the custom text sizes as font sizes, not colours", () => {
    expect(cn("text-bg text-[15px]", "text-reading")).toBe("text-bg text-reading");
    expect(cn("text-muted text-sm", "text-ui")).toBe("text-muted text-ui");
    expect(cn("text-xs", "text-micro")).toBe("text-micro");
  });
});
