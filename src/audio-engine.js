/**
 * Punchy Studio Cross-Mash Audio Engine + 6 Live DJ/Pub SFX + 8-Bar Stereo .WAV Renderer.
 * Zero external CDN dependencies — runs 100% offline on iPhone, Android, and Desktop.
 */

import { DRUM_ERAS, RIFF_ERAS, MUSICAL_KEYS } from "./presets.js";
import { ARRANGEMENT_PRESETS, CHORD_PROGRESSIONS, resolveStageAtBar, getStageStartBar, getTotalArrangementBars, resolveChordForBar, buildStageGridFromStyle } from "./arranger.js";

export const STUDIO_SAMPLE_META = {
  kick: { url: "assets/samples/kick.wav", rootMidi: null },
  snare: { url: "assets/samples/snare.wav", rootMidi: null },
  hihat: { url: "assets/samples/hihat.wav", rootMidi: null },
  bass1: { url: "assets/samples/bass1.wav?v=43", rootMidi: 38 },    // D2 (72.7 Hz, clean 44.1kHz studio bass)
  bass2: { url: "assets/samples/bass2.wav?v=43", rootMidi: 39 },    // D#2 (77.4 Hz, sustained 44.1kHz studio bass)
  guitar1: { url: "assets/samples/guitar1.wav?v=43", rootMidi: 52 }, // E3 (166.9 Hz, tight 44.1kHz studio chug)
  guitar2: { url: "assets/samples/guitar2.wav?v=43", rootMidi: 57 }, // A3 (219.4 Hz, clean 44.1kHz studio rock guitar)
  cowbell1: { url: "assets/samples/cowbell1.wav?v=45", rootMidi: null },   // High jingle cowbell (~1140 Hz)
  cowbell2: { url: "assets/samples/cowbell2.wav?v=45", rootMidi: null },   // Single punchy cowbell (~770 Hz)
  whistle: { url: "assets/samples/whistle.wav?v=45", rootMidi: null },     // Real rolling pea-whistle
  clap: { url: "assets/samples/clap.wav?v=45", rootMidi: null },           // Real layered pub crowd clap
  kooka: { url: "assets/samples/kooka.wav?v=45", rootMidi: null },         // Real Aussie Kookaburra laugh!
  horn: { url: "assets/samples/horn.wav?v=45", rootMidi: null },           // Real club airhorn!
  ahh: { url: "assets/samples/ahh.wav?v=45", rootMidi: null },             // Real "AHH!" vocal stab!
  crash: { url: "assets/samples/crash.wav?v=45", rootMidi: null },         // Real studio crash cymbal!
  siren: { url: "assets/samples/siren.wav?v=45", rootMidi: null },         // Real drill / dub alarm siren!
  lockdown: { url: "assets/samples/lockdown.wav?v=45", rootMidi: null },   // Real "LOCKDOWN!" klaxon alarm!
  powerstab: { url: "assets/samples/powerstab.wav?v=45", rootMidi: null }, // Real arena A5 power chord stab!
};

export const ACCENT_SOUNDS = {
  cowbell: { label: "🔔 Real Cowbell (Single)", rowLabel: "🔔 Cowbell" },
  jinglebell: { label: "🛎️ Jingle Cowbell (Real)", rowLabel: "🛎️ Jingle" },
  kookabell: { label: "🐦 Kookabell (Chorus Hook!)", rowLabel: "🐦 Kookabell" },
  ahh: { label: "🗣️ AHH! (Vocal Stab)", rowLabel: "🗣️ Ahh!" },
  horn: { label: "📣 Club Airhorn (Real)", rowLabel: "📣 Airhorn" },
  siren: { label: "🚨 Drill Siren (Real)", rowLabel: "🚨 Siren" },
  lockdown: { label: "🔒 Lockdown Alarm (Real)", rowLabel: "🔒 Lockdown" },
  whistle: { label: "📯 Pea-Whistle (Real)", rowLabel: "📯 Whistle" },
  crash: { label: "🥁 Crash Cymbal (Real)", rowLabel: "🥁 Crash" },
  powerstab: { label: "🎸 Power Chord Stab (Real)", rowLabel: "🎸 Power Stab" },
  clap: { label: "👏 Crowd Clap (Real)", rowLabel: "👏 Clap" },
  scratch: { label: "💿 Vinyl Scratch", rowLabel: "💿 Scratch" },
  laser: { label: "⚡ Laser Zap", rowLabel: "⚡ Laser" },
};

export function midiToHz(m) {
  return 440 * Math.pow(2, (m - 69) / 12);
}

export function encodeAudioBufferToWavBlob(audioBuffer) {
  const numCh = audioBuffer.numberOfChannels;
  const len = audioBuffer.length;
  const sr = audioBuffer.sampleRate;
  const dataBytes = len * numCh * 2;
  const buf = new ArrayBuffer(44 + dataBytes);
  const view = new DataView(buf);
  const writeStr = (off, str) => {
    for (let i = 0; i < str.length; i++) view.setUint8(off + i, str.charCodeAt(i));
  };
  writeStr(0, "RIFF");
  view.setUint32(4, 36 + dataBytes, true);
  writeStr(8, "WAVE");
  writeStr(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numCh, true);
  view.setUint32(24, sr, true);
  view.setUint32(28, sr * numCh * 2, true);
  view.setUint16(32, numCh * 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, "data");
  view.setUint32(40, dataBytes, true);

  const channels = [];
  for (let c = 0; c < numCh; c++) channels.push(audioBuffer.getChannelData(c));
  let offset = 44;
  for (let i = 0; i < len; i++) {
    for (let c = 0; c < numCh; c++) {
      const s = Math.max(-1, Math.min(1, channels[c][i]));
      view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
      offset += 2;
    }
  }
  return new Blob([buf], { type: "audio/wav" });
}

export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    URL.revokeObjectURL(url);
    a.remove();
  }, 1500);
}

function makeDistortionCurve(amount) {
  // Warm musical tube-style tanh drive (no harsh digital fizz/crackle!)
  const drive = 1 + Math.max(0, Math.min(1, amount)) * 3.2;
  const n = 512;
  const curve = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const x = (i * 2) / (n - 1) - 1;
    curve[i] = Math.tanh(x * drive) / Math.tanh(drive);
  }
  return curve;
}

function makeNoiseBuffer(ctx, dur = 0.25) {
  const len = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  return buf;
}

function makeSoftClipCurve() {
  // Ultra-clean gentle master limiter
  const n = 1024;
  const curve = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const x = (i * 2) / (n - 1) - 1;
    curve[i] = Math.tanh(x * 1.1) * 0.88;
  }
  return curve;
}

