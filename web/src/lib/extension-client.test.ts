import { describe, expect, it } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { EXTENSION_DOWNLOAD, EXTENSION_VERSION, detectBrowser, isNewer } from "./extension-client";

describe("extension download", () => {
  it("offers the version in manifest.json, and that zip is in public/", () => {
    const manifest = JSON.parse(readFileSync(path.resolve(__dirname, "../../../extension/manifest.json"), "utf8"));
    expect(EXTENSION_VERSION).toBe(manifest.version);
    expect(existsSync(path.resolve(__dirname, "../../public", EXTENSION_DOWNLOAD.slice(1)))).toBe(true);
  });

  it("compares versions", () => {
    expect(isNewer("0.1.1", "0.1.0")).toBe(true);
    expect(isNewer("0.1.1", "0.1.1")).toBe(false);
    expect(isNewer("0.2.0", "0.10.0")).toBe(false);
    expect(isNewer("0.1.1", null)).toBe(true);
  });

  it("detects browsers", () => {
    const chrome = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
    expect(detectBrowser(chrome)).toMatchObject({ supported: true, name: "Chrome", extensionsUrl: "chrome://extensions" });
    expect(detectBrowser(chrome, true)).toMatchObject({ name: "Brave", extensionsUrl: "brave://extensions" });
    expect(detectBrowser(`${chrome} Edg/131.0.0.0`)).toMatchObject({ name: "Edge", extensionsUrl: "edge://extensions" });
    expect(detectBrowser("Mozilla/5.0 (Macintosh; Intel Mac OS X 14_5) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15").supported).toBe(false);
    expect(detectBrowser("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/131 Mobile/15E148 Safari/604.1").supported).toBe(false);
    expect(detectBrowser("Mozilla/5.0 (Windows NT 10.0; rv:133.0) Gecko/20100101 Firefox/133.0").supported).toBe(false);
  });
});
