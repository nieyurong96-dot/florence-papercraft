// florence-audio.js — Procedural Italian Baroque Solo Cello ("Notturno sull'Arno") & Spatial Florence Ambience
// Zero external samples; shares the harness AudioContext for instant offline-friendly playback.
import { makeHallIR, midiToHz } from 'papercraft/lib/paper-music.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

function createNoiseBuffer(ctx, seconds = 4.0, seed = 1337, pink = true) {
  const sr = ctx.sampleRate;
  const n = Math.max(1, Math.ceil(seconds * sr));
  const buf = ctx.createBuffer(1, n, sr);
  const d = buf.getChannelData(0);
  let s = (seed | 0) || 0x2545f491;
  const rand = () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return (s | 0) / 2147483648; };
  if (pink) {
    // Paul Kellet's refined pinking filter for silky, natural water/wind/bow texture
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    let peak = 1e-6;
    for (let i = 0; i < n; i++) {
      const w = rand();
      b0 = 0.99886 * b0 + w * 0.0555179;
      b1 = 0.99332 * b1 + w * 0.0750759;
      b2 = 0.96900 * b2 + w * 0.1538520;
      b3 = 0.86650 * b3 + w * 0.3104856;
      b4 = 0.55000 * b4 + w * 0.5329522;
      b5 = -0.7616 * b5 - w * 0.0168980;
      const v = b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362;
      b6 = w * 0.115926;
      d[i] = v;
      const a = Math.abs(v);
      if (a > peak) peak = a;
    }
    // Gentle loop crossfade (last 80 ms -> start) so looping is completely seamless
    const fadeN = Math.min(Math.floor(n * 0.1), Math.round(0.08 * sr));
    for (let i = 0; i < fadeN; i++) {
      const u = i / fadeN;
      d[n - fadeN + i] = d[n - fadeN + i] * (1 - u) + d[i] * u;
    }
    const g = 0.72 / peak;
    for (let i = 0; i < n; i++) d[i] *= g;
  } else {
    for (let i = 0; i < n; i++) d[i] = rand();
  }
  return buf;
}

// ====================================================================================================
// Part A: Violin & Classical Guitar Arrangement — Pachelbel's Canon in D (16 bars, ~60 s seamless loop)
// ====================================================================================================
const CANON_CHORDS = {
  D:   [50, 57, 62, 66], // D3, A3, D4, F#4
  A:   [45, 52, 57, 61], // A2, E3, A3, C#4
  Bm:  [47, 54, 59, 62], // B2, F#3, B3, D4
  Fsm: [42, 49, 54, 57], // F#2, C#3, F#3, A3
  G:   [43, 50, 55, 59], // G2, D3, G3, B3
};

function guitarBar(chordNames, velScale = 1) {
  const out = [];
  chordNames.forEach((name, beat) => {
    const ch = CANON_CHORDS[name];
    out.push([beat + 0.00, ch[0], 0.21 * velScale]); // thumb bass
    out.push([beat + 0.25, ch[1], 0.12 * velScale]); // mid
    out.push([beat + 0.50, ch[3], 0.13 * velScale]); // high
    out.push([beat + 0.75, ch[2], 0.11 * velScale]); // upper-mid
  });
  return out;
}

