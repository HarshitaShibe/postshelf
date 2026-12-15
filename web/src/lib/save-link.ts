/** Helpers for the "Save to Postshelf" bookmark, which opens /dashboard?save=<page address>. */

const MAX_URL = 2048;

/** The link to prefill in the save dialog, or null if it isn't a plain http(s) address. */
export function linkToSave(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const value = raw.trim();
  if (!value || value.length > MAX_URL) return null;
  try {
    const u = new URL(value);
    if (u.protocol !== "https:" && u.protocol !== "http:") return null;
    if (u.username || u.password) return null;
    return u.toString();
  } catch {
    return null;
  }
}

/**
 * The bookmark's code. It reads only the address of the page it's clicked on and
 * opens Postshelf's save dialog with it; nothing is added to or read from the page.
 */
export function bookmarkletFor(origin: string): string {
  const target = JSON.stringify(`${origin}/dashboard?save=`);
  return `javascript:(function(){var u=${target}+encodeURIComponent(location.href);var w=window.open(u,"_blank");if(w){w.opener=null}else{location.href=u}})()`;
}
