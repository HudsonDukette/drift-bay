/*
 * Drift Bay - 630 x 500 cover image.
 * Uses the same code-drawn art helpers as the game. No image files, no yellow.
 */
(function (root) {
  "use strict";

  var DB = root.DriftBay;
  var P = DB.Paint;
  var C = P.C;
  var TAU = Math.PI * 2;
  var W = 630;
  var H = 500;

  function drawCover(canvas) {
    var c = canvas.getContext("2d");
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, W, H);

    // Deep navy backdrop with a soft cold glow behind the dock.
    var bg = c.createRadialGradient(420, 250, 20, 420, 250, 440);
    bg.addColorStop(0, "#12384f");
    bg.addColorStop(0.48, "#0a2134");
    bg.addColorStop(1, "#040a14");
    c.fillStyle = bg;
    c.fillRect(0, 0, W, H);

    // Faint bay grid.
    c.save();
    c.strokeStyle = "rgba(91,219,232,0.055)";
    c.lineWidth = 1;
    for (var gx = 62; gx < W; gx += 42) {
      c.beginPath(); c.moveTo(gx + 0.5, 20); c.lineTo(gx + 0.5, H - 20); c.stroke();
    }
    for (var gy = 64; gy < H; gy += 42) {
      c.beginPath(); c.moveTo(20, gy + 0.5); c.lineTo(W - 20, gy + 0.5); c.stroke();
    }
    c.restore();

    // Star dust.
    for (var s = 0; s < 90; s++) {
      var sx = 26 + P.hash(s * 3.71 + 1.3) * (W - 52);
      var sy = 26 + P.hash(s * 9.17 + 4.9) * (H - 52);
      var sr = 0.5 + P.hash(s * 5.33 + 8.1) * 1.1;
      c.fillStyle = s % 5 === 0 ? "rgba(169,218,210,0.55)" : "rgba(91,219,232,0.28)";
      c.beginPath();
      c.arc(sx, sy, sr, 0, TAU);
      c.fill();
    }

    // Orbit guides around the dock.
    var dockX = 470, dockY = 224, dockR = 76;
    c.save();
    c.strokeStyle = "rgba(91,219,232,0.10)";
    c.lineWidth = 1;
    c.setLineDash([4, 10]);
    var radii = [148, 214, 286];
    for (var o = 0; o < radii.length; o++) {
      c.beginPath();
      c.arc(dockX, dockY, radii[o], 0, TAU);
      c.stroke();
    }
    c.setLineDash([]);
    c.restore();
    P.drawArcArrow(c, dockX, dockY, 214, 2.12, 2.84, "rgba(91,219,232,0.30)", 1.6, 7);

    // Cold spotlight on the approach.
    var glow = c.createRadialGradient(dockX, dockY, 20, dockX, dockY, 205);
    glow.addColorStop(0, "rgba(91,219,232,0.19)");
    glow.addColorStop(1, "rgba(91,219,232,0)");
    c.fillStyle = glow;
    c.fillRect(250, 10, 380, 440);

    // Approach vector from the pod to the ring.
    c.save();
    c.strokeStyle = "rgba(91,219,232,0.34)";
    c.lineWidth = 1.4;
    c.setLineDash([3, 10]);
    c.lineDashOffset = 0;
    c.beginPath();
    c.moveTo(214, 350);
    c.quadraticCurveTo(300, 318, 398, 272);
    c.stroke();
    c.setLineDash([]);
    c.fillStyle = "rgba(91,219,232,0.6)";
    c.beginPath();
    c.moveTo(408, 267);
    c.lineTo(394, 266);
    c.lineTo(399, 279);
    c.closePath();
    c.fill();
    c.restore();

    // Thruster residue behind the pod.
    for (var p = 0; p < 16; p++) {
      var pt = p / 15;
      var px = 112 - pt * 74 + (P.hash(p * 2.7 + 3.1) - 0.5) * 20;
      var py = 401 + pt * 46 + (P.hash(p * 6.1 + 1.7) - 0.5) * 22;
      var pr = 1.7 * (1 - pt * 0.65);
      c.fillStyle = "rgba(91,219,232," + (0.34 * (1 - pt) + 0.04).toFixed(3) + ")";
      c.beginPath();
      c.arc(px, py, pr, 0, TAU);
      c.fill();
    }

    // Dock ring.
    DB.WorldArt.drawDockShape(c, dockX, dockY, dockR, 1.4, {
      mode: "idle",
      limit: 48,
      showLabel: true,
      flash: 0
    });

    // Bay structures.
    DB.WorldArt.drawObstacle(c, { type: "girder", index: 2, cx: 446, cy: 454, w: 208, h: 24, angle: -0.03 }, 1.4);
    DB.WorldArt.drawObstacle(c, { type: "crate", index: 3, cx: 538, cy: 398, w: 74, h: 66, angle: 0.1 }, 1.4);
    DB.WorldArt.drawObstacle(c, { type: "crate", index: 5, cx: 295, cy: 428, w: 48, h: 44, angle: -0.08 }, 1.4);

    // Cargo pod, heavy rack, engine lit.
    DB.WorldArt.drawPodShape(c, 176, 370, -0.45, {
      cargo: [9, 9],
      thrusting: true,
      braking: false,
      hits: 0,
      invuln: 0,
      flash: 0,
      t: 1.3,
      scale: 1.95
    });

    // Bay frame and registration corners.
    c.save();
    c.fillStyle = "rgba(3,9,17,0.36)";
    P.rrPath(c, 22, 22, 586, 456, 5);
    c.fill();
    c.restore();
    P.sketchRect(c, 22, 22, 586, 456, { color: "rgba(180,170,156,0.72)", width: 2.1, amp: 1.25, seed: 12 });
    P.sketchRect(c, 29, 29, 572, 442, { color: "rgba(91,219,232,0.20)", width: 1.1, amp: 0.8, passes: 1, seed: 14 });
    // Top and bottom tick rails.
    c.save();
    c.strokeStyle = "rgba(180,170,156,0.38)";
    c.lineWidth = 1.2;
    for (var tx = 52; tx < 590; tx += 42) {
      c.beginPath();
      c.moveTo(tx, 33); c.lineTo(tx + 6, 26);
      c.moveTo(tx, 467); c.lineTo(tx + 6, 474);
      c.stroke();
    }
    c.restore();
    // Cyan corner brackets.
    var bl = 26, bp = [[30, 30, 1, 1], [600, 30, -1, 1], [30, 470, 1, -1], [600, 470, -1, -1]];
    c.save();
    c.strokeStyle = "rgba(91,219,232,0.72)";
    c.lineWidth = 2.2;
    for (var b = 0; b < bp.length; b++) {
      var q = bp[b];
      c.beginPath();
      c.moveTo(q[0] + q[2] * bl, q[1]);
      c.lineTo(q[0], q[1]);
      c.lineTo(q[0], q[1] + q[3] * bl);
      c.stroke();
    }
    c.restore();

    // Top-left technical label.
    P.label(c, "ORBITAL CARGO GRID // BAY 25", 42, 51, { size: 10, color: C.cyan, spacing: 2.0 });
    P.sketchLine(c, 42, 59, 228, 59, { color: "rgba(91,219,232,0.44)", width: 1.2, amp: 0.5, passes: 1, seed: 51 });

    // Title.
    c.save();
    c.textBaseline = "alphabetic";
    c.font = '900 90px "Arial Black", "Liberation Sans", Arial, sans-serif';
    c.fillStyle = "rgba(0,0,0,0.5)";
    c.fillText("DRIFT", 43, 157);
    c.fillStyle = C.white;
    c.fillText("DRIFT", 39, 152);
    c.fillStyle = "rgba(0,0,0,0.5)";
    c.fillText("BAY", 43, 242);
    c.fillStyle = C.teal;
    c.fillText("BAY", 39, 237);
    c.restore();

    // Subtitle.
    P.label(c, "ZERO-GRAVITY CARGO DOCKING", 42, 272, { size: 11.5, color: C.teal, spacing: 1.9 });
    P.sketchLine(c, 42, 283, 278, 283, { color: "rgba(91,219,232,0.58)", width: 1.6, amp: 0.6, passes: 1, seed: 52 });

    // Footer line.
    P.label(c, "25 BAYS // ENDLESS MODE", 42, 461, { size: 10, color: "rgba(138,165,180,0.88)", spacing: 1.7 });

    // Vignette.
    var vg = c.createRadialGradient(315, 250, 180, 315, 250, 420);
    vg.addColorStop(0, "rgba(0,0,0,0)");
    vg.addColorStop(1, "rgba(0,4,10,0.36)");
    c.fillStyle = vg;
    c.fillRect(0, 0, W, H);
  }

  root.drawCover = drawCover;
})(window);