const CANON_SCORE = {
  bpm: 64,
  bars: [
    // Bars 1–2: Classical Guitar Intro (iconic 8-chord ground bass)
    { beats: 4, violin1: [], violin2: [], guitar: guitarBar(['D', 'A', 'Bm', 'Fsm'], 1.08) },
    { beats: 4, violin1: [], violin2: [], guitar: guitarBar(['G', 'D', 'G', 'A'], 1.08) },

    // Bars 3–4: Theme I — Iconic Singing Quarter Notes
    {
      beats: 4,
      violin1: [[0, 78, 1.0, 0.34], [1, 76, 1.0, 0.33], [2, 74, 1.0, 0.32], [3, 73, 1.0, 0.32]],
      violin2: [],
      guitar: guitarBar(['D', 'A', 'Bm', 'Fsm'], 1.0),
    },
    {
      beats: 4,
      violin1: [[0, 71, 1.0, 0.32], [1, 69, 1.0, 0.31], [2, 71, 1.0, 0.32], [3, 73, 1.0, 0.33]],
      violin2: [],
      guitar: guitarBar(['G', 'D', 'G', 'A'], 1.0),
    },

    // Bars 5–6: Theme II — Two-Voice Canon Harmony in Parallel Thirds
    {
      beats: 4,
      violin1: [[0, 78, 1.0, 0.32], [1, 76, 1.0, 0.31], [2, 74, 1.0, 0.31], [3, 73, 1.0, 0.30]],
      violin2: [[0, 74, 1.0, 0.22], [1, 73, 1.0, 0.21], [2, 71, 1.0, 0.21], [3, 69, 1.0, 0.20]],
      guitar: guitarBar(['D', 'A', 'Bm', 'Fsm'], 0.96),
    },
    {
      beats: 4,
      violin1: [[0, 71, 1.0, 0.31], [1, 69, 1.0, 0.30], [2, 71, 1.0, 0.31], [3, 73, 1.0, 0.32]],
      violin2: [[0, 67, 1.0, 0.21], [1, 66, 1.0, 0.20], [2, 67, 1.0, 0.21], [3, 69, 1.0, 0.21]],
      guitar: guitarBar(['G', 'D', 'G', 'A'], 0.96),
    },

    // Bars 7–8: Theme III — Flowing Baroque Eighth-Note Sequence
    {
      beats: 4,
      violin1: [
        [0, 74, 0.5, 0.32], [0.5, 78, 0.5, 0.34], [1, 76, 0.5, 0.32], [1.5, 73, 0.5, 0.30],
        [2, 74, 0.5, 0.32], [2.5, 71, 0.5, 0.30], [3, 73, 0.5, 0.31], [3.5, 69, 0.5, 0.29],
      ],
      violin2: [],
      guitar: guitarBar(['D', 'A', 'Bm', 'Fsm'], 0.98),
    },
    {
      beats: 4,
      violin1: [
        [0, 71, 0.5, 0.31], [0.5, 67, 0.5, 0.29], [1, 69, 0.5, 0.30], [1.5, 66, 0.5, 0.28],
        [2, 67, 0.5, 0.30], [2.5, 71, 0.5, 0.32], [3, 69, 0.5, 0.31], [3.5, 73, 0.5, 0.33],
      ],
      violin2: [],
      guitar: guitarBar(['G', 'D', 'G', 'A'], 0.98),
    },

    // Bars 9–10: Theme IV — Iconic Singing 16th-Note Variation
    {
      beats: 4,
      violin1: [
        [0, 78, 0.5, 0.35], [0.5, 76, 0.25, 0.30], [0.75, 78, 0.25, 0.32],
        [1, 76, 0.25, 0.32], [1.25, 73, 0.25, 0.29], [1.5, 69, 0.25, 0.28], [1.75, 73, 0.25, 0.30],
        [2, 74, 0.5, 0.33], [2.5, 73, 0.25, 0.29], [2.75, 74, 0.25, 0.31],
        [3, 73, 0.25, 0.31], [3.25, 69, 0.25, 0.28], [3.5, 66, 0.25, 0.27], [3.75, 69, 0.25, 0.29],
      ],
      violin2: [],
      guitar: guitarBar(['D', 'A', 'Bm', 'Fsm'], 0.95),
    },
    {
      beats: 4,
      violin1: [
        [0, 71, 0.25, 0.31], [0.25, 67, 0.25, 0.28], [0.5, 69, 0.25, 0.29], [0.75, 71, 0.25, 0.31],
        [1, 69, 0.25, 0.30], [1.25, 66, 0.25, 0.28], [1.5, 62, 0.25, 0.27], [1.75, 66, 0.25, 0.29],
        [2, 67, 0.25, 0.30], [2.25, 71, 0.25, 0.31], [2.5, 74, 0.25, 0.33], [2.75, 71, 0.25, 0.31],
        [3, 73, 0.25, 0.32], [3.25, 76, 0.25, 0.34], [3.5, 81, 0.25, 0.35], [3.75, 79, 0.25, 0.33],
      ],
      violin2: [],
      guitar: guitarBar(['G', 'D', 'G', 'A'], 0.95),
    },

    // Bars 11–12: Theme V — Soaring Lyrical Cascade
    {
      beats: 4,
      violin1: [
        [0, 78, 0.5, 0.35], [0.5, 74, 0.5, 0.32], [1, 76, 0.5, 0.34], [1.5, 81, 0.5, 0.36],
        [2, 78, 0.25, 0.34], [2.25, 76, 0.25, 0.32], [2.5, 74, 0.25, 0.31], [2.75, 78, 0.25, 0.33],
        [3, 76, 0.25, 0.32], [3.25, 73, 0.25, 0.30], [3.5, 69, 0.5, 0.30],
      ],
      violin2: [],
      guitar: guitarBar(['D', 'A', 'Bm', 'Fsm'], 0.97),
    },
    {
      beats: 4,
      violin1: [
        [0, 71, 0.5, 0.32], [0.5, 74, 0.5, 0.34], [1, 78, 0.5, 0.36], [1.5, 74, 0.5, 0.33],
        [2, 79, 0.5, 0.35], [2.5, 78, 0.25, 0.33], [2.75, 76, 0.25, 0.32],
        [3, 76, 0.5, 0.33], [3.5, 73, 0.5, 0.32],
      ],
      violin2: [],
      guitar: guitarBar(['G', 'D', 'G', 'A'], 0.97),
    },

    // Bars 13–14: Theme VI — Expressive Two-Violin Canon Reprise
    {
      beats: 4,
      violin1: [[0, 78, 1.0, 0.35], [1, 76, 1.0, 0.34], [2, 74, 1.0, 0.34], [3, 73, 1.0, 0.33]],
      violin2: [[0, 74, 1.0, 0.22], [1, 73, 1.0, 0.21], [2, 71, 1.0, 0.21], [3, 69, 1.0, 0.20]],
      guitar: guitarBar(['D', 'A', 'Bm', 'Fsm'], 0.98),
    },
    {
      beats: 4,
      violin1: [[0, 71, 1.0, 0.34], [1, 69, 1.0, 0.33], [2, 71, 1.0, 0.34], [3, 73, 1.0, 0.35]],
      violin2: [[0, 67, 1.0, 0.21], [1, 66, 1.0, 0.20], [2, 67, 1.0, 0.21], [3, 69, 1.0, 0.21]],
      guitar: guitarBar(['G', 'D', 'G', 'A'], 0.98),
    },

    // Bars 15–16: Gentle Cadence back to Bar 1's D major guitar chord
    {
      beats: 4,
      violin1: [[0, 74, 1.0, 0.31], [1, 73, 1.0, 0.30], [2, 71, 1.0, 0.29], [3, 69, 1.0, 0.28]],
      violin2: [],
      guitar: guitarBar(['D', 'A', 'Bm', 'Fsm'], 0.94),
    },
    {
      beats: 4,
      violin1: [[0, 71, 1.0, 0.29], [1, 69, 1.0, 0.28], [2, 67, 1.0, 0.27], [3, 69, 1.0, 0.27]],
      violin2: [],
      guitar: guitarBar(['G', 'D', 'G', 'A'], 0.92),
    },
  ],
};

