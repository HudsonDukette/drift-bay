/*
 * Drift Bay - headless browser test suite.
 * Runs the real page from file:// in Playwright Chromium and checks the
 * required rules, persistence, input paths and responsive canvas fit.
 *
 * Usage: npm test   (or: node tools/test.mjs)
 */
import { chromium } from "playwright";
import { pathToFileURL, fileURLToPath } from "node:url";
import path from "node:path";
import fs from "node:fs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PAGE_URL = pathToFileURL(path.join(ROOT, "index.html")).href;
const PLAYABLE_FILES = ["index.html", "style.css", "levels.js", "core.js", "sound.js", "paint.js", "world.js", "hud.js", "screens.js", "game.js"];

const results = [];
function check(name, pass, detail = "") {
  results.push({ name, pass: !!pass, detail });
  console.log(`${pass ? "PASS" : "FAIL"}  ${name}${detail ? "  — " + detail : ""}`);
}

// ---------- Static asset and palette checks ----------
(function staticChecks() {
  const read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");
  const text = PLAYABLE_FILES.map((f) => ({ file: f, body: read(f) }));

  const external = [];
  for (const { file, body } of text) {
    if (/<(?:script|link|img|audio|video|source)[^>]+(?:src|href)\s*=\s*["']https?:\/\//i.test(body)) external.push(file + " has an external tag");
    if (/@import\s+(?:url\()?["']?https?:\/\//i.test(body)) external.push(file + " has an external CSS import");
    if (/\b(?:fetch|XMLHttpRequest)\s*\(\s*["']https?:\/\//i.test(body)) external.push(file + " fetches a remote URL");
    if (/url\(\s*["']?https?:\/\//i.test(body)) external.push(file + " loads a remote url()");
  }
  const dataImages = text.filter(({ body }) => /data:image\/(?!svg)/i.test(body)).map((t) => t.file);
  const audioRefs = text.filter(({ body }) => /\.(?:mp3|wav|ogg|m4a|flac)(?:["'?)]|\s)/i.test(body)).map((t) => t.file);
  const imgRefs = text.filter(({ body }) => /<img\b|\.(?:png|jpe?g|gif|webp)(?:["'?)]|\s)/i.test(body)).map((t) => t.file);
  check(
    "Playable code has no CDN links, external assets, image files or audio files",
    external.length === 0 && dataImages.length === 0 && audioRefs.length === 0 && imgRefs.length === 0,
    [...external, ...dataImages, ...audioRefs, ...imgRefs].join("; ") || `${text.length} files scanned`
  );

  function hsl(hex) {
    let h = hex.replace("#", "");
    if (h.length === 3) h = h.split("").map((c) => c + c).join("");
    const r = parseInt(h.slice(0, 2), 16) / 255;
    const g = parseInt(h.slice(2, 4), 16) / 255;
    const b = parseInt(h.slice(4, 6), 16) / 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    const l = (max + min) / 2;
    const d = max - min;
    const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
    let hue = 0;
    if (d !== 0) {
      if (max === r) hue = ((g - b) / d) % 6;
      else if (max === g) hue = (b - r) / d + 2;
      else hue = (r - g) / d + 4;
      hue *= 60;
      if (hue < 0) hue += 360;
    }
    return { h: hue, s, l };
  }
  const yellow = [];
  for (const { file, body } of text) {
    const trimmed = body.replace(/url\(data:image\/svg\+xml[^)]*\)/g, "");
    for (const m of trimmed.matchAll(/#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b/g)) {
      const col = hsl("#" + m[1]);
      if (col.h >= 42 && col.h <= 78 && col.s > 0.3 && col.l > 0.2) yellow.push(`${file}:${m[0]}`);
    }
    for (const m of trimmed.matchAll(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/g)) {
      const hex = "#" + [m[1], m[2], m[3]].map((v) => Number(v).toString(16).padStart(2, "0")).join("");
      const col = hsl(hex);
      if (col.h >= 42 && col.h <= 78 && col.s > 0.3 && col.l > 0.2) yellow.push(`${file}:${m[0]}`);
    }
  }
  check("Palette has no yellow hues", yellow.length === 0, yellow.join("; ") || "hex and rgb colors checked");
})();

// ---------- Browser helpers ----------
const allErrors = [];
const browser = await chromium.launch({ headless: true, args: ["--no-sandbox", "--disable-gpu", "--disable-dev-shm-usage"] });

async function newGamePage(context) {
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (e) => { errors.push("pageerror: " + e.message); allErrors.push("pageerror: " + e.message); });
  page.on("console", (m) => { if (m.type() === "error") { errors.push("console: " + m.text()); allErrors.push("console: " + m.text()); } });
  await page.goto(PAGE_URL);
  await page.waitForFunction(() => window.DriftBay && window.DriftBay.app && window.DriftBay.LEVELS && window.DriftBay.LEVELS.length === 25);
  await page.waitForTimeout(100);
  return { page, errors };
}
async function nextFrame(page) {
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => resolve())));
}
async function clickButton(page, id) {
  const p = await page.evaluate((id) => {
    const DB = window.DriftBay;
    const b = DB.getButtons().find((x) => x.id === id);
    if (!b) return null;
    const r = document.getElementById("game").getBoundingClientRect();
    return { x: r.left + ((b.rect.x + b.rect.w / 2) * r.width) / 1280, y: r.top + ((b.rect.y + b.rect.h / 2) * r.height) / 720 };
  }, id);
  if (!p) throw new Error("button not found: " + id);
  await page.mouse.click(p.x, p.y);
  await page.waitForTimeout(80);
}

const contextA = await browser.newContext({ viewport: { width: 1280, height: 720 } });
const A = await newGamePage(contextA);
const page = A.page;

// 1. Page load and canvas.
const loadInfo = await page.evaluate(() => {
  const c = document.getElementById("game");
  const r = c.getBoundingClientRect();
  const DB = window.DriftBay;
  return {
    canvas: [c.width, c.height], css: [r.width, r.height], buttons: DB.getButtons().map((b) => b.id),
    phase: DB.app.phase, levels: DB.LEVELS.length, files: document.querySelectorAll("script[src]").length
  };
});
check(
  "Page opens directly from file:// and the 1280 x 720 canvas fills a 1280 x 720 window",
  loadInfo.canvas[0] === 1280 && loadInfo.canvas[1] === 720 && Math.abs(loadInfo.css[0] - 1280) < 0.6 && Math.abs(loadInfo.css[1] - 720) < 0.6 && loadInfo.phase === "menu" && loadInfo.levels === 25,
  `canvas ${loadInfo.canvas.join("x")}, CSS ${loadInfo.css.map((n) => Math.round(n)).join("x")}, phase ${loadInfo.phase}, buttons ${loadInfo.buttons.join("/")}`
);

// 1b. Level select opens from the menu, draws 25 tiles and returns.
await clickButton(page, "levels");
await nextFrame(page);
const selectInfo = await page.evaluate(() => {
  const DB = window.DriftBay;
  const ids = DB.getButtons().map((b) => b.id);
  return { phase: DB.app.phase, ids, unlocked: DB.app.progress.unlocked, tiles: ids.filter((id) => id.startsWith("level-")).length };
});
await clickButton(page, "back");
const backInfo = await page.evaluate(() => ({ phase: window.DriftBay.app.phase, ids: window.DriftBay.getButtons().map((b) => b.id) }));
check(
  "Level select opens from the menu, shows 25 tiles plus back and mute, and returns",
  selectInfo.phase === "levels" && selectInfo.tiles === 25 && selectInfo.ids.includes("back") && selectInfo.ids.includes("mute") && selectInfo.unlocked === 1 && backInfo.phase === "menu" && backInfo.ids.includes("start"),
  `phase=${selectInfo.phase}, tiles=${selectInfo.tiles}, buttons=${selectInfo.ids.filter((id) => !id.startsWith("level-")).join("/")}, back=${backInfo.phase}`
);

// 2. Level JSON and schema.
const dataCheck = await page.evaluate(() => {
  const DB = window.DriftBay;
  const B = DB.BAY;
  const levels = DB.LEVELS;
  const badJson = [];
  const schema = [];
  for (const l of levels) {
    try {
      const txt = JSON.stringify(l);
      const back = JSON.parse(txt);
      if (JSON.stringify(back) !== txt) badJson.push(l.id);
    } catch (e) { badJson.push(l.id); }
    const err = [];
    if (!Number.isInteger(l.id) || l.id < 1 || l.id > 25) err.push("id");
    if (typeof l.name !== "string" || l.name.length < 3) err.push("name");
    if (!l.start || l.start.x < B.x + 50 || l.start.x > B.right - 50 || l.start.y < B.y + 50 || l.start.y > B.bottom - 50) err.push("start");
    if (!l.dock || l.dock.x < B.x + 60 || l.dock.x > B.right - 60 || l.dock.y < B.y + 60 || l.dock.y > B.bottom - 60) err.push("dock");
    if (!l.dock || l.dock.limit < 30 || l.dock.limit > 90) err.push("limit");
    if (l.dock && (l.dock.y < 170 || l.dock.y > 548)) err.push("dock-ui-zone");
    if (!Array.isArray(l.cargo) || l.cargo.length < 1 || l.cargo.length > 2 || l.cargo.some((c) => !(c > 0))) err.push("cargo");
    if (!(l.brake >= 30 && l.brake <= 100)) err.push("brake");
    if (!Array.isArray(l.par) || l.par.length !== 2 || !(l.par[0] > 5 && l.par[1] > l.par[0])) err.push("par");
    if (!Array.isArray(l.obstacles) || l.obstacles.length < 2) err.push("obstacles");
    for (const o of l.obstacles || []) {
      if (!["girder", "crate", "tank"].includes(o.type)) err.push("obstacle type");
      if (o.x < B.x || o.x > B.right || o.y < B.y || o.y > B.bottom) err.push("obstacle outside bay");
      if (o.type === "tank") { if (!(o.r > 0)) err.push("tank radius"); }
      else if (!(o.w > 0 && o.h > 0)) err.push("obstacle size");
      const moving = !!(o.mx || o.my);
      if (moving && !(o.period > 0)) err.push("moving period");
    }
    if (err.length) schema.push(`L${l.id}:${err.join(",")}`);
  }
  const ids = levels.map((l) => l.id);
  const names = new Set(levels.map((l) => l.name));
  const heavy = levels.find((l) => l.id === 4);
  const light = levels.find((l) => l.id === 1);
  return {
    badJson, schema, idsOk: ids.length === 25 && ids.every((id, i) => id === i + 1), uniqueNames: names.size === 25,
    movingLevels: levels.filter((l) => l.obstacles.some((o) => o.mx || o.my)).length,
    rotating: levels.filter((l) => l.rotationSpeed > 0).length,
    twoCrate: levels.filter((l) => l.cargo.length === 2).map((l) => l.id),
    accelHeavy: DB.getAccel(heavy), accelLight: DB.getAccel(light),
    brakeHeavy: DB.getBrakeDecel(heavy), brakeLight: DB.getBrakeDecel(light)
  };
});
check("Every level serializes as valid JSON (25/25)", dataCheck.badJson.length === 0, dataCheck.badJson.length ? "bad: " + dataCheck.badJson.join(",") : "JSON.parse(JSON.stringify(level)) round-trip");
check(
  "All 25 levels have valid schema, consecutive ids, unique names and in-bay geometry",
  dataCheck.schema.length === 0 && dataCheck.idsOk && dataCheck.uniqueNames,
  dataCheck.schema.join("; ") || `moving-girder levels ${dataCheck.movingLevels}, rotating ${dataCheck.rotating}, twin-crate ${dataCheck.twoCrate.join(",")}`
);
check("Heavy cargo lowers thrust and brake force", dataCheck.accelHeavy < dataCheck.accelLight && dataCheck.brakeHeavy < dataCheck.brakeLight, `accel ${dataCheck.accelLight.toFixed(1)} -> ${dataCheck.accelHeavy.toFixed(1)}, brake ${dataCheck.brakeLight.toFixed(1)} -> ${dataCheck.brakeHeavy.toFixed(1)}`);

// 3. Endless generator sanity.
const genCheck = await page.evaluate(() => {
  const DB = window.DriftBay;
  const issues = [];
  for (let i = 0; i < 80; i++) {
    const seed = (i * 7919 + 13) >>> 0;
    const l = DB.createEndlessLevel(i % 12, seed);
    if (l.id !== 0 || !l.endless) issues.push(`${seed}:id`);
    if (!l.start || !l.dock) issues.push(`${seed}:layout`);
    else {
      // Docks stay below the HUD and above the brake button / hint strip.
      if (l.dock.y < 176 || l.dock.y > 548) issues.push(`${seed}:dock-ui-zone`);
      if (l.start.y < 150 || l.start.y > 600) issues.push(`${seed}:start-ui-zone`);
    }
    if (!l.cargo || l.cargo.length < 1 || l.cargo.length > 2) issues.push(`${seed}:cargo`);
    if (!(l.brake >= 60 && l.brake <= 100)) issues.push(`${seed}:brake`);
    if (!(l.dock.limit >= 40 && l.dock.limit <= 70)) issues.push(`${seed}:limit`);
    if (!Array.isArray(l.obstacles) || l.obstacles.length < 3 || l.obstacles.length > 6) issues.push(`${seed}:count=${l.obstacles ? l.obstacles.length : 0}`);
    for (const o of l.obstacles || []) {
      if (o.x < DB.BAY.x || o.x > DB.BAY.right || o.y < DB.BAY.y || o.y > DB.BAY.bottom) issues.push(`${seed}:oob`);
      const rad = o.type === "tank" ? o.r : Math.hypot((o.w || 0) / 2, (o.h || 0) / 2);
      if (Math.hypot(o.x - l.start.x, o.y - l.start.y) < rad + 60) issues.push(`${seed}:start-block`);
      if (Math.hypot(o.x - l.dock.x, o.y - l.dock.y) < rad + 80) issues.push(`${seed}:dock-block`);
    }
    const again = DB.createEndlessLevel(i % 12, seed);
    if (JSON.stringify(again) !== JSON.stringify(l)) issues.push(`${seed}:determinism`);
  }
  return { issues };
});
check("Endless generator builds 80 valid, deterministic random bays", genCheck.issues.length === 0, genCheck.issues.slice(0, 5).join("; ") || "80 seeds checked");

// 4. Every level loads into the running game and draws.
const loadFails = [];
for (let i = 0; i < 25; i++) {
  const info = await page.evaluate((idx) => {
    const DB = window.DriftBay;
    const ok = DB.startLevel(idx);
    const r = DB.app.run;
    return { ok, phase: DB.app.phase, id: r ? r.levelId : -1, name: r ? r.levelName : "", status: r ? r.status : "", obstacles: r ? r.obstacles.length : 0, expectedName: DB.LEVELS[idx].name };
  }, i);
  await nextFrame(page);
  if (!(info.ok && info.phase === "playing" && info.id === i + 1 && info.name === info.expectedName && info.status === "running" && info.obstacles >= 2)) {
    loadFails.push(`L${i + 1}`);
  }
}
check("Levels 1 to 25 load and draw in the running game", loadFails.length === 0, loadFails.length ? "failed: " + loadFails.join(",") : "25/25 loaded with constants, obstacles and HUD");

// 5. Core physics checks.
const core = await page.evaluate(() => {
  const DB = window.DriftBay;
  const lvl = DB.LEVELS[0];
  const dt = DB.FIXED_DT;
  const d = lvl.dock;
  const out = {};

  // Slow arrival at the ring centre latches.
  let run = DB.createRun(lvl, { seed: 5 });
  run.pod.x = d.x; run.pod.y = d.y; run.pod.vx = d.limit - 4; run.pod.vy = 0;
  let ev = DB.stepRun(run, dt, {}, lvl);
  out.latch = { status: run.status, events: ev.map((e) => e.type), stars: run.stars, speed: Math.hypot(run.pod.vx, run.pod.vy), dist: Math.hypot(run.pod.x - d.x, run.pod.y - d.y) };

  // Slow arrival just inside the latch radius also latches.
  run = DB.createRun(lvl, { seed: 5 });
  run.pod.x = d.x + DB.getLatchRadius(lvl) - 0.5; run.pod.y = d.y; run.pod.vx = 0; run.pod.vy = 0;
  ev = DB.stepRun(run, dt, {}, lvl);
  out.edge = { status: run.status, latchR: DB.getLatchRadius(lvl), ringR: DB.getRingRadius(lvl) };

  // Outside the latch radius does not latch.
  run = DB.createRun(lvl, { seed: 5 });
  run.pod.x = d.x + DB.getLatchRadius(lvl) + 5; run.pod.y = d.y; run.pod.vx = 0; run.pod.vy = 0;
  ev = DB.stepRun(run, dt, {}, lvl);
  out.outside = { status: run.status, events: ev.map((e) => e.type) };

  // Fast arrival at the ring centre must not latch.
  run = DB.createRun(lvl, { seed: 5 });
  run.pod.x = d.x; run.pod.y = d.y; run.pod.vx = d.limit + 20; run.pod.vy = 0;
  ev = DB.stepRun(run, dt, {}, lvl);
  out.fast = { status: run.status, events: ev.map((e) => e.type), tooFast: run.tooFast, speed: Math.hypot(run.pod.vx, run.pod.vy) };

  // Exactly over the limit by a small amount also fails.
  run = DB.createRun(lvl, { seed: 5 });
  run.pod.x = d.x; run.pod.y = d.y; run.pod.vx = d.limit + 0.05; run.pod.vy = 0;
  ev = DB.stepRun(run, dt, {}, lvl);
  out.fastEdge = { status: run.status, events: ev.map((e) => e.type) };

  // Wall hit costs one pip; the invulnerability window stops one touch costing two or more.
  run = DB.createRun(lvl, { seed: 5 });
  run.pod.x = DB.BAY.x + DB.POD_RADIUS + 0.2; run.pod.y = 400; run.pod.vx = -70; run.pod.vy = 0;
  ev = DB.stepRun(run, dt, {}, lvl);
  out.wall = { hull: run.hull, hits: run.hits, events: ev.map((e) => e.type), vx: run.pod.vx };
  run.pod.x = DB.BAY.x + DB.POD_RADIUS + 0.2; run.pod.vx = -70;
  ev = DB.stepRun(run, dt, {}, lvl);
  out.wallInvuln = { hull: run.hull, hits: run.hits };

  // Obstacle hit (tank in level 1) costs one pip.
  run = DB.createRun(lvl, { seed: 5 });
  const tank = lvl.obstacles.find((o) => o.type === "tank");
  run.pod.x = tank.x - tank.r - DB.POD_RADIUS + 2; run.pod.y = tank.y; run.pod.vx = 0; run.pod.vy = 0;
  ev = DB.stepRun(run, dt, {}, lvl);
  out.tank = { hull: run.hull, hits: run.hits, events: ev.map((e) => e.type) };

  // Three hits crash the pod.
  run = DB.createRun(lvl, { seed: 5 });
  run.pod.x = DB.BAY.x + DB.POD_RADIUS + 0.2; run.pod.y = 400; run.pod.vx = -60; run.pod.vy = 0;
  for (let i = 0; i < 3; i++) {
    run.hitCooldown = 0; run.pod.x = DB.BAY.x + DB.POD_RADIUS + 0.2; run.pod.vx = -60;
    ev = DB.stepRun(run, dt, {}, lvl);
  }
  out.crash = { hull: run.hull, status: run.status, events: ev.map((e) => e.type) };

  // Stars.
  const s = (t, hull) => DB.computeStars(lvl, t, hull, 3);
  out.stars = {
    fastClean: s(lvl.par[0] - 0.1, 3), onParClean: s(lvl.par[0], 3), slowClean: s(lvl.par[0] + 0.1, 3),
    fastHit: s(lvl.par[0] - 0.1, 2), mediumOneHit: s(lvl.par[1] - 0.1, 2), slowCleanThree: s(lvl.par[1] - 0.1, 3),
    slowHit: s(lvl.par[1] + 0.1, 2), twoHits: s(lvl.par[0] - 0.1, 1), par: lvl.par
  };
  // Live clean dock in time gives three stars.
  run = DB.createRun(lvl, { seed: 5 });
  run.time = lvl.par[0] - 2;
  run.pod.x = d.x; run.pod.y = d.y; run.pod.vx = 0; run.pod.vy = 0;
  ev = DB.stepRun(run, dt, {}, lvl);
  out.liveStars = run.stars;

  // Brake charge limits braking and recovers when released.
  run = DB.createRun(lvl, { seed: 5 });
  run.pod.x = 640; run.pod.y = 400; run.pod.vx = 80; run.pod.vy = 0;
  const startBrake = run.brake;
  for (let i = 0; i < 60; i++) DB.stepRun(run, dt, { brake: true }, lvl);
  const afterBrake = { brake: run.brake, speed: Math.hypot(run.pod.vx, run.pod.vy) };
  for (let i = 0; i < 180; i++) DB.stepRun(run, dt, {}, lvl);
  out.brake = { startBrake, afterBrake, recovered: run.brake };
  return out;
});
check(
  "Dock latch triggers inside the ring at or under the speed limit",
  core.latch.status === "docked" && core.latch.events.includes("dock") && core.edge.status === "docked" && core.outside.status === "running",
  `centre status=${core.latch.status}, speed=${core.latch.speed.toFixed(1)} <= limit ${core.stars.par ? 60 : "?"}; edge latchR=${core.edge.latchR} (ringR ${core.edge.ringR}); outside status=${core.outside.status}`
);
check(
  "A fast arrival does not latch",
  core.fast.status === "running" && !core.fast.events.includes("dock") && core.fast.tooFast === true && core.fastEdge.status === "running",
  `limit+20 status=${core.fast.status}, tooFast=${core.fast.tooFast}; limit+0.05 status=${core.fastEdge.status}`
);
check(
  "A wall hit costs one hull pip and invulnerability prevents an instant second pip",
  core.wall.hull === 2 && core.wall.hits === 1 && core.wall.events.includes("hit") && core.wallInvuln.hull === 2,
  `hull 3 -> ${core.wall.hull}, hits=${core.wall.hits}, immediate repeat hull=${core.wallInvuln.hull}`
);
check(
  "Floating tank hit costs one hull pip and three hits crash the pod",
  core.tank.hull === 2 && core.tank.events.includes("hit") && core.crash.hull === 0 && core.crash.status === "crashed" && core.crash.events.includes("crash"),
  `tank hull -> ${core.tank.hull}; wall x3 status=${core.crash.status}`
);
check(
  "Stars: 3 for a fast clean dock, 2 for slower or one hit, 1 for slow or heavier damage",
  core.stars.fastClean === 3 && core.stars.onParClean === 3 && core.stars.slowClean === 2 && core.stars.fastHit === 2 && core.stars.mediumOneHit === 2 && core.stars.slowCleanThree === 2 && core.stars.slowHit === 1 && core.stars.twoHits === 1 && core.liveStars === 3,
  `fast clean=${core.stars.fastClean}, slower clean=${core.stars.slowClean}, fast hit=${core.stars.fastHit}, slow hit=${core.stars.slowHit}, two hits=${core.stars.twoHits}, live=${core.liveStars}`
);
check(
  "Brake charge drains while braking, limits braking, and recovers after release",
  core.brake.afterBrake.brake < core.brake.startBrake - 5 && core.brake.afterBrake.speed < 80 && core.brake.recovered > core.brake.afterBrake.brake,
  `charge ${core.brake.startBrake} -> ${core.brake.afterBrake.brake.toFixed(1)} -> ${core.brake.recovered.toFixed(1)}, speed 80 -> ${core.brake.afterBrake.speed.toFixed(1)}`
);

// 6. Fixed timestep check.
const stepInfo = await page.evaluate(async () => {
  const DB = window.DriftBay;
  DB.startLevel(0);
  const t0 = DB.app.run.time;
  await new Promise((resolve) => setTimeout(resolve, 140));
  const t1 = DB.app.run.time;
  const steps = (t1 - t0) / DB.FIXED_DT;
  return { dt: DB.FIXED_DT, t0, t1, off: Math.abs(steps - Math.round(steps)), steps: Math.round(steps) };
});
check("Physics advances in fixed 1/120 s steps", stepInfo.dt === 1 / 120 && stepInfo.off < 1e-6 && stepInfo.steps >= 3, `${stepInfo.steps} steps in 140 ms, integer error ${stepInfo.off.toExponential(1)}`);

// 7. Mouse-only controls.
await page.evaluate(() => window.DriftBay.startLevel(0));
await nextFrame(page);
const geom = await page.evaluate(() => {
  const DB = window.DriftBay;
  const r = document.getElementById("game").getBoundingClientRect();
  return { left: r.left, top: r.top, width: r.width, height: r.height, pod: { x: DB.app.run.pod.x, y: DB.app.run.pod.y }, brake0: DB.app.run.brake };
});
const toClient = (lx, ly) => ({ x: geom.left + (lx * geom.width) / 1280, y: geom.top + (ly * geom.height) / 720 });
let pt = toClient(geom.pod.x + 150, geom.pod.y);
await page.mouse.move(pt.x, pt.y);
await page.mouse.down();
await page.waitForTimeout(650);
const mouseThrust = await page.evaluate(() => { const r = window.DriftBay.app.run; return { x: r.pod.x, vx: r.pod.vx, mode: window.DriftBay.app.pointer.mode }; });
await page.mouse.up();
const speedBeforeBrake = await page.evaluate(() => Math.hypot(window.DriftBay.app.run.pod.vx, window.DriftBay.app.run.pod.vy));
pt = toClient(1122 + 56, 624 + 24);
await page.mouse.move(pt.x, pt.y);
await page.mouse.down();
await page.waitForTimeout(550);
const mouseBrake = await page.evaluate(() => { const DB = window.DriftBay; const r = DB.app.run; return { brake: r.brake, speed: Math.hypot(r.pod.vx, r.pod.vy), mode: DB.app.pointer.mode }; });
await page.mouse.up();
pt = toClient(1176 + 18, 18 + 18);
await page.mouse.move(pt.x, pt.y);
await page.mouse.click(pt.x, pt.y);
await page.waitForTimeout(80);
const mousePause = await page.evaluate(() => ({ phase: window.DriftBay.app.phase }));
const resumeCenter = await page.evaluate(() => {
  const DB = window.DriftBay;
  const b = DB.getButtons().find((x) => x.id === "resume").rect;
  const r = document.getElementById("game").getBoundingClientRect();
  return { x: r.left + ((b.x + b.w / 2) * r.width) / 1280, y: r.top + ((b.y + b.h / 2) * r.height) / 720 };
});
await page.mouse.click(resumeCenter.x, resumeCenter.y);
await page.waitForTimeout(80);
const mouseResume = await page.evaluate(() => ({ phase: window.DriftBay.app.phase }));
check(
  "Mouse-only: hold to thrust toward the pointer, hold BRAKE to slow, pause and resume with clicks",
  mouseThrust.mode === "thrust" && mouseThrust.vx > 5 && mouseThrust.x > geom.pod.x + 1 && mouseBrake.mode === "brake" && mouseBrake.brake < geom.brake0 - 5 && mouseBrake.speed < speedBeforeBrake && mousePause.phase === "paused" && mouseResume.phase === "playing",
  `vx=${mouseThrust.vx.toFixed(1)}, brake charge=${mouseBrake.brake.toFixed(1)}, speed ${speedBeforeBrake.toFixed(1)} -> ${mouseBrake.speed.toFixed(1)}, pause=${mousePause.phase}, resume=${mouseResume.phase}`
);

// 8. Keyboard controls.
const kbStart = await page.evaluate(() => { const DB = window.DriftBay; DB.startLevel(0); return { x: DB.app.run.pod.x, brake: DB.app.run.brake }; });
await nextFrame(page);
await page.keyboard.down("ArrowRight");
// Wait for real speed so the brake has enough distance to drain charge measurably.
await page.waitForFunction(() => window.DriftBay.app.run && window.DriftBay.app.run.pod.vx > 15, null, { timeout: 3000 }).catch(() => {});
await page.keyboard.up("ArrowRight");
const kbThrust = await page.evaluate(() => { const r = window.DriftBay.app.run; return { x: r.pod.x, vx: r.pod.vx }; });
await page.keyboard.down("Space");
await page.waitForFunction((start) => window.DriftBay.app.run.brake < start - 5, kbStart.brake, { timeout: 2000 }).catch(() => {});
const kbBrake = await page.evaluate(() => { const r = window.DriftBay.app.run; return { brake: r.brake, speed: Math.hypot(r.pod.vx, r.pod.vy) }; });
await page.keyboard.up("Space");
await page.keyboard.press("Escape");
await page.waitForTimeout(70);
const kbPaused = await page.evaluate(() => window.DriftBay.app.phase);
await page.keyboard.press("Escape");
await page.waitForTimeout(70);
const kbResumed = await page.evaluate(() => window.DriftBay.app.phase);
check(
  "Keyboard: arrow thrust, Space brake and Escape pause/resume work",
  kbThrust.vx > 5 && kbThrust.x > kbStart.x + 1 && kbBrake.brake < kbStart.brake - 5 && kbPaused === "paused" && kbResumed === "playing",
  `vx=${kbThrust.vx.toFixed(1)}, brake charge=${kbBrake.brake.toFixed(1)}, pause=${kbPaused}, resume=${kbResumed}`
);

// 8b. Losing window focus pauses a running bay.
await page.evaluate(() => window.DriftBay.startLevel(0));
await nextFrame(page);
const blurBefore = await page.evaluate(() => {
  const DB = window.DriftBay;
  window.dispatchEvent(new Event("blur"));
  return { phase: DB.app.phase, time: DB.app.run.time };
});
await page.waitForTimeout(200);
const blurAfter = await page.evaluate(() => ({ phase: window.DriftBay.app.phase, time: window.DriftBay.app.run.time }));
check(
  "The run pauses when the window loses focus",
  blurBefore.phase === "paused" && blurAfter.phase === "paused" && blurAfter.time === blurBefore.time,
  `phase=${blurBefore.phase} after blur, run time frozen at ${blurAfter.time.toFixed(2)}s`
);

// 9. Touch-only path (synthetic touch pointer events on the real canvas).
const touchResult = await page.evaluate(async () => {
  const DB = window.DriftBay;
  const canvas = document.getElementById("game");
  function fire(type, lx, ly, id, buttons) {
    const r = canvas.getBoundingClientRect();
    const e = new PointerEvent(type, {
      pointerId: id, pointerType: "touch", isPrimary: true, button: 0, buttons,
      clientX: r.left + (lx * r.width) / 1280, clientY: r.top + (ly * r.height) / 720,
      bubbles: true, cancelable: true
    });
    canvas.dispatchEvent(e);
  }
  DB.startLevel(0);
  await new Promise((res) => requestAnimationFrame(res));
  const pod = DB.app.run.pod;
  const startX = pod.x;
  fire("pointerdown", pod.x + 150, pod.y, 41, 1);
  await new Promise((res) => setTimeout(res, 550));
  const thrust = { x: DB.app.run.pod.x, vx: DB.app.run.pod.vx, mode: DB.app.pointer.mode };
  fire("pointerup", pod.x + 150, pod.y, 41, 0);
  await new Promise((res) => setTimeout(res, 60));
  const released = { mode: DB.app.pointer.mode, down: DB.app.pointer.down };
  DB.startLevel(0);
  await new Promise((res) => requestAnimationFrame(res));
  const brake0 = DB.app.run.brake;
  fire("pointerdown", 1178, 648, 42, 1);
  const brakeMode = DB.app.pointer.mode;
  DB.app.run.pod.vx = 70;
  await new Promise((res) => setTimeout(res, 350));
  const brake = { charge: DB.app.run.brake, speed: Math.hypot(DB.app.run.pod.vx, DB.app.run.pod.vy) };
  fire("pointerup", 1178, 648, 42, 0);
  return { startX, thrust, released, brakeMode, brake0, brake };
});
check(
  "Touch-only: hold anywhere to thrust and hold the on-screen BRAKE button to slow",
  touchResult.thrust.mode === "thrust" && touchResult.thrust.vx > 4 && touchResult.thrust.x > touchResult.startX + 1 && touchResult.released.mode === null && touchResult.brakeMode === "brake" && touchResult.brake.charge < touchResult.brake0 - 3 && touchResult.brake.speed < 70,
  `vx=${touchResult.thrust.vx.toFixed(1)}, mode=${touchResult.thrust.mode}; brake charge ${touchResult.brake0} -> ${touchResult.brake.charge.toFixed(1)}, speed 70 -> ${touchResult.brake.speed.toFixed(1)}`
);

// 10. Responsive fit at several window sizes.
const sizes = [[1280, 720], [1920, 1080], [1024, 768], [800, 600], [390, 844], [844, 390]];
const fitFails = [];
for (const [w, h] of sizes) {
  await page.setViewportSize({ width: w, height: h });
  await page.waitForTimeout(50);
  const fit = await page.evaluate(() => {
    const c = document.getElementById("game");
    const r = c.getBoundingClientRect();
    return { w: r.width, h: r.height, left: r.left, top: r.top, iw: innerWidth, ih: innerHeight, canvasW: c.width, canvasH: c.height };
  });
  const ok = Math.abs(fit.w / fit.h - 16 / 9) < 0.02 && fit.w <= fit.iw + 1 && fit.h <= fit.ih + 1 && fit.left >= -1 && fit.top >= -1 && fit.canvasW === 1280 && fit.canvasH === 720 && (Math.abs(fit.w - fit.iw) < 2 || Math.abs(fit.h - fit.ih) < 2);
  if (!ok) fitFails.push(`${w}x${h}: got ${fit.w.toFixed(0)}x${fit.h.toFixed(0)}`);
}
await page.setViewportSize({ width: 1280, height: 720 });
check("Canvas keeps a 16:9 fit inside the window at six desktop and mobile sizes", fitFails.length === 0, fitFails.join("; ") || sizes.map((s) => s.join("x")).join(", "));

// 11. Best time, stars and unlock persistence (fresh context).
const contextB = await browser.newContext({ viewport: { width: 1280, height: 720 } });
const B = await newGamePage(contextB);
const pB = B.page;
await pB.evaluate(() => window.DriftBay.startLevel(0));
await nextFrame(pB);
const firstStart = await pB.evaluate(() => {
  const DB = window.DriftBay;
  const r = DB.app.run;
  r.time = 12.3;
  const d = r.level.dock;
  r.pod.x = d.x; r.pod.y = d.y; r.pod.vx = 0; r.pod.vy = 0;
  return { t: r.time };
});
await pB.waitForFunction(() => window.DriftBay.app.phase === "win");
const saved = await pB.evaluate(() => {
  const DB = window.DriftBay;
  const raw = JSON.parse(localStorage.getItem(DB.STORE_KEY));
  return { best: raw.best["1"], unlocked: raw.unlocked, progress: DB.app.progress.best["1"], phase: DB.app.phase, buttons: DB.getButtons().map((b) => b.label) };
});
check(
  "Docking under the limit saves best time, best stars and unlocks the next level",
  saved.best && saved.best.time >= 12.3 && saved.best.time < 12.6 && saved.best.stars === 3 && saved.unlocked === 2 && saved.phase === "win" && saved.buttons.includes("NEXT BAY"),
  `best=${saved.best ? saved.best.time.toFixed(2) + "s, " + saved.best.stars + " stars" : "missing"}, unlocked=${saved.unlocked}, stored in localStorage`
);
const savedTime = saved.best.time;
await pB.reload();
await pB.waitForFunction(() => window.DriftBay && window.DriftBay.app && window.DriftBay.LEVELS && window.DriftBay.LEVELS.length === 25);
await pB.waitForTimeout(80);
const reloaded = await pB.evaluate(() => {
  const DB = window.DriftBay;
  const b = DB.getButtons();
  return { best: DB.app.progress.best["1"], unlocked: DB.app.progress.unlocked, start: b.find((x) => x.id === "start").label, level2: b.find((x) => x.id === "start") ? DB.getButtons().length : 0 };
});
check(
  "Best time, stars and unlock survive a page reload",
  reloaded.best && reloaded.best.time === savedTime && reloaded.best.stars === 3 && reloaded.unlocked === 2 && reloaded.start === "CONTINUE // LV 02",
  `best=${reloaded.best ? reloaded.best.time.toFixed(2) + "s" : "missing"}, start button="${reloaded.start}"`
);
await pB.evaluate(() => window.DriftBay.startLevel(0));
await nextFrame(pB);
await pB.evaluate(() => {
  const DB = window.DriftBay;
  const r = DB.app.run;
  r.time = 18.5;
  const d = r.level.dock;
  r.pod.x = d.x; r.pod.y = d.y; r.pod.vx = 0; r.pod.vy = 0;
});
await pB.waitForFunction(() => window.DriftBay.app.phase === "win");
const slower = await pB.evaluate(() => JSON.parse(localStorage.getItem(window.DriftBay.STORE_KEY)).best["1"]);
check("A slower later run does not replace the saved best time", slower.time === savedTime && slower.stars === 3, `best stays ${slower.time.toFixed(2)}s after an 18.5s run`);

// 12. Mute persistence (same fresh context B after reload).
await pB.reload();
await pB.waitForFunction(() => window.DriftBay && window.DriftBay.app && window.DriftBay.LEVELS.length === 25);
await pB.waitForTimeout(80);
const muteClick = await pB.evaluate(() => {
  const r = document.getElementById("game").getBoundingClientRect();
  const b = window.DriftBay.UIRects.mute;
  return { x: r.left + ((b.x + b.w / 2) * r.width) / 1280, y: r.top + ((b.y + b.h / 2) * r.height) / 720 };
});
await pB.mouse.click(muteClick.x, muteClick.y);
await pB.waitForTimeout(80);
const mutedNow = await pB.evaluate(() => ({ muted: window.DriftBay.app.progress.muted, stored: JSON.parse(localStorage.getItem(window.DriftBay.STORE_KEY)).muted }));
await pB.reload();
await pB.waitForFunction(() => window.DriftBay && window.DriftBay.app && window.DriftBay.LEVELS.length === 25);
await pB.waitForTimeout(80);
const mutedAfter = await pB.evaluate(() => ({ muted: window.DriftBay.app.progress.muted, stored: JSON.parse(localStorage.getItem(window.DriftBay.STORE_KEY)).muted, icon: window.DriftBay.getButtons().find((b) => b.id === "mute").icon }));
check("Mute button persists across reloads", mutedNow.muted === true && mutedNow.stored === true && mutedAfter.muted === true && mutedAfter.stored === true && mutedAfter.icon === "muted", `now=${mutedNow.muted}, after reload=${mutedAfter.muted}, icon=${mutedAfter.icon}`);
await contextB.close();

// 13. Level 25 -> endless (fresh context).
const contextC = await browser.newContext({ viewport: { width: 1280, height: 720 } });
const C = await newGamePage(contextC);
const pC = C.page;
const locked = await pC.evaluate(() => {
  const DB = window.DriftBay;
  const btn = DB.getButtons().find((b) => b.id === "endless");
  const started = DB.startEndless();
  return { disabled: btn.disabled, started, phase: DB.app.phase };
});
check("Endless is locked until level 25 is cleared", locked.disabled === true && locked.started === false && locked.phase === "menu", `button disabled=${locked.disabled}, direct start accepted=${locked.started}`);
await pC.evaluate(() => window.DriftBay.startLevel(24));
await nextFrame(pC);
await pC.evaluate(() => {
  const DB = window.DriftBay;
  const r = DB.app.run;
  r.time = r.level.par[0] - 6;
  const d = r.level.dock;
  r.pod.x = d.x; r.pod.y = d.y; r.pod.vx = 0; r.pod.vy = 0;
});
await pC.waitForFunction(() => window.DriftBay.app.phase === "win");
const win25 = await pC.evaluate(() => {
  const DB = window.DriftBay;
  const next = DB.getButtons().find((b) => b.id === "next");
  return { unlocked: DB.app.progress.endlessUnlocked, nextLabel: next ? next.label : "", best: DB.app.progress.best["25"] };
});
check("Clearing level 25 unlocks endless and changes the Next button to ENTER ENDLESS", win25.unlocked === true && win25.nextLabel === "ENTER ENDLESS" && !!win25.best, `unlocked=${win25.unlocked}, button="${win25.nextLabel}"`);
const nextPoint = await pC.evaluate(() => {
  const DB = window.DriftBay;
  const b = DB.getButtons().find((x) => x.id === "next").rect;
  const r = document.getElementById("game").getBoundingClientRect();
  return { x: r.left + ((b.x + b.w / 2) * r.width) / 1280, y: r.top + ((b.y + b.h / 2) * r.height) / 720 };
});
await pC.mouse.click(nextPoint.x, nextPoint.y);
await pC.waitForFunction(() => window.DriftBay.app.phase === "playing" && window.DriftBay.app.run && window.DriftBay.app.run.mode === "endless");
const endlessStart = await pC.evaluate(() => {
  const DB = window.DriftBay;
  const r = DB.app.run;
  return { phase: DB.app.phase, mode: r.mode, levelId: r.levelId, score: r.score, status: r.status, seed: r.level.seed, obstacles: r.obstacles.length, hud: DB.getButtons().map((b) => b.id) };
});
check(
  "Endless mode starts after level 25 with a generated bay",
  endlessStart.phase === "playing" && endlessStart.mode === "endless" && endlessStart.levelId === 0 && endlessStart.score === 0 && endlessStart.status === "running" && endlessStart.obstacles >= 3 && endlessStart.hud.includes("brake"),
  `mode=${endlessStart.mode}, bay obstacles=${endlessStart.obstacles}, score=${endlessStart.score}`
);
const prevSeed = endlessStart.seed;
await pC.evaluate(() => {
  const DB = window.DriftBay;
  const r = DB.app.run;
  const d = r.level.dock;
  r.pod.x = d.x; r.pod.y = d.y; r.pod.vx = 0; r.pod.vy = 0;
});
await pC.waitForFunction(() => window.DriftBay.app.run.status === "docked" && window.DriftBay.app.run.score === 1);
const endlessDock = await pC.evaluate(() => {
  const DB = window.DriftBay;
  return { score: DB.app.run.score, best: DB.app.progress.endlessBest, stored: JSON.parse(localStorage.getItem(DB.STORE_KEY)).endlessBest };
});
await pC.waitForFunction((seed) => {
  const DB = window.DriftBay;
  const r = DB.app.run;
  return r && r.status === "running" && r.score === 1 && r.level.seed !== seed;
}, prevSeed, { timeout: 4000 });
const endlessNext = await pC.evaluate(() => {
  const DB = window.DriftBay;
  const r = DB.app.run;
  return { phase: DB.app.phase, score: r.score, hull: r.hull, status: r.status, obstacles: r.obstacles.length, seed: r.level.seed };
});
check(
  "An endless dock adds a point, saves the best score and spawns a new bay",
  endlessDock.score === 1 && endlessDock.best === 1 && endlessDock.stored === 1 && endlessNext.phase === "playing" && endlessNext.score === 1 && endlessNext.status === "running" && endlessNext.seed !== prevSeed && endlessNext.obstacles >= 3,
  `score=${endlessDock.score}, best=${endlessDock.best}, next bay obstacles=${endlessNext.obstacles}, hull=${endlessNext.hull}`
);
await pC.evaluate(() => {
  const DB = window.DriftBay;
  const r = DB.app.run;
  r.hull = 1; r.hitCooldown = 0;
  r.pod.x = DB.BAY.x + DB.POD_RADIUS + 3; r.pod.y = 400; r.pod.vx = -60; r.pod.vy = 0;
});
await pC.waitForFunction(() => window.DriftBay.app.phase === "gameover", null, { timeout: 2500 });
const over = await pC.evaluate(() => {
  const DB = window.DriftBay;
  return { phase: DB.app.phase, score: DB.app.run.score, best: DB.app.progress.endlessBest, stored: JSON.parse(localStorage.getItem(DB.STORE_KEY)).endlessBest, buttons: DB.getButtons().map((b) => b.id) };
});
check("An endless run ends on a crash and keeps the best score", over.phase === "gameover" && over.score === 1 && over.best === 1 && over.stored === 1 && over.buttons.includes("again") && over.buttons.includes("menu"), `phase=${over.phase}, score=${over.score}, best=${over.best}, buttons=${over.buttons.join("/")}`);
await contextC.close();

// 14. Errors.
check("No page errors or console errors occurred during the browser run", allErrors.length === 0, allErrors.slice(0, 3).join("; ") || `${A.errors.length + B.errors.length + C.errors.length} errors`);

await contextA.close();
await browser.close();

const failed = results.filter((r) => !r.pass);
console.log(`\n${results.length - failed.length} passed, ${failed.length} failed, ${results.length} total`);
if (failed.length) {
  console.log("Failed checks:");
  for (const f of failed) console.log(`- ${f.name}: ${f.detail}`);
}
console.log("Coverage note: this suite covers the rules, storage, input handlers, responsive fit and draw loop in headless Chromium from file://. It does not measure real display FPS or listen to audio output on physical hardware.");
process.exit(failed.length ? 1 : 0);
