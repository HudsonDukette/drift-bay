/*
 * Drift Bay - level solvability check.
 * Runs a deterministic closed-loop controller through every level using the
 * real fixed-step physics, trying a set of initial release delays so moving
 * gates and the rotating bay are sampled at different phases.
 *
 * Usage: node tools/autopilot.mjs
 */
import { chromium } from "playwright";
import { pathToFileURL } from "node:url";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const ROUTES = {
  1: [],
  2: [[600, 215]],
  3: [[500, 470], [800, 330]],
  4: [[400, 250], [820, 250]],
  5: [[640, 600]],
  6: [[430, 220], [640, 300], [800, 560]],
  7: [[260, 655], [1040, 608], [1090, 350]],
  8: [[380, 500], [650, 260], [920, 540]],
  9: [[860, 520], [860, 270]],
  10: [[250, 650], [1020, 650], [1180, 360]],
  11: [{ x: 540, y: 404, hold: { gate: 2, cross: 404, clear: 92, gateX: 640, halfW: 23 } }, [740, 404]],
  12: [[400, 615], [620, 615], [800, 190]],
  13: [[540, 560], [540, 396], [540, 260]],
  14: [{ x: 330, y: 432, hold: { gate: 2, cross: 432, clear: 87, gateX: 430, halfW: 23 } }, [520, 432], [650, 432], { x: 770, y: 361, hold: { gate: 5, cross: 361, clear: 87, gateX: 870, halfW: 23 } }, [960, 361]],
  15: [[350, 460], [650, 350], [950, 460]],
  16: [[450, 665], [550, 665], [1000, 625], [1165, 625]],
  17: [[540, 420], [760, 420]],
  18: [{ x: 300, y: 410, hold: { gate: 2, cross: 410, clear: 67, gateX: 400, halfW: 23 } }, [500, 410], [620, 410], { x: 740, y: 310, hold: { gate: 5, cross: 310, clear: 67, gateX: 840, halfW: 23 } }, [950, 310]],
  19: [],
  20: [[480, 620], [480, 500], [485, 396], [510, 270], [760, 260]],
  21: [[380, 640], [640, 440]],
  22: [[560, 410], [720, 410]],
  23: [{ x: 330, y: 390, hold: { gate: 2, cross: 390, clear: 73, gateX: 430, halfW: 23 } }, [520, 390], [650, 390], { x: 760, y: 380, hold: { gate: 5, cross: 380, clear: 73, gateX: 860, halfW: 23 } }, [960, 380]],
  24: [{ x: 350, y: 335, hold: { gate: 2, cross: 335, clear: 75, gateX: 450, halfW: 23 } }, [540, 335], [650, 335], { x: 750, y: 465, hold: { gate: 5, cross: 465, clear: 75, gateX: 850, halfW: 23 } }, [960, 465]],
  25: [{ x: 280, y: 330, hold: { gate: 2, cross: 330, clear: 79, gateX: 380, halfW: 23 } }, [500, 350], [770, 350], { x: 815, y: 480, hold: { gate: 6, cross: 480, clear: 79, gateX: 890, halfW: 23 } }, [1000, 480]]
};

const CONFIG = {
  1: { tol: 22, delays: [0] },
  2: { tol: 22, delays: [0] },
  3: { tol: 18, delays: [0] },
  4: { tol: 18, delays: [0] },
  5: { tol: 20, delays: [0] },
  6: { tol: 18, delays: [0] },
  7: { tol: 20, delays: [0] },
  8: { tol: 18, delays: [0] },
  9: { tol: 20, delays: [0] },
  10: { tol: 20, delays: [0] },
  11: { tol: 14, delays: [0, 1.0, 2.0] },
  12: { tol: 20, delays: [0] },
  13: { tol: 14, delays: [0] },
  14: { tol: 14, delays: [0, 1.0, 2.0] },
  15: { tol: 12, delays: [0] },
  16: { tol: 18, delays: [0] },
  17: { tol: 10, delays: [0, 0.4, 0.8, 1.2, 1.6, 2.0, 2.4, 2.8, 3.2, 3.6, 4.0, 4.4] },
  18: { tol: 14, delays: [0, 1.0, 2.0] },
  19: { tol: 22, delays: Array.from({ length: 64 }, (_, i) => i * 0.25) },
  20: { tol: 14, delays: [0] },
  21: { tol: 14, delays: [0] },
  22: { tol: 9, delays: [0] },
  23: { tol: 14, delays: [0, 1.0, 2.0] },
  24: { tol: 14, delays: [0, 1.0, 2.0] },
  25: { tol: 14, delays: [0, 1.0, 2.0] }
};

