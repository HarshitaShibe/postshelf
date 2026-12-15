/** Webmail inbox for common providers, so "Open Gmail" can take you straight there. */
export function inboxFor(email: string): { label: string; href: string } | null {
  const domain = email.split("@")[1]?.toLowerCase() ?? "";
  if (["gmail.com", "googlemail.com"].includes(domain)) return { label: "Open Gmail", href: "https://mail.google.com/mail/u/0/#inbox" };
  if (["outlook.com", "hotmail.com", "live.com", "msn.com"].includes(domain)) return { label: "Open Outlook", href: "https://outlook.live.com/mail/" };
  if (["yahoo.com", "yahoo.co.in", "ymail.com"].includes(domain)) return { label: "Open Yahoo Mail", href: "https://mail.yahoo.com/" };
  if (["icloud.com", "me.com", "mac.com"].includes(domain)) return { label: "Open iCloud Mail", href: "https://www.icloud.com/mail" };
  return null;
}
