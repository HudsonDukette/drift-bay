/*
 * Drift Bay - cover and gameplay screenshot capture.
 * Renders the 630 x 500 cover and five 1280 x 720 in-game screenshots
 * from the real game page in headless Chromium.
 *
 * Usage: npm run capture   (or: node tools/capture.mjs)
 */
import { chromium } from "playwright";
import { pathToFileURL, fileURLToPath } from "node:url";
import path from "node:path";
import fs from "node:fs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SHOTS = path.join(ROOT, "screenshots");

// Each shot is staged inside the real game: the engine steps the pod, emits
// thruster particles and draws the HUD exactly as it does during play.
// best: best time shown in the HUD for that level.
const TARGETS = [
  { id: 1, file: "level-01-first-drift.png", best: 18.9, time: 7.9, pod: { x: 356, y: 502, vx: 36, vy: -24 }, thrust: [0.83, -0.55] },
  { id: 4, file: "level-04-two-crates.png", best: 20.3, time: 7.3, pod: { x: 448, y: 302, vx: 34, vy: -12 }, thrust: [0.94, -0.33] },
  { id: 11, file: "level-11-sliding-gate.png", best: 30.2, time: 13.6, pod: { x: 486, y: 404, vx: 36, vy: 0 }, thrust: [1, 0] },
  { id: 19, file: "level-19-turnstile.png", best: 11.6, time: 6.9, pod: { x: 342, y: 522, vx: 26, vy: -11 }, thrust: [0.69, -0.29] },
  { id: 25, file: "level-25-last-berth.png", best: 40.3, time: 17.4, pod: { x: 536, y: 344, vx: 34, vy: -12 }, thrust: [0.94, -0.33] }
];

fs.mkdirSync(SHOTS, { recursive: true });

const browser = await chromium.launch({ headless: true, args: ["--no-sandbox", "--disable-gpu", "--disable-dev-shm-usage"] });

// Cover.
{
  const ctx = await browser.newContext({ viewport: { width: 630, height: 500 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  await page.goto(pathToFileURL(path.join(ROOT, "tools", "cover.html")).href);
  await page.waitForFunction(() => typeof window.drawCover === "function");
  await page.waitForTimeout(120);
  await page.locator("#cover").screenshot({ path: path.join(ROOT, "cover.png") });
  console.log("cover.png  630 x 500");
  await ctx.close();
}

// Gameplay screenshots.
{
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(pathToFileURL(path.join(ROOT, "index.html")).href);
  await page.waitForFunction(() => window.DriftBay && window.DriftBay.LEVELS && window.DriftBay.LEVELS.length === 25);
  await page.waitForTimeout(150);

  for (const t of TARGETS) {
    const info = await page.evaluate((t) => {
      const DB = window.DriftBay;
      const app = DB.app;
      DB.startLevel(t.id - 1);
      app.progress.best[String(t.id)] = { time: t.best, stars: 3 };
      const run = app.run;
      run.time = t.time;
      run.pod.x = t.pod.x;
      run.pod.y = t.pod.y;
      run.pod.vx = t.pod.vx;
      run.pod.vy = t.pod.vy;
      run.pod.angle = Math.atan2(t.pod.vy, t.pod.vx);
      run.brake = run.brakeMax * 0.84;
      run.particles.length = 0;
      // Hold thrust toward a point ahead of the pod so the engine plume shows.
      const p = t.thrust;
      app.pointer.down = true;
      app.pointer.mode = "thrust";
      app.pointer.pointerId = 99;
      app.pointer.x = t.pod.x + p[0] * 150;
      app.pointer.y = t.pod.y + p[1] * 150;
      return { name: run.levelName, status: run.status, time: run.time };
    }, t);
    await page.waitForFunction(
      (t) => {
        const r = window.DriftBay.app.run;
        return r && r.status === "running" && r.time >= t.time + 0.16;
      },
      t,
      { timeout: 4000 }
    );
    await page.screenshot({ path: path.join(SHOTS, t.file) });
    const after = await page.evaluate(() => {
      const r = window.DriftBay.app.run;
      return { status: r.status, time: r.time, speed: Math.hypot(r.pod.vx, r.pod.vy), hull: r.hull };
    });
    console.log(`${t.file}  L${t.id} ${info.name}  time ${after.time.toFixed(2)}  speed ${after.speed.toFixed(1)}  hull ${after.hull}`);
    // Release input before the next level.
    await page.evaluate(() => {
      const DB = window.DriftBay;
      DB.startLevel(DB.app.run.levelId - 1);
      DB.app.pointer.down = false;
      DB.app.pointer.mode = null;
      DB.app.pointer.pointerId = null;
    });
  }
  if (errors.length) {
    console.error("Page errors:", errors.join("; "));
    await browser.close();
    process.exit(1);
  }
  await ctx.close();
}

await browser.close();
