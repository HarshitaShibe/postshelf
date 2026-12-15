import { expect, test } from "@playwright/test";

/**
 * The "Save to Postshelf" bookmark opens /dashboard?save=<page address>.
 * That must open the save dialog with the link filled in, also after signing in first.
 */
const run = Date.now().toString(36);
const LINK = "https://github.com/vercel/next.js";

test("the bookmark opens the save dialog with the page's link, even when signed out", async ({ page }) => {
  const email = `e2e-bookmark-${run}@example.test`;
  const password = `Bookmark-${run}-password!`;

  await page.goto("/signup");
  await page.getByLabel("Name").fill("Bookmark Tester");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/dashboard/, { timeout: 60_000 });

  // Settings offers the bookmark, pointing at this site.
  await page.goto("/settings#bookmark");
  const bookmark = page.getByRole("link", { name: "Save to Postshelf" });
  await expect(bookmark).toHaveAttribute("href", /^javascript:.*\/dashboard\?save=/);

  // Signed in: the dialog opens with the link, and the address bar is tidied.
  await page.goto(`/dashboard?save=${encodeURIComponent(LINK)}`);
  const dialog = page.getByRole("dialog", { name: "Save a post or link" });
  await expect(dialog.getByLabel("Link", { exact: true })).toHaveValue(LINK);
  await expect(page).toHaveURL(/\/dashboard$/);
  await dialog.getByRole("button", { name: "Cancel" }).click();

  // Anything that isn't an http(s) link is ignored.
  await page.goto(`/dashboard?save=${encodeURIComponent("javascript:alert(1)")}`);
  await expect(page.getByRole("heading", { name: "Save something worth keeping" })).toBeVisible();
  await expect(page.getByRole("dialog", { name: "Save a post or link" })).toHaveCount(0);

  // Signed out: sign in first, then land in the same dialog.
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/login/);
  await page.goto(`/dashboard?save=${encodeURIComponent(LINK)}`);
  await expect(page).toHaveURL(/\/login\?next=/);
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page.getByRole("dialog", { name: "Save a post or link" }).getByLabel("Link", { exact: true })).toHaveValue(LINK, { timeout: 60_000 });
});
