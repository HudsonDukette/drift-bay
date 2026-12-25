/*
 * Drift Bay - generated WebAudio sound. No audio files.
 */
(function (root) {
  "use strict";

  var DB = root.DriftBay;
  var ctx = null;
  var master = null;
  var hissGain = null;
  var hissFilter = null;
  var muted = false;
  var thrustState = false;
  var noiseBuffer = null;

  function ensure() {
    if (ctx) return true;
    var AC = root.AudioContext || root.webkitAudioContext;
    if (!AC) return false;
    try {
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 0.5;
      master.connect(ctx.destination);

      var len = Math.floor(ctx.sampleRate * 1.5);
      noiseBuffer = ctx.createBuffer(1, len, ctx.sampleRate);
      var data = noiseBuffer.getChannelData(0);
      for (var i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;

      var src = ctx.createBufferSource();
      src.buffer = noiseBuffer;
      src.loop = true;
      hissFilter = ctx.createBiquadFilter();
      hissFilter.type = "bandpass";
      hissFilter.frequency.value = 1500;
      hissFilter.Q.value = 0.7;
      hissGain = ctx.createGain();
      hissGain.gain.value = 0;
      src.connect(hissFilter);
      hissFilter.connect(hissGain);
      hissGain.connect(master);
      src.start();
      return true;
    } catch (err) {
      ctx = null;
      return false;
    }
  }

  function unlock() {
    if (!ensure()) return;
    if (ctx.state === "suspended") {
      try { ctx.resume(); } catch (err) { /* audio stays suspended */ }
    }
  }

  function setMuted(value) {
    muted = !!value;
    if (master && ctx) {
      master.gain.setTargetAtTime(muted ? 0 : 0.5, ctx.currentTime, 0.025);
    }
  }

  function setThrust(active, level, braking) {
    active = !!active;
    if (!ctx || !hissGain) {
      thrustState = active;
      return;
    }
    if (active === thrustState && level === setThrust._level) return;
    thrustState = active;
    setThrust._level = level;
    var gain = active ? 0.085 * (level || 1) : 0;
    try {
      hissGain.gain.setTargetAtTime(muted ? 0 : gain, ctx.currentTime, 0.04);
      hissFilter.frequency.setTargetAtTime(active ? 1350 + 420 * (level || 1) : 1500, ctx.currentTime, 0.06);
    } catch (err) { /* ignore */ }
  }

  function tone(freq, start, dur, type, gainValue, endFreq) {
    if (!ctx || !master || muted) return;
    try {
      var t0 = ctx.currentTime + start;
      var osc = ctx.createOscillator();
      var g = ctx.createGain();
      osc.type = type || "sine";
      osc.frequency.setValueAtTime(freq, t0);
      if (endFreq) osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t0 + dur);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gainValue), t0 + Math.min(0.02, dur * 0.25));
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(g);
      g.connect(master);
      osc.start(t0);
      osc.stop(t0 + dur + 0.03);
    } catch (err) { /* ignore */ }
  }

  function noise(start, dur, gainValue, filterType, cutoff) {
    if (!ctx || !master || !noiseBuffer || muted) return;
    try {
      var t0 = ctx.currentTime + start;
      var src = ctx.createBufferSource();
      src.buffer = noiseBuffer;
      var f = ctx.createBiquadFilter();
      f.type = filterType || "lowpass";
      f.frequency.value = cutoff || 500;
      var g = ctx.createGain();
      g.gain.setValueAtTime(Math.max(0.0002, gainValue), t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      src.connect(f);
      f.connect(g);
      g.connect(master);
      src.start(t0);
      src.stop(t0 + dur + 0.03);
    } catch (err) { /* ignore */ }
  }

  function dock() {
    tone(92, 0, 0.22, "triangle", 0.34, 58);
    tone(146, 0, 0.1, "square", 0.07, 110);
    noise(0, 0.12, 0.2, "lowpass", 520);
    tone(1250, 0.075, 0.045, "square", 0.045, 900);
    noise(0.075, 0.04, 0.07, "highpass", 2400);
  }

  function hull() {
    tone(64, 0, 0.3, "sine", 0.38, 36);
    tone(112, 0, 0.12, "sawtooth", 0.07, 48);
    noise(0, 0.22, 0.24, "lowpass", 380);
  }

  function chime() {
    tone(523.25, 0.0, 0.34, "triangle", 0.11);
    tone(659.25, 0.11, 0.34, "triangle", 0.105);
    tone(783.99, 0.22, 0.5, "triangle", 0.11);
    tone(1046.5, 0.34, 0.42, "sine", 0.04);
  }

  function tick() {
    tone(760, 0, 0.035, "square", 0.025, 680);
  }

  DB.Sound = {
    unlock: unlock,
    setMuted: setMuted,
    setThrust: setThrust,
    dock: dock,
    hull: hull,
    chime: chime,
    tick: tick,
    isReady: function () { return !!ctx; }
  };
})(typeof globalThis !== "undefined" ? globalThis : this);
