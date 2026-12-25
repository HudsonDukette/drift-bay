/*
 * Drift Bay - in-flight HUD and play hints.
 */
(function (root) {
  "use strict";

  var DB = root.DriftBay;
  var P = DB.Paint;
  var C = P.C;
  var W = DB.W;
  var pad2 = DB.pad2;
  var formatTime = DB.formatTime;
  var hypot = DB.hypot;

  var UI = {
    pause: { x: 1176, y: 18, w: 36, h: 36 },
    mute: { x: 1218, y: 18, w: 36, h: 36 },
    brake: { x: 1122, y: 624, w: 112, h: 48 }
  };

  function drawHud(c, run, t, progress) {
    var endless = run.mode === "endless";
    var lvl = run.level;
    var speed = hypot(run.pod.vx, run.pod.vy);
    var limit = lvl.dock.limit;

    var g = c.createLinearGradient(0, 0, 0, 102);
    g.addColorStop(0, "rgba(3,9,17,0.985)");
    g.addColorStop(0.72, "rgba(4,13,24,0.94)");
    g.addColorStop(1, "rgba(4,13,24,0.78)");
    c.fillStyle = g;
    c.fillRect(0, 0, W, 102);
    P.sketchLine(c, 16, 101.5, W - 16, 101.5, { color: "rgba(169,218,210,0.36)", width: 1.3, amp: 0.6, seed: 601 });
    P.sketchLine(c, 28, 100.5, 128, 100.5, { color: C.cyan, width: 2.1, amp: 0.5, passes: 1, seed: 602, alpha: 0.7 });

    var sep = [255, 426, 650, 820, 1010];
    for (var s = 0; s < sep.length; s++) {
      P.sketchLine(c, sep[s], 18, sep[s], 84, { color: "rgba(138,165,180,0.15)", width: 1, amp: 0.5, passes: 1, seed: 610 + s });
    }

    // A: level name.
    P.label(c, endless ? "ENDLESS" : "LEVEL " + pad2(run.levelId) + " / 25", 28, 28, { size: 11, color: endless ? C.teal : C.cyan });
    P.plainText(c, endless ? "OPEN BAY" : run.levelName, 28, 56, { size: 23, weight: "bold", color: C.white });
    P.plainText(c, endless ? "RANDOM BAYS // ONE HULL" : "LATCH UNDER LIMIT", 28, 78, { size: 9.5, font: P.FONT_MONO, color: C.dim, weight: "normal" });

    // B: speed.
    P.label(c, "SPEED", 274, 28, { size: 11 });
    var nearDock = run.dockDistance <= run.ringR + 70;
    var speedColor = speed <= limit + 1e-6 ? C.teal : nearDock ? C.danger : C.white;
    var speedText = pad2(Math.round(speed));
    while (speedText.length < 3) speedText = "0" + speedText;
    P.plainText(c, speedText, 272, 65, { size: 40, weight: "bold", font: P.FONT_MONO, color: speedColor });
    P.plainText(c, "px/s", 352, 65, { size: 11, weight: "bold", font: P.FONT_MONO, color: C.muted });
    P.label(c, "LIMIT " + pad2(limit), 274, 85, { size: 10.5, color: speed <= limit + 1e-6 ? C.tealDim : C.cyanMid });

    // C: brake.
    P.label(c, "BRAKE CHARGE", 450, 28, { size: 11 });
    var pct = Math.round((run.brake / run.brakeMax) * 100);
    P.label(c, pct + "%", 618, 28, { size: 11, align: "right", color: pct <= 20 ? C.danger : C.teal });
    P.fillRR(c, 450, 37, 168, 11, 3, "rgba(8,22,36,0.92)", "rgba(138,165,180,0.36)", 1.2);
    var ratio = DB.clamp(run.brake / run.brakeMax, 0, 1);
    var barColor = pct <= 20 ? C.danger : pct <= 45 ? C.cyanMid : C.cyan;
    if (ratio > 0.001) P.fillRR(c, 451.5, 38.5, Math.max(2, 165 * ratio), 8, 2, barColor, null, 0);
    c.save();
    c.strokeStyle = "rgba(4,12,22,0.6)";
    c.lineWidth = 1;
    for (var k = 1; k < 4; k++) {
      c.beginPath();
      c.moveTo(450 + (168 * k) / 4, 38);
      c.lineTo(450 + (168 * k) / 4, 47);
      c.stroke();
    }
    c.restore();
    var state = run.braking ? "BRAKING" : run.brake < run.brakeMax - 0.5 ? (run.brakeIdle < DB.BRAKE_DELAY ? "BRAKE HELD" : "RECOVERING") : "READY";
    P.plainText(c, state, 450, 69, { size: 10, weight: "normal", font: P.FONT_MONO, color: run.braking ? C.cyan : C.cyanDim });

    // D: cargo mass and handling.
    var cargoMass = DB.getCargoMass(lvl);
    P.label(c, "CARGO MASS", 670, 28, { size: 11 });
    P.plainText(c, cargoMass.toFixed(1) + " t", 668, 65, { size: 30, weight: "bold", font: P.FONT_MONO, color: C.white });
    P.label(c, "RACK x" + lvl.cargo.length, 670, 85, { size: 10, color: C.cyanMid, spacing: 1.1 });
    P.label(c, "DRIFT " + DB.getMassFactor(lvl).toFixed(2) + "x", 752, 85, { size: 10, color: C.cyanMid, spacing: 1.1 });

    // E: timer / score.
    var best = progress && progress.best ? progress.best[String(run.levelId)] : null;
    if (endless) {
      P.label(c, "SCORE", 852, 28, { size: 11 });
      P.plainText(c, pad2(run.score), 850, 65, { size: 40, weight: "bold", font: P.FONT_MONO, color: C.white });
      P.label(c, "RUN " + formatTime(run.time, 1), 852, 85, { size: 10.5, color: C.cyanMid });
    } else {
      P.label(c, "TIME", 852, 28, { size: 11 });
      P.plainText(c, formatTime(run.time, 1), 850, 65, { size: 30, weight: "bold", font: P.FONT_MONO, color: C.white });
      P.label(c, "BEST " + (best ? formatTime(best.time, 1) : "--:--.-"), 852, 85, { size: 10.5, color: best ? C.tealDim : C.cyanMid });
    }

    // F: hull and stars / endless best.
    P.label(c, "HULL", 1020, 28, { size: 11 });
    for (var h = 0; h < run.maxHull; h++) {
      P.drawPip(c, 1080 + h * 23, 19, 18, 11, h < run.hull);
    }
    if (endless) {
      P.label(c, "BEST", 1020, 69, { size: 11 });
      P.plainText(c, pad2(progress.endlessBest || 0), 1080, 71, { size: 19, weight: "bold", font: P.FONT_MONO, color: C.teal });
    } else {
      P.label(c, "STARS", 1020, 69, { size: 11 });
      var savedStars = best ? best.stars : 0;
      for (var st = 0; st < 3; st++) {
        P.drawStar(c, 1083 + st * 20, 64, 9.2, st < savedStars, C.teal, st < savedStars ? "rgba(238,245,246,0.7)" : "rgba(138,165,180,0.5)");
      }
    }
  }

  function drawPlayHint(c, run) {
    var show = run.status === "running" && ((run.mode === "level" && run.time < 7) || (run.mode === "endless" && run.time < 5));
    if (!show) return;
    var limit = run.mode === "level" ? 7 : 5;
    var alpha = DB.clamp((limit - run.time) / 1.2, 0, 1);
    c.save();
    c.globalAlpha = alpha;
    P.fillRR(c, 44, 638, 452, 34, 4, "rgba(4,12,22,0.78)", null, 0);
    P.sketchRect(c, 44, 638, 452, 34, { color: "rgba(98,159,160,0.55)", width: 1.2, amp: 0.7, passes: 1, seed: 641 });
    P.plainText(c, "HOLD: THRUST TOWARD POINTER", 58, 659, { size: 10.5, font: P.FONT_MONO, color: C.teal, weight: "bold" });
    P.plainText(c, "SPACE / BRAKE: SLOW", 482, 659, { size: 10.5, font: P.FONT_MONO, color: C.muted, weight: "normal", align: "right" });
    c.restore();
  }

  function drawEndlessBanner(c, run) {
    if (run.mode !== "endless" || run.status !== "docked") return;
    var a = DB.clamp(run.dockFlash, 0, 1);
    c.save();
    c.globalAlpha = a;
    P.fillRR(c, 510, 282, 260, 76, 6, "rgba(4,13,24,0.82)", "rgba(91,219,232,0.55)", 1.4);
    P.spacedText(c, "DOCKED +1", 640, 318, { size: 25, weight: "bold", spacing: 3.2, align: "center", color: C.white });
    P.label(c, "NEXT BAY INBOUND", 640, 341, { size: 10, color: C.teal, align: "center", spacing: 1.8 });
    c.restore();
  }

  function drawHitVignette(c, run) {
    if (!run || run.impactFlash <= 0) return;
    var k = Math.min(1, run.impactFlash / 0.36);
    var g = c.createRadialGradient(640, 360, 240, 640, 360, 800);
    g.addColorStop(0, "rgba(223,107,114,0)");
    g.addColorStop(1, "rgba(223,107,114," + (0.34 * k).toFixed(3) + ")");
    c.fillStyle = g;
    c.fillRect(0, 0, W, DB.H);
  }

  DB.UIRects = UI;
  DB.Hud = {
    drawHud: drawHud,
    drawPlayHint: drawPlayHint,
    drawEndlessBanner: drawEndlessBanner,
    drawHitVignette: drawHitVignette
  };
})(typeof globalThis !== "undefined" ? globalThis : this);
