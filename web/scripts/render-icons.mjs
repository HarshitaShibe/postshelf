// Renders src/app/icon.svg to the PNGs that can't use SVG:
// the extension's icons and the logo used in emails.
// Usage (from web/): node scripts/render-icons.mjs
import { readFileSync, mkdirSync } from "node:fs";
import path from "node:path";
import { chromium } from "@playwright/test";

const root = path.resolve(import.meta.dirname, "..");
const svg = readFileSync(path.join(root, "src/app/icon.svg"), "utf8");
const targets = [
  ...[16, 32, 48, 128].map((s) => [s, path.join(root, "../extension/icons", `icon-${s}.png`)]),
  [96, path.join(root, "public/email/logo.png")],
];

const browser = await chromium.launch();
const page = await browser.newPage();
for (const [size, out] of targets) {
  mkdirSync(path.dirname(out), { recursive: true });
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<html><body style="margin:0;background:transparent">${svg.replace("<svg ", `<svg width="${size}" height="${size}" `)}</body></html>`);
  await page.screenshot({ path: out, omitBackground: true, clip: { x: 0, y: 0, width: size, height: size } });
  console.log("wrote", path.relative(root, out), `${size}px`);
}
await browser.close();
