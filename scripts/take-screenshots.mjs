/**
 * Takes the review screenshots in docs/screenshots/.
 * Needs a running dev server (npm run dev -- --host 0.0.0.0 --port 5173)
 * and, in this sandbox only (direct browser downloads are blocked):
 *   npm install --no-save puppeteer-core @sparticuz/chromium
 * On a normal machine just use your installed Chrome via
 * puppeteer.launch({ executablePath: "<chrome>", headless: true }).
 */
import puppeteer from "puppeteer-core";
import chromium, { inflate } from "@sparticuz/chromium";
import fs from "node:fs";

// @sparticuz/chromium only auto-extracts its AL2023 system libraries on
// Amazon Linux — outside Lambda we extract them by hand and point
// LD_LIBRARY_PATH at them, otherwise chromium dies on libnspr4.so.
await inflate("node_modules/@sparticuz/chromium/bin/al2023.tar.br").catch(() => {});

const BASE = process.env.SITE_URL || "http://127.0.0.1:5173";
const OUT = "docs/screenshots";
fs.mkdirSync(OUT, { recursive: true });

const executablePath = await chromium.executablePath();
const browser = await puppeteer.launch({
  // Minimal flags: chromium.args is tuned for Lambda and broke local launch.
  args: ["--no-sandbox", "--disable-gpu", "--disable-dev-shm-usage", "--hide-scrollbars", "--force-color-profile=srgb", "--font-render-hinting=none"],
  executablePath,
  headless: true,
  env: { ...process.env, LD_LIBRARY_PATH: "/tmp/al2023/lib" },
});

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function shot(page, name, hash) {
  if (hash) {
    await page.evaluate((h) => {
      document.querySelector(h)?.scrollIntoView({ block: "start" });
    }, hash);
    await wait(1100);
  }
  await page.screenshot({ path: `${OUT}/${name}` });
  console.log("saved", name);
}

const page = await browser.newPage();
await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1.5 });
await page.goto(BASE, { waitUntil: "networkidle0", timeout: 60000 });
await page.evaluate(() => document.fonts.ready);
await wait(2500);

await shot(page, "01-hero-desktop.png", null);
await shot(page, "02-story.png", "#story");
await shot(page, "03-tracks.png", "#tracks");
await shot(page, "04-schedule.png", "#schedule");
await shot(page, "05-prizes-venue.png", "#prizes");
await shot(page, "06-faq.png", "#faq");
await shot(page, "07-register.png", "#register");

await page.screenshot({ path: `${OUT}/08-full-page.png`, fullPage: true });
console.log("saved 08-full-page.png");

await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
await page.goto(BASE, { waitUntil: "networkidle0", timeout: 60000 });
await page.evaluate(() => document.fonts.ready);
await wait(2000);
await page.screenshot({ path: `${OUT}/09-hero-mobile.png` });
console.log("saved 09-hero-mobile.png");
await shot(page, "10-register-mobile.png", "#register");

await browser.close();
console.log("done");