const browser = await chromium.launch({ headless: true, args: ["--no-sandbox", "--disable-gpu", "--disable-dev-shm-usage"] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
await page.goto(pathToFileURL(path.join(ROOT, "index.html")).href);
await page.waitForFunction(() => window.DriftBay && window.DriftBay.LEVELS && window.DriftBay.LEVELS.length === 25);

const results = await page.evaluate(({ routes, config }) => {
  const DB = window.DriftBay;
  const DT = DB.FIXED_DT;

  function simulate(level, route, wait, tol) {
    const run = DB.createRun(level, { seed: 777 });
    const pts = route.map((p) => Array.isArray(p) ? ({ x: p[0], y: p[1] }) : ({ x: p.x, y: p.y, hold: p.hold }));
    pts.push({ x: level.dock.x, y: level.dock.y });
    let wp = 0;
    let atHold = false;
    let waitLeft = wait;
    const brakeAccel = DB.getBrakeDecel(level);
    const limit = level.dock.limit;
    const maxSteps = Math.round(110 / DT);

    for (let step = 0; step < maxSteps; step++) {
      const input = { thrustX: 0, thrustY: 0, brake: false };
      if (waitLeft > 0) {
        waitLeft -= DT;
      } else {
        while (wp < pts.length - 1 && !pts[wp].hold) {
          const w = pts[wp];
          if (Math.hypot(run.pod.x - w.x, run.pod.y - w.y) < tol) wp++;
          else break;
        }
        let holding = false;
        if (wp < pts.length - 1 && pts[wp].hold) {
          const hw = pts[wp];
          const h = hw.hold;
          const dh = Math.hypot(hw.x - run.pod.x, hw.y - run.pod.y);
          const sh = Math.hypot(run.pod.vx, run.pod.vy);
          if (!atHold && dh < 11 && sh < 12) atHold = true;
          if (atHold) {
            holding = true;
            const accel = DB.getAccel(level);
            const distToZone = Math.max(12, h.gateX - hw.x - h.halfW - DB.POD_RADIUS);
            const arrive = Math.sqrt((2 * distToZone) / accel);
            const entrySpeed = Math.sqrt(2 * accel * distToZone);
            const zoneLen = 2 * (h.halfW + DB.POD_RADIUS);
            const horizon = (-entrySpeed + Math.sqrt(entrySpeed * entrySpeed + 2 * accel * zoneLen)) / accel + 0.08;
            let clear = true;
            for (let ht = arrive - 0.04; ht <= arrive + horizon; ht += 0.035) {
              const obs = DB.getObstacles(level, run.time + ht);
              if (Math.abs(obs[h.gate].cy - h.cross) < h.clear) { clear = false; break; }
            }
            if (clear) {
              atHold = false;
              holding = false;
              wp++;
            } else {
              input.brake = sh > 0.6;
              if (!input.brake && dh > 1.5) {
                const want = Math.min(10, dh * 0.8);
                const evx = ((hw.x - run.pod.x) / dh) * want - run.pod.vx;
                const evy = ((hw.y - run.pod.y) / dh) * want - run.pod.vy;
                const em = Math.hypot(evx, evy);
                if (em > 0.4) { input.thrustX = evx / em; input.thrustY = evy / em; }
              }
            }
          }
        }
        if (!holding) {
          if (wp >= pts.length) wp = pts.length - 1;
          const final = wp === pts.length - 1;
          const target = pts[wp];
          const dx = target.x - run.pod.x;
          const dy = target.y - run.pod.y;
          const d = Math.hypot(dx, dy) || 1e-6;
          const speed = Math.hypot(run.pod.vx, run.pod.vy);
          const ux = dx / d;
          const uy = dy / d;
          let vDes;
          if (final) {
            const stopDist = Math.max(0, d - 6);
            const plan = Math.sqrt(2 * brakeAccel * 0.6 * stopDist);
            vDes = Math.min(limit - 3.5, plan);
            if (d > DB.getLatchRadius(level) + 30) vDes = Math.max(vDes, 20);
            else vDes = Math.max(vDes, 9);
            vDes = Math.min(vDes, limit - 1.5);
            if (run.brake < 14) vDes = Math.min(vDes, Math.sqrt(2 * brakeAccel * 0.3 * stopDist) + 4, limit - 3.5);
          } else if (target.hold) {
            const plan = Math.sqrt(2 * brakeAccel * 0.55 * Math.max(0, d - 2));
            vDes = Math.min(30, Math.max(7, plan));
          } else {
            const plan = Math.sqrt(2 * brakeAccel * 0.68 * Math.max(0, d - 4));
            vDes = Math.min(DB.MAX_SPEED * 0.93, Math.max(26, plan));
          }
          const dvx = ux * vDes - run.pod.vx;
          const dvy = uy * vDes - run.pod.vy;
          const dm = Math.hypot(dvx, dvy);
          const toward = run.pod.vx * ux + run.pod.vy * uy;
          const sharpTurn = !final && d < 100 && toward < 0.15 * speed;
          input.brake = speed > vDes + 2.2 || sharpTurn;
          if (!input.brake) {
            if (dm > 1.0) {
              input.thrustX = dvx / dm;
              input.thrustY = dvy / dm;
            } else if (speed < vDes - 0.8) {
              input.thrustX = ux;
              input.thrustY = uy;
            }
          }
        }
      }
      const ev = DB.stepRun(run, DT, input, level);
      run.particles.length = 0;
      for (const e of ev) {
        if (e.type === "dock") return { ok: true, time: run.time, hull: run.hull, hits: run.hits, stars: run.stars, wait };
      }
      if (run.status !== "running") {
        return { ok: false, why: run.status, at: run.time, x: run.pod.x, y: run.pod.y, wp, hull: run.hull, hits: run.hits, wait };
      }
    }
    return { ok: false, why: "timeout", at: run.time, x: run.pod.x, y: run.pod.y, wp, hull: run.hull, hits: run.hits, wait };
  }

  const out = [];
  for (let i = 0; i < DB.LEVELS.length; i++) {
    const level = DB.LEVELS[i];
    const id = level.id;
    const cfg = config[id];
    const route = routes[id] || [];
    let best = null;
    let attempts = 0;
    for (const delay of cfg.delays) {
      attempts++;
      const res = simulate(level, route, delay, cfg.tol);
      if (res.ok) {
        if (!best || res.time < best.time || (res.time === best.time && res.hull > best.hull)) best = res;
        if (res.stars === 3) break;
      } else if (!best) {
        best = res;
      }
    }
    out.push({ id, name: level.name, par: level.par, attempts, result: best });
  }
  return out;
}, { routes: ROUTES, config: CONFIG });

let okCount = 0;
for (const row of results) {
  const r = row.result;
  if (r && r.ok) {
    okCount++;
    console.log(`PASS  ${String(row.id).padStart(2)} ${row.name.padEnd(14)} time ${r.time.toFixed(1).padStart(5)}s  par ${row.par.join("/")}  stars ${r.stars}  hull ${r.hull}  hits ${r.hits}  wait ${r.wait}  (${row.attempts} tries)`);
  } else {
    console.log(`FAIL  ${String(row.id).padStart(2)} ${row.name.padEnd(14)} ${r ? `${r.why} at ${r.at.toFixed(1)}s x=${r.x.toFixed(0)} y=${r.y.toFixed(0)} wp=${r.wp} hull=${r.hull}` : "no result"}  (${row.attempts} tries)`);
  }
}
console.log(`\nSolvable: ${okCount}/${results.length}`);
await browser.close();
process.exit(okCount === results.length ? 0 : 1);
