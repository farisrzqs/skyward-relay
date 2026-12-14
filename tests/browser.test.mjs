// Headless playtest + screenshots. Run: node tests/browser.test.mjs
// Uses the workspace Playwright install; override with PLAYWRIGHT_PATH.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".png": "image/png", ".md": "text/plain" };
const server = createServer(async (req, res) => {
  try {
    const path = join(ROOT, req.url.split("?")[0] === "/" ? "index.html" : req.url.split("?")[0]);
    const body = await readFile(path);
    res.writeHead(200, { "content-type": TYPES[extname(path)] || "application/octet-stream" });
    res.end(body);
  } catch { res.writeHead(404); res.end("not found"); }
});
await new Promise((r) => server.listen(8947, r));

const pwPath = process.env.PLAYWRIGHT_PATH || "/home/hatch/workspace/tools/shotter/node_modules/playwright/index.mjs";
const { chromium } = await import(pwPath);
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || "/home/hatch/workspace/tools/hyperframes/chrome/chrome-headless-shell/linux-158.0.8127.88/chrome-headless-shell-linux64/chrome-headless-shell",
  args: ["--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });

// 1) title / attract screen
await page.goto("http://127.0.0.1:8947/index.html?seed=7");
await page.waitForFunction(() => window.__state && window.__state().drawCalls > 0, null, { timeout: 30000 });
await page.waitForTimeout(1800);
await page.screenshot({ path: join(ROOT, "screenshots/title.png") });

// 2) demo autopilot mid-action (cover shot: HUD + gameplay in one frame)
await page.goto("http://127.0.0.1:8947/index.html?demo=1&seed=7&duration=60");
await page.waitForFunction(() => window.__state().mode === "run", null, { timeout: 30000 });
await page.waitForFunction(() => window.__state().score > 300, null, { timeout: 120000 });
await page.waitForTimeout(1200);
await page.screenshot({ path: join(ROOT, "screenshots/cover-midaction.png") });
const mid = await page.evaluate(() => window.__state());

// 3) manual input: lane switch + jump register
await page.goto("http://127.0.0.1:8947/index.html?seed=11&duration=30");
await page.keyboard.press("Enter");
await page.waitForFunction(() => window.__state().mode === "run", null, { timeout: 30000 });
await page.keyboard.press("ArrowLeft");
await page.waitForTimeout(250);
const laneAfterLeft = await page.evaluate(() => window.__state().lane);
await page.keyboard.press("Space");
let jumpY = 0;
for (let i = 0; i < 20 && jumpY <= 0.3; i++) {
  await page.waitForTimeout(120);
  jumpY = Math.max(jumpY, await page.evaluate(() => window.__state().jumpY));
}
await page.screenshot({ path: join(ROOT, "screenshots/manual-play.png") });

// 4) short round reaches results screen
await page.goto("http://127.0.0.1:8947/index.html?demo=1&seed=3&duration=5");
await page.waitForFunction(() => window.__state().mode === "done", null, { timeout: 150000 });
await page.waitForTimeout(600);
await page.screenshot({ path: join(ROOT, "screenshots/results.png") });
const end = await page.evaluate(() => window.__state());

// 5) small viewport still renders (booth tablet / phone)
await page.setViewportSize({ width: 390, height: 700 });
await page.goto("http://127.0.0.1:8947/index.html?demo=1&seed=7");
await page.waitForFunction(() => window.__state().mode === "run", null, { timeout: 30000 });
await page.waitForTimeout(4000);
await page.screenshot({ path: join(ROOT, "screenshots/mobile.png") });

await browser.close();
server.close();
console.log(JSON.stringify({ mid, laneAfterLeft, jumpY, end, errors }, null, 2));
if (errors.length) process.exit(1);
if (laneAfterLeft !== 0) { console.error("FAIL: ArrowLeft did not switch lane"); process.exit(1); }
if (!(jumpY > 0.3)) { console.error("FAIL: Space did not jump"); process.exit(1); }
if (end.score <= 0) { console.error("FAIL: demo run scored nothing"); process.exit(1); }
console.log("browser tests: all passed");
