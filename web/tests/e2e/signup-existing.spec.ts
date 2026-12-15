import { expect, test } from "@playwright/test";

const run = Date.now().toString(36);

test("signing up with an email that already has an account shows a warning", async ({ page }) => {
  const email = `e2e-dup-${run}@example.test`;
  const password = `Dup-${run}-password!`;

  await page.goto("/signup");
  await page.getByLabel("Name").fill("First");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/dashboard/, { timeout: 60_000 });
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/login/);

  await page.goto("/signup");
  await page.getByLabel("Name").fill("Second");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(`Other-${run}-password!`);
  await page.getByRole("button", { name: "Create account" }).click();

  // Filter: Next.js also renders a (hidden) role="alert" route announcer.
  const alert = page.getByRole("alert").filter({ hasText: "An account with this email already exists." });
  await expect(alert).toContainText("An account with this email already exists.");
  await expect(alert.getByRole("link", { name: "Sign in instead" })).toHaveAttribute("href", "/login");
  await expect(page).toHaveURL(/\/signup/);
});