function scheduleViolinNote(ctx, dest, noiseBuf, midi, when, dur, vel, pan = 0.16) {
  const t0 = Math.max(ctx.currentTime, when);
  const d0 = Math.max(0.18, dur);
  const isLong = d0 >= 0.5;
  const f0 = midiToHz(midi);
  const v0 = Math.max(0.001, vel);

  // Dual detuned saw + warm triangle singing core
  const oSaw = ctx.createOscillator(); oSaw.type = 'sawtooth'; oSaw.frequency.setValueAtTime(f0, t0);
  const oDet = ctx.createOscillator(); oDet.type = 'sawtooth'; oDet.frequency.setValueAtTime(f0, t0);
  oDet.detune.setValueAtTime(2.6, t0);
  const oTri = ctx.createOscillator(); oTri.type = 'triangle'; oTri.frequency.setValueAtTime(f0, t0);

  const gSaw = ctx.createGain(); gSaw.gain.value = 0.48;
  const gDet = ctx.createGain(); gDet.gain.value = 0.14;
  const gTri = ctx.createGain(); gTri.gain.value = 0.42;

  // Expressive delayed 5.6 Hz vibrato only on sustained notes (>= 0.42 s)
  let vib = null;
  if (d0 >= 0.42) {
    vib = ctx.createOscillator();
    vib.type = 'sine';
    vib.frequency.setValueAtTime(5.6, t0);
    const vibG = ctx.createGain();
    const vibStart = Math.min(t0 + 0.14, t0 + d0 * 0.38);
    const vibFull = Math.max(vibStart + 0.04, Math.min(t0 + 0.45, t0 + d0 * 0.78));
    vibG.gain.setValueAtTime(0.0001, t0);
    vibG.gain.linearRampToValueAtTime(0.0001, vibStart);
    vibG.gain.linearRampToValueAtTime(f0 * 0.0055, vibFull);
    vib.connect(vibG);
    vibG.connect(oSaw.frequency);
    vibG.connect(oDet.frequency);
    vibG.connect(oTri.frequency);
  }

  const mix = ctx.createGain();
  mix.gain.value = 1;
  oSaw.connect(gSaw); oDet.connect(gDet); oTri.connect(gTri);
  gSaw.connect(mix); gDet.connect(mix); gTri.connect(mix);

  // Subtle horsehair rosin bow attack breath
  let bowSrc = null;
  if (noiseBuf) {
    bowSrc = ctx.createBufferSource();
    bowSrc.buffer = noiseBuf;
    const bowBp = ctx.createBiquadFilter();
    bowBp.type = 'bandpass'; bowBp.frequency.value = 2600; bowBp.Q.value = 1.4;
    const bowG = ctx.createGain();
    const bPeakAt = t0 + Math.min(0.06, d0 * 0.35);
    const bEndAt = Math.max(bPeakAt + 0.02, t0 + Math.min(0.18, d0 * 0.8));
    bowG.gain.setValueAtTime(0.0001, t0);
    bowG.gain.linearRampToValueAtTime(Math.max(0.0004, v0 * 0.022), bPeakAt);
    bowG.gain.exponentialRampToValueAtTime(0.0001, bEndAt);
    bowSrc.connect(bowBp); bowBp.connect(bowG); bowG.connect(mix);
  }

  // Acoustic violin spruce/maple body formant chain
  const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 190; hp.Q.value = 0.7;
  const fA0 = ctx.createBiquadFilter(); fA0.type = 'peaking'; fA0.frequency.value = 285; fA0.Q.value = 1.6; fA0.gain.value = 3.5;
  const fB1 = ctx.createBiquadFilter(); fB1.type = 'peaking'; fB1.frequency.value = 520; fB1.Q.value = 1.5; fB1.gain.value = 4.5;
  const fBr = ctx.createBiquadFilter(); fBr.type = 'peaking'; fBr.frequency.value = 2400; fBr.Q.value = 1.8; fBr.gain.value = 2.5;
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 0.65;
  const lpPeakAt = t0 + Math.min(0.14, d0 * 0.42);
  const lpEndAt = Math.max(lpPeakAt + 0.03, t0 + d0);
  lp.frequency.setValueAtTime(1850, t0);
  lp.frequency.exponentialRampToValueAtTime(2950, lpPeakAt);
  lp.frequency.exponentialRampToValueAtTime(1900, lpEndAt);

  // Articulation-aware bow envelope (silky legato for long notes, crisp detache for short notes)
  const att = isLong ? Math.min(0.085, d0 * 0.28) : Math.min(0.026, d0 * 0.22);
  const rel = isLong ? Math.min(0.16, d0 * 0.32) : Math.min(0.055, d0 * 0.28);
  const mid = t0 + Math.max(att + 0.01, (d0 - rel) * 0.58);
  const susEnd = Math.max(mid + 0.005, t0 + d0 - rel);
  const envEnd = Math.max(susEnd + 0.02, t0 + d0 + 0.02);

  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, t0);
  env.gain.linearRampToValueAtTime(v0, t0 + att);
  env.gain.linearRampToValueAtTime(v0 * (isLong ? 1.09 : 1.02), mid);
  env.gain.setValueAtTime(v0 * 0.98, susEnd);
  env.gain.exponentialRampToValueAtTime(0.0001, envEnd);

  const panNode = ctx.createStereoPanner();
  panNode.pan.value = clamp(pan, -1, 1);

  mix.connect(hp); hp.connect(fA0); fA0.connect(fB1); fB1.connect(fBr); fBr.connect(lp);
  lp.connect(env); env.connect(panNode); panNode.connect(dest);

  const stopAt = envEnd + 0.05;
  oSaw.start(t0); oDet.start(t0); oTri.start(t0);
  oSaw.stop(stopAt); oDet.stop(stopAt); oTri.stop(stopAt);
  if (vib) { vib.start(t0); vib.stop(stopAt); }
  if (bowSrc) { bowSrc.start(t0, Math.random() * 1.8); bowSrc.stop(Math.min(stopAt, t0 + Math.min(0.24, d0))); }
  return oSaw;
}

