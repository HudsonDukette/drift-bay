/*
 * Drift Bay - app flow, input, fixed-timestep loop and screen wiring.
 */
(function (root) {
  "use strict";

  var DB = root.DriftBay;
  var P = DB.Paint;
  var Screens = DB.Screens;
  var Hud = DB.Hud;
  var WorldArt = DB.WorldArt;
  var Sound = DB.Sound;
  var UI = DB.UIRects;
  var LEVELS = root.DRIFT_BAY_LEVELS || [];
  var W = DB.W;
  var H = DB.H;
  var DT = DB.FIXED_DT;
  var pad2 = DB.pad2;
  DB.LEVELS = LEVELS;

  var canvas = null;
  var ctx = null;
  var raf = null;

  var app = {
    phase: "menu",
    run: null,
    progress: DB.loadProgress(),
    visualTime: 0,
    lastTime: 0,
    accumulator: 0,
    keys: {},
    pointer: { x: -100, y: -100, inside: false, down: false, pointerId: null, mode: null },
    hoverButton: null,
    pressedButton: null,
    buttons: [],
    toast: null
  };
  Sound.setMuted(app.progress.muted);

  var GAME_KEYS = { ArrowUp: 1, ArrowDown: 1, ArrowLeft: 1, ArrowRight: 1, KeyW: 1, KeyA: 1, KeyS: 1, KeyD: 1, Space: 1 };

  function getBest(levelId) {
    return app.progress.best[String(levelId)] || null;
  }

  function resumeIndex() {
    var limit = Math.min(25, app.progress.unlocked);
    for (var i = 0; i < limit; i++) {
      if (!getBest(i + 1)) return i;
    }
    return Math.max(0, limit - 1);
  }

  function getButtons() {
    var list = [];
    var phase = app.phase;
    var run = app.run;
    if (phase === "menu") {
      var resume = resumeIndex();
      var startLabel = (resume === 0 && !getBest(1)) ? "START RUN" : "CONTINUE // LV " + pad2(resume + 1);
      list.push({ id: "start", label: startLabel, rect: { x: 80, y: 458, w: 300, h: 54 }, variant: "primary", fontSize: 16 });
      list.push({ id: "levels", label: "LEVEL SELECT", rect: { x: 80, y: 522, w: 300, h: 50 } });
      list.push({
        id: "endless",
        label: app.progress.endlessUnlocked ? "ENDLESS RUN" : "ENDLESS // LOCKED",
        rect: { x: 80, y: 582, w: 300, h: 50 },
        disabled: !app.progress.endlessUnlocked
      });
      list.push({ id: "mute", rect: UI.mute, icon: app.progress.muted ? "muted" : "sound" });
    } else if (phase === "levels") {
      for (var i = 0; i < LEVELS.length; i++) {
        list.push({ id: "level-" + i, rect: Screens.getLevelTileRect(i), disabled: i + 1 > app.progress.unlocked, skipDraw: true });
      }
      list.push({ id: "back", label: "BACK", rect: { x: 1064, y: 34, w: 134, h: 42 } });
      list.push({ id: "mute", rect: UI.mute, icon: app.progress.muted ? "muted" : "sound" });
    } else if (phase === "playing") {
      list.push({ id: "pause", rect: UI.pause, icon: "pause" });
      list.push({ id: "mute", rect: UI.mute, icon: app.progress.muted ? "muted" : "sound" });
      list.push({ id: "brake", rect: UI.brake, variant: "normal" });
    } else if (phase === "paused") {
      list.push({ id: "resume", label: "RESUME", rect: { x: 470, y: 342, w: 340, h: 48 }, variant: "primary" });
      list.push({ id: "restart", label: run && run.mode === "endless" ? "RESTART RUN" : "RESTART BAY", rect: { x: 470, y: 402, w: 340, h: 48 } });
      list.push({ id: "levels", label: "LEVEL SELECT", rect: { x: 470, y: 462, w: 340, h: 48 } });
      list.push({ id: "mute", rect: UI.mute, icon: app.progress.muted ? "muted" : "sound" });
    } else if (phase === "win") {
      list.push({ id: "next", label: run && run.levelIndex >= LEVELS.length - 1 ? "ENTER ENDLESS" : "NEXT BAY", rect: { x: 372, y: 510, w: 212, h: 52 }, variant: "primary", fontSize: 15 });
      list.push({ id: "retry", label: "RETRY", rect: { x: 596, y: 510, w: 136, h: 52 }, fontSize: 14 });
      list.push({ id: "levels", label: "LEVELS", rect: { x: 744, y: 510, w: 166, h: 52 }, fontSize: 14 });
      list.push({ id: "mute", rect: UI.mute, icon: app.progress.muted ? "muted" : "sound" });
    } else if (phase === "crash") {
      list.push({ id: "retry", label: "RETRY", rect: { x: 394, y: 454, w: 220, h: 50 }, variant: "primary" });
      list.push({ id: "levels", label: "LEVELS", rect: { x: 632, y: 454, w: 164, h: 50 } });
      list.push({ id: "mute", rect: UI.mute, icon: app.progress.muted ? "muted" : "sound" });
    } else if (phase === "gameover") {
      list.push({ id: "again", label: "RUN AGAIN", rect: { x: 390, y: 452, w: 230, h: 52 }, variant: "primary", fontSize: 15 });
      list.push({ id: "menu", label: "MENU", rect: { x: 636, y: 452, w: 160, h: 52 } });
      list.push({ id: "mute", rect: UI.mute, icon: app.progress.muted ? "muted" : "sound" });
    }
    return list;
  }

  function buttonAt(x, y) {
    var list = getButtons();
    for (var i = list.length - 1; i >= 0; i--) {
      if (Screens.pointInRect(x, y, list[i].rect)) return list[i];
    }
    return null;
  }

  function hoverAt(x, y) {
    var b = buttonAt(x, y);
    return b && !b.disabled ? b.id : null;
  }

  function syncCursor() {
    if (!canvas) return;
    var hover = app.hoverButton;
    if (hover) canvas.style.cursor = "pointer";
    else if (app.phase === "playing" && app.pointer.inside) canvas.style.cursor = "crosshair";
    else canvas.style.cursor = "default";
  }

  function resetPointer() {
    if (canvas && app.pointer.pointerId !== null) {
      try { canvas.releasePointerCapture(app.pointer.pointerId); } catch (err) { /* ignore */ }
    }
    app.pointer.x = -100;
    app.pointer.y = -100;
    app.pointer.inside = false;
    app.pointer.down = false;
    app.pointer.pointerId = null;
    app.pointer.mode = null;
    app.hoverButton = null;
    app.pressedButton = null;
    syncCursor();
  }

  function resetInput() {
    resetPointer();
    app.keys = {};
  }

  function toast(text) {
    app.toast = { text: text, until: app.visualTime + 2.2 };
  }

  function startLevel(index) {
    if (!LEVELS[index]) return false;
    resetInput();
    Sound.setThrust(false, 0, false);
    app.run = DB.createRun(LEVELS[index], { mode: "level", levelIndex: index, seed: 1000 + index });
    app.phase = "playing";
    app.accumulator = 0;
    app.toast = null;
    syncCursor();
    return true;
  }

  function startEndless() {
    if (!app.progress.endlessUnlocked) {
      toast("CLEAR BAY 25 TO UNLOCK ENDLESS");
      return false;
    }
    spawnEndlessBay(0, DB.MAX_HULL, 0);
    return true;
  }

  function spawnEndlessBay(score, hull, time) {
    resetInput();
    Sound.setThrust(false, 0, false);
    var seed = ((Date.now() & 0xffffffff) ^ Math.floor(Math.random() * 0x7fffffff)) >>> 0;
    var lvl = DB.createEndlessLevel(score, seed);
    app.run = DB.createRun(lvl, { mode: "endless", levelIndex: -1, score: score, hull: hull, time: time, seed: seed });
    app.phase = "playing";
    app.accumulator = 0;
    app.toast = null;
    syncCursor();
  }

  function pauseGame() {
    if (app.phase !== "playing") return;
    app.phase = "paused";
    resetInput();
    Sound.setThrust(false, 0, false);
    syncCursor();
  }

  function resumeGame() {
    if (app.phase !== "paused") return;
    app.phase = "playing";
    resetInput();
    syncCursor();
  }

  function restartCurrent() {
    if (!app.run) return;
    if (app.run.mode === "endless") startEndless();
    else startLevel(app.run.levelIndex);
  }

  function nextLevel() {
    var run = app.run;
    if (!run || run.mode !== "level") return;
    if (run.levelIndex >= LEVELS.length - 1) startEndless();
    else startLevel(run.levelIndex + 1);
  }

  function toggleMute() {
    app.progress.muted = !app.progress.muted;
    Sound.setMuted(app.progress.muted);
    DB.saveProgress(app.progress);
    toast(app.progress.muted ? "SOUND OFF" : "SOUND ON");
    if (!app.progress.muted) Sound.tick();
  }

  function completeLevel(run) {
    var id = run.levelId;
    var key = String(id);
    var prev = app.progress.best[key] || null;
    var savedTime = Math.round(run.time * 100) / 100;
    var newBest = !prev || savedTime < prev.time;
    if (newBest) {
      app.progress.best[key] = { time: savedTime, stars: Math.max(run.stars, prev ? prev.stars : 0) };
    } else if (prev) {
      prev.stars = Math.max(prev.stars, run.stars);
    }
    app.progress.unlocked = Math.max(app.progress.unlocked, Math.min(25, id + 1));
    if (id === 25) app.progress.endlessUnlocked = true;
    run.newBest = newBest;
    DB.saveProgress(app.progress);
    app.phase = "win";
    resetInput();
    Sound.setThrust(false, 0, false);
    Sound.chime();
    syncCursor();
  }

  function handleEvents(events) {
    var run = app.run;
    if (!run) return;
    for (var i = 0; i < events.length; i++) {
      var ev = events[i];
      if (ev.type === "hit") {
        Sound.hull();
      } else if (ev.type === "dock") {
        Sound.dock();
        if (run.mode === "endless") {
          run.score += 1;
          if (run.score > app.progress.endlessBest) {
            app.progress.endlessBest = run.score;
            DB.saveProgress(app.progress);
          }
        } else {
          completeLevel(run);
        }
      } else if (ev.type === "crash") {
        if (run.mode === "endless") {
          if (run.score > app.progress.endlessBest) {
            app.progress.endlessBest = run.score;
            DB.saveProgress(app.progress);
          }
          app.phase = "gameover";
        } else {
          app.phase = "crash";
        }
        resetInput();
        Sound.setThrust(false, 0, false);
        syncCursor();
      }
    }
  }

  function activate(id) {
    if (!id) return;
    if (id !== "mute") Sound.tick();
    if (id === "start") {
      startLevel(resumeIndex());
    } else if (id === "levels") {
      app.phase = "levels";
      resetInput();
      app.toast = null;
      syncCursor();
    } else if (id === "back") {
      app.phase = "menu";
      resetInput();
      app.toast = null;
      syncCursor();
    } else if (id === "endless") {
      startEndless();
    } else if (id === "mute") {
      toggleMute();
    } else if (id.indexOf("level-") === 0) {
      var idx = Number(id.slice(6));
      if (idx + 1 <= app.progress.unlocked) startLevel(idx);
      else toast("BAY LOCKED");
    } else if (id === "pause") {
      pauseGame();
    } else if (id === "resume") {
      resumeGame();
    } else if (id === "restart") {
      restartCurrent();
    } else if (id === "next") {
      nextLevel();
    } else if (id === "retry") {
      restartCurrent();
    } else if (id === "again") {
      startEndless();
    } else if (id === "menu") {
      app.phase = "menu";
      app.run = null;
      resetInput();
      app.toast = null;
      syncCursor();
    }
  }

  function computeInput() {
    var k = app.keys;
    var x = 0;
    var y = 0;
    if (k.ArrowLeft || k.KeyA) x -= 1;
    if (k.ArrowRight || k.KeyD) x += 1;
    if (k.ArrowUp || k.KeyW) y -= 1;
    if (k.ArrowDown || k.KeyS) y += 1;
    var m = DB.hypot(x, y);
    if (m > 0) { x /= m; y /= m; }

    var px = 0;
    var py = 0;
    if (app.pointer.down && app.pointer.mode === "thrust" && app.run) {
      var dx = app.pointer.x - app.run.pod.x;
      var dy = app.pointer.y - app.run.pod.y;
      var d = DB.hypot(dx, dy);
      if (d > 16) { px = dx / d; py = dy / d; }
    }
    var tx = x + px;
    var ty = y + py;
    var mag = DB.hypot(tx, ty);
    if (mag > 1) { tx /= mag; ty /= mag; }
    return {
      thrustX: tx,
      thrustY: ty,
      brake: !!k.Space || (app.pointer.down && app.pointer.mode === "brake")
    };
  }

  function stepPlaying() {
    var run = app.run;
    if (!run) return;
    if (run.status === "running") {
      var ev = DB.stepRun(run, DT, computeInput(), run.level);
      handleEvents(ev);
    } else if (run.mode === "endless" && run.status === "docked") {
      DB.stepRun(run, DT, {}, run.level);
      run.endlessWait -= DT;
      if (run.endlessWait <= 0) {
        spawnEndlessBay(run.score, Math.min(DB.MAX_HULL, run.hull + 1), run.time + 0.85);
      }
    }
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    var phase = app.phase;
    if (phase === "menu") {
      Screens.drawMenu(ctx, app, app.visualTime);
      app.buttons = getButtons();
      Screens.drawButtons(ctx, app.buttons, app);
      Screens.drawToast(ctx, app);
      return;
    }
    if (phase === "levels") {
      Screens.drawLevels(ctx, app, app.visualTime);
      app.buttons = getButtons();
      Screens.drawButtons(ctx, app.buttons, app);
      Screens.drawToast(ctx, app);
      return;
    }
    var run = app.run;
    if (!run) return;

    ctx.save();
    var shake = run.impactFlash > 0 && run.status === "running" ? run.impactFlash / 0.36 : 0;
    if (shake > 0) {
      ctx.translate(Math.sin(app.visualTime * 93) * 3.2 * shake, Math.cos(app.visualTime * 77) * 2.6 * shake);
    }
    P.drawBackdrop(ctx, app.visualTime, true, false);
    WorldArt.drawWorld(ctx, run, app.visualTime, run.level);
    ctx.restore();

    P.drawVignette(ctx);
    Hud.drawHitVignette(ctx, run);
    Hud.drawHud(ctx, run, app.visualTime, app.progress);
    if (phase === "playing") {
      Hud.drawPlayHint(ctx, run);
      Hud.drawEndlessBanner(ctx, run);
    }
    app.buttons = getButtons();
    if (phase === "playing") {
      Screens.drawButtons(ctx, app.buttons, app);
      Screens.drawToast(ctx, app);
    } else {
      Screens.drawOverlayPanel(ctx, app);
      Screens.drawButtons(ctx, app.buttons, app);
    }
  }

  function updateSound() {
    var active = !!(app.phase === "playing" && app.run && app.run.status === "running" && app.run.thrusting);
    Sound.setThrust(active, 1, app.run ? app.run.braking : false);
  }

  function frame(now) {
    if (!app.lastTime) app.lastTime = now;
    var dt = (now - app.lastTime) / 1000;
    app.lastTime = now;
    if (!isFinite(dt) || dt < 0) dt = 0;
    if (dt > 0.05) dt = 0.05;
    app.visualTime += dt;
    app.accumulator += dt;

    var steps = 0;
    while (app.accumulator >= DT && steps < 8) {
      app.accumulator -= DT;
      steps++;
      if (app.phase !== "playing") break;
      stepPlaying();
      if (app.phase !== "playing") break;
    }
    if (steps >= 8) app.accumulator = 0;

    draw();
    updateSound();
    raf = root.requestAnimationFrame(frame);
  }

  // Input: pointer covers mouse and touch. One active pointer is tracked.
  function toCanvas(e) {
    var r = canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) * (W / r.width), y: (e.clientY - r.top) * (H / r.height) };
  }

  function onPointerDown(e) {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    if (app.pointer.pointerId !== null) return;
    e.preventDefault();
    Sound.unlock();
    var p = toCanvas(e);
    app.pointer.x = p.x;
    app.pointer.y = p.y;
    app.pointer.inside = p.x >= 0 && p.x <= W && p.y >= 0 && p.y <= H;
    app.pointer.pointerId = e.pointerId;
    app.pointer.down = true;
    try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }

    var btn = buttonAt(p.x, p.y);
    if (btn && btn.id === "brake" && app.phase === "playing") {
      app.pointer.mode = "brake";
      app.hoverButton = "brake";
      app.pressedButton = null;
    } else if (btn) {
      app.pointer.mode = "button";
      if (!btn.disabled) {
        app.pressedButton = btn.id;
        app.hoverButton = btn.id;
      } else {
        app.pressedButton = null;
        app.hoverButton = null;
      }
    } else if (app.phase === "playing") {
      app.pointer.mode = "thrust";
      app.pressedButton = null;
      app.hoverButton = null;
    } else {
      app.pointer.mode = "none";
      app.pressedButton = null;
      app.hoverButton = null;
    }
    syncCursor();
  }

  function onPointerMove(e) {
    var p = toCanvas(e);
    app.pointer.x = p.x;
    app.pointer.y = p.y;
    app.pointer.inside = p.x >= 0 && p.x <= W && p.y >= 0 && p.y <= H;
    if (app.pointer.pointerId === null) {
      app.hoverButton = app.pointer.inside ? hoverAt(p.x, p.y) : null;
    }
    syncCursor();
  }

  function onPointerUp(e) {
    if (app.pointer.pointerId !== e.pointerId) return;
    e.preventDefault();
    var p = toCanvas(e);
    app.pointer.x = p.x;
    app.pointer.y = p.y;
    var mode = app.pointer.mode;
    var response = null;
    if (mode === "button") {
      var b = buttonAt(p.x, p.y);
      if (b && b.id === app.pressedButton && !b.disabled) response = b.id;
    }
    var pid = app.pointer.pointerId;
    app.pointer.pointerId = null;
    app.pointer.down = false;
    app.pointer.mode = null;
    app.pressedButton = null;
    try { canvas.releasePointerCapture(pid); } catch (err) { /* ignore */ }
    if (response) activate(response);
    app.hoverButton = (e.pointerType === "mouse" && app.pointer.inside) ? hoverAt(p.x, p.y) : null;
    syncCursor();
  }

  function onPointerCancel(e) {
    if (app.pointer.pointerId === e.pointerId) resetPointer();
  }

  function onPointerLeave() {
    if (app.pointer.pointerId === null) {
      app.pointer.inside = false;
      app.hoverButton = null;
      syncCursor();
    }
  }

  function onPointerEnter(e) {
    var p = toCanvas(e);
    app.pointer.x = p.x;
    app.pointer.y = p.y;
    app.pointer.inside = true;
    if (app.pointer.pointerId === null) app.hoverButton = hoverAt(p.x, p.y);
    syncCursor();
  }

  function onContextMenu(e) { e.preventDefault(); }

  function onKeyDown(e) {
    var k = e.code || e.key;
    if (GAME_KEYS[k]) e.preventDefault();
    if (e.repeat) {
      if (app.phase === "playing" && GAME_KEYS[k]) app.keys[k] = true;
      return;
    }
    Sound.unlock();
    if (k === "KeyM") {
      toggleMute();
      return;
    }
    var phase = app.phase;
    if (phase === "menu") {
      if (k === "Enter" || k === "NumpadEnter") activate("start");
      else if (k === "KeyL") activate("levels");
      else if (k === "KeyE" && app.progress.endlessUnlocked) activate("endless");
      return;
    }
    if (phase === "levels") {
      if (k === "Escape" || k === "Backspace") activate("back");
      return;
    }
    if (phase === "playing") {
      if (k === "Escape" || k === "KeyP") {
        pauseGame();
        return;
      }
      if (k === "KeyR") {
        restartCurrent();
        return;
      }
      if (GAME_KEYS[k]) app.keys[k] = true;
      return;
    }
    if (phase === "paused") {
      if (k === "Escape" || k === "KeyP" || k === "Enter") resumeGame();
      else if (k === "KeyR") restartCurrent();
      return;
    }
    if (phase === "win") {
      if (k === "Enter" || k === "NumpadEnter") nextLevel();
      else if (k === "KeyR") restartCurrent();
      return;
    }
    if (phase === "crash") {
      if (k === "Enter" || k === "NumpadEnter" || k === "KeyR") restartCurrent();
      return;
    }
    if (phase === "gameover") {
      if (k === "Enter" || k === "NumpadEnter") activate("again");
      else if (k === "Escape") activate("menu");
    }
  }

  function onKeyUp(e) {
    var k = e.code || e.key;
    if (app.keys[k]) delete app.keys[k];
  }

  function onVisibility() {
    if (document.hidden && app.phase === "playing") pauseGame();
  }

  function onWindowBlur() {
    if (app.phase === "playing") pauseGame();
  }

  function init() {
    canvas = document.getElementById("game");
    if (!canvas) return;
    ctx = canvas.getContext("2d");
    if (!ctx) return;

    canvas.addEventListener("pointerdown", onPointerDown);
    canvas.addEventListener("pointermove", onPointerMove);
    canvas.addEventListener("pointerup", onPointerUp);
    canvas.addEventListener("pointercancel", onPointerCancel);
    canvas.addEventListener("pointerleave", onPointerLeave);
    canvas.addEventListener("pointerenter", onPointerEnter);
    canvas.addEventListener("contextmenu", onContextMenu);
    root.addEventListener("keydown", onKeyDown);
    root.addEventListener("keyup", onKeyUp);
    root.addEventListener("blur", resetInput);
    root.addEventListener("blur", onWindowBlur);
    document.addEventListener("visibilitychange", onVisibility);

    if (!raf) raf = root.requestAnimationFrame(frame);
  }

  DB.version = "1.1.1";
  DB.app = app;
  DB.getButtons = getButtons;
  DB.startLevel = startLevel;
  DB.startEndless = startEndless;
  DB.nextLevel = nextLevel;
  DB.activate = activate;
  DB.toggleMute = toggleMute;
  DB.resumeIndex = resumeIndex;
  DB.toast = toast;

  if (typeof document !== "undefined") {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
    else init();
  }
})(typeof globalThis !== "undefined" ? globalThis : this);
