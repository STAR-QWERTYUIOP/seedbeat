// Seedbeat — deterministic song + chart generator (no Math.random here)
(function (G) {
  'use strict';
  function mulberry32(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      var t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function hashStr(s) {
    var h = 2166136261 >>> 0;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    return h >>> 0;
  }
  function RNG(seed) {
    var r = mulberry32(seed >>> 0);
    return {
      f: r,
      i: function (a, b) { return a + Math.floor(r() * (b - a + 1)); },
      pick: function (arr) { return arr[Math.floor(r() * arr.length)]; },
      chance: function (p) { return r() < p; }
    };
  }

  var STYLES = [
    { id: 'lofi', name: 'Lo-fi', bpm: [70, 90], swing: 0.12, scales: ['dorian', 'minor', 'major7'], artist: ['Paper Moth', 'Slow Kettle', 'Rainroom', 'Moss Tapes'], hue: 28 },
    { id: 'synthwave', name: 'Synthwave', bpm: [96, 118], swing: 0, scales: ['minor', 'aeolian', 'dorian'], artist: ['Neon Coast', 'Chrome Sunset', 'Vector Bloom', 'Night Drive 86'], hue: 315 },
    { id: 'chiptune', name: 'Chiptune', bpm: [130, 160], swing: 0, scales: ['major', 'minor', 'mixolydian'], artist: ['Bitkid', 'Cartridge Cat', 'Pixel Orchard', '8-Lane'], hue: 140 },
    { id: 'funk', name: 'Funk', bpm: [98, 116], swing: 0.08, scales: ['mixolydian', 'dorian', 'minorPent'], artist: ['The Velvet Hinges', 'Brass Lantern', 'Goldtooth Groove'], hue: 42 },
    { id: 'house', name: 'House', bpm: [120, 126], swing: 0.04, scales: ['minor', 'dorian', 'major'], artist: ['Deep Cellar', 'Club Sienna', 'Warehouse Bloom'], hue: 200 },
    { id: 'dnb', name: 'Drum & Bass', bpm: [168, 176], swing: 0, scales: ['minor', 'phrygian', 'aeolian'], artist: ['Fracture Lane', 'Subtide', 'Breakline Ghost'], hue: 172 },
    { id: 'rock', name: 'Rock', bpm: [110, 140], swing: 0, scales: ['minorPent', 'mixolydian', 'major'], artist: ['Loose Gravel', 'The Static Hearts', 'Iron Meadow'], hue: 8 },
    { id: 'jazzhop', name: 'Jazz-hop', bpm: [80, 95], swing: 0.16, scales: ['dorian', 'major7', 'minor'], artist: ['Blue Saucer', 'Late Tram', 'Velour Keys'], hue: 220 },
    { id: 'trap', name: 'Trap', bpm: [130, 150], swing: 0, scales: ['minor', 'phrygian', 'harmonicMinor'], artist: ['Lil Vapor', 'Codeine Comet', 'Smoke Arcade'], hue: 270 },
    { id: 'orchestral', name: 'Orchestral', bpm: [84, 112], swing: 0, scales: ['minor', 'harmonicMinor', 'major'], artist: ['Aurelian Ensemble', 'Hollow Choir', 'North Hall Strings'], hue: 48 },
    { id: 'ambient', name: 'Ambient', bpm: [64, 84], swing: 0, scales: ['major', 'lydian', 'majorPent'], artist: ['Glass Tide', 'Soft Atlas', 'Low Cloud'], hue: 185 },
    { id: 'piano', name: 'Piano', bpm: [66, 100], swing: 0.06, scales: ['major', 'minor', 'major7', 'dorian', 'lydian'], artist: ['Ivory Window', 'Felt & Hammer', 'Late Recital', 'Quiet Keys', 'Morning Study'], hue: 35 },
    { id: 'metal', name: 'Metal', bpm: [150, 190], swing: 0, scales: ['phrygian', 'minor', 'harmonicMinor'], artist: ['Graveforge', 'Ashen Throne', 'Black Anvil'], hue: 0 }
  ];
  var SCALES = {
    major: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 10], aeolian: [0, 2, 3, 5, 7, 8, 10],
    dorian: [0, 2, 3, 5, 7, 9, 10], mixolydian: [0, 2, 4, 5, 7, 9, 10], phrygian: [0, 1, 3, 5, 7, 8, 10],
    lydian: [0, 2, 4, 6, 7, 9, 11], harmonicMinor: [0, 2, 3, 5, 7, 8, 11], major7: [0, 2, 4, 5, 7, 9, 11],
    minorPent: [0, 3, 5, 7, 10], majorPent: [0, 2, 4, 7, 9]
  };
  var KEYS = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
  var PROGS = [[0, 5, 3, 4], [0, 3, 4, 3], [0, 4, 5, 3], [5, 3, 0, 4], [0, 2, 5, 4], [0, 5, 1, 4], [1, 4, 0, 0], [0, 6, 5, 6], [0, 3, 0, 4]];
  var ADJ = ['Neon', 'Rust', 'Velvet', 'Hollow', 'Paper', 'Silver', 'Midnight', 'Amber', 'Static', 'Golden', 'Quiet', 'Electric', 'Broken', 'Lucky', 'Frozen', 'Copper', 'Wild', 'Distant', 'Sunken', 'Crimson', 'Lunar', 'Cobalt', 'Faded', 'Burning', 'Glass', 'Secret', 'Rapid', 'Soft', 'Iron', 'Honey'];
  var NOUN = ['Harbor', 'Lullaby', 'Engine', 'Garden', 'Signal', 'Avenue', 'Comet', 'Orchard', 'Tide', 'Circuit', 'Lantern', 'Mirage', 'Parade', 'Cascade', 'Horizon', 'Echo', 'Arcade', 'Meadow', 'Spiral', 'Voltage', 'Kingdom', 'Pulse', 'Postcard', 'Satellite', 'Fountain', 'Bloom', 'Highway', 'Riddle', 'Ember', 'Waltz'];

  function styleById(id) { for (var i = 0; i < STYLES.length; i++) if (STYLES[i].id === id) return STYLES[i]; return STYLES[0]; }

  // Song metadata (cheap) — derived from seed
  function songSeed(n) { return (Math.imul(n + 1, 2654435761) ^ 0x5EEDBEA7) >>> 0; }
  function meta(seed, over) {
    var r = RNG(seed ^ 0xA5A5);
    var st = over && over.style ? styleById(over.style) : STYLES.filter(function (x) { return x.id !== 'piano'; })[seed % 12];
    var bpm = over && over.bpm ? over.bpm : r.i(st.bpm[0], st.bpm[1]);
    var name = (over && over.name) || (r.pick(ADJ) + ' ' + r.pick(NOUN));
    var m = {
      seed: seed, style: st.id, styleName: st.name, hue: st.hue, bpm: bpm,
      key: r.i(0, 11), scale: r.pick(st.scales), name: name, artist: r.pick(st.artist),
      lengthSec: over && over.len ? over.len : r.i(90, 180)
    };
    m.keyName = KEYS[m.key] + ' ' + m.scale.replace('major7', 'major').replace('Pent', ' pent').replace('harmonicMinor', 'harm. minor');
    m.diffs = estimateDiffs(m);
    return m;
  }
  function estimateDiffs(m) {
    var b = m.bpm / 30; var base = { lofi: 0, ambient: -1, piano: -1, jazzhop: 0, synthwave: 1, house: 1, funk: 1, orchestral: 1, rock: 2, chiptune: 2, trap: 2, dnb: 3, metal: 3 }[m.style] || 0;
    var lv = Math.round(b + base);
    return [Math.max(1, lv - 3), Math.max(2, lv - 1), lv + 1, lv + 3].map(function (x) { return Math.min(15, x); });
  }

  // Arrangement
  var ARR_SECTIONS = ['intro', 'verse', 'build', 'chorus', 'drop', 'bridge', 'outro'];
  function arrangement(r, bars) {
    var plan = [['intro', 4], ['verse', 8], ['build', 4], ['chorus', 8], ['verse', 8], ['build', 4], ['drop', 8], ['bridge', 8], ['chorus', 8], ['drop', 8], ['outro', 4]];
    if (r.chance(0.4)) plan.splice(4, 0, ['chorus', 8]);
    var out = [], used = 0;
    for (var i = 0; i < plan.length && used < bars; i++) {
      var len = Math.min(plan[i][1], bars - used);
      if (i < plan.length - 1 && bars - used - len < 4 && bars - used - len > 0) len = bars - used - 4 > 0 ? len : bars - used;
      out.push({ type: plan[i][0], start: used, bars: len }); used += len;
    }
    while (used < bars) { out.splice(out.length - 1, 0, { type: r.pick(['verse', 'chorus', 'drop']), start: used, bars: Math.min(8, bars - used) }); used += Math.min(8, bars - used); }
    // fix starts
    var s = 0; out.forEach(function (x) { x.start = s; s += x.bars; });
    if (out[out.length - 1].type !== 'outro') out[out.length - 1].type = 'outro';
    return out;
  }
  var ENERGY = { intro: 0.35, verse: 0.6, build: 0.7, chorus: 0.9, drop: 1, bridge: 0.45, outro: 0.3 };

  function drumPattern(st, r, variant) {
    // 16 steps; returns {k:[],s:[],h:[],o:[]} with velocities
    var k = new Array(16).fill(0), s = new Array(16).fill(0), h = new Array(16).fill(0), o = new Array(16).fill(0);
    var id = st.id;
    function set(a, steps, v) { steps.forEach(function (i) { a[i] = v; }); }
    if (id === 'house') { set(k, [0, 4, 8, 12], 1); set(s, [4, 12], 0.6); set(o, [2, 6, 10, 14], 0.6); set(h, [0, 1, 3, 4, 5, 7, 8, 9, 11, 12, 13, 15], 0.3); }
    else if (id === 'dnb') { set(k, [0, 10], 1); set(s, [4, 12], 1); set(h, [0, 2, 4, 6, 8, 10, 12, 14], 0.4); if (variant) set(k, [0, 6, 10], 1); }
    else if (id === 'trap') { set(k, [0, 7, 11], 1); set(s, [8], 1); for (var i = 0; i < 16; i++) h[i] = 0.3; if (variant) set(k, [0, 3, 7, 10, 14], 0.9); }
    else if (id === 'metal') { for (var j = 0; j < 16; j += (variant ? 1 : 2)) k[j] = 0.9; set(s, [4, 12], 1); set(h, [0, 4, 8, 12], 0.5); }
    else if (id === 'rock') { set(k, [0, 6, 8], 1); set(s, [4, 12], 1); set(h, [0, 2, 4, 6, 8, 10, 12, 14], 0.45); if (variant) set(k, [0, 3, 8, 10], 1); }
    else if (id === 'funk') { set(k, [0, 3, 10], 1); set(s, [4, 12], 1); set(s, [7, 9, 15], 0.3); for (var q = 0; q < 16; q++) h[q] = q % 2 ? 0.25 : 0.45; }
    else if (id === 'piano') { set(k, [0], 0.35); set(h, [4, 12], 0.15); if (variant) set(k, [0, 10], 0.35); }
    else if (id === 'ambient') { set(k, [0], 0.6); set(h, [8], 0.2); if (variant) set(s, [12], 0.4); }
    else if (id === 'orchestral') { set(k, [0, 8], 0.8); if (variant) set(k, [0, 3, 6, 8, 11, 14], 0.8); set(s, [12], 0.5); }
    else if (id === 'chiptune') { set(k, [0, 8, 10], 1); set(s, [4, 12], 0.9); set(h, [0, 2, 4, 6, 8, 10, 12, 14], 0.35); }
    else { // lofi, jazzhop, synthwave
      set(k, id === 'synthwave' ? [0, 4, 8, 12] : [0, 7, 10], 1); set(s, [4, 12], 0.85); set(h, [0, 2, 4, 6, 8, 10, 12, 14], 0.35);
      if (variant) set(k, [0, 2, 7, 10], 1);
    }
    // seeded ghost variation
    for (var g = 0; g < 16; g++) if (!k[g] && !s[g] && r.chance(0.06)) s[g] = 0.25;
    return { k: k, s: s, h: h, o: o };
  }

  function makeMotif(r, len, scaleLen) {
    // rhythm (16th steps across 1 bar), degrees relative
    var steps = [], pos = 0;
    var durs = [1, 2, 2, 2, 3, 4];
    while (pos < 16) {
      var d = r.pick(durs); if (pos + d > 16) d = 16 - pos;
      if (r.chance(0.78)) steps.push({ p: pos, d: d });
      pos += d;
    }
    if (!steps.length) steps.push({ p: 0, d: 4 });
    var deg = 0;
    steps.forEach(function (n) { deg += r.pick([-2, -1, -1, 0, 1, 1, 2, 3, -3]); deg = Math.max(-3, Math.min(scaleLen + 2, deg)); n.deg = deg; });
    return steps;
  }

  function generate(m, tweak) {
    tweak = tweak || {};
    var r = RNG(m.seed);
    var st = styleById(m.style);
    var spb = 60 / m.bpm, step = spb / 4, bar = spb * 4;
    var bars = Math.max(16, Math.round(m.lengthSec / bar));
    bars = Math.ceil(bars / 4) * 4;
    var arr = arrangement(r, bars);
    var scale = SCALES[m.scale];
    var root = 48 + m.key; // C3
    var prog = r.pick(PROGS);
    var progB = r.pick(PROGS);
    var pats = [drumPattern(st, r, 0), drumPattern(st, r, 1)];
    var motifs = [makeMotif(r, 1, scale.length), makeMotif(r, 1, scale.length), makeMotif(r, 1, scale.length)];
    var bassStyle = r.i(0, 3);
    var events = []; // {t, type, midi?, dur?, vel, lane-hint}
    function deg2midi(d, oct) {
      var n = scale.length; var o = Math.floor(d / n); var i = ((d % n) + n) % n;
      return root + oct * 12 + o * 12 + scale[i];
    }
    var swing = st.swing;
    function stepT(b, s) { return b * bar + s * step + ((s % 2) ? swing * step * 2 : 0); }
    arr.forEach(function (sec) {
      var e = ENERGY[sec.type] * (tweak.energy || 1);
      for (var bi = 0; bi < sec.bars; bi++) {
        var b = sec.start + bi;
        var useB = (sec.type === 'bridge');
        var chordDeg = (useB ? progB : prog)[bi % 4];
        var pat = pats[(sec.type === 'drop' || sec.type === 'chorus') ? 1 : 0];
        // chords (pad)
        if (st.id !== 'metal' || sec.type === 'bridge' || sec.type === 'intro')
          events.push({ t: stepT(b, 0), type: 'chord', notes: [deg2midi(chordDeg, 1), deg2midi(chordDeg + 2, 1), deg2midi(chordDeg + 4, 1), deg2midi(chordDeg + 6, 1)], dur: bar * 0.98, vel: 0.5 + e * 0.3 });
        // drums
        var drumsOn = !(sec.type === 'intro' && bi < 2) && sec.type !== 'outro' || (sec.type === 'outro' && bi < 2);
        if (st.id === 'ambient' && sec.type !== 'drop' && sec.type !== 'chorus') drumsOn = drumsOn && bi % 2 === 0;
        if (drumsOn) for (var s = 0; s < 16; s++) {
          var sparse = e < 0.5;
          if (pat.k[s] && (!sparse || s % 8 === 0)) events.push({ t: stepT(b, s), type: 'kick', vel: pat.k[s] });
          if (pat.s[s] && (!sparse || pat.s[s] > 0.5)) events.push({ t: stepT(b, s), type: 'snare', vel: pat.s[s] });
          if (pat.h[s] && e > 0.4) events.push({ t: stepT(b, s), type: 'hat', vel: pat.h[s] });
          if (pat.o[s] && e > 0.6) events.push({ t: stepT(b, s), type: 'ohat', vel: pat.o[s] });
        }
        // build: snare roll
        if (sec.type === 'build' && bi === sec.bars - 1) for (var rs = 8; rs < 16; rs++) events.push({ t: stepT(b, rs), type: 'snare', vel: 0.3 + rs / 24, roll: 1 });
        // bass
        if (sec.type !== 'intro' || bi >= sec.bars / 2) {
          var bsteps = bassStyle === 0 ? [0, 8] : bassStyle === 1 ? [0, 3, 6, 10, 12] : bassStyle === 2 ? [0, 2, 4, 6, 8, 10, 12, 14] : [0, 6, 8, 11, 14];
          if (st.id === 'metal' || st.id === 'dnb') bsteps = [0, 2, 4, 6, 8, 10, 12, 14];
          if (st.id === 'ambient') bsteps = [0];
          bsteps.forEach(function (bs, k) {
            if (e < 0.5 && k % 2) return;
            var d = chordDeg + ((k === 3 && bassStyle === 1) ? 4 : 0) + (bassStyle === 3 && k === 2 ? 7 : 0);
            events.push({ t: stepT(b, bs), type: 'bass', midi: deg2midi(d, -1), dur: step * (st.id === 'ambient' ? 15 : 2), vel: 0.8 });
          });
        }
        // lead melody from motifs
        var leadOn = sec.type === 'verse' || sec.type === 'chorus' || sec.type === 'drop' || (sec.type === 'bridge' && bi % 2 === 0) || (sec.type === 'build' && bi % 2 === 0);
        if (leadOn) {
          var mi = sec.type === 'chorus' || sec.type === 'drop' ? 0 : sec.type === 'verse' ? 1 : 2;
          var mot = motifs[mi];
          var transp = (bi % 4 === 3) ? 1 : (bi % 4 === 2 ? -1 : 0);
          var oct = sec.type === 'drop' ? 3 : 2;
          mot.forEach(function (n, k) {
            if (sec.type === 'verse' && e < 0.7 && k % 3 === 2) return;
            events.push({ t: stepT(b, n.p), type: 'lead', midi: deg2midi(chordDeg + n.deg + transp, oct), dur: n.d * step * 0.92, vel: 0.7 });
          });
        }
        if (sec.type === 'drop' || sec.type === 'chorus') events.push({ t: stepT(b, 0), type: 'crash', vel: bi % 4 === 0 ? 0.6 : 0 });
      }
    });
    events = events.filter(function (x) { return x.vel > 0; });
    events.sort(function (a, b) { return a.t - b.t; });
    var song = { meta: m, spb: spb, step: step, barLen: bar, bars: bars, arrangement: arr, events: events, duration: bars * bar + 2 };
    song.charts = makeCharts(song, r);
    return song;
  }

  // Charts: lanes 0=D(drums) 1=F(melody low) 2=J(melody high) 3=K(bass)
  function makeCharts(song) {
    var cr = RNG(song.meta.seed ^ 0xC0FFEE);
    var spb = song.spb, ev = song.events;
    var lead = ev.filter(function (e) { return e.type === 'lead'; });
    var kick = ev.filter(function (e) { return e.type === 'kick'; });
    var snare = ev.filter(function (e) { return e.type === 'snare' && !e.roll; });
    var hats = ev.filter(function (e) { return e.type === 'hat'; });
    var bass = ev.filter(function (e) { return e.type === 'bass'; });
    var melodyCenter = 0; lead.forEach(function (e) { melodyCenter += e.midi; }); melodyCenter /= Math.max(1, lead.length);
    function laneLead(e, prev) {
      if (prev && e.midi !== prev.midi) return e.midi > prev.midi ? 2 : 1;
      return e.midi >= melodyCenter ? 2 : 1;
    }
    function onBeat(t, div) { var x = t / (spb / div); return Math.abs(x - Math.round(x)) < 0.08; }
    var pool = [];
    var prev = null;
    lead.forEach(function (e) { pool.push({ e: e, t: e.t, lane: laneLead(e, prev), src: 'lead', w: onBeat(e.t, 1) ? 3 : onBeat(e.t, 2) ? 2 : 1, len: e.dur }); prev = e; });
    kick.forEach(function (e) { pool.push({ e: e, t: e.t, lane: 0, src: 'kick', w: onBeat(e.t, 1) ? 3 : 1.5 }); });
    snare.forEach(function (e) { pool.push({ e: e, t: e.t, lane: 0, src: 'snare', w: e.vel > 0.5 ? 2.5 : 0.5 }); });
    bass.forEach(function (e) { pool.push({ e: e, t: e.t, lane: 3, src: 'bass', w: onBeat(e.t, 1) ? 2.5 : onBeat(e.t, 2) ? 1.5 : 0.8 }); });
    hats.forEach(function (e) { pool.push({ e: e, t: e.t, lane: 0, src: 'hat', w: 0.3 }); });
    pool.sort(function (a, b) { return a.t - b.t || b.w - a.w; });
    var cfg = [
      { minGap: spb * 1.0, laneGap: spb * 1.0, minW: 2.5, maxChord: 1 },
      { minGap: spb * 0.5, laneGap: spb * 0.5, minW: 1.5, maxChord: 1 },
      { minGap: spb * 0.25, laneGap: spb * 0.5, minW: 0.8, maxChord: 2 },
      { minGap: spb * 0.125, laneGap: spb * 0.25, minW: 0.3, maxChord: 2 }
    ];
    return cfg.map(function (c, di) {
      var out = [], lastLane = [-9, -9, -9, -9], lastT = -9, chordAt = -9, chordN = 0;
      for (var i = 0; i < pool.length; i++) {
        var p = pool[i];
        if (p.w < c.minW) continue;
        var lane = p.lane;
        // expert/hard: split drums between D and K sometimes for variety (snare->K when free)
        if (di >= 2 && p.src === 'snare' && t_free(lastLane[3], p.t, c.laneGap)) lane = 3;
        var same = Math.abs(p.t - lastT) < 0.01;
        if (same) { if (chordN >= c.maxChord) continue; }
        else if (p.t - lastT < c.minGap - 1e-4) continue;
        if (p.t - lastLane[lane] < c.laneGap - 1e-4) {
          // try nearest alternative lane in same group
          var alt = lane === 0 ? 3 : lane === 3 ? 0 : lane === 1 ? 2 : 1;
          if (p.t - lastLane[alt] < c.laneGap - 1e-4) continue;
          lane = alt;
        }
        if (same && out.length && out[out.length - 1].lane === lane) continue;
        var note = { t: +p.t.toFixed(4), lane: lane };
        if (p.e) Object.defineProperty(note, 'ev', { value: p.e }); // the song event this note plays when you hit it
        if (p.len && p.len >= spb * 0.75 && di >= 1) note.hold = +Math.min(p.len, spb * 4).toFixed(3);
        out.push(note);
        lastLane[lane] = p.t;
        if (same) chordN++; else { chordN = 1; lastT = p.t; }
      }
      // a hold must end before the next note in its lane (and before any note at all on the same beat)
      for (var hi = 0; hi < out.length; hi++) { var hn = out[hi]; if (!hn.hold) continue;
        for (var hj = hi + 1; hj < out.length; hj++) { var o2 = out[hj]; if (o2.t > hn.t + hn.hold + spb * 0.25) break;
          if (o2.lane === hn.lane) { hn.hold = +(o2.t - hn.t - spb * 0.25).toFixed(3); break; } }
        if (hn.hold < spb * 0.6) delete hn.hold; }
      // Easy: guarantee at least something
      if (!out.length) out.push({ t: spb * 4, lane: 1 });
      return out;
    });
    function t_free(last, t, gap) { return t - last >= gap; }
  }

  // Featured campaign — curated seeds + tweaks
  var CAMPAIGN = [
    { seed: 1001, style: 'lofi', name: 'First Light', bpm: 78, len: 95 },
    { seed: 2024, style: 'synthwave', name: 'Neon Harbor', bpm: 104, len: 110 },
    { seed: 777, style: 'chiptune', name: 'Cartridge Dreams', bpm: 136, len: 100 },
    { seed: 4242, style: 'funk', name: 'Brass Parade', bpm: 106, len: 115 },
    { seed: 5150, style: 'house', name: 'Warehouse Sunrise', bpm: 122, len: 120 },
    { seed: 8080, style: 'jazzhop', name: 'Late Tram Home', bpm: 88, len: 110 },
    { seed: 3131, style: 'rock', name: 'Gravel Road', bpm: 124, len: 120 },
    { seed: 6060, style: 'ambient', name: 'Glass Tide', bpm: 76, len: 100 },
    { seed: 9091, style: 'trap', name: 'Smoke Arcade', bpm: 140, len: 120 },
    { seed: 1010, style: 'dnb', name: 'Boss: Fracture Engine', bpm: 172, len: 140, boss: true, energy: 1.1 },
    { seed: 1212, style: 'orchestral', name: 'North Hall Overture', bpm: 100, len: 130 },
    { seed: 1313, style: 'synthwave', name: 'Chrome Sunset', bpm: 112, len: 130 },
    { seed: 1414, style: 'funk', name: 'Goldtooth Strut', bpm: 112, len: 125 },
    { seed: 1515, style: 'chiptune', name: 'Pixel Orchard', bpm: 150, len: 125 },
    { seed: 1616, style: 'house', name: 'Velvet Circuit', bpm: 125, len: 135 },
    { seed: 1717, style: 'rock', name: 'Static Hearts', bpm: 136, len: 135 },
    { seed: 1818, style: 'lofi', name: 'Rainroom Waltz', bpm: 86, len: 120 },
    { seed: 1919, style: 'trap', name: 'Codeine Comet', bpm: 148, len: 140 },
    { seed: 2121, style: 'orchestral', name: 'Hollow Kingdom', bpm: 110, len: 145 },
    { seed: 2020, style: 'metal', name: 'Boss: Black Anvil', bpm: 176, len: 150, boss: true, energy: 1.1 },
    { seed: 2222, style: 'dnb', name: 'Subtide Run', bpm: 174, len: 150 },
    { seed: 2323, style: 'jazzhop', name: 'Velour Midnight', bpm: 94, len: 140 },
    { seed: 2424, style: 'synthwave', name: 'Vector Bloom', bpm: 118, len: 160 },
    { seed: 2525, style: 'metal', name: 'Finale: Ashen Throne', bpm: 188, len: 170, boss: true, energy: 1.15 }
  ];

  var SONG_COUNT = 420, PIANO_FROM = 361; // 361-420 are piano songs, added later; the first 360 keep their numbers
  var _list = null;
  function list() {
    if (_list) return _list;
    _list = [];
    for (var n = 1; n <= SONG_COUNT; n++) { var m = meta(songSeed(n), n >= PIANO_FROM ? { style: 'piano' } : null); m.num = n; m.id = 'n' + n; _list.push(m); }
    return _list;
  }
  function campaignMeta(i) {
    var c = CAMPAIGN[i]; var m = meta(c.seed, c); m.id = 'c' + (i + 1); m.campaign = i; m.boss = !!c.boss; m.tweak = { energy: c.energy || 1 }; return m;
  }
  function dailySeed(d) { d = d || new Date(); var s = d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); return hashStr('seedbeat-daily-' + s); }
  function dailyMeta(d) { var m = meta(dailySeed(d)); m.id = 'daily'; m.daily = true; return m; }
  function seedCode(seed) { return 'SB-' + (seed >>> 0).toString(36).toUpperCase(); }
  function parseCode(str) {
    str = String(str || '').trim().toUpperCase();
    if (/^#?\d+$/.test(str)) { var n = parseInt(str.replace('#', ''), 10); if (n >= 1 && n <= SONG_COUNT) return list()[n - 1]; return null; }
    var m = str.match(/^SB-([0-9A-Z]+)$/);
    if (m) { var seed = parseInt(m[1], 36) >>> 0; if (!isFinite(seed)) return null; for (var i = 0; i < SONG_COUNT; i++) if (list()[i].seed === seed) return list()[i]; var mm = meta(seed); mm.id = 's' + seed; return mm; }
    return null;
  }

  G.SeedGen = { RNG: RNG, STYLES: STYLES, styleById: styleById, meta: meta, generate: generate, list: list, CAMPAIGN: CAMPAIGN, campaignMeta: campaignMeta, dailyMeta: dailyMeta, seedCode: seedCode, parseCode: parseCode, songSeed: songSeed, SONG_COUNT: SONG_COUNT };
})(typeof window !== 'undefined' ? window : globalThis);
