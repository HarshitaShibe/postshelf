/**
 * Error monitoring (Sentry), shared by the browser, server and edge set-ups (D-042).
 *
 * Off unless NEXT_PUBLIC_SENTRY_DSN is set. Only what's needed to fix a bug is sent: the
 * error, where it happened and the browser. Never emails, cookies, request bodies, query
 * strings (they hold searches, saved links and sign-in codes), share-link tokens or API keys.
 */
import type { Breadcrumb, ErrorEvent } from "@sentry/nextjs";

export const SENTRY_DSN = process.env.NEXT_PUBLIC_SENTRY_DSN?.trim() || "";

const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
const API_KEY = /psk_[0-9a-f]{8,}/gi;
const BEARER = /Bearer\s+[A-Za-z0-9._~+/=-]+/gi;
const JWT = /eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/g;
// Share links: the token in the path is the secret.
const SHARE_PATH = /\/s\/(p\/)?[A-Za-z0-9_-]{8,}/g;

/** Text with emails, keys and share tokens replaced. */
export function scrubText(text: string): string {
  return text
    .replace(EMAIL, "[email]")
    .replace(API_KEY, "psk_[key]")
    .replace(BEARER, "Bearer [token]")
    .replace(JWT, "[jwt]")
    .replace(SHARE_PATH, (_m, p) => (p ? "/s/p/[token]" : "/s/[token]"));
}

/** A URL without its query string or fragment, with share tokens hidden. */
export function scrubUrl(url: string): string {
  const cut = url.split(/[?#]/)[0];
  return scrubText(cut);
}

/** Applied to every error event before it leaves the browser or server. */
export function scrubEvent(event: ErrorEvent): ErrorEvent {
  delete event.user;
  delete event.server_name;
  if (event.request) {
    const r = event.request;
    if (r.url) r.url = scrubUrl(r.url);
    delete r.cookies;
    delete r.data;
    delete r.query_string;
    delete r.env;
    // Keep only the browser, to know where it broke. Authorization, cookies and the rest go.
    const ua = r.headers?.["user-agent"] ?? r.headers?.["User-Agent"];
    r.headers = ua ? { "user-agent": ua } : {};
  }
  if (event.message) event.message = scrubText(event.message);
  for (const ex of event.exception?.values ?? []) {
    if (ex.value) ex.value = scrubText(ex.value);
  }
  if (event.transaction) event.transaction = scrubUrl(event.transaction);
  if (event.breadcrumbs) event.breadcrumbs = event.breadcrumbs.map(scrubBreadcrumb).filter((b): b is Breadcrumb => b !== null);
  // Free-form extras can hold anything; tags (set by our code) stay.
  delete event.extra;
  return event;
}

/** Navigation, fetch and console breadcrumbs, minus private parts. Typed input is never kept. */
export function scrubBreadcrumb(b: Breadcrumb): Breadcrumb | null {
  if (b.category === "ui.input") return null;
  const out: Breadcrumb = { ...b };
  if (out.message) out.message = scrubText(out.message);
  if (out.data) {
    const d: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(out.data)) {
      if (k === "url" || k === "from" || k === "to") d[k] = typeof v === "string" ? scrubUrl(v) : v;
      else if (k === "method" || k === "status_code" || k === "level") d[k] = v;
    }
    out.data = d;
  }
  return out;
}

/** Options shared by every runtime. Tracing and session replay stay off: errors only. */
export function sentryOptions() {
  return {
    dsn: SENTRY_DSN,
    enabled: Boolean(SENTRY_DSN),
    environment: process.env.NEXT_PUBLIC_VERCEL_ENV || process.env.VERCEL_ENV || process.env.NODE_ENV,
    sendDefaultPii: false,
    tracesSampleRate: 0,
    beforeSend: scrubEvent,
    beforeBreadcrumb: scrubBreadcrumb,
  };
}
