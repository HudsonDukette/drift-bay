/*
 * Drift Bay - drawing primitives and shared art helpers.
 * All graphics are drawn in code on a 1280 x 720 canvas.
 */
(function (root) {
  "use strict";

  var DB = root.DriftBay;
  var W = DB.W;
  var H = DB.H;
  var BAY = DB.BAY;
  var TAU = DB.TAU;

  var C = {
    bg0: "#040a14",
    bg1: "#081726",
    bay0: "#061321",
    bay1: "#0b2032",
    ink: "#13202c",
    inkSoft: "rgba(19,32,44,0.62)",
    cyan: "#5bdbe8",
    cyanMid: "#329eb3",
    cyanDim: "#286e80",
    teal: "#a9dad2",
    tealDim: "#629fa0",
    white: "#eef5f6",
    muted: "#8aa5b4",
    dim: "#527080",
    grey: "#b4aa9c",
    greyLight: "#d6ccbe",
    greyDark: "#78736c",
    danger: "#df6b72",
    dangerDim: "#8c4149"
  };

  var FONT_UI = '"Trebuchet MS", "Segoe UI", Arial, sans-serif';
  var FONT_MONO = '"Courier New", Courier, monospace';
  var FONT_DISPLAY = '"Arial Black", Impact, "Trebuchet MS", sans-serif';

  function hash(n) {
    var x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
  }

  function seedOf(a, b, salt) {
    return Math.abs((a * 37.13 + b * 91.77 + (salt || 0) * 53.31) % 997) + 1;
  }

  function rrPath(c, x, y, w, h, r) {
    var rad = Math.min(r === undefined ? 6 : r, w / 2, h / 2);
    c.beginPath();
    c.moveTo(x + rad, y);
    c.lineTo(x + w - rad, y);
    c.quadraticCurveTo(x + w, y, x + w, y + rad);
    c.lineTo(x + w, y + h - rad);
    c.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    c.lineTo(x + rad, y + h);
    c.quadraticCurveTo(x, y + h, x, y + h - rad);
    c.lineTo(x, y + rad);
    c.quadraticCurveTo(x, y, x + rad, y);
    c.closePath();
  }

  function fillRR(c, x, y, w, h, r, fill, stroke, lw) {
    rrPath(c, x, y, w, h, r);
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw || 1.5; c.stroke(); }
  }

  function roughSegment(c, x1, y1, x2, y2, seed, amp) {
    var dx = x2 - x1;
    var dy = y2 - y1;
    var len = Math.sqrt(dx * dx + dy * dy) || 1;
    var px = -dy / len;
    var py = dx / len;
    var segs = Math.max(2, Math.min(8, Math.ceil(len / 60)));
    c.beginPath();
    c.moveTo(x1 + (hash(seed) - 0.5) * amp * 0.6, y1 + (hash(seed + 1.3) - 0.5) * amp * 0.6);
    for (var i = 1; i <= segs; i++) {
      var t = i / segs;
      var bend = (i === segs ? 0.3 : 1) * (hash(seed + 3.7 + i * 2.11) - 0.5) * amp * 2;
      c.lineTo(x1 + dx * t + px * bend, y1 + dy * t + py * bend);
    }
    c.stroke();
  }

  function sketchLine(c, x1, y1, x2, y2, opts) {
    opts = opts || {};
    var color = opts.color || C.ink;
    var width = opts.width || 1.6;
    var seed = opts.seed || seedOf(x1, y1, x2 + y2);
    var amp = opts.amp === undefined ? 1.3 : opts.amp;
    var passes = opts.passes === undefined ? 2 : opts.passes;
    c.save();
    c.strokeStyle = color;
    c.lineCap = "round";
    c.lineJoin = "round";
    for (var p = 0; p < passes; p++) {
      c.lineWidth = width * (p === 0 ? 1 : 0.62);
      c.globalAlpha = (opts.alpha === undefined ? 1 : opts.alpha) * (p === 0 ? 1 : 0.55);
      roughSegment(c, x1, y1, x2, y2, seed + p * 41.7, amp * (p === 0 ? 1 : 1.35));
    }
    c.restore();
  }

  function sketchRect(c, x, y, w, h, opts) {
    opts = opts || {};
    var base = opts.seed || seedOf(x, y, w + h);
    sketchLine(c, x, y, x + w, y, { color: opts.color, width: opts.width, amp: opts.amp, seed: base + 1, passes: opts.passes, alpha: opts.alpha });
    sketchLine(c, x + w, y, x + w, y + h, { color: opts.color, width: opts.width, amp: opts.amp, seed: base + 2, passes: opts.passes, alpha: opts.alpha });
    sketchLine(c, x + w, y + h, x, y + h, { color: opts.color, width: opts.width, amp: opts.amp, seed: base + 3, passes: opts.passes, alpha: opts.alpha });
    sketchLine(c, x, y + h, x, y, { color: opts.color, width: opts.width, amp: opts.amp, seed: base + 4, passes: opts.passes, alpha: opts.alpha });
  }

  function sketchCircle(c, cx, cy, r, opts) {
    opts = opts || {};
    var color = opts.color || C.cyan;
    var width = opts.width || 2;
    var amp = opts.amp === undefined ? 1.2 : opts.amp;
    var passes = opts.passes === undefined ? 2 : opts.passes;
    var seed = opts.seed || seedOf(cx, cy, r);
    var segs = Math.max(16, Math.min(56, Math.round(r * 0.9)));
    c.save();
    c.strokeStyle = color;
    c.lineCap = "round";
    for (var p = 0; p < passes; p++) {
      c.lineWidth = width * (p === 0 ? 1 : 0.6);
      c.globalAlpha = (opts.alpha === undefined ? 1 : opts.alpha) * (p === 0 ? 1 : 0.5);
      c.beginPath();
      for (var i = 0; i <= segs; i++) {
        var a = (i / segs) * TAU;
        var rr = r + (hash(seed + p * 17.3 + i * 1.73) - 0.5) * amp * 2.2;
        var px = cx + Math.cos(a) * rr;
        var py = cy + Math.sin(a) * rr;
        if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
      }
      c.closePath();
      c.stroke();
    }
    c.restore();
  }

  function spacedWidth(c, text, spacing) {
    var w = 0;
    for (var i = 0; i < text.length; i++) w += c.measureText(text[i]).width + (i < text.length - 1 ? spacing : 0);
    return w;
  }

  function spacedText(c, text, x, y, opts) {
    opts = opts || {};
    var spacing = opts.spacing === undefined ? 1.6 : opts.spacing;
    c.save();
    c.font = (opts.weight || "bold") + " " + (opts.size || 12) + "px " + (opts.font || FONT_UI);
    c.textBaseline = "alphabetic";
    c.fillStyle = opts.color || C.white;
    if (opts.alpha !== undefined) c.globalAlpha = opts.alpha;
    var width = spacedWidth(c, text, spacing);
    var start = x;
    if (opts.align === "center") start = x - width / 2;
    else if (opts.align === "right") start = x - width;
    var cur = start;
    for (var i = 0; i < text.length; i++) {
      c.fillText(text[i], cur, y);
      cur += c.measureText(text[i]).width + spacing;
    }
    c.restore();
    return width;
  }

  function label(c, text, x, y, opts) {
    opts = opts || {};
    return spacedText(c, text, x, y, {
      size: opts.size || 11,
      weight: opts.weight || "bold",
      font: opts.font || FONT_MONO,
      color: opts.color || C.cyan,
      spacing: opts.spacing === undefined ? 1.5 : opts.spacing,
      align: opts.align,
      alpha: opts.alpha
    });
  }

  function plainText(c, text, x, y, opts) {
    opts = opts || {};
    c.save();
    c.font = (opts.weight || "bold") + " " + (opts.size || 16) + "px " + (opts.font || FONT_UI);
    c.textBaseline = "alphabetic";
    c.textAlign = opts.align || "left";
    c.fillStyle = opts.color || C.white;
    if (opts.alpha !== undefined) c.globalAlpha = opts.alpha;
    c.fillText(text, x, y);
    c.restore();
  }

  function starPath(c, cx, cy, outer, inner) {
    c.beginPath();
    for (var i = 0; i < 10; i++) {
      var a = -Math.PI / 2 + (i * Math.PI) / 5;
      var r = i % 2 === 0 ? outer : inner;
      var px = cx + Math.cos(a) * r;
      var py = cy + Math.sin(a) * r;
      if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
    }
    c.closePath();
  }

  function drawStar(c, cx, cy, size, filled, color, outline) {
    starPath(c, cx, cy, size, size * 0.44);
    if (filled) {
      c.fillStyle = color || C.teal;
      c.fill();
      c.strokeStyle = outline || "rgba(238,245,246,0.7)";
      c.lineWidth = 1;
      c.stroke();
    } else {
      c.strokeStyle = outline || "rgba(138,165,180,0.55)";
      c.lineWidth = Math.max(1.1, size * 0.11);
      c.lineJoin = "round";
      c.stroke();
    }
  }

  function drawPip(c, x, y, w, h, filled) {
    // Angular hull pip. x,y is the left center.
    c.save();
    c.beginPath();
    c.moveTo(x + 3, y - h / 2);
    c.lineTo(x + w - 3, y - h / 2);
    c.lineTo(x + w, y);
    c.lineTo(x + w - 3, y + h / 2);
    c.lineTo(x + 3, y + h / 2);
    c.lineTo(x, y);
    c.closePath();
    if (filled) {
      c.fillStyle = C.greyLight;
      c.fill();
      c.strokeStyle = C.ink;
      c.lineWidth = 1.2;
      c.stroke();
      c.fillStyle = C.teal;
      c.fillRect(x + 3, y - 1.5, w - 6, 3);
    } else {
      c.fillStyle = "rgba(10,24,38,0.75)";
      c.fill();
      c.strokeStyle = "rgba(138,165,180,0.45)";
      c.lineWidth = 1.2;
      c.stroke();
    }
    c.restore();
  }

  function drawArcArrow(c, cx, cy, r, a0, a1, color, width, headSize) {
    c.save();
    c.strokeStyle = color;
    c.fillStyle = color;
    c.lineWidth = width || 1.4;
    c.lineCap = "round";
    c.beginPath();
    c.arc(cx, cy, r, a0, a1, a1 < a0);
    c.stroke();
    var dir = a1 < a0 ? -1 : 1;
    var hx = cx + Math.cos(a1) * r;
    var hy = cy + Math.sin(a1) * r;
    var tx = -Math.sin(a1) * dir;
    var ty = Math.cos(a1) * dir;
    var nx = Math.cos(a1);
    var ny = Math.sin(a1);
    var hs = headSize || 6;
    c.beginPath();
    c.moveTo(hx + tx * hs, hy + ty * hs);
    c.lineTo(hx - nx * hs * 0.55, hy - ny * hs * 0.55);
    c.lineTo(hx + nx * hs * 0.55, hy + ny * hs * 0.55);
    c.closePath();
    c.fill();
    c.restore();
  }

  // Static star field.
  var bgStars = (function () {
    var rnd = DB.mulberry32(20261225);
    var arr = [];
    for (var i = 0; i < 120; i++) {
      arr.push({
        x: rnd() * W,
        y: rnd() * H,
        r: 0.5 + rnd() * 1.3,
        a: 0.16 + rnd() * 0.45,
        p: rnd() * TAU,
        s: 0.3 + rnd() * 0.9
      });
    }
    return arr;
  })();

  function drawBackdrop(c, t, withBay, dim) {
    var g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, C.bg0);
    g.addColorStop(0.55, C.bg1);
    g.addColorStop(1, "#050d18");
    c.fillStyle = g;
    c.fillRect(0, 0, W, H);

    var glow = c.createRadialGradient(1000, 370, 20, 1000, 370, 520);
    glow.addColorStop(0, "rgba(54,150,170,0.16)");
    glow.addColorStop(0.55, "rgba(24,78,104,0.07)");
    glow.addColorStop(1, "rgba(0,0,0,0)");
    c.fillStyle = glow;
    c.fillRect(0, 0, W, H);

    c.save();
    for (var i = 0; i < bgStars.length; i++) {
      var s = bgStars[i];
      var tw = 0.65 + 0.35 * Math.sin(t * s.s + s.p);
      c.globalAlpha = s.a * tw * (dim ? 0.55 : 1);
      c.fillStyle = i % 9 === 0 ? C.cyan : "#dbe9ee";
      c.beginPath();
      c.arc(s.x, s.y, s.r, 0, TAU);
      c.fill();
    }
    c.restore();

    if (!withBay) return;

    // Bay floor.
    var floor = c.createLinearGradient(0, BAY.y, 0, BAY.bottom);
    floor.addColorStop(0, C.bay0);
    floor.addColorStop(0.5, "#091a2b");
    floor.addColorStop(1, C.bay1);
    c.save();
    rrPath(c, BAY.x, BAY.y, BAY.w, BAY.h, 4);
    c.fillStyle = floor;
    c.fill();
    c.clip();

    // Drafting grid.
    c.strokeStyle = "rgba(91,219,232,0.055)";
    c.lineWidth = 1;
    for (var gx = BAY.x + 24; gx < BAY.right; gx += 68) {
      c.beginPath();
      c.moveTo(gx + 0.5, BAY.y);
      c.lineTo(gx + 0.5, BAY.bottom);
      c.stroke();
    }
    for (var gy = BAY.y + 28; gy < BAY.bottom; gy += 68) {
      c.beginPath();
      c.moveTo(BAY.x, gy + 0.5);
      c.lineTo(BAY.right, gy + 0.5);
      c.stroke();
    }
    c.strokeStyle = "rgba(91,219,232,0.060)";
    for (var k = 1; k <= 4; k++) {
      c.beginPath();
      c.arc(BAY.cx, BAY.cy, k * 112, 0, TAU);
      c.stroke();
    }
    c.strokeStyle = "rgba(169,218,210,0.040)";
    c.setLineDash([3, 11]);
    c.beginPath();
    c.moveTo(BAY.x, BAY.y);
    c.lineTo(BAY.right, BAY.bottom);
    c.moveTo(BAY.right, BAY.y);
    c.lineTo(BAY.x, BAY.bottom);
    c.stroke();
    c.setLineDash([]);

    // Corner dust shading.
    var vg = c.createRadialGradient(BAY.cx, BAY.cy, 180, BAY.cx, BAY.cy, 760);
    vg.addColorStop(0, "rgba(0,0,0,0)");
    vg.addColorStop(1, "rgba(0,0,0,0.36)");
    c.fillStyle = vg;
    c.fillRect(BAY.x, BAY.y, BAY.w, BAY.h);
    c.restore();

    // Frame and hatches.
    sketchRect(c, BAY.x - 7, BAY.y - 7, BAY.w + 14, BAY.h + 14, { color: "rgba(19,32,44,0.95)", width: 3.2, amp: 1.5, seed: 101, passes: 1 });
    sketchRect(c, BAY.x, BAY.y, BAY.w, BAY.h, { color: C.grey, width: 2.1, amp: 1.2, seed: 71 });
    sketchLine(c, BAY.x + 6, BAY.y + 6, BAY.right - 6, BAY.y + 6, { color: "rgba(91,219,232,0.22)", width: 1.1, amp: 0.7, seed: 72 });
    sketchLine(c, BAY.x + 6, BAY.bottom - 6, BAY.right - 6, BAY.bottom - 6, { color: "rgba(91,219,232,0.13)", width: 1.1, amp: 0.7, seed: 73 });

    c.save();
    c.strokeStyle = "rgba(180,170,156,0.34)";
    c.lineWidth = 1.2;
    for (var tx = BAY.x + 28; tx < BAY.right - 10; tx += 42) {
      c.beginPath();
      c.moveTo(tx, BAY.y + 11);
      c.lineTo(tx + 6, BAY.y + 4);
      c.moveTo(tx, BAY.bottom - 11);
      c.lineTo(tx + 6, BAY.bottom - 4);
      c.stroke();
    }
    for (var ty = BAY.y + 36; ty < BAY.bottom - 20; ty += 42) {
      c.beginPath();
      c.moveTo(BAY.x + 11, ty);
      c.lineTo(BAY.x + 4, ty + 6);
      c.moveTo(BAY.right - 11, ty);
      c.lineTo(BAY.right - 4, ty + 6);
      c.stroke();
    }
    c.restore();

    // Cyan registration brackets.
    var bl = 28;
    var bp = [
      [BAY.x + 7, BAY.y + 7, 1, 1],
      [BAY.right - 7, BAY.y + 7, -1, 1],
      [BAY.x + 7, BAY.bottom - 7, 1, -1],
      [BAY.right - 7, BAY.bottom - 7, -1, -1]
    ];
    c.save();
    c.strokeStyle = "rgba(91,219,232,0.68)";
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

    label(c, "BAY GRID // VACUUM", BAY.x + 22, BAY.y + 27, { size: 10, color: "rgba(98,159,160,0.72)", spacing: 1.6 });
    label(c, "X 028-1252  Y 104-688", BAY.cx, BAY.bottom - 15, { size: 9.5, color: "rgba(98,159,160,0.42)", spacing: 1.2, align: "center" });
  }

  function drawVignette(c) {
    var g = c.createRadialGradient(640, 360, 260, 640, 360, 800);
    g.addColorStop(0, "rgba(0,0,0,0)");
    g.addColorStop(1, "rgba(0,4,10,0.5)");
    c.fillStyle = g;
    c.fillRect(0, 0, W, H);
  }

  DB.Paint = {
    C: C, FONT_UI: FONT_UI, FONT_MONO: FONT_MONO, FONT_DISPLAY: FONT_DISPLAY,
    hash: hash, seedOf: seedOf,
    rrPath: rrPath, fillRR: fillRR,
    sketchLine: sketchLine, sketchRect: sketchRect, sketchCircle: sketchCircle,
    spacedWidth: spacedWidth, spacedText: spacedText, label: label, plainText: plainText,
    starPath: starPath, drawStar: drawStar, drawPip: drawPip, drawArcArrow: drawArcArrow,
    drawBackdrop: drawBackdrop, drawVignette: drawVignette
  };
})(typeof globalThis !== "undefined" ? globalThis : this);