export class CrossMashAudioEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.isPlaying = false;
    this.timerId = null;
    this.curStep = 0;
    this.nextNoteTime = 0;
    this.barCount = 0;
    this.onStep = null;

    this.drumName = "🚀 Aussie / UK Drill";
    this.riffName = "🪩 70s Disco Octave Bass + Strings";
    this.keyName = "C Minor (Drill / Trap)";
    this.bpm = 132;
    this.grit = 0.45;
    this.swing = 0.10;
    this.dropMode = "none";
    this.arrangementKey = "standard";
    this.accentSound = "cowbell";
    this.chordProgKey = "preset";
    this.customChords = ["0_m", "8_M", "10_M", "0_m"];
    this.selectedStageStartBar = 0;
    this.onStageChange = null;
    this.useRealDrums = false;
    this.useRealBand = false;
    this._cowbellFlip = 0;
    this.mix = { drums: 1.0, bass: 1.0, guitar: 1.0, sfx: 1.0 };
    this.buses = null;
    this.sampleBuffers = {};
    this.samplesLoaded = false;
    this._sampleLoadPromise = null;

    this.grid = {
      kick: [...DRUM_ERAS[this.drumName].kick],
      snare: [...DRUM_ERAS[this.drumName].snare],
      hat: [...DRUM_ERAS[this.drumName].hat],
      cowbell: [...DRUM_ERAS[this.drumName].cowbell],
      bass: [...RIFF_ERAS[this.riffName].bass],
      chord: [...RIFF_ERAS[this.riffName].chord],
    };
    this.sectionGrids = {};
    this.sectionStyles = {};
    this.stageBars = {};
    this.editingStageId = "intro";
    this.rebuildSectionGrids();
  }

  ensureContext() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AC();

      // Exact v30 clean master chain (65 Hz HPF + 6.5 kHz warmth LPF + -16 dB comp + 0.55 headroom)
      const hp = this.ctx.createBiquadFilter();
      hp.type = "highpass";
      hp.frequency.value = 65;
      hp.Q.value = 0.7;

      const warmLp = this.ctx.createBiquadFilter();
      warmLp.type = "lowpass";
      warmLp.frequency.value = 6500;
      warmLp.Q.value = 0.6;

      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -16;
      comp.knee.value = 14;
      comp.ratio.value = 6;
      comp.attack.value = 0.003;
      comp.release.value = 0.12;

      const limiter = this.ctx.createWaveShaper();
      limiter.curve = makeSoftClipCurve();
      limiter.oversample = "2x";

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.55;

      // Dedicated real-time mixer buses so dragging Drums / Bass / Guitar / SFX updates live audio instantaneously!
      this.buses = {
        drums: this.ctx.createGain(),
        bass: this.ctx.createGain(),
        guitar: this.ctx.createGain(),
        sfx: this.ctx.createGain(),
      };
      ["drums", "bass", "guitar", "sfx"].forEach((ch) => {
        this.buses[ch].gain.value = this.mix[ch];
        this.buses[ch].connect(this.masterGain);
      });

      this.masterGain.connect(hp);
      hp.connect(warmLp);
      warmLp.connect(comp);
      comp.connect(limiter);
      limiter.connect(this.ctx.destination);
    }
    if (this.ctx.state === "suspended") this.ctx.resume();
    try {
      const s = this.ctx.createBufferSource();
      s.buffer = this.ctx.createBuffer(1, 1, this.ctx.sampleRate);
      s.connect(this.ctx.destination);
      s.start(0);
    } catch (_) {}
    return this.ctx;
  }

  setMix(channel, value) {
    if (!this.mix || !(channel in this.mix)) return;
    const clamped = Math.max(0, Math.min(1.5, Number(value) || 0));
    this.mix[channel] = clamped;
    if (this.buses && this.buses[channel] && this.ctx) {
      try {
        this.buses[channel].gain.setTargetAtTime(clamped, this.ctx.currentTime, 0.015);
      } catch (_) {
        this.buses[channel].gain.value = clamped;
      }
    }
  }

  _channelBus(ctx, dest, channel) {
    if (ctx === this.ctx && dest === this.masterGain && this.buses && this.buses[channel]) {
      return { out: this.buses[channel], scale: 1.0 };
    }
    return { out: dest, scale: this.mix && channel in this.mix ? this.mix[channel] : 1.0 };
  }

  async loadStudioSamples() {
    const ctx = this.ensureContext();
    const allKeys = Object.keys(STUDIO_SAMPLE_META);
    const missing = allKeys.filter((k) => !this.sampleBuffers[k]);
    if (!missing.length) {
      this.samplesLoaded = true;
      return true;
    }
    if (this._sampleLoadPromise) return this._sampleLoadPromise;
    this._sampleLoadPromise = (async () => {
      const coreOrder = ["kick", "snare", "hihat", "bass1", "bass2", "guitar1", "guitar2"];
      const coreKeys = missing.filter((k) => coreOrder.includes(k));
      const extraKeys = missing.filter((k) => !coreOrder.includes(k));
      const loadOne = async (key) => {
        const meta = STUDIO_SAMPLE_META[key];
        const resp = await fetch(meta.url);
        if (!resp.ok) throw new Error(`HTTP ${resp.status} for ${meta.url}`);
        const arr = await resp.arrayBuffer();
        this.sampleBuffers[key] = await ctx.decodeAudioData(arr);
      };
      // Load core band/drum WAVs first, then SFX — using allSettled so one missing/slow clip NEVER kills Bass & Guitar!
      await Promise.allSettled(coreKeys.map(loadOne));
      await Promise.allSettled(extraKeys.map(loadOne));
      const loadedCount = Object.keys(this.sampleBuffers).length;
      if (loadedCount === 0) throw new Error("No studio WAVs could be loaded");
      this.samplesLoaded = loadedCount === allKeys.length;
      return true;
    })();
    try {
      return await this._sampleLoadPromise;
    } finally {
      this._sampleLoadPromise = null;
    }
  }

  _playSample(ctx, dest, key, t, { gain = 0.45, rate = 1.0, dur = null, hpHz = 0, lpHz = 0 } = {}) {
    const buf = this.sampleBuffers[key];
    if (!buf) return false;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const clampedRate = Math.max(0.45, Math.min(2.2, rate));
    src.playbackRate.setValueAtTime(clampedRate, t);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(gain, t + 0.004);
    const playDur = dur ? Math.min(dur, buf.duration / clampedRate) : buf.duration / clampedRate;
    if (dur) {
      g.gain.setValueAtTime(gain, t + Math.max(0.012, playDur - 0.03));
      g.gain.exponentialRampToValueAtTime(0.001, t + playDur);
    }
    let node = src;
    if (hpHz > 0) {
      const hp = ctx.createBiquadFilter();
      hp.type = "highpass";
      hp.frequency.value = hpHz;
      node.connect(hp);
      node = hp;
    }
    if (lpHz > 0) {
      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = lpHz;
      node.connect(lp);
      node = lp;
    }
    node.connect(g);
    g.connect(dest);
    src.start(t);
    src.stop(t + playDur + 0.02);
    return true;
  }

  getStageInfo(bar = this.barCount) {
    const info = resolveStageAtBar(this.arrangementKey, bar, this.stageBars);
    if (info && this.sectionStyles[info.stageId]) {
      return { ...info, style: this.sectionStyles[info.stageId] };
    }
    return info;
  }

  rebuildSectionGrids(onlyStageId = null) {
    const preset = ARRANGEMENT_PRESETS[this.arrangementKey] || ARRANGEMENT_PRESETS.standard;
    preset.stages.forEach((stg) => {
      if (onlyStageId && stg.id !== onlyStageId) return;
      const style = this.sectionStyles[stg.id] || stg.style || "full";
      this.sectionStyles[stg.id] = style;
      this.sectionGrids[stg.id] = buildStageGridFromStyle(this.grid, style);
    });
    if (!preset.stages.some((s) => s.id === this.editingStageId)) {
      this.editingStageId = preset.stages[0].id;
    }
  }

  getGridForStage(stageId = this.editingStageId) {
    const preset = ARRANGEMENT_PRESETS[this.arrangementKey] || ARRANGEMENT_PRESETS.standard;
    const stg = preset.stages.find((s) => s.id === stageId) || preset.stages[0];
    if (!this.sectionGrids[stg.id]) {
      const style = this.sectionStyles[stg.id] || stg.style || "full";
      this.sectionStyles[stg.id] = style;
      this.sectionGrids[stg.id] = buildStageGridFromStyle(this.grid, style);
    }
    return this.sectionGrids[stg.id];
  }

  getActiveEditGrid() {
    return this.getGridForStage(this.editingStageId);
  }

  setStageStyle(stageId, style) {
    this.sectionStyles[stageId] = style;
    this.sectionGrids[stageId] = buildStageGridFromStyle(this.grid, style);
  }

  setStageBars(stageId, bars) {
    const clamped = Math.max(1, Math.min(16, Number(bars) | 0));
    this.stageBars[stageId] = clamped;
  }

  copySectionGridToAll(sourceStageId = this.editingStageId) {
    const src = this.getGridForStage(sourceStageId);
    const preset = ARRANGEMENT_PRESETS[this.arrangementKey] || ARRANGEMENT_PRESETS.standard;
    preset.stages.forEach((stg) => {
      this.sectionGrids[stg.id] = {
        kick: [...src.kick],
        snare: [...src.snare],
        hat: [...src.hat],
        cowbell: [...src.cowbell],
        bass: [...src.bass],
        chord: [...src.chord],
      };
      this.sectionStyles[stg.id] = "full";
    });
  }

  resetSectionGrid(stageId = this.editingStageId) {
    const preset = ARRANGEMENT_PRESETS[this.arrangementKey] || ARRANGEMENT_PRESETS.standard;
    const stg = preset.stages.find((s) => s.id === stageId);
    if (!stg) return;
    this.sectionStyles[stg.id] = stg.style;
    delete this.stageBars[stg.id];
    this.sectionGrids[stg.id] = buildStageGridFromStyle(this.grid, stg.style);
  }

  exportBeatSnapshot(name = "My Beat") {
    const cloneGrid = (g) => ({
      kick: [...(g.kick || [])],
      snare: [...(g.snare || [])],
      hat: [...(g.hat || [])],
      cowbell: [...(g.cowbell || [])],
      bass: [...(g.bass || [])],
      chord: [...(g.chord || [])],
    });
    const sectionGrids = {};
    Object.entries(this.sectionGrids).forEach(([id, g]) => {
      sectionGrids[id] = cloneGrid(g);
    });
    return {
      version: 1,
      name: String(name || "My Beat").trim() || "My Beat",
      savedAt: new Date().toISOString(),
      drumName: this.drumName,
      riffName: this.riffName,
      keyName: this.keyName,
      bpm: this.bpm,
      grit: this.grit,
      swing: this.swing,
      dropMode: this.dropMode,
      accentSound: this.accentSound,
      arrangementKey: this.arrangementKey,
      chordProgKey: this.chordProgKey,
      customChords: [...this.customChords],
      useRealDrums: !!this.useRealDrums,
      useRealBand: !!this.useRealBand,
      useRealSamples: !!(this.useRealDrums || this.useRealBand),
      mix: { ...this.mix },
      grid: cloneGrid(this.grid),
      sectionGrids,
      sectionStyles: { ...this.sectionStyles },
      stageBars: { ...this.stageBars },
    };
  }

  importBeatSnapshot(snap) {
    if (!snap || typeof snap !== "object") return false;
    if (snap.drumName && DRUM_ERAS[snap.drumName]) this.loadDrum(snap.drumName);
    if (snap.riffName && RIFF_ERAS[snap.riffName]) this.loadRiff(snap.riffName);
    if (snap.keyName && MUSICAL_KEYS[snap.keyName] !== undefined) this.keyName = snap.keyName;
    if (Number.isFinite(Number(snap.bpm))) this.bpm = Math.max(70, Math.min(168, Number(snap.bpm)));
    if (Number.isFinite(Number(snap.grit))) this.grit = Math.max(0, Math.min(1, Number(snap.grit)));
    if (Number.isFinite(Number(snap.swing))) this.swing = Math.max(0, Math.min(0.35, Number(snap.swing)));
    if (snap.dropMode) this.dropMode = snap.dropMode;
    if (snap.accentSound && ACCENT_SOUNDS[snap.accentSound]) this.accentSound = snap.accentSound;
    if (snap.arrangementKey && ARRANGEMENT_PRESETS[snap.arrangementKey]) {
      this.setArrangement(snap.arrangementKey);
    }
    if (snap.chordProgKey && CHORD_PROGRESSIONS[snap.chordProgKey]) {
      this.chordProgKey = snap.chordProgKey;
    }
    if (Array.isArray(snap.customChords) && snap.customChords.length === 4) {
      this.customChords = [...snap.customChords];
    }
    if (snap.mix && typeof snap.mix === "object") {
      ["drums", "bass", "guitar", "sfx"].forEach((k) => {
        if (Number.isFinite(Number(snap.mix[k]))) {
          this.mix[k] = Math.max(0, Math.min(1.6, Number(snap.mix[k])));
        }
      });
    }
    if (snap.grid && typeof snap.grid === "object") {
      ["kick", "snare", "hat", "cowbell", "bass", "chord"].forEach((k) => {
        if (Array.isArray(snap.grid[k]) && snap.grid[k].length === 16) {
          this.grid[k] = snap.grid[k].map((v) => (v ? 1 : 0));
        }
      });
    }
    this.sectionStyles = snap.sectionStyles && typeof snap.sectionStyles === "object" ? { ...snap.sectionStyles } : {};
    this.stageBars = snap.stageBars && typeof snap.stageBars === "object" ? { ...snap.stageBars } : {};
    this.rebuildSectionGrids();
    if (snap.sectionGrids && typeof snap.sectionGrids === "object") {
      Object.entries(snap.sectionGrids).forEach(([id, g]) => {
        if (!g || typeof g !== "object") return;
        const next = {};
        ["kick", "snare", "hat", "cowbell", "bass", "chord"].forEach((k) => {
          next[k] = Array.isArray(g[k]) && g[k].length === 16 ? g[k].map((v) => (v ? 1 : 0)) : new Array(16).fill(0);
        });
        this.sectionGrids[id] = next;
      });
    }
    return true;
  }

  getActiveChordBars() {
    if (this.chordProgKey === "custom") return this.customChords;
    const p = CHORD_PROGRESSIONS[this.chordProgKey];
    return p ? p.bars : null;
  }

  getChordForBar(bar = this.barCount) {
    const root = MUSICAL_KEYS[this.keyName] || 36;
    return resolveChordForBar(this.getActiveChordBars(), bar, root, this.keyName);
  }

  setArrangement(key) {
    this.arrangementKey = ARRANGEMENT_PRESETS[key] ? key : "standard";
    const preset = ARRANGEMENT_PRESETS[this.arrangementKey];
    this.selectedStageStartBar = 0;
    this.barCount = 0;
    this.curStep = 0;
    this.sectionStyles = {};
    this.stageBars = {};
    this.editingStageId = preset.stages[0].id;
    this.rebuildSectionGrids();
  }

  jumpToStage(stageIndex) {
    const preset = ARRANGEMENT_PRESETS[this.arrangementKey] || ARRANGEMENT_PRESETS.standard;
    const idx = Math.max(0, Math.min(preset.stages.length - 1, stageIndex | 0));
    const startBar = getStageStartBar(this.arrangementKey, idx, this.stageBars);
    this.selectedStageStartBar = startBar;
    this.barCount = startBar;
    this.curStep = 0;
    this.editingStageId = preset.stages[idx].id;
  }

  loadDrum(name) {
    if (!DRUM_ERAS[name]) return;
    this.drumName = name;
    const d = DRUM_ERAS[name];
    this.bpm = d.bpm;
    this.swing = d.swing;
    this.grit = d.grit;
    this.grid.kick = [...d.kick];
    this.grid.snare = [...d.snare];
    this.grid.hat = [...d.hat];
    this.grid.cowbell = [...d.cowbell];
    this.rebuildSectionGrids();
  }

  loadRiff(name) {
    if (!RIFF_ERAS[name]) return;
    this.riffName = name;
    const r = RIFF_ERAS[name];
    this.grid.bass = [...r.bass];
    this.grid.chord = [...r.chord];
    this.rebuildSectionGrids();
  }

  trigKick(ctx, dest, t) {
    if ((this.mix ? this.mix.drums : 1.0) <= 0.01) return;
    const { out, scale } = this._channelBus(ctx, dest, "drums");
    if (this.useRealDrums && this._playSample(ctx, out, "kick", t, { gain: 0.56 * scale, lpHz: 4200 })) return;
    // Smooth 3ms attack ramp prevents any digital click/crackle on fast double-kicks!
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = "sine";
    o.frequency.setValueAtTime(150, t);
    o.frequency.exponentialRampToValueAtTime(54, t + 0.09);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.60 * scale, t + 0.003);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
    o.connect(g);
    g.connect(out);
    o.start(t);
    o.stop(t + 0.23);
  }

  trigSnare(ctx, dest, t, isClap = false) {
    if ((this.mix ? this.mix.drums : 1.0) <= 0.01) return;
    const { out, scale } = this._channelBus(ctx, dest, "drums");
    if (isClap) {
      if (!this.samplesLoaded && typeof fetch === "function") this.loadStudioSamples().catch(() => {});
      if (this.sampleBuffers.clap && this._playSample(ctx, out, "clap", t, { gain: 0.54 * scale, dur: 0.30 })) return;
    }
    if (!isClap && this.useRealDrums && this._playSample(ctx, out, "snare", t, { gain: 0.46 * scale, dur: 0.24, hpHz: 140 })) return;
    const n = ctx.createBufferSource();
    n.buffer = makeNoiseBuffer(ctx, 0.2);
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = isClap ? 1550 : 2100;
    bp.Q.value = isClap ? 1.8 : 0.9;
    const ng = ctx.createGain();
    ng.gain.setValueAtTime((isClap ? 0.54 : 0.46) * scale, t);
    ng.gain.exponentialRampToValueAtTime(0.001, t + (isClap ? 0.15 : 0.17));
    n.connect(bp);
    bp.connect(ng);
    ng.connect(out);
    n.start(t);
    n.stop(t + 0.19);

    if (!isClap) {
      const o = ctx.createOscillator();
      const og = ctx.createGain();
      o.type = "triangle";
      o.frequency.setValueAtTime(215, t);
      o.frequency.exponentialRampToValueAtTime(105, t + 0.08);
      og.gain.setValueAtTime(0.42 * scale, t);
      og.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
      o.connect(og);
      og.connect(out);
      o.start(t);
      o.stop(t + 0.12);
    }
  }

  trigHat(ctx, dest, t, open = false) {
    if ((this.mix ? this.mix.drums : 1.0) <= 0.01) return;
    const { out, scale } = this._channelBus(ctx, dest, "drums");
    if (this.useRealDrums && this._playSample(ctx, out, "hihat", t, { gain: (open ? 0.24 : 0.17) * scale, dur: open ? 0.24 : 0.07, hpHz: 1800 })) return;
    const n = ctx.createBufferSource();
    n.buffer = makeNoiseBuffer(ctx, open ? 0.15 : 0.05);
    const hp = ctx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.value = 8200;
    const g = ctx.createGain();
    g.gain.setValueAtTime((open ? 0.22 : 0.17) * scale, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + (open ? 0.13 : 0.045));
    n.connect(hp);
    hp.connect(g);
    g.connect(out);
    n.start(t);
    n.stop(t + (open ? 0.14 : 0.05));
  }

  trigCowbell(ctx, dest, t, boost = false) {
    if (!this.samplesLoaded && typeof fetch === "function") this.loadStudioSamples().catch(() => {});
    if (this.sampleBuffers.cowbell2) {
      this._playSample(ctx, dest, "cowbell2", t, { gain: boost ? 0.58 : 0.38, dur: 0.38 });
      return;
    }
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = 1150;
    bp.Q.value = 2.6;
    const g = ctx.createGain();
    g.gain.setValueAtTime(boost ? 0.58 : 0.34, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.21);
    bp.connect(g);
    g.connect(dest);
    [540, 800].forEach((freq) => {
      const o = ctx.createOscillator();
      o.type = "square";
      o.frequency.setValueAtTime(freq, t);
      o.connect(bp);
      o.start(t);
      o.stop(t + 0.22);
    });
  }

  trigBass(ctx, dest, t, midi, voice) {
    if ((this.mix ? this.mix.bass : 1.0) <= 0.01) return;
    const { out, scale } = this._channelBus(ctx, dest, "bass");
    if (this.useRealBand && (this.sampleBuffers.bass1 || this.sampleBuffers.bass2)) {
      const useLong = voice === "drill_808" || voice === "metal_doom" || voice === "strings" || voice === "piano";
      const key = useLong && this.sampleBuffers.bass2 ? "bass2" : (this.sampleBuffers.bass1 ? "bass1" : "bass2");
      const rootMidi = STUDIO_SAMPLE_META[key].rootMidi;
      // Keep bass inside clean natural range (E1..E3) so pitch-shifting stays fat & musical
      let targetMidi = midi;
      while (targetMidi > 52) targetMidi -= 12;
      while (targetMidi < 28) targetMidi += 12;
      const rate = Math.pow(2, (targetMidi - rootMidi) / 12);
      this._playSample(ctx, out, key, t, { gain: 0.44 * scale, rate, dur: useLong ? 0.38 : 0.26, lpHz: 1400 });
      return;
    }
    const o = ctx.createOscillator();
    const f = ctx.createBiquadFilter();
    const g = ctx.createGain();
    const isSub808 = voice === "drill_808" || voice === "strings" || voice === "piano";
    const isPsy = voice === "psy_rolling" || voice === "acid_303";
    o.type = isPsy ? "sawtooth" : (isSub808 ? "sine" : "triangle");
    o.frequency.setValueAtTime(midiToHz(midi), t);
    if (voice === "drill_808" && midi > 45) {
      o.frequency.exponentialRampToValueAtTime(midiToHz(midi - 5), t + 0.18);
    }
    f.type = "lowpass";
    if (voice === "acid_303") {
      // Iconic squelchy Roland TB-303 resonant filter sweep!
      const sweepMod = 1400 + ((this.barCount % 4) * 550);
      f.Q.value = 10.5;
      f.frequency.setValueAtTime(sweepMod, t);
      f.frequency.exponentialRampToValueAtTime(240, t + 0.15);
    } else if (voice === "psy_rolling") {
      f.Q.value = 3.2;
      f.frequency.setValueAtTime(1150, t);
      f.frequency.exponentialRampToValueAtTime(160, t + 0.09);
    } else {
      f.frequency.setValueAtTime(voice === "disco" ? 720 : 480, t);
      f.frequency.exponentialRampToValueAtTime(180, t + 0.22);
    }
    const dur = voice === "psy_rolling" ? 0.11 : (isSub808 ? 0.32 : 0.24);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime((isPsy ? 0.36 : (isSub808 ? 0.42 : 0.34)) * scale, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(f);
    if (this.grit > 0.25 && !isPsy) {
      const sh = ctx.createWaveShaper();
      sh.curve = makeDistortionCurve(this.grit * 0.45);
      f.connect(sh);
      sh.connect(g);
    } else {
      f.connect(g);
    }
    g.connect(out);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  trigChord(ctx, dest, t, rootMidi, voice, qualityOverride = null) {
    if ((this.mix ? this.mix.guitar : 1.0) <= 0.01) return;
    const { out, scale } = this._channelBus(ctx, dest, "guitar");
    if (this.useRealBand && (this.sampleBuffers.guitar1 || this.sampleBuffers.guitar2)) {
      const isTight = voice === "metal_thrash" || voice === "reggae" || voice === "banjo";
      const key = isTight && this.sampleBuffers.guitar1 ? "guitar1" : (this.sampleBuffers.guitar2 ? "guitar2" : "guitar1");
      const sampleRoot = STUDIO_SAMPLE_META[key].rootMidi;
      // Single unstacked studio guitar note with zero high-pass filtering — tight, in-tune in every Major & Minor key!
      let baseTarget = rootMidi + 12;
      while (baseTarget > 62) baseTarget -= 12;
      while (baseTarget < 48) baseTarget += 12;
      const dur = isTight ? 0.16 : 0.38;
      const rate = Math.pow(2, (baseTarget - sampleRoot) / 12);
      this._playSample(ctx, out, key, t, {
        gain: 0.24 * scale,
        rate,
        dur,
      });
      return;
    }
    const isMetal = voice.startsWith("metal_");
    const isMinor = qualityOverride ? qualityOverride === "m" : this.keyName.includes("Minor");
    const intervals =
      isMetal || voice === "pub_rock" ? [0, 7] :
      isMinor ? [0, 3, 7] : [0, 4, 7];
    const wave =
      isMetal || voice === "pub_rock" || voice === "synthpop" ? "sawtooth" : "triangle";
    const dur =
      voice === "metal_thrash" ? 0.14 :
      voice === "metal_doom" ? 0.44 :
      voice === "reggae" || voice === "banjo" || voice === "country" ? 0.16 : 0.30;
    const octaveShift = isMetal ? (voice === "metal_lead" ? 12 : 0) : 12;

    intervals.forEach((iv) => {
      const o = ctx.createOscillator();
      const f = ctx.createBiquadFilter();
      const g = ctx.createGain();
      o.type = wave;
      o.frequency.setValueAtTime(midiToHz(rootMidi + octaveShift + iv), t);
      f.type = "lowpass";
      f.frequency.setValueAtTime(isMetal ? 1850 : (voice === "pub_rock" || voice === "banjo" ? 1750 : 1500), t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime((isMetal ? 0.085 : 0.075) * scale, t + 0.006);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      o.connect(f);
      if (isMetal || (voice === "pub_rock" && this.grit > 0.2)) {
        const sh = ctx.createWaveShaper();
        sh.curve = makeDistortionCurve(isMetal ? 0.65 : this.grit * 0.5);
        f.connect(sh);
        sh.connect(g);
      } else {
        f.connect(g);
      }
      g.connect(out);
      o.start(t);
      o.stop(t + dur + 0.02);
    });
  }

  playCustomSfxBuffer(audioBuffer, gain = 0.85) {
    if (!audioBuffer) return;
    const ctx = this.ensureContext();
    if ((this.mix ? this.mix.sfx : 1.0) <= 0.01) return;
    const { out } = this._channelBus(ctx, this.masterGain, "sfx");
    const src = ctx.createBufferSource();
    src.buffer = audioBuffer;
    const g = ctx.createGain();
    g.gain.value = gain;
    src.connect(g);
    g.connect(out);
    src.start(ctx.currentTime + 0.01);
  }

  // Live Instant Mash SFX (auto-loads real studio WAVs if needed so even the very first tap is real!)
  async playSfx(type) {
    const ctx = this.ensureContext();
    if (!this.samplesLoaded && typeof fetch === "function") {
      try { await this.loadStudioSamples(); } catch (_) {}
    }
    if ((this.mix ? this.mix.sfx : 1.0) <= 0.01) return;
    const { out } = this._channelBus(ctx, this.masterGain, "sfx");
    this.triggerSfxAt(ctx, out, type, ctx.currentTime + 0.01);
  }

  triggerSfxAt(ctx, dest, type, t) {
    if (type === "cowbell") {
      this.trigCowbell(ctx, dest, t, true);
    } else if (type === "jinglebell") {
      if (!this.samplesLoaded && typeof fetch === "function") this.loadStudioSamples().catch(() => {});
      if (this.sampleBuffers.cowbell1) {
        this._playSample(ctx, dest, "cowbell1", t, { gain: 0.56, dur: 0.45 });
      } else {
        this.trigCowbell(ctx, dest, t, true);
      }
    } else if (type === "horn") {
      if (!this.samplesLoaded && typeof fetch === "function") this.loadStudioSamples().catch(() => {});
      if (this.sampleBuffers.horn && this._playSample(ctx, dest, "horn", t, { gain: 0.62 })) return;
      [0, 0.14, 0.28].forEach((off, idx) => {
        const dur = idx === 2 ? 0.42 : 0.11;
        [392, 494, 587].forEach((f) => {
          const o = ctx.createOscillator(), g = ctx.createGain();
          o.type = "sawtooth";
          o.frequency.setValueAtTime(f * 0.95, t + off);
          o.frequency.linearRampToValueAtTime(f, t + off + 0.03);
          g.gain.setValueAtTime(0.13, t + off);
          g.gain.exponentialRampToValueAtTime(0.001, t + off + dur);
          o.connect(g); g.connect(dest);
          o.start(t + off); o.stop(t + off + dur + 0.02);
        });
      });
    } else if (type === "siren") {
      if (!this.samplesLoaded && typeof fetch === "function") this.loadStudioSamples().catch(() => {});
      if (this.sampleBuffers.siren && this._playSample(ctx, dest, "siren", t, { gain: 0.58 })) return;
      const o = ctx.createOscillator(), lfo = ctx.createOscillator(), lfoG = ctx.createGain(), g = ctx.createGain();
      o.type = "sawtooth";
      o.frequency.setValueAtTime(680, t);
      o.frequency.exponentialRampToValueAtTime(1180, t + 0.35);
      o.frequency.exponentialRampToValueAtTime(620, t + 0.72);
      o.frequency.exponentialRampToValueAtTime(1240, t + 1.05);
      lfo.type = "sine"; lfo.frequency.value = 8.5; lfoG.gain.value = 110;
      lfo.connect(lfoG); lfoG.connect(o.frequency);
      const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 2400;
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.28, t + 0.04);
      g.gain.exponentialRampToValueAtTime(0.001, t + 1.25);
      o.connect(lp); lp.connect(g); g.connect(dest);
      o.start(t); lfo.start(t); o.stop(t + 1.28); lfo.stop(t + 1.28);
    } else if (type === "whistle") {
      if (!this.samplesLoaded && typeof fetch === "function") this.loadStudioSamples().catch(() => {});
      if (this.sampleBuffers.whistle && this._playSample(ctx, dest, "whistle", t, { gain: 0.52 })) return;
      const o = ctx.createOscillator(), lfo = ctx.createOscillator(), lfoG = ctx.createGain(), g = ctx.createGain();
      o.type = "sine";
      o.frequency.setValueAtTime(2650, t);
      o.frequency.linearRampToValueAtTime(2950, t + 0.12);
      o.frequency.linearRampToValueAtTime(2750, t + 0.36);
      lfo.type = "sine"; lfo.frequency.value = 34; lfoG.gain.value = 165;
      lfo.connect(lfoG); lfoG.connect(o.frequency);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.28, t + 0.025);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
      o.connect(g); g.connect(dest);
      o.start(t); lfo.start(t); o.stop(t + 0.43); lfo.stop(t + 0.43);
    } else if (type === "scratch") {
      [0, 0.11].forEach((off, idx) => {
        const src = ctx.createBufferSource();
        src.buffer = makeNoiseBuffer(ctx, 0.14);
        const bp = ctx.createBiquadFilter();
        bp.type = "bandpass"; bp.Q.value = 4.2;
        bp.frequency.setValueAtTime(idx === 0 ? 500 : 1900, t + off);
        bp.frequency.exponentialRampToValueAtTime(idx === 0 ? 2200 : 420, t + off + 0.09);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.5, t + off);
        g.gain.exponentialRampToValueAtTime(0.001, t + off + 0.1);
        src.connect(bp); bp.connect(g); g.connect(dest);
        src.start(t + off); src.stop(t + off + 0.11);
      });
    } else if (type === "clap") {
      if (!this.samplesLoaded && typeof fetch === "function") this.loadStudioSamples().catch(() => {});
      if (this.sampleBuffers.clap && this._playSample(ctx, dest, "clap", t, { gain: 0.62, dur: 0.32 })) return;
      [0, 0.022, 0.048].forEach((off) => this.trigSnare(ctx, dest, t + off, true));
    } else if (type === "subdrop") {
      // Clean punchy metalcore breakdown sub-drop (tuned so phone speakers stay crisp)
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = "sine";
      o.frequency.setValueAtTime(125, t);
      o.frequency.exponentialRampToValueAtTime(44, t + 0.95);
      g.gain.setValueAtTime(0.62, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 1.15);
      o.connect(g); g.connect(dest);
      o.start(t); o.stop(t + 1.18);
    } else if (type === "laser") {
      // Classic Bush Doof / Dub Laser Zap sweep!
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = "sawtooth";
      o.frequency.setValueAtTime(3400, t);
      o.frequency.exponentialRampToValueAtTime(140, t + 0.32);
      const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 3200;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.32, t + 0.005);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.34);
      o.connect(lp); lp.connect(g); g.connect(dest);
      o.start(t); o.stop(t + 0.36);
    } else if (type === "ahh") {
      if (!this.samplesLoaded && typeof fetch === "function") this.loadStudioSamples().catch(() => {});
      if (this.sampleBuffers.ahh) this._playSample(ctx, dest, "ahh", t, { gain: 0.64 });
    } else if (type === "lockdown") {
      if (!this.samplesLoaded && typeof fetch === "function") this.loadStudioSamples().catch(() => {});
      if (this.sampleBuffers.lockdown) this._playSample(ctx, dest, "lockdown", t, { gain: 0.64 });
    } else if (type === "crash") {
      if (!this.samplesLoaded && typeof fetch === "function") this.loadStudioSamples().catch(() => {});
      if (this.sampleBuffers.crash) this._playSample(ctx, dest, "crash", t, { gain: 0.56, dur: 1.4 });
    } else if (type === "powerstab") {
      if (!this.samplesLoaded && typeof fetch === "function") this.loadStudioSamples().catch(() => {});
      if (this.sampleBuffers.powerstab) this._playSample(ctx, dest, "powerstab", t, { gain: 0.52, dur: 1.2 });
    } else if (type === "kookabell") {
      // 🐦 THE KOOKABELL: Real Aussie Kookaburra laugh fused with real Twin Cowbells!
      if (!this.samplesLoaded && typeof fetch === "function") this.loadStudioSamples().catch(() => {});
      if (this.sampleBuffers.kooka) {
        this._playSample(ctx, dest, "kooka", t, { gain: 0.68, dur: 2.15 });
        this.trigCowbell(ctx, dest, t, false);
        this.trigCowbell(ctx, dest, t + 0.36, false);
        if (this.sampleBuffers.cowbell1) {
          this._playSample(ctx, dest, "cowbell1", t + 0.72, { gain: 0.38, dur: 0.36 });
        }
        return;
      }
      const notes = [
        [0.00, 620, 740, 0.09],
        [0.10, 680, 820, 0.09],
        [0.20, 780, 960, 0.08],
        [0.29, 980, 1280, 0.09],
        [0.39, 1260, 960, 0.09],
        [0.49, 1180, 860, 0.09],
        [0.59, 1040, 720, 0.11],
        [0.71, 880, 560, 0.14],
      ];
      notes.forEach(([off, f1, f2, dur], idx) => {
        const o = ctx.createOscillator(), bp = ctx.createBiquadFilter(), g = ctx.createGain();
        o.type = "triangle";
        o.frequency.setValueAtTime(f1, t + off);
        o.frequency.exponentialRampToValueAtTime(f2, t + off + dur);
        bp.type = "bandpass"; bp.frequency.value = (f1 + f2) * 0.65; bp.Q.value = 3.2;
        g.gain.setValueAtTime(0.0001, t + off);
        g.gain.linearRampToValueAtTime(0.42, t + off + 0.01);
        g.gain.exponentialRampToValueAtTime(0.001, t + off + dur);
        o.connect(bp); bp.connect(g); g.connect(dest);
        o.start(t + off); o.stop(t + off + dur + 0.01);
        if (idx % 2 === 0) this.trigCowbell(ctx, dest, t + off, false);
      });
    } else if (type === "whoopee") {
      // 💨 Classic comedy whoopee cushion raspberry!
      const o = ctx.createOscillator(), lfo = ctx.createOscillator(), lfoG = ctx.createGain();
      const lp = ctx.createBiquadFilter(), g = ctx.createGain();
      o.type = "sawtooth";
      o.frequency.setValueAtTime(115, t);
      o.frequency.exponentialRampToValueAtTime(48, t + 0.42);
      lfo.type = "square"; lfo.frequency.setValueAtTime(28, t); lfo.frequency.linearRampToValueAtTime(14, t + 0.42);
      lfoG.gain.value = 36;
      lfo.connect(lfoG); lfoG.connect(o.frequency);
      lp.type = "lowpass"; lp.frequency.setValueAtTime(680, t); lp.frequency.exponentialRampToValueAtTime(240, t + 0.42); lp.Q.value = 4;
      g.gain.setValueAtTime(0.001, t); g.gain.linearRampToValueAtTime(0.62, t + 0.03);
      g.gain.setValueAtTime(0.54, t + 0.32); g.gain.exponentialRampToValueAtTime(0.001, t + 0.46);
      o.connect(lp); lp.connect(g); g.connect(dest);
      o.start(t); lfo.start(t); o.stop(t + 0.48); lfo.stop(t + 0.48);
    } else if (type === "boing") {
      // 🌀 Cartoon spring BOING!
      const o = ctx.createOscillator(), lfo = ctx.createOscillator(), lfoG = ctx.createGain(), g = ctx.createGain();
      o.type = "triangle";
      o.frequency.setValueAtTime(150, t);
      o.frequency.exponentialRampToValueAtTime(520, t + 0.24);
      o.frequency.exponentialRampToValueAtTime(340, t + 0.52);
      lfo.type = "sine"; lfo.frequency.value = 18; lfoG.gain.value = 55;
      lfo.connect(lfoG); lfoG.connect(o.frequency);
      g.gain.setValueAtTime(0.001, t); g.gain.linearRampToValueAtTime(0.55, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
      o.connect(g); g.connect(dest);
      o.start(t); lfo.start(t); o.stop(t + 0.56); lfo.stop(t + 0.56);
    } else if (type === "quack") {
      // 🦆 Double silly duck QUACK-QUACK!
      [0, 0.19].forEach((off) => {
        const o = ctx.createOscillator(), bp = ctx.createBiquadFilter(), g = ctx.createGain();
        o.type = "sawtooth";
        o.frequency.setValueAtTime(310, t + off);
        o.frequency.exponentialRampToValueAtTime(215, t + off + 0.13);
        bp.type = "bandpass"; bp.Q.value = 5.5;
        bp.frequency.setValueAtTime(1600, t + off);
        bp.frequency.exponentialRampToValueAtTime(680, t + off + 0.13);
        g.gain.setValueAtTime(0.001, t + off); g.gain.linearRampToValueAtTime(0.55, t + off + 0.015);
        g.gain.exponentialRampToValueAtTime(0.001, t + off + 0.15);
        o.connect(bp); bp.connect(g); g.connect(dest);
        o.start(t + off); o.stop(t + off + 0.16);
      });
    } else if (type === "ribbit") {
      // 🐸 Bouncy cartoon frog RIB-BIT!
      [[0, 170, 560, 0.09], [0.14, 210, 740, 0.12]].forEach(([off, f1, f2, dur]) => {
        const o = ctx.createOscillator(), bp = ctx.createBiquadFilter(), g = ctx.createGain();
        o.type = "sawtooth";
        o.frequency.setValueAtTime(f1, t + off);
        o.frequency.exponentialRampToValueAtTime(f2, t + off + dur);
        bp.type = "bandpass"; bp.frequency.value = f2 * 1.1; bp.Q.value = 3.5;
        g.gain.setValueAtTime(0.001, t + off); g.gain.linearRampToValueAtTime(0.48, t + off + 0.01);
        g.gain.exponentialRampToValueAtTime(0.001, t + off + dur);
        o.connect(bp); bp.connect(g); g.connect(dest);
        o.start(t + off); o.stop(t + off + dur + 0.01);
      });
    } else if (type === "slide") {
      // 🛸 Cartoon slide whistle swoop!
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = "sine";
      o.frequency.setValueAtTime(420, t);
      o.frequency.exponentialRampToValueAtTime(2100, t + 0.28);
      o.frequency.exponentialRampToValueAtTime(1150, t + 0.44);
      g.gain.setValueAtTime(0.001, t); g.gain.linearRampToValueAtTime(0.36, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.46);
      o.connect(g); g.connect(dest);
      o.start(t); o.stop(t + 0.48);
    } else if (type === "robot") {
      // 🤖 Funny robot beep-boop-bloop chatter!
      [620, 1280, 440, 1520, 880].forEach((hz, idx) => {
        const off = idx * 0.065;
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.type = "square";
        o.frequency.setValueAtTime(hz, t + off);
        g.gain.setValueAtTime(0.001, t + off); g.gain.linearRampToValueAtTime(0.24, t + off + 0.008);
        g.gain.exponentialRampToValueAtTime(0.001, t + off + 0.058);
        o.connect(g); g.connect(dest);
        o.start(t + off); o.stop(t + off + 0.062);
      });
    }
  }

  trigAccent(ctx, dest, t) {
    if ((this.mix ? this.mix.sfx : 1.0) <= 0.01) return;
    const { out, scale } = this._channelBus(ctx, dest, "sfx");
    if (scale !== 1.0) {
      const outG = ctx.createGain();
      outG.gain.value = scale;
      outG.connect(out);
      dest = outG;
    } else {
      dest = out;
    }
    if (this.accentSound === "cowbell" || !ACCENT_SOUNDS[this.accentSound]) {
      this.trigCowbell(ctx, dest, t, false);
      return;
    }
    if (this.accentSound === "jinglebell") {
      if (!this.samplesLoaded && typeof fetch === "function") this.loadStudioSamples().catch(() => {});
      if (this.sampleBuffers.cowbell1) {
        this._playSample(ctx, dest, "cowbell1", t, { gain: 0.40, dur: 0.45 });
        return;
      }
      this.trigCowbell(ctx, dest, t, false);
      return;
    }
    if (this.accentSound === "kookabell") {
      // Beat-tight rhythmic Kookabell hit (real Kookaburra burst + real cowbell chime!)
      if (!this.samplesLoaded && typeof fetch === "function") this.loadStudioSamples().catch(() => {});
      if (this.sampleBuffers.kooka) {
        this._playSample(ctx, dest, "kooka", t, { gain: 0.56, dur: 0.48 });
        this.trigCowbell(ctx, dest, t, false);
        return;
      }
      const notes = [
        [0.00, 740, 980, 0.075],
        [0.08, 1080, 1340, 0.08],
        [0.17, 1220, 840, 0.095],
      ];
      notes.forEach(([off, f1, f2, dur], idx) => {
        const o = ctx.createOscillator(), bp = ctx.createBiquadFilter(), g = ctx.createGain();
        o.type = "triangle";
        o.frequency.setValueAtTime(f1, t + off);
        o.frequency.exponentialRampToValueAtTime(f2, t + off + dur);
        bp.type = "bandpass"; bp.frequency.value = (f1 + f2) * 0.65; bp.Q.value = 3.2;
        g.gain.setValueAtTime(0.0001, t + off);
        g.gain.linearRampToValueAtTime(0.38, t + off + 0.008);
        g.gain.exponentialRampToValueAtTime(0.001, t + off + dur);
        o.connect(bp); bp.connect(g); g.connect(dest);
        o.start(t + off); o.stop(t + off + dur + 0.01);
        if (idx === 0 || idx === 2) this.trigCowbell(ctx, dest, t + off, false);
      });
      return;
    }
    const g = ctx.createGain();
    g.gain.value = 0.72;
    g.connect(dest);
    this.triggerSfxAt(ctx, g, this.accentSound, t);
  }

  scheduleStep(ctx, dest, step, t, stageInfo = null, barIndex = this.barCount) {
    const r = RIFF_ERAS[this.riffName];
    const root = MUSICAL_KEYS[this.keyName] || 36;
    const ch = this.getChordForBar(barIndex);
    const bassMidi = ch.active ? root + ch.semitone + (r.bass_notes[step] >= 12 ? 12 : 0) : root + r.bass_notes[step];
    const chordMidi = ch.active ? root + ch.semitone : root + r.chord_roots[step];
    const chordQual = ch.active ? ch.quality : null;

    const resolvedStage = stageInfo && typeof stageInfo === "object" ? stageInfo : this.getStageInfo(barIndex);
    const activeGrid = resolvedStage ? this.getGridForStage(resolvedStage.stageId) : this.grid;

    if (this.dropMode === "none") {
      const style = typeof stageInfo === "string" ? stageInfo : (resolvedStage ? resolvedStage.style : "full");
      const isLastBar = !!(resolvedStage && resolvedStage.isLastBarOfStage);
      const isStageStart = !!(resolvedStage && resolvedStage.isStageStart);
      if (this.useRealDrums && (this.mix ? this.mix.drums : 1.0) > 0.01 && step === 0 && isStageStart && (style === "chorus_lift" || resolvedStage.stageId === "outro") && this.sampleBuffers.crash) {
        const { out, scale } = this._channelBus(ctx, dest, "drums");
        this._playSample(ctx, out, "crash", t, { gain: 0.42 * scale, dur: 1.4 });
      }
      const isClapStage = style === "clap_along" || this.drumName.includes("Disco");
      const isOpenHat = (style === "chorus_lift" || this.drumName.includes("Disco")) && step % 4 === 2;
      if (activeGrid.kick[step]) this.trigKick(ctx, dest, t);
      if (activeGrid.snare[step]) this.trigSnare(ctx, dest, t, isClapStage);
      else if (style !== "acapella" && isLastBar && (step === 14) && (style === "intro_strip" || style === "verse_tight" || style === "clap_along" || style === "riff_solo")) {
        this.trigSnare(ctx, dest, t, false);
      }
      if (activeGrid.hat[step]) this.trigHat(ctx, dest, t, isOpenHat);
      if (activeGrid.cowbell[step]) this.trigAccent(ctx, dest, t);
      if (activeGrid.bass[step]) this.trigBass(ctx, dest, t, bassMidi, r.voice);
      if (activeGrid.chord[step]) this.trigChord(ctx, dest, t, chordMidi, r.voice, chordQual);
      return;
    }

    if (this.dropMode === "acapella") return;
    if (this.dropMode === "clap_along") {
      if (step % 4 === 0) this.trigSnare(ctx, dest, t, true);
      if (activeGrid.bass[step]) this.trigBass(ctx, dest, t, bassMidi, r.voice);
      return;
    }

    const allowDrums = this.dropMode !== "riff_solo";
    if (allowDrums) {
      if (this.dropMode === "halftime") {
        if (step === 0 || step === 10) this.trigKick(ctx, dest, t);
        if (step === 8) this.trigSnare(ctx, dest, t, false);
        if (step % 4 === 0) this.trigHat(ctx, dest, t, false);
      } else {
        if (activeGrid.kick[step]) this.trigKick(ctx, dest, t);
        if (activeGrid.snare[step]) this.trigSnare(ctx, dest, t, this.drumName.includes("Disco"));
        if (activeGrid.hat[step]) this.trigHat(ctx, dest, t, this.drumName.includes("Disco") && step % 4 === 2);
        if (activeGrid.cowbell[step]) this.trigAccent(ctx, dest, t);
      }
    }
    if (activeGrid.bass[step]) this.trigBass(ctx, dest, t, bassMidi, r.voice);
    if (activeGrid.chord[step]) this.trigChord(ctx, dest, t, chordMidi, r.voice, chordQual);
  }

  start() {
    const ctx = this.ensureContext();
    if (this.isPlaying) return;
    this.isPlaying = true;
    this.curStep = 0;
    this.barCount = this.selectedStageStartBar || 0;
    this.nextNoteTime = ctx.currentTime + 0.05;
    this.timerId = setInterval(() => {
      const stepSec = 60.0 / this.bpm / 4.0;
      while (this.nextNoteTime < ctx.currentTime + 0.12) {
        const sw = this.curStep % 2 === 1 ? stepSec * this.swing : 0;
        const stageInfo = this.getStageInfo(this.barCount);
        this.scheduleStep(ctx, this.masterGain, this.curStep, this.nextNoteTime + sw, stageInfo, this.barCount);
        const s = this.curStep;
        const b = this.barCount;
        const delayMs = Math.max(0, (this.nextNoteTime - ctx.currentTime) * 1000);
        setTimeout(() => {
          if (this.isPlaying && this.onStep) this.onStep(s, b, stageInfo);
        }, delayMs);
        this.nextNoteTime += stepSec;
        this.curStep = (this.curStep + 1) % 16;
        if (this.curStep === 0) this.barCount++;
      }
    }, 25);
  }

  stop() {
    this.isPlaying = false;
    this.selectedStageStartBar = 0;
    if (this.timerId) {
      clearInterval(this.timerId);
      this.timerId = null;
    }
  }

  async renderBarsWav(bars = null) {
    this.ensureContext();
    const targetBars = bars || getTotalArrangementBars(this.arrangementKey, this.stageBars);
    bars = targetBars;
    const sr = 44100;
    const stepSec = 60.0 / this.bpm / 4.0;
    const totalSteps = 16 * bars;
    const dur = totalSteps * stepSec + 0.4;
    const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    const off = new OAC(2, Math.ceil(dur * sr), sr);
    const comp = off.createDynamicsCompressor();
    comp.threshold.value = -6;
    comp.ratio.value = 6;
    comp.connect(off.destination);
    for (let i = 0; i < totalSteps; i++) {
      const s = i % 16;
      const sw = s % 2 === 1 ? stepSec * this.swing : 0;
      const bIdx = Math.floor(i / 16);
      const stageInfo = this.getStageInfo(bIdx);
      this.scheduleStep(off, comp, s, 0.04 + i * stepSec + sw, stageInfo, bIdx);
    }
    const rendered = await off.startRendering();
    return { blob: encodeAudioBufferToWavBlob(rendered), duration: rendered.duration, bars: targetBars };
  }
}
