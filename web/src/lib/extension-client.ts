// Browser-side helpers for the extension: is it installed, and which browser is this?
import { allowedExtensionIds } from "@/lib/extension";

/** The version offered on /get-extension. Must match extension/manifest.json (checked by a test). */
export const EXTENSION_VERSION = "0.1.2";
export const EXTENSION_DOWNLOAD = `/downloads/postshelf-extension-${EXTENSION_VERSION}.zip`;

export type ExtensionStatus =
  | { installed: false }
  /** version is null for builds older than 0.1.1, which don't answer the check. */
  | { installed: true; id: string; version: string | null; connected: boolean };

type Runtime = { sendMessage: (id: string, msg: unknown, cb: (res: unknown) => void) => void; lastError?: unknown };

function runtime(): Runtime | null {
  const c = (globalThis as { chrome?: { runtime?: Runtime } }).chrome;
  return c?.runtime?.sendMessage ? c.runtime : null;
}

function ask(rt: Runtime, id: string, timeoutMs: number): Promise<unknown | undefined> {
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve(undefined), timeoutMs);
    try {
      rt.sendMessage(id, { type: "postshelf:ping" }, (reply) => {
        clearTimeout(timer);
        // lastError: no extension with this ID (or it refused this site).
        resolve(rt.lastError ? undefined : reply);
      });
    } catch {
      clearTimeout(timer);
      resolve(undefined);
    }
  });
}

/**
 * Asks the extension whether it's installed. Chromium only exposes chrome.runtime to a page
 * when an installed extension lists this site, so no runtime means not installed.
 */
export async function checkExtension(timeoutMs = 1500): Promise<ExtensionStatus> {
  const rt = runtime();
  if (!rt) return { installed: false };
  for (const id of allowedExtensionIds()) {
    const reply = (await ask(rt, id, timeoutMs)) as { ok?: boolean; version?: unknown; connected?: unknown } | undefined;
    if (reply && typeof reply === "object") {
      const version = reply.ok && typeof reply.version === "string" ? reply.version : null;
      return { installed: true, id, version, connected: reply.connected === true };
    }
  }
  return { installed: false };
}

/** Newer than what's installed? Plain dotted numbers. */
export function isNewer(available: string, installed: string | null): boolean {
  if (!installed) return true;
  const a = available.split(".").map(Number);
  const b = installed.split(".").map(Number);
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    if ((a[i] ?? 0) !== (b[i] ?? 0)) return (a[i] ?? 0) > (b[i] ?? 0);
  }
  return false;
}

export type BrowserInfo = {
  /** Can install the extension (desktop Chromium). */
  supported: boolean;
  name: string;
  /** Where its extensions page is. Sites can't link there, so it's typed or pasted. */
  extensionsUrl: string;
  /** Where the Developer mode switch is. */
  devModeHint: string;
};

export function detectBrowser(ua: string, isBrave = false): BrowserInfo {
  const mobile = /Android|iPhone|iPad|iPod|Mobile/i.test(ua);
  const chromiumHint = "the switch at the top right";
  if (mobile) return { supported: false, name: /iPhone|iPad|iPod/.test(ua) ? "Safari on iPhone or iPad" : "a phone browser", extensionsUrl: "", devModeHint: "" };
  if (/Firefox\//.test(ua)) return { supported: false, name: "Firefox", extensionsUrl: "", devModeHint: "" };
  if (/Edg\//.test(ua)) return { supported: true, name: "Edge", extensionsUrl: "edge://extensions", devModeHint: "the switch in the left-hand menu (or at the bottom of it)" };
  if (/OPR\//.test(ua)) return { supported: true, name: "Opera", extensionsUrl: "opera://extensions", devModeHint: chromiumHint };
  if (isBrave) return { supported: true, name: "Brave", extensionsUrl: "brave://extensions", devModeHint: chromiumHint };
  if (/Chrome\//.test(ua)) return { supported: true, name: "Chrome", extensionsUrl: "chrome://extensions", devModeHint: chromiumHint };
  if (/Safari\//.test(ua)) return { supported: false, name: "Safari", extensionsUrl: "", devModeHint: "" };
  return { supported: true, name: "your browser", extensionsUrl: "chrome://extensions", devModeHint: chromiumHint };
}

let cached: BrowserInfo | null = null;
/** The same object every time (React's useSyncExternalStore needs that). */
export function currentBrowser(): BrowserInfo {
  if (!cached) {
    const nav = globalThis.navigator as (Navigator & { brave?: unknown }) | undefined;
    cached = detectBrowser(nav?.userAgent ?? "", Boolean(nav?.brave));
  }
  return cached;
}