function scheduleGuitarPluck(ctx, dest, noiseBuf, midi, when, { vel = 0.14, pan = null, dur = null } = {}) {
  const t0 = Math.max(ctx.currentTime, when);
  const d0 = Math.max(0.25, dur ?? (midi < 50 ? 1.95 : midi < 58 ? 1.65 : 1.35));
  const f0 = midiToHz(midi);
  const v0 = Math.max(0.0008, vel);
  const gPan = pan !== null ? pan : clamp(-0.24 + (midi - 42) * 0.0055, -0.24, -0.10);

  // Classical nylon-string core: warm triangle + soft sawtooth + gentle 2nd harmonic
  const oTri = ctx.createOscillator(); oTri.type = 'triangle'; oTri.frequency.setValueAtTime(f0, t0);
  const oSaw = ctx.createOscillator(); oSaw.type = 'sawtooth'; oSaw.frequency.setValueAtTime(f0, t0);
  const oSin = ctx.createOscillator(); oSin.type = 'sine'; oSin.frequency.setValueAtTime(f0 * 2, t0);

  const gTri = ctx.createGain(); gTri.gain.value = 0.68;
  const gSaw = ctx.createGain(); gSaw.gain.value = 0.24;
  const gSin = ctx.createGain(); gSin.gain.value = 0.14;

  const mix = ctx.createGain();
  mix.gain.value = 1;
  oTri.connect(gTri); oSaw.connect(gSaw); oSin.connect(gSin);
  gTri.connect(mix); gSaw.connect(mix); gSin.connect(mix);

  // Soft fingertip nylon pluck transient (8 ms)
  let plkSrc = null;
  if (noiseBuf) {
    plkSrc = ctx.createBufferSource();
    plkSrc.buffer = noiseBuf;
    const pBp = ctx.createBiquadFilter();
    pBp.type = 'bandpass'; pBp.frequency.value = 1900; pBp.Q.value = 1.1;
    const pG = ctx.createGain();
    pG.gain.setValueAtTime(0.0001, t0);
    pG.gain.linearRampToValueAtTime(Math.max(0.0003, v0 * 0.055), t0 + 0.0018);
    pG.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.01);
    plkSrc.connect(pBp); pBp.connect(pG); pG.connect(mix);
  }

  // Nylon brightness rolloff + cedar/soundhole wood warmth
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 0.85;
  const lpPeak = clamp(f0 * 5.2, 1300, 3200);
  const lpTail = clamp(f0 * 1.4, 340, 820);
  lp.frequency.setValueAtTime(lpPeak, t0);
  lp.frequency.exponentialRampToValueAtTime(lpTail, t0 + d0 * 0.45);

  const fHole = ctx.createBiquadFilter(); fHole.type = 'peaking'; fHole.frequency.value = 115; fHole.Q.value = 1.5; fHole.gain.value = 3.5;
  const fTop = ctx.createBiquadFilter(); fTop.type = 'peaking'; fTop.frequency.value = 230; fTop.Q.value = 1.4; fTop.gain.value = 2.5;

  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, t0);
  env.gain.linearRampToValueAtTime(v0, t0 + 0.008);
  env.gain.exponentialRampToValueAtTime(0.0002, t0 + d0);

  const p = ctx.createStereoPanner();
  p.pan.value = clamp(gPan, -1, 1);

  mix.connect(lp); lp.connect(fHole); fHole.connect(fTop); fTop.connect(env); env.connect(p); p.connect(dest);

  const stopAt = t0 + d0 + 0.05;
  oTri.start(t0); oSaw.start(t0); oSin.start(t0);
  oTri.stop(stopAt); oSaw.stop(stopAt); oSin.stop(stopAt);
  if (plkSrc) { plkSrc.start(t0, Math.random() * 1.8); plkSrc.stop(t0 + 0.02); }
  return oTri;
}

