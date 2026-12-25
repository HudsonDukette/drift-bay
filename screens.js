/*
 * Drift Bay - buttons, menu, level select, overlays and toast messages.
 */
(function (root) {
  "use strict";

  var DB = root.DriftBay;
  var P = DB.Paint;
  var C = P.C;
  var W = DB.W;
  var H = DB.H;
  var BAY = DB.BAY;
  var UI = DB.UIRects;
  var WorldArt = DB.WorldArt;
  var pad2 = DB.pad2;
  var formatTime = DB.formatTime;

  var TILE = { x0: 136, y0: 134, w: 188, h: 92, gx: 17, gy: 12 };

  function pointInRect(px, py, r) {
    return px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h;
  }

  function getLevelTileRect(index) {
    var col = index % 5;
    var row = Math.floor(index / 5);
    return { x: TILE.x0 + col * (TILE.w + TILE.gx), y: TILE.y0 + row * (TILE.h + TILE.gy), w: TILE.w, h: TILE.h };
  }

  function drawIcon(c, icon, cx, cy, color) {
    c.save();
    c.strokeStyle = color;
    c.fillStyle = color;
    c.lineWidth = 2;
    c.lineCap = "round";
    c.lineJoin = "round";
    if (icon === "pause") {
      c.fillRect(cx - 6, cy - 7, 4, 14);
      c.fillRect(cx + 2, cy - 7, 4, 14);
    } else if (icon === "sound" || icon === "muted") {
      c.beginPath();
      c.moveTo(cx - 10, cy - 3);
      c.lineTo(cx - 5, cy - 3);
      c.lineTo(cx + 1, cy - 8);
      c.lineTo(cx + 1, cy + 8);
      c.lineTo(cx - 5, cy + 3);
      c.lineTo(cx - 10, cy + 3);
      c.closePath();
      c.fill();
      if (icon === "sound") {
        c.beginPath();
        c.arc(cx + 1, cy, 6, -0.75, 0.75);
        c.stroke();
        c.beginPath();
        c.arc(cx + 1, cy, 10.5, -0.75, 0.75);
        c.stroke();
      } else {
        c.beginPath();
        c.moveTo(cx + 5, cy - 4); c.lineTo(cx + 12, cy + 4);
        c.moveTo(cx + 12, cy - 4); c.lineTo(cx + 5, cy + 4);
        c.stroke();
      }
    } else if (icon === "brake") {
      c.lineWidth = 2;
      c.beginPath();
      c.arc(cx, cy, 8, 0, Math.PI * 2);
      c.stroke();
      c.beginPath();
      c.moveTo(cx, cy - 8); c.lineTo(cx, cy - 3);
      c.moveTo(cx, cy + 3); c.lineTo(cx, cy + 8);
      c.moveTo(cx - 8, cy); c.lineTo(cx - 3, cy);
      c.moveTo(cx + 3, cy); c.lineTo(cx + 8, cy);
      c.stroke();
    }
    c.restore();
  }

  function drawButton(c, btn, app) {
    var r = btn.rect;
    var hover = !btn.disabled && app.hoverButton === btn.id;
    var pressed = !btn.disabled && (app.pressedButton === btn.id || (btn.id === "brake" && (app.pointer.mode === "brake" || !!app.keys.Space)));
    var x = r.x;
    var y = r.y + (pressed ? 1 : 0);
    var fill, border, textColor;

    if (btn.disabled) {
      fill = "rgba(6,16,28,0.78)";
      border = "rgba(82,112,128,0.38)";
      textColor = "rgba(82,112,128,0.75)";
    } else if (btn.id === "brake" && pressed) {
      fill = "rgba(44,124,140,0.92)";
      border = C.white;
      textColor = C.white;
    } else if (btn.variant === "primary") {
      fill = hover ? "rgba(34,112,127,0.95)" : "rgba(20,78,93,0.88)";
      border = hover ? C.white : C.cyan;
      textColor = C.white;
    } else {
      fill = hover ? "rgba(15,44,63,0.96)" : "rgba(8,25,41,0.93)";
      border = hover ? C.cyan : "rgba(91,219,232,0.48)";
      textColor = hover ? C.white : "#d8e7ea";
    }

    // Shadow.
    P.fillRR(c, x + 2, y + 4, r.w, r.h, 5, "rgba(0,0,0,0.36)", null, 0);
    P.fillRR(c, x, y, r.w, r.h, 5, fill, null, 0);
    P.sketchRect(c, x, y, r.w, r.h, { color: border, width: btn.icon ? 1.5 : 1.8, amp: 0.75, passes: 2, seed: P.seedOf(r.x, r.y, btn.id.length) });
    if (btn.variant === "primary" && !btn.disabled) {
      P.fillRR(c, x + 8, y + 10, 4, r.h - 20, 1.5, hover ? C.white : C.cyan, null, 0);
    }
    // Corner registration ticks.
    c.save();
    c.strokeStyle = btn.disabled ? "rgba(82,112,128,0.4)" : hover ? C.white : "rgba(91,219,232,0.65)";
    c.lineWidth = 1.4;
    c.beginPath();
    c.moveTo(x - 3, y + 2); c.lineTo(x - 3, y - 3); c.lineTo(x + 2, y - 3);
    c.moveTo(x + r.w - 2, y + r.h + 3); c.lineTo(x + r.w + 3, y + r.h + 3); c.lineTo(x + r.w + 3, y + r.h - 2);
    c.stroke();
    c.restore();

    var cx = x + r.w / 2;
    var cy = y + r.h / 2;
    if (btn.icon) {
      drawIcon(c, btn.icon, cx, cy, textColor);
    } else if (btn.id === "brake") {
      drawIcon(c, "brake", x + 23, cy, textColor);
      P.spacedText(c, "BRAKE", x + 35, cy + 5, { size: 14, weight: "bold", spacing: 1.5, color: textColor });
    } else {
      P.spacedText(c, btn.label, cx, cy + 5, { size: btn.fontSize || 15, weight: "bold", spacing: 1.5, align: "center", color: textColor });
    }
  }

  function drawButtons(c, buttons, app) {
    for (var i = 0; i < buttons.length; i++) {
      if (buttons[i].skipDraw) continue;
      drawButton(c, buttons[i], app);
    }
  }

  function drawMenu(c, app, t) {
    P.drawBackdrop(c, t, false);
    var Cc = { x: 930, y: 362 };

    // Technical orbit drawing behind the hero art.
    c.save();
    c.strokeStyle = "rgba(91,219,232,0.11)";
    c.lineWidth = 1.2;
    c.setLineDash([5, 12]);
    var rings = [188, 262, 334, 412];
    for (var i = 0; i < rings.length; i++) {
      c.beginPath();
      c.arc(Cc.x, Cc.y, rings[i], 0, Math.PI * 2);
      c.stroke();
    }
    c.setLineDash([]);
    c.strokeStyle = "rgba(169,218,210,0.075)";
    for (var a = 0; a < 8; a++) {
      var ang = a * Math.PI / 4 + 0.22;
      c.beginPath();
      c.moveTo(Cc.x + Math.cos(ang) * 166, Cc.y + Math.sin(ang) * 166);
      c.lineTo(Cc.x + Math.cos(ang) * 438, Cc.y + Math.sin(ang) * 438);
      c.stroke();
    }
    c.restore();
    P.drawArcArrow(c, Cc.x, Cc.y, 404, 0.2, 1.02, "rgba(91,219,232,0.33)", 1.6, 8);
    P.drawArcArrow(c, Cc.x, Cc.y, 404, 3.35, 4.17, "rgba(91,219,232,0.33)", 1.6, 8);

    // Dock ring and approaching pod.
    WorldArt.drawDockShape(c, 942, 350, 112, t, { mode: "ready", showLabel: false, flash: 0 });
    c.save();
    c.strokeStyle = "rgba(91,219,232,0.32)";
    c.lineWidth = 1.3;
    c.setLineDash([6, 9]);
    c.lineDashOffset = -t * 18;
    c.beginPath();
    c.moveTo(742, 496);
    c.lineTo(866, 421);
    c.stroke();
    c.setLineDash([]);
    c.restore();
    WorldArt.drawPodShape(c, 706, 516, -0.56, { cargo: [12], thrusting: true, braking: false, hits: 0, invuln: 0, flash: 0, scale: 1.32, t: t });
    WorldArt.drawObstacle(c, { type: "crate", cx: 1098, cy: 548, w: 66, h: 58, angle: 0.14, index: 91 }, t);
    WorldArt.drawObstacle(c, { type: "tank", cx: 1112, cy: 196, r: 27, index: 92 }, t);
    P.spacedText(c, "TARGET RING", 942, 502, { size: 11, weight: "bold", spacing: 2.2, align: "center", color: "rgba(169,218,210,0.72)" });
    P.label(c, "APPROACH VECTOR 037", 716, 556, { size: 9.5, color: "rgba(98,159,160,0.72)", spacing: 1.5 });

    // Header strip.
    P.label(c, "DAILY RUN // 2026-12-25", 80, 58, { size: 12, color: C.cyan, spacing: 2.2 });
    P.label(c, "ORBITAL CARGO GRID", 1200, 58, { size: 10, color: C.dim, spacing: 2, align: "right" });
    P.sketchLine(c, 80, 72, 392, 72, { color: "rgba(91,219,232,0.38)", width: 1.2, amp: 0.6, passes: 1, seed: 701 });
    P.sketchLine(c, 1082, 72, 1200, 72, { color: "rgba(91,219,232,0.28)", width: 1.2, amp: 0.6, passes: 1, seed: 702 });

    // Title lettering.
    c.save();
    c.textBaseline = "alphabetic";
    c.font = "900 110px " + P.FONT_DISPLAY;
    c.fillStyle = "rgba(91,219,232,0.28)";
    c.fillText("DRIFT", 86, 219);
    c.fillStyle = C.white;
    c.fillText("DRIFT", 80, 213);
    c.fillStyle = "rgba(91,219,232,0.25)";
    c.fillText("BAY", 86, 317);
    c.fillStyle = C.teal;
    c.fillText("BAY", 80, 311);
    c.restore();
    P.sketchLine(c, 80, 331, 462, 331, { color: C.cyan, width: 3, amp: 1.6, seed: 711 });
    P.sketchLine(c, 78, 339, 350, 339, { color: "rgba(91,219,232,0.45)", width: 1.5, amp: 1.2, seed: 712 });
    P.label(c, "ZERO-GRAVITY CARGO DOCKING", 82, 372, { size: 14, color: C.teal, spacing: 3.1 });
    P.plainText(c, "Line up with the dock ring.", 82, 408, { size: 14, weight: "normal", color: C.muted });
    P.plainText(c, "Keep the hull intact. Arrive under the speed limit.", 82, 430, { size: 14, weight: "normal", color: C.muted });

    // Footer controls.
    P.plainText(c, "MOUSE / TOUCH: HOLD TO THRUST TOWARD POINTER", 80, 692, { size: 10, font: P.FONT_MONO, color: C.dim, weight: "normal" });
    P.plainText(c, "ARROWS / WASD: THRUST   SPACE / BRAKE: SLOW", 80, 708, { size: 10, font: P.FONT_MONO, color: C.dim, weight: "normal" });
    P.label(c, app.progress.endlessUnlocked ? "ENDLESS UNLOCKED" : "ENDLESS UNLOCKS AFTER BAY 25", 1200, 708, { size: 10, color: app.progress.endlessUnlocked ? C.tealDim : C.dim, spacing: 1.4, align: "right" });
  }

  function drawPadlock(c, x, y, color) {
    c.save();
    c.strokeStyle = color;
    c.fillStyle = color;
    c.lineWidth = 1.8;
    c.beginPath();
    c.arc(x, y - 2, 4.6, Math.PI, 0);
    c.stroke();
    P.fillRR(c, x - 6, y - 2, 12, 10, 1.5, color, null, 0);
    c.fillStyle = "rgba(5,15,26,0.9)";
    c.beginPath();
    c.arc(x, y + 2.5, 1.4, 0, Math.PI * 2);
    c.fill();
    c.restore();
  }

  function drawLevels(c, app, t) {
    var prog = app.progress;
    P.drawBackdrop(c, t, false);
    c.fillStyle = "rgba(4,11,20,0.5)";
    c.fillRect(0, 0, W, H);

    c.save();
    c.strokeStyle = "rgba(91,219,232,0.10)";
    c.lineWidth = 1.2;
    c.setLineDash([5, 12]);
    for (var rr = 1; rr <= 4; rr++) {
      c.beginPath();
      c.arc(1130, 150, rr * 96, 0, Math.PI * 2);
      c.stroke();
    }
    c.setLineDash([]);
    c.restore();

    P.label(c, "DRIFT BAY // PROGRESS", 60, 36, { size: 11, color: C.cyan, spacing: 2.2 });
    P.plainText(c, "LEVEL SELECT", 58, 82, { size: 36, weight: "bold", color: C.white });
    P.sketchLine(c, 60, 94, 332, 94, { color: C.cyan, width: 2.5, amp: 1.4, seed: 721 });

    var cleared = 0;
    var starTotal = 0;
    for (var id = 1; id <= 25; id++) {
      var b = prog.best[String(id)];
      if (b) { cleared++; starTotal += b.stars; }
    }
    P.label(c, "CLEARED " + pad2(cleared) + " / 25", 372, 72, { size: 11, color: C.teal, spacing: 1.6 });
    P.label(c, "STARS " + pad2(starTotal) + " / 75", 372, 90, { size: 11, color: C.cyanMid, spacing: 1.6 });

    for (var idx = 0; idx < 25; idx++) {
      var lid = idx + 1;
      var best = prog.best[String(lid)];
      var unlocked = lid <= prog.unlocked;
      var rect = getLevelTileRect(idx);
      var btn = app.hoverButton === "level-" + idx && unlocked;
      var pressed = app.pressedButton === "level-" + idx && unlocked;
      var x = rect.x;
      var y = rect.y + (pressed ? 1 : 0);

      P.fillRR(c, x + 2, y + 4, rect.w, rect.h, 5, "rgba(0,0,0,0.32)", null, 0);
      var fill = !unlocked ? "rgba(5,15,26,0.78)" : best ? "rgba(12,44,58,0.9)" : btn ? "rgba(13,43,61,0.96)" : "rgba(8,26,42,0.93)";
      P.fillRR(c, x, y, rect.w, rect.h, 5, fill, null, 0);
      var border = !unlocked ? "rgba(82,112,128,0.3)" : btn ? C.white : best ? C.cyanMid : "rgba(91,219,232,0.45)";
      P.sketchRect(c, x, y, rect.w, rect.h, { color: border, width: btn ? 2.2 : 1.7, amp: 0.75, passes: 2, seed: 730 + idx });
      if (best) P.fillRR(c, x + 7, y + 9, 3, rect.h - 18, 1.2, C.cyan, null, 0);

      P.label(c, "LV " + pad2(lid), x + 17, y + 24, { size: 10, color: unlocked ? C.cyan : "rgba(82,112,128,0.8)", spacing: 1.5 });
      P.plainText(c, DB.LEVELS[idx].name, x + 16, y + 52, { size: 15.5, weight: "bold", color: unlocked ? C.white : "rgba(82,112,128,0.75)" });

      if (unlocked) {
        P.plainText(c, best ? "BEST " + formatTime(best.time, 1) : "NO CLEAR", x + 16, y + 75, { size: 10.5, font: P.FONT_MONO, color: best ? C.tealDim : C.dim, weight: "normal" });
        for (var st = 0; st < 3; st++) {
          P.drawStar(c, x + rect.w - 52 + st * 16.5, y + 23, 7.2, best && st < best.stars, C.teal, best ? null : "rgba(138,165,180,0.42)");
        }
      } else {
        P.plainText(c, "LOCKED", x + 16, y + 75, { size: 10.5, font: P.FONT_MONO, color: "rgba(82,112,128,0.8)", weight: "normal" });
        drawPadlock(c, x + rect.w - 26, y + 25, "rgba(82,112,128,0.7)");
      }
    }

    P.plainText(c, "CLEAR A BAY TO UNLOCK THE NEXT. STARS AND BEST TIMES ARE SAVED LOCALLY.", 136, 678, { size: 10, font: P.FONT_MONO, color: C.dim, weight: "normal" });
    P.label(c, "ESC: BACK", 1144, 680, { size: 10, color: C.dim, align: "right", spacing: 1.4 });
  }

  function roughPanel(c, x, y, w, h, border) {
    P.fillRR(c, x + 6, y + 9, w, h, 8, "rgba(0,0,0,0.42)", null, 0);
    var g = c.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, "rgba(9,28,45,0.985)");
    g.addColorStop(1, "rgba(5,18,31,0.985)");
    P.fillRR(c, x, y, w, h, 8, g, null, 0);
    P.fillRR(c, x + 8, y + 8, w - 16, h - 16, 4, null, "rgba(91,219,232,0.16)", 1.1);
    P.sketchRect(c, x, y, w, h, { color: border || C.cyanMid, width: 2.2, amp: 1.1, seed: 800 + x + y });
    var corners = [[x + 16, y + 16, 1, 1], [x + w - 16, y + 16, -1, 1], [x + 16, y + h - 16, 1, -1], [x + w - 16, y + h - 16, -1, -1]];
    c.save();
    c.strokeStyle = C.cyan;
    c.lineWidth = 2.2;
    for (var i = 0; i < corners.length; i++) {
      var q = corners[i];
      c.beginPath();
      c.moveTo(q[0] + q[2] * 14, q[1]);
      c.lineTo(q[0], q[1]);
      c.lineTo(q[0], q[1] + q[3] * 14);
      c.stroke();
    }
    c.restore();
  }

  function drawOverlayPanel(c, app) {
    var run = app.run;
    var phase = app.phase;
    if (!run) return;
    c.fillStyle = "rgba(2,7,14,0.74)";
    c.fillRect(0, 0, W, H);

    if (phase === "paused") {
      var px = 400, py = 176, pw = 480, ph = 394;
      roughPanel(c, px, py, pw, ph);
      P.plainText(c, "// HOLD", px + 24, py + 30, { size: 9.5, font: P.FONT_MONO, color: C.dim, weight: "normal" });
      P.label(c, "PAUSED", 640, 222, { size: 13, color: C.cyan, spacing: 3.2, align: "center" });
      P.plainText(c, run.mode === "endless" ? "OPEN BAY // SCORE " + pad2(run.score) : run.levelName, 640, 262, { size: 29, weight: "bold", align: "center", color: C.white });
      P.sketchLine(c, 448, 284, 832, 284, { color: "rgba(169,218,210,0.32)", width: 1.4, amp: 0.8, seed: 821 });
      var pbest = run.mode === "level" ? app.progress.best[String(run.levelId)] : null;
      P.plainText(c, run.mode === "endless" ? "RUN TIME " + formatTime(run.time, 1) + " // BEST " + pad2(app.progress.endlessBest) : "TIME " + formatTime(run.time, 1) + " // BEST " + (pbest ? formatTime(pbest.time, 1) : "--:--.-"), 640, 312, { size: 11, font: P.FONT_MONO, align: "center", color: C.muted, weight: "normal" });
      P.plainText(c, "ESC: RESUME   R: RESTART   M: SOUND", 640, 548, { size: 10, font: P.FONT_MONO, align: "center", color: C.dim, weight: "normal" });
      return;
    }

    if (phase === "win") {
      var wx = 342, wy = 138, ww = 596, wh = 486;
      roughPanel(c, wx, wy, ww, wh);
      P.plainText(c, "// BAY CONTROL", wx + 24, wy + 30, { size: 9.5, font: P.FONT_MONO, color: C.dim, weight: "normal" });
      P.label(c, "DOCK COMPLETE", 640, 180, { size: 13, color: C.teal, spacing: 3.2, align: "center" });
      P.plainText(c, run.levelName, 640, 221, { size: 32, weight: "bold", align: "center", color: C.white });
      P.sketchLine(c, 396, 241, 884, 241, { color: "rgba(169,218,210,0.34)", width: 1.4, amp: 0.9, seed: 841 });

      for (var s = 0; s < 3; s++) {
        P.drawStar(c, 596 + s * 44, 282, 23, s < run.stars, C.teal, s < run.stars ? "rgba(238,245,246,0.82)" : "rgba(138,165,180,0.45)");
      }
      P.plainText(c, formatTime(run.time, 2), 640, 350, { size: 44, weight: "bold", font: P.FONT_MONO, align: "center", color: C.white });
      var stored = app.progress.best[String(run.levelId)];
      P.label(c, run.newBest ? "NEW BEST // SAVED" : "BEST " + formatTime(stored ? stored.time : run.time, 2), 640, 376, { size: 11, color: run.newBest ? C.cyan : C.muted, align: "center", spacing: 1.7 });
      P.plainText(c, "LIMIT " + pad2(run.level.dock.limit) + " // HITS " + run.hits + " // PAR " + formatTime(run.level.par[0], 1) + " / " + formatTime(run.level.par[1], 1), 640, 402, { size: 11, font: P.FONT_MONO, align: "center", color: C.muted, weight: "normal" });
      P.plainText(c, "ENTER: NEXT   R: RETRY", 640, 596, { size: 10, font: P.FONT_MONO, align: "center", color: C.dim, weight: "normal" });
      return;
    }

    if (phase === "crash") {
      var cx = 370, cy = 180, cw = 540, ch = 372;
      roughPanel(c, cx, cy, cw, ch, C.dangerDim);
      P.plainText(c, "// BAY CONTROL", cx + 24, cy + 30, { size: 9.5, font: P.FONT_MONO, color: C.dim, weight: "normal" });
      P.label(c, "HULL BREACH", 640, 225, { size: 13, color: C.danger, spacing: 3.2, align: "center" });
      P.plainText(c, run.levelName, 640, 265, { size: 30, weight: "bold", align: "center", color: C.white });
      P.sketchLine(c, 420, 285, 860, 285, { color: "rgba(223,107,114,0.4)", width: 1.4, amp: 0.9, seed: 861 });
      P.plainText(c, "POD LOST // HULL 0 / 3", 640, 322, { size: 13, font: P.FONT_MONO, align: "center", color: C.muted, weight: "bold" });
      P.plainText(c, "TIME " + formatTime(run.time, 2) + " // HITS " + run.hits, 640, 346, { size: 11, font: P.FONT_MONO, align: "center", color: C.dim, weight: "normal" });
      P.plainText(c, "ENTER: RETRY", 640, 534, { size: 10, font: P.FONT_MONO, align: "center", color: C.dim, weight: "normal" });
      return;
    }

    if (phase === "gameover") {
      var gx = 360, gy = 170, gw = 560, gh = 398;
      roughPanel(c, gx, gy, gw, gh, C.dangerDim);
      P.plainText(c, "// ENDLESS", gx + 24, gy + 30, { size: 9.5, font: P.FONT_MONO, color: C.dim, weight: "normal" });
      P.label(c, "RUN ENDED", 640, 217, { size: 13, color: C.danger, spacing: 3.2, align: "center" });
      P.plainText(c, "OPEN BAY", 640, 257, { size: 30, weight: "bold", align: "center", color: C.white });
      P.sketchLine(c, 418, 277, 862, 277, { color: "rgba(223,107,114,0.4)", width: 1.4, amp: 0.9, seed: 871 });
      P.plainText(c, "DOCKS " + pad2(run.score), 640, 334, { size: 44, weight: "bold", font: P.FONT_MONO, align: "center", color: C.white });
      P.label(c, "BEST " + pad2(app.progress.endlessBest), 640, 362, { size: 12, color: C.teal, spacing: 2, align: "center" });
      P.plainText(c, "RUN TIME " + formatTime(run.time, 1) + " // HITS " + run.hits, 640, 390, { size: 11, font: P.FONT_MONO, align: "center", color: C.muted, weight: "normal" });
      P.plainText(c, "ENTER: RUN AGAIN", 640, 536, { size: 10, font: P.FONT_MONO, align: "center", color: C.dim, weight: "normal" });
    }
  }

  function drawToast(c, app) {
    if (!app.toast) return;
    var left = app.toast.until - app.visualTime;
    if (left <= 0) return;
    var a = DB.clamp(left / 0.35, 0, 1);
    c.save();
    c.globalAlpha = a;
    c.font = "bold 11px " + P.FONT_MONO;
    var tw = c.measureText(app.toast.text).width;
    var bw = tw + 38;
    var x = 640 - bw / 2;
    P.fillRR(c, x, 690, bw, 24, 4, "rgba(4,12,22,0.9)", null, 0);
    P.sketchRect(c, x, 690, bw, 24, { color: "rgba(91,219,232,0.55)", width: 1.2, amp: 0.6, passes: 1, seed: 891 });
    P.plainText(c, app.toast.text, 640, 707, { size: 11, font: P.FONT_MONO, color: C.teal, align: "center" });
    c.restore();
  }

  DB.Screens = {
    pointInRect: pointInRect,
    getLevelTileRect: getLevelTileRect,
    drawButton: drawButton,
    drawButtons: drawButtons,
    drawMenu: drawMenu,
    drawLevels: drawLevels,
    drawOverlayPanel: drawOverlayPanel,
    drawToast: drawToast
  };
})(typeof globalThis !== "undefined" ? globalThis : this);
