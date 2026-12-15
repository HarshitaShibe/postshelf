import { expect, test } from "@playwright/test";

/**
 * Pages: start from a template, write with Markdown shortcuts and the / menu,
 * autosave, reload, and share a read-only link that works signed out.
 */
const run = Date.now().toString(36);

test("write a page with shortcuts, then share it", async ({ page, browser }) => {
  await page.goto("/signup");
  await page.getByLabel("Name").fill("Page Writer");
  await page.getByLabel("Email").fill(`e2e-pages-${run}@example.test`);
  await page.getByLabel("Password").fill(`Pages-${run}-password!`);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/dashboard/, { timeout: 60_000 });

  await page.getByRole("link", { name: "Pages", exact: true }).first().click();
  await expect(page.getByRole("heading", { name: "Pages", level: 1 })).toBeVisible();
  await expect(page.getByText("No pages yet.")).toBeVisible();

  // Templates come with headings and subheadings.
  await page.getByRole("button", { name: /Document/ }).click();
  await expect(page).toHaveURL(/\/pages\/[0-9a-f-]{36}$/);
  await expect(page.getByRole("textbox", { name: "Heading", exact: true }).first()).toHaveValue("Overview");
  await expect(page.getByRole("textbox", { name: "Subheading", exact: true }).first()).toHaveValue("Background");
  await page.getByRole("link", { name: "Pages" }).first().click();

  // A blank page, written with the keyboard.
  await page.getByRole("button", { name: /Blank page/ }).click();
  await expect(page).toHaveURL(/\/pages\/[0-9a-f-]{36}$/);
  const title = page.getByRole("textbox", { name: "Page title", exact: true });
  await title.fill("Launch plan");
  await title.press("Enter");
  await page.keyboard.type("## Goals");
  await expect(page.getByRole("textbox", { name: "Subheading", exact: true })).toHaveValue("Goals");
  await page.keyboard.press("Enter");
  await page.keyboard.type("- Ship it");
  await expect(page.getByRole("textbox", { name: "Bulleted list", exact: true })).toHaveValue("Ship it");
  await page.keyboard.press("Enter");
  await page.keyboard.type("[] Write tests");
  await expect(page.getByRole("textbox", { name: "To-do", exact: true })).toHaveValue("Write tests");
  await page.getByRole("checkbox", { name: "Mark as done" }).click();
  await page.getByRole("textbox", { name: "To-do", exact: true }).press("End");
  await page.keyboard.press("Enter");
  await page.keyboard.press("Enter"); // an empty list item becomes text
  await page.keyboard.type("/callout");
  await expect(page.getByRole("listbox", { name: "Blocks" })).toBeVisible();
  await page.keyboard.press("Enter");
  await page.keyboard.type("Launch is **Friday**");
  await expect(page.getByRole("textbox", { name: "Callout", exact: true })).toHaveValue("Launch is **Friday**");
  await expect(page.getByText("1/1 to-dos done")).toBeVisible();

  // Autosave, then reload.
  await expect(page.getByText("Saved", { exact: true })).toBeVisible({ timeout: 15_000 });
  await page.reload();
  await expect(page.getByRole("textbox", { name: "Page title", exact: true })).toHaveValue("Launch plan");
  await expect(page.getByRole("textbox", { name: "Subheading", exact: true })).toHaveValue("Goals");
  await expect(page.getByRole("checkbox", { name: "Mark as not done" })).toBeVisible();

  // Share a read-only link.
  await page.getByRole("button", { name: "Share", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: /Share “Launch plan”/ });
  // The switch turns on once the server has made the link.
  await dialog.getByRole("switch", { name: "Share with anyone who has the link" }).click();
  await expect(dialog.getByLabel("Share link")).toHaveValue(/\/s\/p\//);
  const link = await dialog.getByLabel("Share link").inputValue();
  expect(link).toMatch(/\/s\/p\/[A-Za-z0-9_-]{32}$/);

  const visitor = await browser.newContext();
  const v = await visitor.newPage();
  await v.goto(link);
  await expect(v.getByRole("heading", { name: "Launch plan", level: 1 })).toBeVisible();
  await expect(v.getByRole("heading", { name: "Goals" })).toBeVisible();
  await expect(v.getByText("Write tests")).toBeVisible();
  await expect(v.locator("strong", { hasText: "Friday" })).toBeVisible();
  await expect(v.getByRole("textbox")).toHaveCount(0);

  // Turned off: the link stops working.
  await dialog.getByRole("switch", { name: "Share with anyone who has the link" }).click();
  await expect(dialog.getByLabel("Share link")).toHaveCount(0);
  await v.reload();
  await expect(v.getByRole("heading", { name: "This link doesn't work" })).toBeVisible();
  await visitor.close();
});

test("spreadsheet and calendar pages: edit, total, autosave", async ({ page }) => {
  await page.goto("/signup");
  await page.getByLabel("Name").fill("Sheet Writer");
  await page.getByLabel("Email").fill(`e2e-sheets-${run}@example.test`);
  await page.getByLabel("Password").fill(`Sheets-${run}-password!`);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/dashboard/, { timeout: 60_000 });

  // A budget spreadsheet: change an amount, the total follows, Enter adds a row.
  await page.goto("/pages");
  await page.getByRole("tab", { name: "Spreadsheets" }).click();
  await page.getByRole("button", { name: /Budget/ }).click();
  await expect(page).toHaveURL(/\/pages\/[0-9a-f-]{36}$/);
  await expect(page.getByText("19,800")).toBeVisible(); // 15000 + 4000 + 800
  const amount = page.getByRole("textbox", { name: "Amount, row 3", exact: true });
  await amount.fill("1,200");
  await amount.press("Enter");
  await expect(page.getByText("20,200")).toBeVisible();
  await expect(page.getByRole("textbox", { name: "Item, row 4", exact: true })).toBeVisible();
  await expect(page.getByText("Saved", { exact: true })).toBeVisible({ timeout: 15_000 });
  await page.reload();
  await expect(page.getByRole("textbox", { name: "Amount, row 3", exact: true })).toHaveValue("1200");
  await expect(page.getByText("4 rows · 5 columns")).toBeVisible();

  // A calendar: add an event, see it in the agenda, and after a reload.
  await page.goto("/pages");
  await page.getByRole("tab", { name: "Calendars" }).click();
  await page.getByRole("button", { name: /Blank calendar/ }).click();
  await expect(page).toHaveURL(/\/pages\/[0-9a-f-]{36}$/);
  await page.getByRole("button", { name: "Event", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "New event" });
  await dialog.getByLabel("Title").fill("Launch day");
  await dialog.getByRole("button", { name: "Add event" }).click();
  await expect(page.getByRole("button", { name: "Launch day" })).toBeVisible();
  await page.getByRole("tab", { name: "Agenda" }).click();
  await expect(page.getByText("Launch day")).toBeVisible();
  await expect(page.getByText("Saved", { exact: true })).toBeVisible({ timeout: 15_000 });
  await page.reload();
  await page.getByRole("tab", { name: "Agenda" }).click();
  await expect(page.getByText("Launch day")).toBeVisible();

  // Both are listed on the Pages tab with their kind.
  await page.goto("/pages");
  await expect(page.getByRole("link", { name: /Budget.*Spreadsheet/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /Calendar.*Calendar/ })).toBeVisible();
});