export class CanonViolinGuitarPlayer {
  constructor(score = CANON_SCORE) {
    this.score = score;
    this.baseGain = 0.36;
    this.volume = 0.32;
    this.muted = false;
    this.ctx = null;
    this.chain = null;
    this.bowNoise = null;
    this.running = false;
    this.barIdx = 0;
    this.nextBarAt = 0;
    this._timer = null;
    this._live = new Set();
  }
  unlock(sharedCtx = null) {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      this.ctx = sharedCtx || (() => { try { return new AC({ sampleRate: 48000 }); } catch { return new AC(); } })();
      const bus = this.ctx.createGain();
      const dryG = this.ctx.createGain(); dryG.gain.value = 0.80;
      const wetG = this.ctx.createGain(); wetG.gain.value = 0.30;
      const conv = this.ctx.createConvolver(); conv.normalize = false;
      conv.buffer = makeHallIR(this.ctx, { duration: 2.1, seed: 37, lpHz: 2300 });
      const pre = this.ctx.createGain(); pre.gain.value = 0.55;
      const shaper = this.ctx.createWaveShaper();
      const curve = new Float32Array(4097), k = 0.72;
      for (let i = 0; i < curve.length; i++) {
        const x = (i / 2048 - 1) * 2, a = Math.abs(x);
        curve[i] = Math.sign(x) * (a <= k ? a : k + (1 - k) * Math.tanh((a - k) / (1 - k)));
      }
      shaper.curve = curve;
      const master = this.ctx.createGain();
      master.gain.value = this.muted ? 0 : this.baseGain * this.volume;
      bus.connect(dryG); bus.connect(conv); conv.connect(wetG);
      dryG.connect(pre); wetG.connect(pre); pre.connect(shaper); shaper.connect(master); master.connect(this.ctx.destination);
      this.chain = { bus, master };
      this.bowNoise = createNoiseBuffer(this.ctx, 3.0, 991, false);
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
    return this.ctx;
  }
  _syncGain(tc = 0.04) {
    if (!this.ctx || !this.chain) return;
    const target = this.muted ? 0 : this.baseGain * this.volume;
    this.chain.master.gain.setTargetAtTime(target, this.ctx.currentTime, tc);
  }
  setVolume(v) {
    this.volume = clamp(Number(v) || 0, 0, 1);
    this._syncGain(0.03);
  }
  setMuted(m) {
    this.muted = !!m;
    this._syncGain(0.04);
  }
  start() {
    if (this.running || !this.score.bars?.length) return;
    this.unlock();
    this.running = true;
    this._syncGain(0.08);
    this.barIdx = 0;
    this.nextBarAt = this.ctx.currentTime + 0.14;
    const beatSec = 60 / (this.score.bpm || 64);
    const tick = () => {
      if (!this.running) return;
      const now = this.ctx.currentTime;
      if (this.nextBarAt < now) this.nextBarAt = now + 0.06;
      while (this.nextBarAt < now + 1.8) {
        const bar = this.score.bars[this.barIdx % this.score.bars.length];
        const t = this.nextBarAt;
        for (const [b, m, dB = 1.0, vel = 0.33] of bar.violin1 || []) {
          const src = scheduleViolinNote(this.ctx, this.chain.bus, this.bowNoise, m, t + b * beatSec, dB * beatSec, vel, 0.16);
          this._live.add(src);
          src.onended = () => this._live.delete(src);
        }
        for (const [b, m, dB = 1.0, vel = 0.21] of bar.violin2 || []) {
          const src = scheduleViolinNote(this.ctx, this.chain.bus, this.bowNoise, m, t + b * beatSec, dB * beatSec, vel, -0.10);
          this._live.add(src);
          src.onended = () => this._live.delete(src);
        }
        for (const [b, m, vel = 0.13] of bar.guitar || []) {
          const src = scheduleGuitarPluck(this.ctx, this.chain.bus, this.bowNoise, m, t + b * beatSec, { vel });
          this._live.add(src);
          src.onended = () => this._live.delete(src);
        }
        this.nextBarAt += (bar.beats || 4) * beatSec;
        this.barIdx++;
      }
      this._timer = setTimeout(tick, 380);
    };
    tick();
  }
  stop() {
    this.running = false;
    if (this._timer) { clearTimeout(this._timer); this._timer = null; }
    if (!this.ctx || !this.chain) return;
    const now = this.ctx.currentTime;
    this.chain.master.gain.setTargetAtTime(0, now, 0.04);
    for (const src of this._live) { try { src.stop(now + 0.25); } catch {} }
    this._live.clear();
  }
  /** Gentle classical guitar arpeggio chime for landmark arrivals. */
  chime(notes = [62, 66, 69, 74], { vel = 0.08, step = 0.065 } = {}) {
    if (!this.ctx || this.muted || this.ctx.state !== 'running') return;
    const t0 = this.ctx.currentTime + 0.02;
    notes.forEach((m, i) => {
      scheduleGuitarPluck(this.ctx, this.chain.bus, this.bowNoise, m, t0 + i * step, {
        vel, pan: clamp((i - 1.5) * 0.15, -0.5, 0.5), dur: 1.25,
      });
    });
  }
}

