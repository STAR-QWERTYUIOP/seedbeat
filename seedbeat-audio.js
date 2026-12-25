// Seedbeat — Web Audio synth engine + lookahead scheduler
(function (G) {
  'use strict';
  var PRESETS = {
    lofi: { lead: { w: 'triangle', det: 6, cut: 1800, q: 1, a: .01, r: .35, g: .22 }, pad: { w: 'sine', det: 8, cut: 1200, g: .07 }, bass: { w: 'sine', cut: 600, g: .5 }, delay: .3, fb: .3, rev: 2.2, wet: .35, crush: true, kit: 'soft' },
    synthwave: { lead: { w: 'sawtooth', det: 12, cut: 3200, q: 4, a: .02, r: .4, g: .12 }, pad: { w: 'sawtooth', det: 14, cut: 1500, g: .045 }, bass: { w: 'sawtooth', cut: 700, q: 6, g: .28 }, delay: .375, fb: .4, rev: 3, wet: .4, kit: 'gated' },
    chiptune: { lead: { w: 'square', det: 0, cut: 9000, q: 0, a: .001, r: .08, g: .1, vib: 6 }, pad: { w: 'square', det: 0, cut: 3000, g: .025, arp: true }, bass: { w: 'triangle', cut: 4000, g: .45 }, delay: .25, fb: .15, rev: .6, wet: .1, kit: 'chip' },
    funk: { lead: { w: 'square', det: 4, cut: 2400, q: 8, a: .005, r: .15, g: .12, env: 1 }, pad: { w: 'triangle', det: 6, cut: 2200, g: .06, stab: true }, bass: { w: 'sawtooth', cut: 900, q: 10, g: .32, env: 1 }, delay: .2, fb: .2, rev: 1.2, wet: .2, kit: 'tight' },
    house: { lead: { w: 'sawtooth', det: 10, cut: 2600, q: 3, a: .005, r: .2, g: .1 }, pad: { w: 'sawtooth', det: 10, cut: 1800, g: .05, stab: true }, bass: { w: 'square', cut: 500, q: 4, g: .3 }, delay: .375, fb: .35, rev: 2, wet: .3, kit: 'club' },
    dnb: { lead: { w: 'sawtooth', det: 18, cut: 4000, q: 2, a: .01, r: .25, g: .09 }, pad: { w: 'sine', det: 10, cut: 2500, g: .06 }, bass: { w: 'sawtooth', cut: 400, q: 12, g: .4, wob: 1 }, delay: .1875, fb: .3, rev: 2.5, wet: .3, kit: 'break' },
    rock: { lead: { w: 'sawtooth', det: 20, cut: 2800, q: 1, a: .005, r: .2, g: .11, dist: 30 }, pad: { w: 'sawtooth', det: 25, cut: 1600, g: .05, dist: 40 }, bass: { w: 'sawtooth', cut: 800, g: .32 }, delay: .25, fb: .15, rev: 1.5, wet: .2, kit: 'acoustic' },
    jazzhop: { lead: { w: 'sine', det: 3, cut: 3000, q: 0, a: .005, r: .6, g: .2, fm: 1 }, pad: { w: 'triangle', det: 5, cut: 1600, g: .07 }, bass: { w: 'sine', cut: 500, g: .55 }, delay: .33, fb: .25, rev: 2, wet: .3, crush: true, kit: 'soft' },
    trap: { lead: { w: 'triangle', det: 7, cut: 5000, q: 1, a: .01, r: .3, g: .16, bell: 1 }, pad: { w: 'sawtooth', det: 12, cut: 900, g: .04 }, bass: { w: 'sine', cut: 300, g: .7, glide: 1, long: 1 }, delay: .25, fb: .3, rev: 2.5, wet: .3, kit: '808' },
    orchestral: { lead: { w: 'sawtooth', det: 9, cut: 1800, q: 0, a: .08, r: .6, g: .1, vib: 5 }, pad: { w: 'sawtooth', det: 12, cut: 1100, g: .06, slow: 1 }, bass: { w: 'sawtooth', cut: 600, g: .3 }, delay: .5, fb: .15, rev: 4, wet: .5, kit: 'timpani' },
    ambient: { lead: { w: 'sine', det: 5, cut: 2400, q: 0, a: .15, r: 1.5, g: .15 }, pad: { w: 'triangle', det: 12, cut: 1400, g: .08, slow: 1 }, bass: { w: 'sine', cut: 300, g: .35 }, delay: .5, fb: .5, rev: 5, wet: .6, kit: 'soft' },
    piano: { lead: { w: 'triangle', det: 3, cut: 4200, q: 0, a: .003, r: .6, g: .26, piano: 1 }, pad: { w: 'triangle', det: 2, cut: 2400, g: .07, broken: 1 }, bass: { w: 'triangle', cut: 1100, g: .42, piano: 1 }, delay: .5, fb: .12, rev: 2.6, wet: .32, kit: 'soft' },
    metal: { lead: { w: 'sawtooth', det: 25, cut: 3500, q: 2, a: .003, r: .15, g: .08, dist: 80 }, pad: { w: 'sawtooth', det: 30, cut: 1400, g: .04, dist: 80 }, bass: { w: 'sawtooth', cut: 900, g: .28, dist: 20 }, delay: .2, fb: .1, rev: 1.6, wet: .2, kit: 'metal' }
  };
  function mtof(m) { return 440 * Math.pow(2, (m - 69) / 12); }
  var noiseBuf = null, curves = {};
  function distCurve(k) {
    if (curves[k]) return curves[k];
    var n = 1024, c = new Float32Array(n);
    for (var i = 0; i < n; i++) { var x = i * 2 / n - 1; c[i] = (3 + k) * x * 20 * Math.PI / 180 / (Math.PI + k * Math.abs(x)); }
    return (curves[k] = c);
  }
  function impulse(ctx, secs) {
    // deterministic decaying noise impulse
    var len = Math.floor(ctx.sampleRate * secs), b = ctx.createBuffer(2, len, ctx.sampleRate);
    var r = G.SeedGen.RNG(1234 + Math.round(secs * 10));
    for (var ch = 0; ch < 2; ch++) { var d = b.getChannelData(ch); for (var i = 0; i < len; i++) d[i] = (r.f() * 2 - 1) * Math.pow(1 - i / len, 2.5); }
    return b;
  }

  function Engine() { this.ctx = null; this.master = null; this.volume = 0.8; }
  Engine.prototype.init = function () {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return this.ctx; }
    var AC = G.AudioContext || G.webkitAudioContext; if (!AC) return null;
    var ctx = this.ctx = new AC();
    this.master = ctx.createGain(); this.master.gain.value = this.volume;
    var comp = ctx.createDynamicsCompressor(); comp.threshold.value = -12; comp.ratio.value = 4;
    this.master.connect(comp); comp.connect(ctx.destination);
    var len = ctx.sampleRate; noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
    var r = G.SeedGen.RNG(99), d = noiseBuf.getChannelData(0); for (var i = 0; i < len; i++) d[i] = r.f() * 2 - 1;
    return ctx;
  };
  Engine.prototype.setVolume = function (v) { this.volume = v; if (this.master) this.master.gain.setTargetAtTime(v, this.ctx.currentTime, 0.05); };

  // A Player plays one song from an offset; owns its own bus for clean stop.
  function Player(engine, song) {
    this.e = engine; this.song = song; this.p = PRESETS[song.meta.style] || PRESETS.lofi;
    var ctx = engine.ctx;
    this.bus = ctx.createGain(); this.bus.connect(engine.master);
    this.dry = ctx.createGain(); this.dry.connect(this.bus);
    this.fxIn = ctx.createGain();
    var del = ctx.createDelay(1.5); del.delayTime.value = Math.min(1.4, this.p.delay * song.spb * 4 / 2);
    var fb = ctx.createGain(); fb.gain.value = this.p.fb; var dl = ctx.createBiquadFilter(); dl.frequency.value = 3000;
    this.fxIn.connect(del); del.connect(dl); dl.connect(fb); fb.connect(del);
    var dg = ctx.createGain(); dg.gain.value = 0.35; dl.connect(dg); dg.connect(this.bus);
    var conv = ctx.createConvolver(); conv.buffer = impulse(ctx, this.p.rev);
    var rg = ctx.createGain(); rg.gain.value = this.p.wet; this.revIn = ctx.createGain();
    this.revIn.connect(conv); conv.connect(rg); rg.connect(this.bus); this.fxIn.connect(this.revIn);
    if (this.p.crush) { var lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 5200; this.dry.disconnect(); this.dry.connect(lp); lp.connect(this.bus); }
    this.idx = 0; this.timer = null; this.startAt = 0; this.from = 0; this.lastBass = null;
  }
  Player.prototype.start = function (fromSec, delay) {
    var ctx = this.e.ctx; this.from = fromSec || 0; this.startAt = ctx.currentTime + (delay || 0.1);
    var ev = this.song.events; this.idx = 0; while (this.idx < ev.length && ev[this.idx].t < this.from) this.idx++;
    var self = this; this.tick(); this.timer = setInterval(function () { self.tick(); }, 25);
  };
  Player.prototype.songTime = function () { return this.e.ctx.currentTime - this.startAt + this.from; };
  Player.prototype.tick = function () {
    var ctx = this.e.ctx, ev = this.song.events, horizon = ctx.currentTime + 0.15;
    while (this.idx < ev.length) {
      var e = ev[this.idx], when = this.startAt + (e.t - this.from);
      if (when > horizon) break;
      if (when >= ctx.currentTime - 0.02) this.play(e, Math.max(when, ctx.currentTime));
      this.idx++;
    }
  };
  Player.prototype.stop = function (fade) {
    clearInterval(this.timer); this.timer = null;
    var ctx = this.e.ctx, b = this.bus, f = fade || 0.08;
    try { b.gain.cancelScheduledValues(ctx.currentTime); b.gain.setValueAtTime(b.gain.value, ctx.currentTime); b.gain.linearRampToValueAtTime(0, ctx.currentTime + f); } catch (x) {}
    setTimeout(function () { try { b.disconnect(); } catch (x) {} }, f * 1000 + 600);
  };
  Player.prototype.suspendable = true;
  // a hit: play the note's own sound, on its beat if you were early, right away if you were late
  Player.prototype.hitPlay = function (e) { if (!e || !this.timer) return; var ctx = this.e.ctx, when = this.startAt + (e.t - this.from); this.play(e, Math.max(ctx.currentTime, Math.min(when, ctx.currentTime + 0.12)), true); };

  Player.prototype.play = function (e, t, force) {
    if (!force && this.owned && this.owned.has(e)) return; // the player plays this one by hitting its note
    switch (e.type) {
      case 'kick': return this.kick(t, e.vel);
      case 'snare': return this.snare(t, e.vel);
      case 'hat': return this.hat(t, e.vel, 0.04);
      case 'ohat': return this.hat(t, e.vel, 0.25);
      case 'crash': return this.hat(t, e.vel, 1.2, 4000);
      case 'bass': return this.bass(t, e);
      case 'lead': return this.lead(t, e);
      case 'chord': return this.chord(t, e);
    }
  };
  Player.prototype.out = function (node, send) {
    node.connect(this.dry); if (send) { var g = this.e.ctx.createGain(); g.gain.value = send; node.connect(g); g.connect(this.fxIn); }
  };
  Player.prototype.kick = function (t, v) {
    var ctx = this.e.ctx, kit = this.p.kit, o = ctx.createOscillator(), g = ctx.createGain();
    var f0 = kit === '808' ? 120 : kit === 'chip' ? 200 : kit === 'metal' ? 180 : kit === 'timpani' ? 110 : 150;
    var dec = kit === '808' ? 0.9 : kit === 'timpani' ? 0.8 : kit === 'metal' ? 0.15 : 0.35;
    var f1 = kit === 'timpani' ? 70 : 42;
    o.type = kit === 'chip' ? 'square' : 'sine';
    o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + 0.08);
    g.gain.setValueAtTime(v * 0.9, t); g.gain.exponentialRampToValueAtTime(0.001, t + dec);
    o.connect(g); this.out(g, kit === 'timpani' ? 0.4 : 0); o.start(t); o.stop(t + dec + 0.02);
    if (kit === 'metal' || kit === 'acoustic' || kit === 'club') this.noise(t, v * 0.25, 0.02, 'highpass', 3000, 0);
  };
  Player.prototype.noise = function (t, v, dur, type, freq, send) {
    var ctx = this.e.ctx, s = ctx.createBufferSource(); s.buffer = noiseBuf;
    var f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; var g = ctx.createGain();
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(f); f.connect(g); this.out(g, send); s.start(t, (t * 7.3) % 0.5); s.stop(t + dur + 0.02);
  };
  Player.prototype.snare = function (t, v) {
    var kit = this.p.kit, ctx = this.e.ctx;
    if (kit === 'timpani') { this.noise(t, v * 0.35, 0.5, 'bandpass', 900, 0.6); return; }
    if (kit === 'chip') { this.noise(t, v * 0.4, 0.09, 'highpass', 1500, 0); return; }
    var dur = kit === 'gated' ? 0.32 : kit === 'soft' ? 0.14 : kit === '808' ? 0.12 : 0.2;
    this.noise(t, v * (kit === 'soft' ? 0.3 : 0.5), dur, kit === '808' ? 'highpass' : 'bandpass', kit === '808' ? 2000 : 1800, kit === 'gated' ? 0.6 : 0.2);
    var o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(220, t); o.frequency.exponentialRampToValueAtTime(140, t + 0.05);
    g.gain.setValueAtTime(v * 0.35, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.1); o.connect(g); this.out(g, 0); o.start(t); o.stop(t + 0.12);
  };
  Player.prototype.hat = function (t, v, dur, f) {
    var kit = this.p.kit; var vol = kit === 'soft' ? 0.12 : kit === 'chip' ? 0.1 : 0.16;
    this.noise(t, v * vol, dur, 'highpass', f || (kit === 'soft' ? 6000 : 8000), dur > 0.5 ? 0.3 : 0.05);
  };
  Player.prototype.voice = function (t, midi, dur, s, vel, send) {
    var ctx = this.e.ctx, f = mtof(midi), filt = ctx.createBiquadFilter(), g = ctx.createGain();
    filt.type = 'lowpass'; filt.Q.value = s.q || 0.7;
    var a = s.a || 0.005, r = s.r || 0.2, peak = (s.g || 0.1) * vel;
    if (s.env) { filt.frequency.setValueAtTime(s.cut * 2.5, t); filt.frequency.exponentialRampToValueAtTime(s.cut * 0.4, t + Math.max(0.05, dur)); }
    else filt.frequency.value = s.cut;
    if (s.wob) { var lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 1 / (this.song.spb / 2); lg.gain.value = s.cut * 0.8; lfo.connect(lg); lg.connect(filt.frequency); lfo.start(t); lfo.stop(t + dur + r); }
    var end;
    if (s.piano) { // struck string: fast hit, quick drop, long fade; brighter at the start
      var ring = Math.min(3.5, 0.6 + Math.max(dur, 0.3) + (84 - midi) * 0.03);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + 0.004); g.gain.exponentialRampToValueAtTime(peak * 0.3, t + 0.22); g.gain.exponentialRampToValueAtTime(0.0001, t + ring);
      filt.frequency.setValueAtTime(s.cut * 1.6, t); filt.frequency.exponentialRampToValueAtTime(s.cut * 0.5, t + ring * 0.6); end = t + ring + 0.05;
      var h2 = ctx.createOscillator(), hg = ctx.createGain(); h2.type = 'sine'; h2.frequency.value = f * 2.005; hg.gain.setValueAtTime(peak * 0.35, t); hg.gain.exponentialRampToValueAtTime(0.0001, t + ring * 0.5); h2.connect(hg); hg.connect(g); h2.start(t); h2.stop(end);
    } else {
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + a);
    g.gain.setValueAtTime(peak, t + Math.max(a, dur)); g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(a, dur) + r);
    end = t + Math.max(a, dur) + r + 0.05; }
    var dets = s.det ? [-s.det, s.det] : [0];
    var pre = filt;
    if (s.dist) { var ws = ctx.createWaveShaper(); ws.curve = distCurve(s.dist); ws.oversample = '2x'; ws.connect(filt); pre = ws; }
    for (var i = 0; i < dets.length; i++) {
      var o = ctx.createOscillator(); o.type = s.w; o.frequency.value = f; o.detune.value = dets[i];
      if (s.vib) { var vl = ctx.createOscillator(), vg = ctx.createGain(); vl.frequency.value = s.vib; vg.gain.value = 12; vl.connect(vg); vg.connect(o.detune); vl.start(t + 0.1); vl.stop(end); }
      if (s.fm) { var m = ctx.createOscillator(), mg = ctx.createGain(); m.frequency.value = f * 2; mg.gain.setValueAtTime(f * 1.2, t); mg.gain.exponentialRampToValueAtTime(1, t + 0.4); m.connect(mg); mg.connect(o.frequency); m.start(t); m.stop(end); }
      if (s.glide && this.lastBass) { o.frequency.setValueAtTime(mtof(this.lastBass), t); o.frequency.exponentialRampToValueAtTime(f, t + 0.06); }
      o.connect(pre); o.start(t); o.stop(end);
    }
    if (s.bell) { var b = ctx.createOscillator(), bg = ctx.createGain(); b.type = 'sine'; b.frequency.value = f * 4; bg.gain.setValueAtTime(peak * 0.5, t); bg.gain.exponentialRampToValueAtTime(0.0001, t + 0.3); b.connect(bg); bg.connect(g); b.start(t); b.stop(t + 0.35); }
    filt.connect(g); this.out(g, send);
  };
  Player.prototype.lead = function (t, e) { this.voice(t, e.midi + 12, e.dur, this.p.lead, e.vel, 0.6); };
  Player.prototype.bass = function (t, e) {
    var s = this.p.bass; var d = s.long ? e.dur * 2.5 : e.dur;
    this.voice(t, e.midi, d, { w: s.w, cut: s.cut, q: s.q, g: s.g, a: 0.004, r: 0.08, piano: s.piano, env: s.env, wob: s.wob, glide: s.glide, dist: s.dist }, e.vel, 0);
    this.lastBass = e.midi;
  };
  Player.prototype.chord = function (t, e) {
    var s = this.p.pad, self = this, spb = this.song.spb;
    if (s.broken) { var ord = [0, 2, 1, 3, 2, 1]; for (var j = 0; j < 6; j++) this.voice(t + j * spb * 2 / 3, e.notes[ord[j]], spb * 1.5, { w: s.w, det: s.det, cut: s.cut, g: s.g * 1.6, piano: 1 }, e.vel * (j ? 0.8 : 1), 0.5); return; }
    if (s.arp) { for (var i = 0; i < 8; i++) this.voice(t + i * spb / 2, e.notes[i % 4] + 12, spb / 2 * 0.8, { w: s.w, cut: s.cut, g: s.g * 1.4, a: .002, r: .05 }, e.vel, 0.2); return; }
    if (s.stab) { [0, 1.5, 3].forEach(function (b) { e.notes.forEach(function (n) { self.voice(t + b * spb, n, spb * 0.3, { w: s.w, cut: s.cut, det: s.det, g: s.g, a: .005, r: .12 }, e.vel, 0.4); }); }); return; }
    e.notes.forEach(function (n) { self.voice(t, n, e.dur * 0.85, { w: s.w, det: s.det, cut: s.cut, g: s.g, a: s.slow ? 0.6 : 0.08, r: s.slow ? 1.2 : 0.4, dist: s.dist }, e.vel, 0.7); });
  };

  // UI blips
  Engine.prototype.blip = function (freq, dur, vol) {
    if (!this.ctx) return; var c = this.ctx, o = c.createOscillator(), g = c.createGain(), t = c.currentTime;
    o.type = 'sine'; o.frequency.value = freq; g.gain.setValueAtTime(vol || 0.05, t); g.gain.exponentialRampToValueAtTime(0.0001, t + (dur || 0.08));
    o.connect(g); g.connect(this.master); o.start(t); o.stop(t + (dur || 0.08) + 0.02);
  };
  G.SeedAudio = { Engine: Engine, Player: Player, PRESETS: PRESETS };
})(window);
