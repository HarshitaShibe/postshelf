import { expect, test } from "@playwright/test";

/**
 * Passwordless sign-in: ask for a code on the sign-in page, read it from the
 * email (local Supabase delivers to Mailpit), type it in and land in the library.
 */
const MAILPIT = process.env.MAILPIT_URL ?? "http://127.0.0.1:54324";
const run = Date.now().toString(36);

async function latestCodeFor(email: string): Promise<string> {
  for (let i = 0; i < 30; i++) {
    const res = await fetch(`${MAILPIT}/api/v1/search?query=${encodeURIComponent(`to:"${email}"`)}`);
    const body = (await res.json()) as { messages: { ID: string }[] };
    if (body.messages?.length) {
      const msg = await (await fetch(`${MAILPIT}/api/v1/message/${body.messages[0].ID}`)).json();
      const html = (msg.HTML as string) || "";
      const code = html.match(/letter-spacing:6px;color:#0a0a0a">\s*(\d{6,10})\s*</)?.[1];
      if (code) return code;
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`No sign-in code for ${email}`);
}

test("sign in with an emailed code, and a wrong code is rejected", async ({ page }) => {
  const email = `e2e-code-${run}@example.test`;

  await page.goto("/signup");
  await page.getByLabel("Name").fill("Code Tester");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(`Code-${run}-password!`);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/dashboard/, { timeout: 60_000 });
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/login/);

  // The email typed earlier in this tab is filled in for us.
  await page.getByRole("button", { name: "Email me a sign-in code" }).click();
  await expect(page.getByLabel("Email")).toHaveValue(email);
  await page.getByRole("button", { name: "Email me a code" }).click();
  await expect(page.getByRole("heading", { name: "Check your inbox" })).toBeVisible();

  const code = await latestCodeFor(email);

  await page.getByLabel("Code from the email").fill("000000" === code ? "111111" : "000000");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByText("That code is wrong or has expired.")).toBeVisible();

  await page.getByLabel("Code from the email").fill(code);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/dashboard/, { timeout: 60_000 });
});

test("unknown addresses get the same answer, so accounts can't be discovered", async ({ page }) => {
  await page.goto("/login");
  await page.getByRole("button", { name: "Email me a sign-in code" }).click();
  await page.getByLabel("Email").fill(`nobody-${run}@example.test`);
  await page.getByRole("button", { name: "Email me a code" }).click();
  await expect(page.getByRole("heading", { name: "Check your inbox" })).toBeVisible();
  await expect(page.getByText("If there's an account, we sent a sign-in code to")).toBeVisible();
});