export const ItalianCelloPlayer = CanonViolinGuitarPlayer;

// ====================================================================================================
// Part B: Spatial Florence Ambience (Arno River, Renaioli Boats, Birds & Winter Breeze)
// ====================================================================================================
export class FlorenceAmbience {
  constructor() {
    this.ctx = null;
    this.bus = null;
    this.master = null;
    this.pinkBuf = null;
    this.started = false;
    this.volume = 0.85;
    this.muted = false;

    this.arnoGain = null;
    this.windGain = null;
    this.riverProx = 0;
    this.nearestBoatDist = 999;
    this.mood = 'snow';

    this.birdTimer = 3.2;
    this.boatTimer = 1.6;
  }
  unlock(sharedCtx = null) {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      this.ctx = sharedCtx || (() => { try { return new AC({ sampleRate: 48000 }); } catch { return new AC(); } })();
      this.bus = this.ctx.createGain();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : this.volume;
      this.bus.connect(this.master);
      this.master.connect(this.ctx.destination);
      this.pinkBuf = createNoiseBuffer(this.ctx, 4.0, 2027, true);
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
    return this.ctx;
  }
  start() {
    if (this.started) return;
    this.unlock();
    this.started = true;
    const ctx = this.ctx;

    // 1. Continuous Arno River flowing water bed (modulated by distance to Arno)
    const arnoSrc = ctx.createBufferSource();
    arnoSrc.buffer = this.pinkBuf;
    arnoSrc.loop = true;

    const arnoLp = ctx.createBiquadFilter();
    arnoLp.type = 'lowpass'; arnoLp.frequency.value = 430; arnoLp.Q.value = 0.6;
    const arnoLpLfo = ctx.createOscillator(); arnoLpLfo.frequency.value = 0.16;
    const arnoLpMod = ctx.createGain(); arnoLpMod.gain.value = 110;
    arnoLpLfo.connect(arnoLpMod); arnoLpMod.connect(arnoLp.frequency);

    const arnoDeepG = ctx.createGain(); arnoDeepG.gain.value = 0.80;

    const arnoBp = ctx.createBiquadFilter();
    arnoBp.type = 'bandpass'; arnoBp.frequency.value = 1120; arnoBp.Q.value = 0.7;
    const arnoBabbleG = ctx.createGain(); arnoBabbleG.gain.value = 0.22;
    const arnoBabbleLfo = ctx.createOscillator(); arnoBabbleLfo.frequency.value = 0.27;
    const arnoBabbleMod = ctx.createGain(); arnoBabbleMod.gain.value = 0.08;
    arnoBabbleLfo.connect(arnoBabbleMod); arnoBabbleMod.connect(arnoBabbleG.gain);

    this.arnoGain = ctx.createGain();
    this.arnoGain.gain.value = 0.004;

    arnoSrc.connect(arnoLp); arnoLp.connect(arnoDeepG); arnoDeepG.connect(this.arnoGain);
    arnoSrc.connect(arnoBp); arnoBp.connect(arnoBabbleG); arnoBabbleG.connect(this.arnoGain);
    this.arnoGain.connect(this.bus);
    arnoSrc.start(); arnoLpLfo.start(); arnoBabbleLfo.start();

    // 2. Northern Winter Snow Breeze bed (fades in smoothly during 'snow' mood only)
    const windSrc = ctx.createBufferSource();
    windSrc.buffer = this.pinkBuf;
    windSrc.loop = true;

    const windBp = ctx.createBiquadFilter();
    windBp.type = 'bandpass'; windBp.frequency.value = 460; windBp.Q.value = 1.15;
    const windLfo = ctx.createOscillator(); windLfo.frequency.value = 0.12;
    const windMod = ctx.createGain(); windMod.gain.value = 120;
    windLfo.connect(windMod); windMod.connect(windBp.frequency);

    this.windGain = ctx.createGain();
    this.windGain.gain.value = 0.0001;

    windSrc.connect(windBp); windBp.connect(this.windGain); this.windGain.connect(this.bus);
    windSrc.start(0, 1.3); windLfo.start();
  }
  _syncGain(tc = 0.03) {
    if (!this.ctx || !this.master) return;
    this.master.gain.setTargetAtTime(this.muted ? 0 : this.volume, this.ctx.currentTime, tc);
  }
  setVolume(v) {
    this.volume = clamp(Number(v) || 0, 0, 1);
    this._syncGain(0.03);
  }
  setMuted(m) {
    this.muted = !!m;
    this._syncGain(0.04);
  }
  _triggerBoatSwish(prox, pan) {
    if (!this.ctx || !this.pinkBuf || this.muted || this.ctx.state !== 'running') return;
    const ctx = this.ctx, t0 = ctx.currentTime + 0.01;
    const dur = 0.48 + Math.random() * 0.24;
    const src = ctx.createBufferSource();
    src.buffer = this.pinkBuf;
    src.loop = true;

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass'; bp.Q.value = 0.95;
    bp.frequency.setValueAtTime(480, t0);
    bp.frequency.exponentialRampToValueAtTime(1280, t0 + dur * 0.40);
    bp.frequency.exponentialRampToValueAtTime(360, t0 + dur);

    const g = ctx.createGain();
    const peak = Math.max(0.0005, prox * 0.16);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(peak, t0 + Math.min(0.14, dur * 0.35));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

    const p = ctx.createStereoPanner();
    p.pan.value = clamp(pan, -0.85, 0.85);

    src.connect(bp); bp.connect(g); g.connect(p); p.connect(this.bus);
    src.start(t0, Math.random() * 2.4);
    src.stop(t0 + dur + 0.04);

    // Two delicate oar-drip water plips
    for (let i = 0; i < 2; i++) {
      const td = t0 + dur * (0.62 + i * 0.18);
      const o = ctx.createOscillator(); o.type = 'sine';
      o.frequency.setValueAtTime(1120 + i * 140, td);
      o.frequency.exponentialRampToValueAtTime(1640 + i * 120, td + 0.024);
      const dg = ctx.createGain();
      const dp = Math.max(0.0003, 0.015 * prox);
      dg.gain.setValueAtTime(0.0001, td);
      dg.gain.linearRampToValueAtTime(dp, td + 0.005);
      dg.gain.exponentialRampToValueAtTime(0.0001, td + 0.032);
      o.connect(dg); dg.connect(p);
      o.start(td); o.stop(td + 0.04);
    }
  }
  _triggerBirdPass(mood) {
    if (!this.ctx || !this.pinkBuf || this.muted || this.ctx.state !== 'running') return;
    const ctx = this.ctx, t0 = ctx.currentTime + 0.02;
    const moodScale = mood === 'night' ? 0.45 : mood === 'snow' ? 0.72 : 1.0;

    if (Math.random() < 0.65) {
      // Bird flying overhead: stereo-swept soft papery wing flaps + delicate Tuscan swallow chirps
      const fromLeft = Math.random() < 0.5;
      const startPan = fromLeft ? -0.78 : 0.78;
      const endPan = fromLeft ? 0.72 : -0.72;
      const pan = ctx.createStereoPanner();
      pan.pan.setValueAtTime(startPan, t0);
      pan.pan.linearRampToValueAtTime(endPan, t0 + 1.1);
      pan.connect(this.bus);

      const nFlaps = 4 + Math.floor(Math.random() * 3);
      for (let i = 0; i < nFlaps; i++) {
        const tf = t0 + i * 0.088;
        const ws = ctx.createBufferSource(); ws.buffer = this.pinkBuf;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass'; bp.frequency.value = 780 + Math.random() * 570; bp.Q.value = 0.85;
        const wg = ctx.createGain();
        const peak = Math.max(0.0004, 0.055 * moodScale * (1 - Math.abs(i - nFlaps * 0.45) / nFlaps * 0.55));
        wg.gain.setValueAtTime(0.0001, tf);
        wg.gain.linearRampToValueAtTime(peak, tf + 0.025);
        wg.gain.exponentialRampToValueAtTime(0.0001, tf + 0.072);
        ws.connect(bp); bp.connect(wg); wg.connect(pan);
        ws.start(tf, Math.random() * 2.5);
        ws.stop(tf + 0.09);
      }

      const nChirps = mood === 'night' ? 1 : 2 + Math.floor(Math.random() * 2);
      for (let i = 0; i < nChirps; i++) {
        const tc = t0 + 0.14 + i * (0.16 + Math.random() * 0.08);
        const cd = 0.065 + Math.random() * 0.03;
        const o = ctx.createOscillator(); o.type = 'sine';
        const fBase = mood === 'night' ? 1650 : 3000 + Math.random() * 600;
        o.frequency.setValueAtTime(fBase, tc);
        o.frequency.exponentialRampToValueAtTime(fBase * 1.34, tc + cd * 0.48);
        o.frequency.exponentialRampToValueAtTime(fBase * 1.06, tc + cd);
        const cg = ctx.createGain();
        cg.gain.setValueAtTime(0.0001, tc);
        cg.gain.linearRampToValueAtTime(Math.max(0.0004, 0.030 * moodScale), tc + 0.012);
        cg.gain.exponentialRampToValueAtTime(0.0001, tc + cd);
        o.connect(cg); cg.connect(pan);
        o.start(tc); o.stop(tc + cd + 0.02);
      }
    } else {
      // Distant piazza dove / pigeon coo or light double-chirp
      const pan = ctx.createStereoPanner();
      pan.pan.value = (Math.random() * 2 - 1) * 0.65;
      pan.connect(this.bus);
      if (Math.random() < 0.55) {
        for (let i = 0; i < 2; i++) {
          const tc = t0 + i * 0.24;
          const d = i === 0 ? 0.18 : 0.24;
          const o = ctx.createOscillator(); o.type = 'sine';
          const fStart = i === 0 ? 510 : 485;
          o.frequency.setValueAtTime(fStart, tc);
          o.frequency.exponentialRampToValueAtTime(fStart * 0.93, tc + d);
          const g = ctx.createGain();
          g.gain.setValueAtTime(0.0001, tc);
          g.gain.linearRampToValueAtTime(Math.max(0.0003, 0.024 * moodScale), tc + 0.045);
          g.gain.exponentialRampToValueAtTime(0.0001, tc + d);
          o.connect(g); g.connect(pan);
          o.start(tc); o.stop(tc + d + 0.03);
        }
      } else {
        for (let i = 0; i < 2; i++) {
          const tc = t0 + i * 0.12;
          const o = ctx.createOscillator(); o.type = 'sine';
          const fb = 2780 + Math.random() * 300;
          o.frequency.setValueAtTime(fb, tc);
          o.frequency.exponentialRampToValueAtTime(fb * 1.24, tc + 0.07);
          const g = ctx.createGain();
          g.gain.setValueAtTime(0.0001, tc);
          g.gain.linearRampToValueAtTime(Math.max(0.0003, 0.022 * moodScale), tc + 0.014);
          g.gain.exponentialRampToValueAtTime(0.0001, tc + 0.085);
          o.connect(g); g.connect(pan);
          o.start(tc); o.stop(tc + 0.10);
        }
      }
    }
  }
  update(dt, { hx = 0, hz = 0, camYaw = 0, mood = 'snow', arnoDist = 999, boats = [] } = {}) {
    if (!this.started || !this.ctx) return;
    this.mood = mood;
    const now = this.ctx.currentTime;

    // 1. Distance-attenuated Arno River murmur
    const prox = Math.pow(clamp(1 - Math.max(0, arnoDist - 5) / 50, 0, 1), 1.7);
    this.riverProx = prox;
    if (this.arnoGain) {
      this.arnoGain.gain.setTargetAtTime(0.004 + 0.135 * prox, now, 0.15);
    }

    // 2. Soft winter breeze in 'snow' mood
    if (this.windGain) {
      this.windGain.gain.setTargetAtTime(mood === 'snow' ? 0.048 : 0.0001, now, 0.35);
    }

    // 3. Nearest Renaioli wooden boat distance & stereo-panned oar water swishes
    let minD = 999, bestDx = 0, bestDz = 0;
    for (const b of boats || []) {
      const m = b?.mesh;
      if (!m) continue;
      const dx = m.position.x - hx;
      const dz = m.position.z - hz;
      const d = Math.hypot(dx, dz);
      if (d < minD) { minD = d; bestDx = dx; bestDz = dz; }
    }
    this.nearestBoatDist = minD;
    if (minD < 50) {
      this.boatTimer -= dt;
      if (this.boatTimer <= 0) {
        const yawRad = camYaw * Math.PI / 180;
        const rx = Math.cos(yawRad), rz = -Math.sin(yawRad);
        const pan = clamp(((bestDx * rx + bestDz * rz) / (minD || 1)) * 0.8, -0.85, 0.85);
        const bProx = Math.pow(1 - minD / 50, 1.45);
        this._triggerBoatSwish(bProx, pan);
        this.boatTimer = 2.3 + Math.random() * 1.8;
      }
    }

    // 4. Periodic Tuscan birds flying past / chirping (livelier in day/sunset, gentle in snow, sparse at night)
    this.birdTimer -= dt;
    if (this.birdTimer <= 0) {
      this._triggerBirdPass(mood);
      if (mood === 'night') this.birdTimer = 16 + Math.random() * 10;
      else if (mood === 'snow') this.birdTimer = 7.5 + Math.random() * 6.0;
      else this.birdTimer = 4.5 + Math.random() * 4.5;
    }
  }
  getDebugState() {
    return {
      riverProx: Number(this.riverProx.toFixed(3)),
      nearestBoatDist: Number(this.nearestBoatDist.toFixed(2)),
      mood: this.mood,
      volume: this.volume,
      muted: this.muted,
    };
  }
}
