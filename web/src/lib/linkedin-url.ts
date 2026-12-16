/**
 * LinkedIn URL parsing and normalization.
 *
 * Pure string handling only: we never fetch the URL or read LinkedIn content.
 * The canonical key is used for duplicate detection, so two different URLs that
 * point at the same post (share link vs. feed link, tracking params, trailing
 * slashes, mobile host) collapse to the same key.
 */

export type LinkedInUrlKind = "post" | "article" | "newsletter" | "event" | "profile" | "company" | "unknown";

export interface ParsedLinkedInUrl {
  /** Clean URL to store and open (https, www host, no query/fragment, trailing slash). */
  url: string;
  /** Stable identity used for duplicate detection. */
  canonicalKey: string;
  kind: LinkedInUrlKind;
  /** e.g. "urn:li:activity:7123456789012345678" when derivable. */
  urn: string | null;
}

export type ParseResult =
  | { ok: true; value: ParsedLinkedInUrl }
  | { ok: false; error: string };

const ALLOWED_HOSTS = new Set(["linkedin.com", "www.linkedin.com", "m.linkedin.com", "mobile.linkedin.com"]);
// Country subdomains like in.linkedin.com, uk.linkedin.com.
const COUNTRY_HOST = /^[a-z]{2}\.linkedin\.com$/;

type UrnType = "activity" | "ugcPost" | "share";
const URN_IN_PATH = /urn:li:(activity|ugcPost|share):(\d{6,25})/i;
const URN_IN_SLUG = /-(activity|ugcPost|share)-(\d{6,25})(?:-|$)/i;

function normalizeUrnType(t: string): UrnType {
  const lower = t.toLowerCase();
  if (lower === "ugcpost") return "ugcPost";
  return lower as "activity" | "share";
}

export function isLinkedInHost(host: string): boolean {
  return ALLOWED_HOSTS.has(host) || COUNTRY_HOST.test(host);
}

export const MAX_URL_LENGTH = 2048;

export function parseLinkedInUrl(input: string): ParseResult {
  const raw = input.trim();
  if (!raw) return { ok: false, error: "Paste a LinkedIn post URL." };
  if (raw.length > MAX_URL_LENGTH) return { ok: false, error: "That URL is too long." };

  let u: URL;
  try {
    // Accept "linkedin.com/..." without a scheme.
    u = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(raw) ? raw : `https://${raw}`);
  } catch {
    return { ok: false, error: "That doesn't look like a valid URL." };
  }

  if (u.protocol !== "https:" && u.protocol !== "http:") {
    return { ok: false, error: "Only http(s) links are supported." };
  }
  const host = u.hostname.toLowerCase();
  if (host === "lnkd.in") {
    return {
      ok: false,
      error: "Shortened lnkd.in links can't be verified. Open it and copy the full linkedin.com URL instead.",
    };
  }
  if (!isLinkedInHost(host)) {
    return { ok: false, error: "Only linkedin.com URLs can be saved." };
  }
  if (u.username || u.password) {
    return { ok: false, error: "That doesn't look like a valid URL." };
  }

  let path: string;
  try {
    path = decodeURIComponent(u.pathname);
  } catch {
    path = u.pathname;
  }
  path = path.replace(/\/{2,}/g, "/");
  const segments = path.split("/").filter(Boolean);
  const first = segments[0]?.toLowerCase();

  let kind: LinkedInUrlKind = "unknown";
  let urn: string | null = null;

  const urnMatch = path.match(URN_IN_PATH) ?? (first === "posts" ? path.match(URN_IN_SLUG) : null);
  if (urnMatch) {
    urn = `urn:li:${normalizeUrnType(urnMatch[1])}:${urnMatch[2]}`;
  }

  if (first === "posts" && segments.length >= 2) kind = "post";
  else if (first === "feed" && segments[1]?.toLowerCase() === "update" && urn) kind = "post";
  else if (first === "pulse" && segments.length >= 2) kind = "article";
  else if (first === "newsletters" && segments.length >= 2) kind = "newsletter";
  else if (first === "events" && segments.length >= 2) kind = "event";
  else if (urn) kind = "post";
  // A person's profile: linkedin.com/in/{handle}. Sub-pages (/details/…, /recent-activity/…)
  // are the same person, so they're saved as the profile itself. Only the link is kept.
  else if (first === "in" && segments[1]) kind = "profile";
  // An organisation's page: company, showcase or school. Sub-pages (/about/, /posts/, /jobs/…) are the same page.
  else if ((first === "company" || first === "showcase" || first === "school") && segments[1]) kind = "company";

  if (kind === "unknown") {
    return {
      ok: false,
      error: "That's a LinkedIn URL, but not a post, a profile or a company page. Use the post's link (… → Copy link to post), or the address of the profile or company page.",
    };
  }

  // Rebuild a clean URL: canonical host, original (encoded) path, no query/fragment.
  let cleanPath = u.pathname.replace(/\/{2,}/g, "/");
  if (kind === "profile" || kind === "company") {
    const [section, handle] = cleanPath.split("/").filter(Boolean);
    cleanPath = `/${section.toLowerCase()}/${handle}`;
  }
  if (!cleanPath.endsWith("/")) cleanPath += "/";
  const url = `https://www.linkedin.com${cleanPath}`;

  const canonicalKey = urn ?? `url:${url.toLowerCase()}`;

  return { ok: true, value: { url, canonicalKey, kind, urn } };
}

