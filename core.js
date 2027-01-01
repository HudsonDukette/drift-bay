/*
 * Drift Bay - core rules.
 * Pure game logic, level geometry, endless generation and local progress.
 * No DOM access in this file.
 */
(function (root) {
  "use strict";

  var W = 1280;
  var H = 720;
  var BAY = { x: 28, y: 104, w: 1224, h: 584 };
  BAY.right = BAY.x + BAY.w;
  BAY.bottom = BAY.y + BAY.h;
  BAY.cx = BAY.x + BAY.w / 2;
  BAY.cy = BAY.y + BAY.h / 2;

  var TAU = Math.PI * 2;
  var POD_RADIUS = 13;
  var MAX_HULL = 3;
  var DRY_MASS = 20;
  var BASE_MASS = 30;
  var BASE_ACCEL = 29;
  var MAX_SPEED = 102;
  var BRAKE_DECEL = 45;
  var BRAKE_DRAIN = 24;
  var BRAKE_REGEN = 12;
  var BRAKE_DELAY = 0.3;
  var DEFAULT_BRAKE = 100;
  var DEFAULT_RING_RADIUS = 50;
  var HIT_INVULN = 0.85;
  var RESTITUTION = 0.12;
  var FIXED_DT = 1 / 120;
  var STORE_KEY = "driftbay.v1";

  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
  function hypot(x, y) { return Math.sqrt(x * x + y * y); }
  function pad2(n) { return n < 10 ? "0" + n : "" + n; }

  function formatTime(seconds, decimals) {
    if (seconds === null || seconds === undefined || !isFinite(seconds)) return "--:--";
    var places = decimals === undefined ? 1 : decimals;
    var scale = Math.pow(10, places);
    var total = Math.max(0, Math.floor(seconds * scale + 1e-6));
    var mins = Math.floor(total / (60 * scale));
    var rem = total - mins * 60 * scale;
    var secs = Math.floor(rem / scale);
    var frac = rem - secs * scale;
    var fracText = String(frac);
    while (fracText.length < places) fracText = "0" + fracText;
    return pad2(mins) + ":" + pad2(secs) + (places > 0 ? "." + fracText : "");
  }

  function getCargoMass(level) {
    var total = 0;
    var cargo = level && level.cargo ? level.cargo : [];
    for (var i = 0; i < cargo.length; i++) total += Number(cargo[i]) || 0;
    return total;
  }

  function getMassFactor(level) {
    return (DRY_MASS + getCargoMass(level)) / BASE_MASS;
  }

  function getAccel(level) { return BASE_ACCEL / getMassFactor(level); }
  function getBrakeDecel(level) { return BRAKE_DECEL / getMassFactor(level); }

  function getRingRadius(level) {
    return level && level.dock && level.dock.r ? level.dock.r : DEFAULT_RING_RADIUS;
  }

  function getLatchRadius(level) {
    return getRingRadius(level) - POD_RADIUS + 3;
  }

  function isInsideDock(pod, level) {
    var d = level.dock;
    return hypot(pod.x - d.x, pod.y - d.y) <= getLatchRadius(level) + 1e-9;
  }

  function computeStars(level, time, hull, maxHull) {
    var top = maxHull === undefined ? MAX_HULL : maxHull;
    var par = level.par || [20, 30];
    if (time <= par[0] + 1e-9 && hull >= top) return 3;
    if (time <= par[1] + 1e-9 && hull >= top - 1) return 2;
    return 1;
  }

  function rotateAround(x, y, cx, cy, angle) {
    var cos = Math.cos(angle);
    var sin = Math.sin(angle);
    var dx = x - cx;
    var dy = y - cy;
    return { x: cx + dx * cos - dy * sin, y: cy + dx * sin + dy * cos };
  }

  function getObstacles(level, time) {
    var rot = (level.rotationSpeed || 0) * time;
    var list = [];
    var src = level.obstacles || [];
    for (var i = 0; i < src.length; i++) {
      var ob = src[i];
      var mx = ob.mx || 0;
      var my = ob.my || 0;
      var moving = !!(mx || my);
      var s = moving ? Math.sin(TAU * (time / (ob.period || 1) + (ob.phase || 0))) : 0;
      var bx = ob.x + mx * s;
      var by = ob.y + my * s;
      var x1 = ob.x;
      var y1 = ob.y;
      var x2 = ob.x + mx;
      var y2 = ob.y + my;
      var cx = bx;
      var cy = by;
      var angle = ob.angle || 0;
      if (rot) {
        var p = rotateAround(bx, by, BAY.cx, BAY.cy, rot);
        cx = p.x;
        cy = p.y;
        angle += rot;
        p = rotateAround(x1, y1, BAY.cx, BAY.cy, rot);
        x1 = p.x; y1 = p.y;
        p = rotateAround(x2, y2, BAY.cx, BAY.cy, rot);
        x2 = p.x; y2 = p.y;
      }
      list.push({
        index: i,
        type: ob.type,
        x: ob.x, y: ob.y,
        cx: cx, cy: cy,
        w: ob.w || 0,
        h: ob.h || 0,
        hw: (ob.w || 0) / 2,
        hh: (ob.h || 0) / 2,
        r: ob.r || 0,
        angle: angle,
        cos: Math.cos(angle),
        sin: Math.sin(angle),
        moving: moving,
        rot: rot,
        mx: mx, my: my,
        path: { x1: x1, y1: y1, x2: x2, y2: y2 }
      });
    }
    return list;
  }

  function createRun(level, opts) {
    opts = opts || {};
    var ringR = getRingRadius(level);
    var dx = level.dock.x - level.start.x;
    var dy = level.dock.y - level.start.y;
    return {
      mode: opts.mode || "level",
      levelIndex: opts.levelIndex === undefined ? (level.id - 1) : opts.levelIndex,
      levelId: level.id,
      levelName: level.name,
      level: level,
      pod: {
        x: level.start.x,
        y: level.start.y,
        vx: 0,
        vy: 0,
        radius: POD_RADIUS,
        angle: Math.atan2(dy, dx)
      },
      time: opts.time || 0,
      brakeMax: level.brake === undefined ? DEFAULT_BRAKE : level.brake,
      brake: level.brake === undefined ? DEFAULT_BRAKE : level.brake,
      hull: opts.hull === undefined ? MAX_HULL : opts.hull,
      maxHull: MAX_HULL,
      hits: 0,
      status: "running",
      stars: 0,
      score: opts.score || 0,
      dockedAt: null,
      endlessWait: 0,
      hitCooldown: 0,
      brakeIdle: 10,
      braking: false,
      thrusting: false,
      impactFlash: 0,
      dockFlash: 0,
      ringR: ringR,
      dockDistance: hypot(dx, dy),
      tooFast: false,
      particles: [],
      events: [],
      emitThrust: 0,
      emitBrake: 0,
      rng: ((opts.seed || (Date.now() & 0xffffffff)) >>> 0) || 1,
      obstacles: getObstacles(level, opts.time || 0)
    };
  }

  function nextRandom(run) {
    run.rng = (Math.imul(run.rng, 1664525) + 1013904223) >>> 0;
    return run.rng / 4294967296;
  }

  function addParticle(run, p) {
    if (run.particles.length > 170) run.particles.shift();
    run.particles.push(p);
  }

  function burst(run, x, y, count, color, speedMin, speedMax, lifeMin, lifeMax) {
    for (var i = 0; i < count; i++) {
      var a = nextRandom(run) * TAU;
      var sp = speedMin + nextRandom(run) * (speedMax - speedMin);
      addParticle(run, {
        x: x, y: y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        life: lifeMin + nextRandom(run) * (lifeMax - lifeMin),
        maxLife: lifeMax,
        size: 1.2 + nextRandom(run) * 2.2,
        color: color,
        drag: 1.8
      });
    }
  }

  function emitContinuous(run, dt) {
    var pod = run.pod;
    if (run.thrusting) {
      run.emitThrust += dt;
      while (run.emitThrust >= 0.045) {
        run.emitThrust -= 0.045;
        var back = pod.angle + Math.PI;
        var spread = (nextRandom(run) - 0.5) * 0.65;
        var a = back + spread;
        var sp = 16 + nextRandom(run) * 26;
        addParticle(run, {
          x: pod.x + Math.cos(back) * 15 + (nextRandom(run) - 0.5) * 5,
          y: pod.y + Math.sin(back) * 15 + (nextRandom(run) - 0.5) * 5,
          vx: pod.vx * 0.45 + Math.cos(a) * sp,
          vy: pod.vy * 0.45 + Math.sin(a) * sp,
          life: 0.28 + nextRandom(run) * 0.3,
          maxLife: 0.58,
          size: 1.5 + nextRandom(run) * 2.4,
          color: nextRandom(run) > 0.45 ? "#5bdbe8" : "#a9dad2",
          drag: 2.4
        });
      }
    } else {
      run.emitThrust = 0;
    }
    if (run.braking) {
      run.emitBrake += dt;
      while (run.emitBrake >= 0.06) {
        run.emitBrake -= 0.06;
        var side = nextRandom(run) > 0.5 ? 1 : -1;
        var pa = pod.angle + Math.PI / 2 * side + (nextRandom(run) - 0.5) * 0.5;
        addParticle(run, {
          x: pod.x + Math.cos(pod.angle + Math.PI / 2 * side) * 9,
          y: pod.y + Math.sin(pod.angle + Math.PI / 2 * side) * 9,
          vx: pod.vx * 0.55 + Math.cos(pa) * (14 + nextRandom(run) * 12),
          vy: pod.vy * 0.55 + Math.sin(pa) * (14 + nextRandom(run) * 12),
          life: 0.2 + nextRandom(run) * 0.2,
          maxLife: 0.4,
          size: 1.4 + nextRandom(run) * 2.1,
          color: "#a9dad2",
          drag: 2.1
        });
      }
    } else {
      run.emitBrake = 0;
    }
  }

  function updateParticles(run, dt) {
    var arr = run.particles;
    for (var i = arr.length - 1; i >= 0; i--) {
      var p = arr[i];
      p.life -= dt;
      if (p.life <= 0) {
        arr.splice(i, 1);
        continue;
      }
      var drag = Math.max(0, 1 - (p.drag || 0) * dt);
      p.vx *= drag;
      p.vy *= drag;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
  }

  function shortAngle(from, to) {
    var d = (to - from + Math.PI) % TAU;
    if (d < 0) d += TAU;
    return d - Math.PI;
  }

  /*
   * Advance one fixed step. Returns the event list for this step.
   * Events: hit, crash, dock. Collisions always resolve; only the first
   * contact inside the invulnerability window removes a hull pip.
   */
  function stepRun(run, dt, input, level) {
    input = input || {};
    if (run.status !== "running") {
      run.events.length = 0;
      if (run.dockFlash > 0) run.dockFlash = Math.max(0, run.dockFlash - dt);
      if (run.impactFlash > 0) run.impactFlash = Math.max(0, run.impactFlash - dt);
      updateParticles(run, dt);
      return run.events;
    }

    run.events.length = 0;
    level = level || run.level;
    run.time += dt;
    run.obstacles = getObstacles(level, run.time);

    var pod = run.pod;
    var tx = clamp(Number(input.thrustX) || 0, -1, 1);
    var ty = clamp(Number(input.thrustY) || 0, -1, 1);
    var tmag = hypot(tx, ty);
    if (tmag > 1) { tx /= tmag; ty /= tmag; tmag = 1; }

    var accel = getAccel(level);
    var brakeDecel = getBrakeDecel(level);
    var speed = hypot(pod.vx, pod.vy);

    run.braking = false;
    if (input.brake) {
      run.brakeIdle = 0;
      if (run.brake > 0 && speed > 0.4) {
        run.braking = true;
        var dv = Math.min(speed, brakeDecel * dt);
        pod.vx -= (pod.vx / speed) * dv;
        pod.vy -= (pod.vy / speed) * dv;
        run.brake = Math.max(0, run.brake - BRAKE_DRAIN * dt);
      }
    } else {
      run.brakeIdle += dt;
      if (run.brakeIdle >= BRAKE_DELAY) {
        run.brake = Math.min(run.brakeMax, run.brake + BRAKE_REGEN * dt);
      }
    }

    run.thrusting = tmag > 0.08;
    if (run.thrusting) {
      pod.vx += tx * accel * dt;
      pod.vy += ty * accel * dt;
    }

    speed = hypot(pod.vx, pod.vy);
    if (speed > MAX_SPEED) {
      pod.vx = (pod.vx / speed) * MAX_SPEED;
      pod.vy = (pod.vy / speed) * MAX_SPEED;
      speed = MAX_SPEED;
    }

    pod.x += pod.vx * dt;
    pod.y += pod.vy * dt;

    var targetAngle = pod.angle;
    if (run.thrusting) targetAngle = Math.atan2(ty, tx);
    else if (speed > 6) targetAngle = Math.atan2(pod.vy, pod.vx);
    var turn = shortAngle(pod.angle, targetAngle);
    var maxTurn = 7.5 * dt;
    pod.angle += clamp(turn, -maxTurn, maxTurn);

    if (run.hitCooldown > 0) run.hitCooldown = Math.max(0, run.hitCooldown - dt);
    if (run.impactFlash > 0) run.impactFlash = Math.max(0, run.impactFlash - dt);
    if (run.dockFlash > 0) run.dockFlash = Math.max(0, run.dockFlash - dt);

    var R = POD_RADIUS;
    function applyHit(nx, ny, pen, hx, hy) {
      pod.x += nx * pen;
      pod.y += ny * pen;
      var vn = pod.vx * nx + pod.vy * ny;
      if (vn < 0) {
        pod.vx -= (1 + RESTITUTION) * vn * nx;
        pod.vy -= (1 + RESTITUTION) * vn * ny;
      }
      if (run.hitCooldown > 0) return false;
      run.hull = Math.max(0, run.hull - 1);
      run.hits += 1;
      run.hitCooldown = HIT_INVULN;
      run.impactFlash = 0.36;
      burst(run, hx, hy, 10, "#df6b72", 22, 72, 0.2, 0.48);
      burst(run, hx, hy, 5, "#eef5f6", 18, 55, 0.16, 0.36);
      run.events.push({ type: "hit", hull: run.hull, x: hx, y: hy });
      if (run.hull <= 0) {
        run.status = "crashed";
        pod.vx = 0;
        pod.vy = 0;
        run.events.push({ type: "crash", x: hx, y: hy });
        return true;
      }
      return false;
    }

    // Bay walls.
    if (pod.x < BAY.x + R) {
      if (applyHit(1, 0, BAY.x + R - pod.x, BAY.x + R, pod.y)) return run.events;
    } else if (pod.x > BAY.right - R) {
      if (applyHit(-1, 0, pod.x - (BAY.right - R), BAY.right - R, pod.y)) return run.events;
    }
    if (pod.y < BAY.y + R) {
      if (applyHit(0, 1, BAY.y + R - pod.y, pod.x, BAY.y + R)) return run.events;
    } else if (pod.y > BAY.bottom - R) {
      if (applyHit(0, -1, pod.y - (BAY.bottom - R), pod.x, BAY.bottom - R)) return run.events;
    }

    // Obstacles.
    var obs = run.obstacles;
    for (var i = 0; i < obs.length; i++) {
      var ob = obs[i];
      if (ob.type === "tank") {
        var dx = pod.x - ob.cx;
        var dy = pod.y - ob.cy;
        var dd = hypot(dx, dy);
        var minD = R + ob.r;
        if (dd < minD) {
          var nx, ny;
          if (dd < 1e-6) { nx = 1; ny = 0; dd = 1; }
          else { nx = dx / dd; ny = dy / dd; }
          if (applyHit(nx, ny, minD - dd, ob.cx + nx * ob.r, ob.cy + ny * ob.r)) return run.events;
        }
        continue;
      }

      var ox = pod.x - ob.cx;
      var oy = pod.y - ob.cy;
      var lx = ox * ob.cos + oy * ob.sin;
      var ly = -ox * ob.sin + oy * ob.cos;
      var qx = clamp(lx, -ob.hw, ob.hw);
      var qy = clamp(ly, -ob.hh, ob.hh);
      var ddx = lx - qx;
      var ddy = ly - qy;
      var d2 = ddx * ddx + ddy * ddy;
      var nxL, nyL, pen;
      if (d2 > 1e-9) {
        if (d2 >= R * R) continue;
        var dist = Math.sqrt(d2);
        nxL = ddx / dist;
        nyL = ddy / dist;
        pen = R - dist;
      } else {
        var px = ob.hw - Math.abs(lx);
        var py = ob.hh - Math.abs(ly);
        if (px < py) {
          nxL = lx >= 0 ? 1 : -1;
          nyL = 0;
          pen = px + R;
        } else {
          nxL = 0;
          nyL = ly >= 0 ? 1 : -1;
          pen = py + R;
        }
      }
      var wnx = nxL * ob.cos - nyL * ob.sin;
      var wny = nxL * ob.sin + nyL * ob.cos;
      var hx = pod.x - wnx * R;
      var hy = pod.y - wny * R;
      if (applyHit(wnx, wny, pen, hx, hy)) return run.events;
    }

    // Dock check uses the resolved position and velocity.
    var dock = level.dock;
    var distDock = hypot(pod.x - dock.x, pod.y - dock.y);
    run.dockDistance = distDock;
    speed = hypot(pod.vx, pod.vy);
    run.tooFast = distDock <= run.ringR + 6 && speed > dock.limit + 1e-6;
    if (distDock <= getLatchRadius(level) + 1e-9 && speed <= dock.limit + 1e-6) {
      run.status = "docked";
      pod.vx = 0;
      pod.vy = 0;
      run.dockedAt = run.time;
      run.dockFlash = 1;
      run.stars = run.mode === "endless" ? 0 : computeStars(level, run.time, run.hull, run.maxHull);
      run.endlessWait = run.mode === "endless" ? 0.85 : 0;
      burst(run, dock.x, dock.y, 18, "#5bdbe8", 26, 78, 0.25, 0.55);
      burst(run, dock.x, dock.y, 10, "#eef5f6", 18, 52, 0.22, 0.45);
      run.events.push({ type: "dock", time: run.time, stars: run.stars, score: run.score });
    }

    emitContinuous(run, dt);
    updateParticles(run, dt);
    return run.events;
  }

  function distPointSegment(px, py, ax, ay, bx, by) {
    var dx = bx - ax;
    var dy = by - ay;
    var len2 = dx * dx + dy * dy;
    var t = len2 > 0 ? ((px - ax) * dx + (py - ay) * dy) / len2 : 0;
    t = clamp(t, 0, 1);
    return hypot(px - (ax + dx * t), py - (ay + dy * t));
  }

  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function createEndlessLevel(score, seed) {
    seed = (seed === undefined ? 1 : seed) >>> 0;
    var rng = mulberry32((seed ^ Math.imul((score || 0) + 1, 2654435761)) >>> 0);
    function rnd(lo, hi) { return lo + rng() * (hi - lo); }
    // Lower corners sit above the on-screen brake button and hint strip.
    var corners = [
      { x: 160, y: 180 }, { x: 1120, y: 180 },
      { x: 1100, y: 520 }, { x: 160, y: 545 }
    ];
    var si = Math.floor(rng() * 4);
    var di = (si + 1 + Math.floor(rng() * 3)) % 4;
    var start = { x: clamp(corners[si].x + rnd(-24, 24), 110, 1170), y: clamp(corners[si].y + rnd(-20, 20), 158, 620) };
    var dock = { x: clamp(corners[di].x + rnd(-24, 24), 110, 1170), y: clamp(corners[di].y + rnd(-20, 20), 178, 540), limit: Math.round(rnd(50, 58)), r: DEFAULT_RING_RADIUS };
    var mode = Math.floor(rng() * 3);
    var wp;
    if (mode === 0) wp = { x: dock.x + rnd(-30, 30), y: start.y + rnd(-30, 30) };
    else if (mode === 1) wp = { x: start.x + rnd(-30, 30), y: dock.y + rnd(-30, 30) };
    else wp = { x: BAY.cx + rnd(-160, 160), y: BAY.cy + rnd(-110, 110) };
    wp.x = clamp(wp.x, 150, 1130);
    wp.y = clamp(wp.y, 180, 612);
    var segments = [
      [start.x, start.y, wp.x, wp.y],
      [wp.x, wp.y, dock.x, dock.y]
    ];
    function distToRoute(x, y) {
      var best = 1e9;
      for (var s = 0; s < segments.length; s++) {
        var sg = segments[s];
        var d = distPointSegment(x, y, sg[0], sg[1], sg[2], sg[3]);
        if (d < best) best = d;
      }
      return best;
    }
    function farEnough(x, y, rad) {
      if (distToRoute(x, y) < rad + 62) return false;
      if (hypot(x - start.x, y - start.y) < rad + 86) return false;
      if (hypot(x - dock.x, y - dock.y) < rad + 108) return false;
      for (var k = 0; k < accepted.length; k++) {
        var a = accepted[k];
        if (hypot(x - a.x, y - a.y) < rad + a.rad + 24) return false;
      }
      return true;
    }
    var accepted = [];
    var attempts = 0;
    while (accepted.length < 5 && attempts < 90) {
      attempts++;
      var kind = rng();
      var ob;
      var rad;
      if (kind < 0.32) {
        var horizontal = rng() < 0.5;
        var w = horizontal ? rnd(150, 210) : rnd(30, 36);
        var h = horizontal ? rnd(30, 36) : rnd(150, 210);
        var mx = horizontal ? 0 : rnd(80, 120) * (rng() < 0.5 ? -1 : 1);
        var my = horizontal ? rnd(80, 120) * (rng() < 0.5 ? -1 : 1) : 0;
        var cx = rnd(BAY.x + w / 2 + Math.abs(mx) + 22, BAY.right - w / 2 - Math.abs(mx) - 22);
        var cy = rnd(BAY.y + h / 2 + Math.abs(my) + 22, BAY.bottom - h / 2 - Math.abs(my) - 22);
        rad = hypot(w / 2, h / 2) + hypot(mx, my) + 6;
        ob = { type: "girder", x: Math.round(cx * 10) / 10, y: Math.round(cy * 10) / 10, w: Math.round(w), h: Math.round(h), angle: 0, mx: Math.round(mx), my: Math.round(my), period: Math.round(rnd(4.8, 6.4) * 10) / 10, phase: Math.round(rnd(0, 0.9) * 100) / 100 };
      } else if (kind < 0.68) {
        var cw = Math.round(rnd(58, 86));
        var ch = Math.round(rnd(56, 82));
        rad = hypot(cw / 2, ch / 2) + 6;
        ob = { type: "crate", x: Math.round(rnd(BAY.x + rad + 26, BAY.right - rad - 26)), y: Math.round(rnd(BAY.y + rad + 26, BAY.bottom - rad - 26)), w: cw, h: ch, angle: Math.round(rnd(-0.16, 0.16) * 1000) / 1000 };
      } else if (kind < 0.88) {
        var tr = Math.round(rnd(28, 40));
        rad = tr + 5;
        ob = { type: "tank", x: Math.round(rnd(BAY.x + rad + 26, BAY.right - rad - 26)), y: Math.round(rnd(BAY.y + rad + 26, BAY.bottom - rad - 26)), r: tr };
      } else {
        var horizontal2 = rng() < 0.5;
        var gw = horizontal2 ? Math.round(rnd(150, 230)) : 34;
        var gh = horizontal2 ? 34 : Math.round(rnd(150, 230));
        rad = hypot(gw / 2, gh / 2) + 6;
        ob = { type: "girder", x: Math.round(rnd(BAY.x + rad + 26, BAY.right - rad - 26)), y: Math.round(rnd(BAY.y + rad + 26, BAY.bottom - rad - 26)), w: gw, h: gh, angle: 0 };
        if (hypot(ob.x - BAY.cx, ob.y - BAY.cy) < rad + 80) continue;
      }
      if (!farEnough(ob.x, ob.y, rad)) continue;
      ob._rad = rad;
      accepted.push({ x: ob.x, y: ob.y, rad: rad, ob: ob });
    }
    var obstacles = [];
    for (var j = 0; j < accepted.length; j++) obstacles.push(accepted[j].ob);
    var cargoSets = [[8], [10], [12], [14], [18], [22], [8, 8], [9, 9], [11, 11]];
    var cargo = cargoSets[Math.floor(rng() * cargoSets.length)].slice();
    return {
      id: 0,
      name: "OPEN BAY",
      start: start,
      dock: dock,
      cargo: cargo,
      brake: Math.round(rnd(76, 100)),
      par: [20, 32],
      obstacles: obstacles,
      endless: true,
      seed: seed
    };
  }

  function defaultProgress() {
    return { best: {}, unlocked: 1, endlessUnlocked: false, endlessBest: 0, muted: false };
  }

  function normalizeProgress(raw) {
    var p = defaultProgress();
    if (!raw || typeof raw !== "object") return p;
    if (raw.best && typeof raw.best === "object") {
      for (var k in raw.best) {
        if (!Object.prototype.hasOwnProperty.call(raw.best, k)) continue;
        var id = Number(k);
        var entry = raw.best[k];
        if (!isFinite(id) || id < 1 || id > 25 || !entry || !isFinite(entry.time)) continue;
        p.best[String(id)] = {
          time: Math.max(0, Math.round(Number(entry.time) * 100) / 100),
          stars: clamp(Math.round(Number(entry.stars) || 1), 1, 3)
        };
      }
    }
    p.unlocked = clamp(Math.round(Number(raw.unlocked) || 1), 1, 25);
    for (var id2 = 1; id2 < 25; id2++) {
      if (p.best[String(id2)]) p.unlocked = Math.max(p.unlocked, id2 + 1);
    }
    p.endlessUnlocked = !!raw.endlessUnlocked || !!p.best["25"];
    p.endlessBest = Math.max(0, Math.round(Number(raw.endlessBest) || 0));
    p.muted = !!raw.muted;
    return p;
  }

  function loadProgress() {
    try {
      var raw = root.localStorage ? root.localStorage.getItem(STORE_KEY) : null;
      if (!raw) return defaultProgress();
      return normalizeProgress(JSON.parse(raw));
    } catch (err) {
      return defaultProgress();
    }
  }

  function saveProgress(progress) {
    try {
      if (!root.localStorage) return false;
      root.localStorage.setItem(STORE_KEY, JSON.stringify(progress));
      return true;
    } catch (err) {
      return false;
    }
  }

  root.DriftBay = root.DriftBay || {};
  root.DriftBay = Object.assign(root.DriftBay, {
    W: W, H: H, BAY: BAY, TAU: TAU,
    POD_RADIUS: POD_RADIUS, MAX_HULL: MAX_HULL, DRY_MASS: DRY_MASS, BASE_MASS: BASE_MASS,
    BASE_ACCEL: BASE_ACCEL, MAX_SPEED: MAX_SPEED, BRAKE_DECEL: BRAKE_DECEL,
    BRAKE_DRAIN: BRAKE_DRAIN, BRAKE_REGEN: BRAKE_REGEN, BRAKE_DELAY: BRAKE_DELAY,
    DEFAULT_BRAKE: DEFAULT_BRAKE, DEFAULT_RING_RADIUS: DEFAULT_RING_RADIUS,
    FIXED_DT: FIXED_DT, STORE_KEY: STORE_KEY,
    clamp: clamp, hypot: hypot, pad2: pad2, formatTime: formatTime,
    getCargoMass: getCargoMass, getMassFactor: getMassFactor, getAccel: getAccel,
    getBrakeDecel: getBrakeDecel, getRingRadius: getRingRadius, getLatchRadius: getLatchRadius,
    isInsideDock: isInsideDock, computeStars: computeStars, getObstacles: getObstacles,
    createRun: createRun, stepRun: stepRun, updateParticles: updateParticles,
    burst: burst, nextRandom: nextRandom, shortAngle: shortAngle,
    distPointSegment: distPointSegment, mulberry32: mulberry32,
    createEndlessLevel: createEndlessLevel, defaultProgress: defaultProgress,
    normalizeProgress: normalizeProgress, loadProgress: loadProgress, saveProgress: saveProgress
  });
})(typeof globalThis !== "undefined" ? globalThis : this);
