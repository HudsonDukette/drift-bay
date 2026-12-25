/*
 * Drift Bay - world drawing: guides, dock ring, obstacles, particles, pod.
 */
(function (root) {
  "use strict";

  var DB = root.DriftBay;
  var P = DB.Paint;
  var C = P.C;
  var TAU = DB.TAU;
  var BAY = DB.BAY;
  var hypot = DB.hypot;

  function drawGuides(c, run, level, t) {
    c.save();
    if (level.rotationSpeed) {
      c.strokeStyle = "rgba(91,219,232,0.10)";
      c.lineWidth = 1;
      c.setLineDash([4, 10]);
      var radii = [100, 160, 220, 280];
      for (var i = 0; i < radii.length; i++) {
        c.beginPath();
        c.arc(BAY.cx, BAY.cy, radii[i], 0, TAU);
        c.stroke();
      }
      c.setLineDash([]);
      for (var a = 0; a < 3; a++) {
        var start = a * TAU / 3 + 0.35;
        P.drawArcArrow(c, BAY.cx, BAY.cy, 268, start, start + 0.72, "rgba(91,219,232,0.34)", 1.6, 7);
      }
      P.label(c, "ROTATING BAY // " + level.rotationSpeed.toFixed(2) + " RAD/S", BAY.x + 24, BAY.bottom - 22, { size: 10, color: "rgba(91,219,232,0.62)", spacing: 1.5 });
    }

    for (var k = 0; k < run.obstacles.length; k++) {
      var ob = run.obstacles[k];
      if (!ob.moving) continue;
      var p = ob.path;
      c.strokeStyle = "rgba(91,219,232,0.24)";
      c.lineWidth = 1.2;
      c.setLineDash([5, 8]);
      c.beginPath();
      c.moveTo(p.x1, p.y1);
      c.lineTo(p.x2, p.y2);
      c.stroke();
      c.setLineDash([]);
      var dx = p.x2 - p.x1;
      var dy = p.y2 - p.y1;
      var len = hypot(dx, dy) || 1;
      var nx = -dy / len;
      var ny = dx / len;
      c.strokeStyle = "rgba(91,219,232,0.4)";
      c.beginPath();
      c.moveTo(p.x1 - nx * 6, p.y1 - ny * 6);
      c.lineTo(p.x1 + nx * 6, p.y1 + ny * 6);
      c.moveTo(p.x2 - nx * 6, p.y2 - ny * 6);
      c.lineTo(p.x2 + nx * 6, p.y2 + ny * 6);
      c.stroke();
      c.fillStyle = "rgba(91,219,232,0.45)";
      c.beginPath();
      c.moveTo(p.x2 + (dx / len) * 7, p.y2 + (dy / len) * 7);
      c.lineTo(p.x2 - nx * 4, p.y2 - ny * 4);
      c.lineTo(p.x2 + nx * 4, p.y2 + ny * 4);
      c.closePath();
      c.fill();
    }
    c.restore();
  }

  function drawDockShape(c, x, y, ringR, t, state) {
    state = state || {};
    var mode = state.mode || "idle";
    var primary = mode === "docked" ? C.white : mode === "ready" ? C.teal : C.cyan;
    var flash = state.flash || 0;

    c.save();
    if (mode === "ready" || mode === "docked") {
      var glow = c.createRadialGradient(x, y, ringR * 0.25, x, y, ringR * 2.1);
      glow.addColorStop(0, mode === "docked" ? "rgba(238,245,246,0.20)" : "rgba(91,219,232,0.16)");
      glow.addColorStop(1, "rgba(91,219,232,0)");
      c.fillStyle = glow;
      c.fillRect(x - ringR * 2.2, y - ringR * 2.2, ringR * 4.4, ringR * 4.4);
    }

    // Clamps on the outside of the ring.
    for (var k = 0; k < 4; k++) {
      var ang = k * Math.PI / 2 + t * 0.18;
      var inset = mode === "docked" ? -ringR * 0.08 : 0;
      var px = x + Math.cos(ang) * (ringR + 8 + inset);
      var py = y + Math.sin(ang) * (ringR + 8 + inset);
      c.save();
      c.translate(px, py);
      c.rotate(ang);
      P.fillRR(c, -11, -5.5, 22, 11, 2.5, C.grey, C.ink, 1.6);
      P.fillRR(c, -8, -3.5, 5, 7, 1.2, mode === "docked" ? C.white : C.cyan, null, 0);
      c.restore();
    }

    // Rotating dashed index ring.
    c.save();
    c.strokeStyle = "rgba(91,219,232,0.4)";
    c.lineWidth = 1.5;
    c.setLineDash([9, 13]);
    c.lineDashOffset = -t * 26;
    c.beginPath();
    c.arc(x, y, ringR + 19, 0, TAU);
    c.stroke();
    c.setLineDash([]);
    c.restore();

    P.sketchCircle(c, x, y, ringR, { color: primary, width: 2.7, amp: 1.15, seed: 301 });
    P.sketchCircle(c, x, y, ringR * 0.84, { color: primary, width: 1.3, amp: 0.9, passes: 1, seed: 302, alpha: 0.72 });
    P.sketchCircle(c, x, y, ringR * 0.2, { color: primary, width: 1.5, amp: 0.6, passes: 1, seed: 303, alpha: 0.8 });

    // Crosshair.
    c.save();
    c.strokeStyle = primary;
    c.globalAlpha = 0.7;
    c.lineWidth = 1.4;
    c.beginPath();
    c.moveTo(x - ringR * 0.12, y); c.lineTo(x + ringR * 0.12, y);
    c.moveTo(x, y - ringR * 0.12); c.lineTo(x, y + ringR * 0.12);
    c.stroke();
    c.globalAlpha = 0.45;
    for (var q = 0; q < 4; q++) {
      var qa = q * Math.PI / 2;
      c.beginPath();
      c.moveTo(x + Math.cos(qa) * (ringR - 9), y + Math.sin(qa) * (ringR - 9));
      c.lineTo(x + Math.cos(qa) * (ringR - 1), y + Math.sin(qa) * (ringR - 1));
      c.stroke();
    }
    c.restore();

    // Radial index marks.
    c.save();
    c.strokeStyle = "rgba(91,219,232,0.46)";
    c.lineWidth = 1.3;
    for (var m = 0; m < 24; m++) {
      var ma = (m / 24) * TAU - t * 0.06;
      var r0 = ringR + 3;
      var r1 = ringR + (m % 6 === 0 ? 11 : 7);
      c.beginPath();
      c.moveTo(x + Math.cos(ma) * r0, y + Math.sin(ma) * r0);
      c.lineTo(x + Math.cos(ma) * r1, y + Math.sin(ma) * r1);
      c.stroke();
    }
    c.restore();

    if (flash > 0) {
      c.save();
      c.strokeStyle = "rgba(238,245,246," + (flash * 0.7).toFixed(3) + ")";
      c.lineWidth = 2.5;
      c.beginPath();
      c.arc(x, y, ringR + (1 - flash) * 46, 0, TAU);
      c.stroke();
      c.restore();
    }

    if (state.showLabel !== false) {
      var title = mode === "fast" ? "TOO FAST" : mode === "ready" ? "LATCH READY" : mode === "docked" ? "LATCHED" : "DOCK // LIMIT " + DB.pad2(state.limit || 60);
      var titleColor = mode === "fast" ? C.danger : mode === "ready" || mode === "docked" ? C.white : "rgba(169,218,210,0.86)";
      var titleY = y - ringR - 22;
      if (titleY < BAY.y + 34) titleY = y + ringR + 32;
      P.spacedText(c, title, x, titleY, { size: 12, weight: "bold", spacing: 1.8, align: "center", color: titleColor });
    }
    c.restore();
  }

  function drawObstacle(c, ob, t) {
    if (ob.type === "tank") {
      var r = ob.r;
      c.save();
      c.fillStyle = "rgba(0,0,0,0.34)";
      c.beginPath();
      c.ellipse(ob.cx + 5, ob.cy + 7, r * 0.95, r * 0.86, 0, 0, TAU);
      c.fill();
      var grad = c.createRadialGradient(ob.cx - r * 0.35, ob.cy - r * 0.4, r * 0.1, ob.cx, ob.cy, r * 1.05);
      grad.addColorStop(0, C.greyLight);
      grad.addColorStop(0.5, C.grey);
      grad.addColorStop(1, C.greyDark);
      c.fillStyle = grad;
      c.beginPath();
      c.arc(ob.cx, ob.cy, r, 0, TAU);
      c.fill();
      P.sketchCircle(c, ob.cx, ob.cy, r, { color: C.ink, width: 2.5, amp: 1.1, seed: 400 + ob.index * 7 });
      P.sketchCircle(c, ob.cx, ob.cy, r * 0.7, { color: "rgba(19,32,44,0.45)", width: 1.5, amp: 0.7, passes: 1, seed: 401 + ob.index * 7 });
      c.fillStyle = "rgba(91,219,232,0.14)";
      c.beginPath();
      c.arc(ob.cx, ob.cy, r * 0.38, 0, TAU);
      c.fill();
      P.sketchCircle(c, ob.cx, ob.cy, r * 0.38, { color: "rgba(91,219,232,0.5)", width: 1.3, amp: 0.6, passes: 1, seed: 402 + ob.index * 7 });
      c.strokeStyle = "rgba(169,218,210,0.5)";
      c.lineWidth = 1.5;
      c.beginPath();
      c.moveTo(ob.cx - r * 0.14, ob.cy); c.lineTo(ob.cx + r * 0.14, ob.cy);
      c.moveTo(ob.cx, ob.cy - r * 0.14); c.lineTo(ob.cx, ob.cy + r * 0.14);
      c.stroke();
      for (var b = 0; b < 4; b++) {
        var ba = b * Math.PI / 2 + Math.PI / 4;
        c.fillStyle = "rgba(19,32,44,0.7)";
        c.beginPath();
        c.arc(ob.cx + Math.cos(ba) * r * 0.85, ob.cy + Math.sin(ba) * r * 0.85, Math.max(1.8, r * 0.065), 0, TAU);
        c.fill();
      }
      c.strokeStyle = "rgba(238,245,246,0.3)";
      c.lineWidth = 1.4;
      c.beginPath();
      c.arc(ob.cx, ob.cy, r * 0.82, Math.PI * 1.05, Math.PI * 1.45);
      c.stroke();
      c.restore();
      return;
    }

    var w = ob.w;
    var h = ob.h;
    var x = -w / 2;
    var y = -h / 2;
    var seed = 420 + ob.index * 29;
    c.save();
    c.translate(ob.cx, ob.cy);
    c.rotate(ob.angle);

    // Shadow.
    P.fillRR(c, x + 5, y + 7, w, h, 4, "rgba(0,0,0,0.34)", null, 0);

    if (ob.type === "crate") {
      var cg = c.createLinearGradient(0, y, 0, y + h);
      cg.addColorStop(0, "#c2b7a8");
      cg.addColorStop(0.45, C.grey);
      cg.addColorStop(1, "#8d857b");
      P.fillRR(c, x, y, w, h, 4, cg, null, 0);
      P.sketchRect(c, x, y, w, h, { color: C.ink, width: 2.3, amp: 0.95, seed: seed });
      P.sketchRect(c, x + 7, y + 7, w - 14, h - 14, { color: "rgba(19,32,44,0.42)", width: 1.2, amp: 0.6, passes: 1, seed: seed + 5 });
      c.strokeStyle = "rgba(19,32,44,0.26)";
      c.lineWidth = 1.2;
      c.beginPath();
      c.moveTo(x + 10, y + 10); c.lineTo(x + w - 10, y + h - 10);
      c.moveTo(x + w - 10, y + 10); c.lineTo(x + 10, y + h - 10);
      c.stroke();
      // Straps.
      c.fillStyle = "rgba(91,219,232,0.5)";
      c.fillRect(-4, y + 2, 8, h - 4);
      c.fillRect(x + 2, -4, w - 4, 8);
      c.strokeStyle = "rgba(18,54,66,0.62)";
      c.lineWidth = 1.1;
      c.strokeRect(-4, y + 2, 8, h - 4);
      c.strokeRect(x + 2, -4, w - 4, 8);
      // Corner bolts and tag.
      var bolts = [[x + 5, y + 5], [x + w - 5, y + 5], [x + 5, y + h - 5], [x + w - 5, y + h - 5]];
      c.fillStyle = "rgba(19,32,44,0.78)";
      for (var k = 0; k < bolts.length; k++) {
        c.beginPath();
        c.arc(bolts[k][0], bolts[k][1], 2.1, 0, TAU);
        c.fill();
      }
      c.fillStyle = "rgba(238,245,246,0.6)";
      c.fillRect(-10, y + 9, 20, 3);
      c.fillStyle = "rgba(91,219,232,0.8)";
      c.fillRect(x + w - 18, y + h - 14, 9, 4);
    } else {
      // Girder.
      var gg;
      if (w >= h) {
        gg = c.createLinearGradient(0, y, 0, y + h);
      } else {
        gg = c.createLinearGradient(x, 0, x + w, 0);
      }
      gg.addColorStop(0, C.greyLight);
      gg.addColorStop(0.3, C.grey);
      gg.addColorStop(1, C.greyDark);
      P.fillRR(c, x, y, w, h, 3.5, gg, null, 0);
      P.sketchRect(c, x, y, w, h, { color: C.ink, width: 2.4, amp: 0.9, seed: seed });
      if (w >= h) {
        P.sketchLine(c, x + 5, y + 4, x + w - 5, y + 4, { color: "rgba(238,245,246,0.34)", width: 1.1, amp: 0.45, passes: 1, seed: seed + 6 });
        c.strokeStyle = "rgba(19,32,44,0.44)";
        c.lineWidth = 1.25;
        var step = 46;
        for (var px = x + 9; px < x + w - 16; px += step) {
          var pe = Math.min(x + w - 8, px + step);
          c.beginPath();
          c.moveTo(px, y + 6); c.lineTo(pe, y + h - 6);
          c.moveTo(px, y + h - 6); c.lineTo(pe, y + 6);
          c.stroke();
        }
        c.fillStyle = "rgba(91,219,232,0.72)";
        for (var bi = 1; bi * step + x + 8 < x + w - 8; bi++) {
          var bx = x + 8 + bi * step;
          c.beginPath();
          c.arc(bx, 0, 2.2, 0, TAU);
          c.fill();
        }
        c.fillStyle = "rgba(91,219,232,0.72)";
        c.fillRect(x + 5, -1.5, 7, 3);
        c.fillRect(x + w - 12, -1.5, 7, 3);
      } else {
        P.sketchLine(c, x + 4, y + 5, x + 4, y + h - 5, { color: "rgba(238,245,246,0.3)", width: 1.1, amp: 0.45, passes: 1, seed: seed + 6 });
        c.strokeStyle = "rgba(19,32,44,0.44)";
        c.lineWidth = 1.25;
        var stepV = 46;
        for (var py = y + 9; py < y + h - 16; py += stepV) {
          var pye = Math.min(y + h - 8, py + stepV);
          c.beginPath();
          c.moveTo(x + 6, py); c.lineTo(x + w - 6, pye);
          c.moveTo(x + w - 6, py); c.lineTo(x + 6, pye);
          c.stroke();
        }
        c.fillStyle = "rgba(91,219,232,0.72)";
        for (var bj = 1; bj * stepV + y + 8 < y + h - 8; bj++) {
          var by = y + 8 + bj * stepV;
          c.beginPath();
          c.arc(0, by, 2.2, 0, TAU);
          c.fill();
        }
        c.fillStyle = "rgba(91,219,232,0.72)";
        c.fillRect(-1.5, y + 5, 3, 7);
        c.fillRect(-1.5, y + h - 12, 3, 7);
      }
      c.fillStyle = "rgba(19,32,44,0.72)";
      var corners = [[x + 4, y + 4], [x + w - 4, y + 4], [x + 4, y + h - 4], [x + w - 4, y + h - 4]];
      for (var ci = 0; ci < corners.length; ci++) {
        c.beginPath();
        c.arc(corners[ci][0], corners[ci][1], 1.8, 0, TAU);
        c.fill();
      }
    }
    c.restore();
  }

  function drawParticles(c, run) {
    var arr = run.particles;
    if (!arr.length) return;
    c.save();
    c.globalCompositeOperation = "lighter";
    for (var i = 0; i < arr.length; i++) {
      var p = arr[i];
      var k = Math.max(0, p.life / p.maxLife);
      c.globalAlpha = Math.min(0.85, k * 0.9);
      c.fillStyle = p.color;
      c.beginPath();
      c.arc(p.x, p.y, Math.max(0.4, p.size * (0.45 + 0.55 * k)), 0, TAU);
      c.fill();
    }
    c.restore();
  }

  function drawCargoBox(c, cx, cy, size) {
    var x = cx - size / 2;
    var y = cy - size / 2;
    var g = c.createLinearGradient(0, y, 0, y + size);
    g.addColorStop(0, "#c4b9aa");
    g.addColorStop(1, "#8b8379");
    P.fillRR(c, x, y, size, size, 2.5, g, C.ink, 2);
    c.fillStyle = "rgba(91,219,232,0.62)";
    c.fillRect(cx - 2, y + 1.5, 4, size - 3);
    c.fillRect(x + 1.5, cy - 2, size - 3, 4);
    c.strokeStyle = "rgba(19,32,44,0.55)";
    c.lineWidth = 1;
    c.strokeRect(x + 4, y + 4, size - 8, size - 8);
  }

  function drawPodShape(c, x, y, angle, opts) {
    opts = opts || {};
    var cargo = opts.cargo || [];
    var t = opts.t || 0;
    var hits = opts.hits || 0;
    var scale = opts.scale || 1;

    c.save();
    c.translate(x, y);
    c.rotate(angle);
    if (scale !== 1) c.scale(scale, scale);

    // Rigid cargo rack, no tether. Two slots sit above and below the exhaust line.
    var railY = 12.5;
    if (cargo.length) {
      c.strokeStyle = "rgba(169,218,210,0.6)";
      c.lineWidth = 1.7;
      c.lineCap = "round";
      c.beginPath();
      c.moveTo(-11, -6); c.lineTo(-19, -railY);
      c.moveTo(-11, 6); c.lineTo(-19, railY);
      c.moveTo(-35.5, -railY); c.lineTo(-16, -railY);
      c.moveTo(-35.5, railY); c.lineTo(-16, railY);
      c.moveTo(-35.5, -railY - 6); c.lineTo(-35.5, railY + 6);
      c.stroke();
      c.strokeStyle = "rgba(19,32,44,0.65)";
      c.lineWidth = 2.6;
      c.beginPath();
      c.moveTo(-35.5, -railY); c.lineTo(-16, -railY);
      c.moveTo(-35.5, railY); c.lineTo(-16, railY);
      c.stroke();
    }
    if (cargo.length === 1) {
      drawCargoBox(c, -27, -railY, 15.5);
    } else if (cargo.length >= 2) {
      drawCargoBox(c, -27, -railY, 15.5);
      drawCargoBox(c, -27, railY, 15.5);
    }

    // Engine plume.
    if (opts.thrusting) {
      var fl = 27 + 9 * Math.sin(t * 47.0) + 5 * Math.sin(t * 83.0 + 1.3);
      var fg = c.createLinearGradient(-17, 0, -17 - fl, 0);
      fg.addColorStop(0, "rgba(238,245,246,0.95)");
      fg.addColorStop(0.28, "rgba(91,219,232,0.86)");
      fg.addColorStop(1, "rgba(91,219,232,0)");
      c.fillStyle = fg;
      c.beginPath();
      c.moveTo(-16, -5.5);
      c.quadraticCurveTo(-25, -3, -17 - fl, 0);
      c.quadraticCurveTo(-25, 3, -16, 5.5);
      c.closePath();
      c.fill();
      c.fillStyle = "rgba(238,245,246,0.75)";
      c.beginPath();
      c.moveTo(-16, -2.5);
      c.quadraticCurveTo(-21, -1, -17 - fl * 0.52, 0);
      c.quadraticCurveTo(-21, 1, -16, 2.5);
      c.closePath();
      c.fill();
    }

    // Nozzle and fins.
    c.fillStyle = C.greyDark;
    c.strokeStyle = C.ink;
    c.lineWidth = 1.6;
    c.beginPath();
    c.moveTo(-11, -8.5); c.lineTo(-19, -6.5); c.lineTo(-19, 6.5); c.lineTo(-11, 8.5);
    c.closePath();
    c.fill();
    c.stroke();
    P.fillRR(c, -20, -5, 5, 10, 1.5, "#5e5b56", C.ink, 1.5);

    // Hull capsule.
    var hg = c.createLinearGradient(0, -11, 0, 11);
    hg.addColorStop(0, "#ddd3c5");
    hg.addColorStop(0.36, C.grey);
    hg.addColorStop(1, "#817a72");
    P.fillRR(c, -15, -11, 30, 22, 8, hg, null, 0);
    c.save();
    P.rrPath(c, -15, -11, 30, 22, 8);
    c.clip();
    c.fillStyle = "rgba(19,32,44,0.2)";
    c.fillRect(-15, 5, 30, 7);
    c.fillStyle = "rgba(238,245,246,0.24)";
    c.fillRect(-11, -10, 18, 3);
    c.restore();
    c.strokeStyle = C.ink;
    c.lineWidth = 2.5;
    c.lineJoin = "round";
    P.rrPath(c, -15, -11, 30, 22, 8);
    c.stroke();
    P.sketchRect(c, -14, -10, 28, 20, { color: "rgba(19,32,44,0.34)", width: 1, amp: 0.45, passes: 1, seed: 511 });

    // Nose seam.
    c.strokeStyle = "rgba(19,32,44,0.42)";
    c.lineWidth = 1.3;
    c.beginPath();
    c.moveTo(4.5, -10.4);
    c.quadraticCurveTo(2.5, 0, 4.5, 10.4);
    c.stroke();

    // Canopy and porthole.
    P.fillRR(c, 1.5, -6.5, 8.5, 9, 2.7, "#8fd5d4", C.ink, 1.4);
    c.fillStyle = "rgba(238,245,246,0.72)";
    c.fillRect(3.2, -5, 2.2, 5.2);
    c.fillStyle = "#3d7985";
    c.strokeStyle = C.ink;
    c.lineWidth = 1.4;
    c.beginPath();
    c.arc(-4.5, 0, 2.9, 0, TAU);
    c.fill();
    c.stroke();
    c.fillStyle = "rgba(238,245,246,0.65)";
    c.beginPath();
    c.arc(-5.3, -0.8, 0.9, 0, TAU);
    c.fill();

    // Seams, running light and damage marks.
    c.strokeStyle = "rgba(19,32,44,0.35)";
    c.lineWidth = 1.1;
    c.beginPath();
    c.moveTo(-10.5, -7.5); c.lineTo(-10.5, 7.5);
    c.stroke();
    c.fillStyle = C.cyan;
    c.beginPath();
    c.arc(-8, -7.2, 1.3, 0, TAU);
    c.fill();
    if (hits > 0) {
      c.strokeStyle = "rgba(19,32,44,0.7)";
      c.lineWidth = 1.35;
      for (var i = 0; i < Math.min(3, hits); i++) {
        var sx = -8 + i * 5.2;
        c.beginPath();
        c.moveTo(sx, -2 + i * 1.7);
        c.lineTo(sx + 3.4, 2 + i * 0.8);
        c.stroke();
      }
    }
    c.restore();

    // Protection and impact rings in world space.
    if (opts.invuln > 0) {
      c.save();
      c.strokeStyle = "rgba(169,218,210," + (0.22 + 0.18 * Math.sin(t * 30)).toFixed(3) + ")";
      c.lineWidth = 1.4;
      c.setLineDash([4, 5]);
      c.lineDashOffset = -t * 30;
      c.beginPath();
      c.arc(x, y, 21 * scale, 0, TAU);
      c.stroke();
      c.setLineDash([]);
      c.restore();
    }
    if (opts.flash > 0) {
      var fk = Math.min(1, opts.flash / 0.36);
      c.save();
      c.strokeStyle = "rgba(223,107,114," + (fk * 0.8).toFixed(3) + ")";
      c.lineWidth = 2.4;
      c.beginPath();
      c.arc(x, y, (21 + (1 - fk) * 10) * scale, 0, TAU);
      c.stroke();
      c.restore();
    }
  }

  function drawWorld(c, run, t, level) {
    var lvl = level || run.level;
    drawGuides(c, run, lvl, t);

    var speed = hypot(run.pod.vx, run.pod.vy);
    var limit = lvl.dock.limit;
    var ringMode = "idle";
    if (run.status === "docked") ringMode = "docked";
    else if (run.tooFast) ringMode = "fast";
    else if (speed <= limit + 1e-6 && run.dockDistance <= run.ringR + 30) ringMode = "ready";

    for (var i = 0; i < run.obstacles.length; i++) drawObstacle(c, run.obstacles[i], t);

    // Drawn after obstacles so a passing girder never covers the dock ring or its label.
    drawDockShape(c, lvl.dock.x, lvl.dock.y, run.ringR, t, {
      mode: ringMode,
      limit: limit,
      flash: run.dockFlash,
      showLabel: true
    });

    drawParticles(c, run);
    drawPodShape(c, run.pod.x, run.pod.y, run.pod.angle, {
      cargo: lvl.cargo,
      thrusting: run.thrusting && run.status === "running",
      braking: run.braking,
      hits: run.hits,
      invuln: run.status === "running" ? run.hitCooldown : 0,
      flash: run.impactFlash,
      t: t
    });
  }

  DB.WorldArt = {
    drawGuides: drawGuides,
    drawDockShape: drawDockShape,
    drawObstacle: drawObstacle,
    drawParticles: drawParticles,
    drawPodShape: drawPodShape,
    drawWorld: drawWorld
  };
})(typeof globalThis !== "undefined" ? globalThis : this);