/** Suggest a title from the URL slug (no network access). */
export function suggestTitleFromUrl(url: string): string {
  try {
    const u = new URL(url);
    const segs = u.pathname.split("/").filter(Boolean);
    const first = segs[0]?.toLowerCase();
    let slug = "";
    if (first === "posts" && segs[1]) {
      // posts/{author}_{slug}-activity-123-abcd
      const afterAuthor = segs[1].includes("_") ? segs[1].slice(segs[1].indexOf("_") + 1) : segs[1];
      slug = afterAuthor.replace(/-(activity|ugcpost|share)-\d+.*$/i, "");
    } else if (first === "pulse" && segs[1]) {
      slug = segs[1].replace(/-[a-z0-9]{4,}$/i, "");
    } else if ((first === "newsletters" || first === "events") && segs[1]) {
      slug = segs[1].replace(/-\d{6,}$/i, "");
    } else if (first === "in" && segs[1]) {
      // in/jane-doe-1a2b3c4d → "Jane Doe": drop LinkedIn's id suffix, capitalise each word.
      const name = decodeURIComponent(segs[1]).replace(/-(?=[a-z0-9]*\d)[a-z0-9]{3,}$/i, "").replace(/[-_]+/g, " ").trim();
      return name.replace(/(^|\s)(\p{Ll})/gu, (_m, sp, c) => sp + c.toUpperCase()).slice(0, 200);
    } else if ((first === "company" || first === "showcase" || first === "school") && segs[1]) {
      // company/acme-corp → "Acme Corp". Some pages only have a number (company/1234567): no title.
      const name = decodeURIComponent(segs[1]).replace(/[-_]+/g, " ").trim();
      if (/^\d+$/.test(name)) return "";
      return name.replace(/(^|\s)(\p{Ll})/gu, (_m, sp, c) => sp + c.toUpperCase()).slice(0, 200);
    }
    slug = decodeURIComponent(slug).replace(/[-_]+/g, " ").trim();
    if (!slug) return "";
    const title = slug.charAt(0).toUpperCase() + slug.slice(1);
    return title.slice(0, 200);
  } catch {
    return "";
  }
}

/** Author handle from a /posts/{handle}_... URL, or the person's handle on a profile (/in/{handle}). */
export function authorHandleFromUrl(url: string): string | null {
  try {
    const segs = new URL(url).pathname.split("/").filter(Boolean);
    if (segs[0]?.toLowerCase() === "in" && segs[1]) return decodeURIComponent(segs[1]) || null;
    if (segs[0]?.toLowerCase() === "posts" && segs[1]?.includes("_")) {
      return decodeURIComponent(segs[1].slice(0, segs[1].indexOf("_"))) || null;
    }
  } catch {
    /* ignore */
  }
  return null;
}
