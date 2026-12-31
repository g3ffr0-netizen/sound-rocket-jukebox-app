/**
 * Zero-Reload Vocal Booth: Direct Mic Recording, YIN Pitch Detector + TD-PSOLA Scale-Lock Auto-Tune,
 * Pub Crowd Singalong / $1k Mic / 70s Disco / 80s Arena / Deep Drill FX, AirPods Sync & Master .WAV Bounce.
 */

import { encodeAudioBufferToWavBlob } from "./audio-engine.js";
import { detectSupportedRecorderMime } from "./looper-engine.js";
import { ARRANGEMENT_PRESETS, getStageTimeRange, getTotalArrangementBars } from "./arranger.js";

export function detectPitchYIN(frame, sr, minHz = 78, maxHz = 520) {
  const half = Math.floor(frame.length / 2);
  const minTau = Math.max(2, Math.floor(sr / maxHz));
  const maxTau = Math.min(half - 1, Math.floor(sr / minHz));
  const diff = new Float32Array(maxTau + 1);
  for (let tau = 1; tau <= maxTau; tau++) {
    let sum = 0;
    for (let i = 0; i < half; i++) {
      const d = frame[i] - frame[i + tau];
      sum += d * d;
    }
    diff[tau] = sum;
  }
  const cmndf = new Float32Array(maxTau + 1);
  cmndf[0] = 1;
  let running = 0;
  for (let tau = 1; tau <= maxTau; tau++) {
    running += diff[tau];
    cmndf[tau] = running > 0 ? (diff[tau] * tau) / running : 1;
  }
  for (let tau = minTau; tau <= maxTau; tau++) {
    if (cmndf[tau] < 0.16) {
      while (tau + 1 <= maxTau && cmndf[tau + 1] < cmndf[tau]) tau++;
      return sr / tau;
    }
  }
  return 0;
}

export function applyAutoTuneBuffer(ctx, srcBuf, strength = 0.7, rootMidi = 36, isMinor = true) {
  if (strength <= 0.02) return srcBuf;
  const sr = srcBuf.sampleRate;
  const input = srcBuf.getChannelData(0);
  const len = input.length;
  const out = new Float32Array(len);
  const scale = isMinor ? [0, 2, 3, 5, 7, 8, 10] : [0, 2, 4, 5, 7, 9, 11];
  const rootPc = ((rootMidi % 12) + 12) % 12;

  const win = 1024;
  const hop = 256;
  const norm = new Float32Array(len);

  for (let pos = 0; pos + win < len; pos += hop) {
    const slice = input.subarray(pos, pos + win);
    const hz = detectPitchYIN(slice, sr);
    let ratio = 1.0;
    if (hz > 75 && hz < 520) {
      const midi = 69 + 12 * Math.log2(hz / 440);
      let best = midi;
      let bestDist = 99;
      const baseOct = Math.floor(midi / 12) * 12;
      for (let oct = -12; oct <= 12; oct += 12) {
        for (const iv of scale) {
          const cand = baseOct + oct + ((rootPc + iv) % 12);
          const dist = Math.abs(cand - midi);
          if (dist < bestDist) {
            bestDist = dist;
            best = cand;
          }
        }
      }
      const targetMidi = midi + (best - midi) * strength;
      ratio = Math.pow(2, (targetMidi - midi) / 12);
      ratio = Math.max(0.75, Math.min(1.33, ratio));
    }

    for (let i = 0; i < win; i++) {
      const w = 0.5 * (1 - Math.cos((2 * Math.PI * i) / (win - 1)));
      const srcIdx = i * ratio;
      const i0 = Math.floor(srcIdx);
      const frac = srcIdx - i0;
      const s0 = i0 < win ? slice[i0] : 0;
      const s1 = i0 + 1 < win ? slice[i0 + 1] : s0;
      out[pos + i] += (s0 + frac * (s1 - s0)) * w;
      norm[pos + i] += w;
    }
  }

  for (let i = 0; i < len; i++) {
    out[i] = norm[i] > 0.001 ? out[i] / norm[i] : input[i];
  }
  const res = ctx.createBuffer(1, len, sr);
  res.copyToChannel(out, 0);
  return res;
}

export class VocalBoothEngine {
  constructor(audioEngine) {
    this.engine = audioEngine;
    this.rawVocalBuf = null;
    this.isRecording = false;
    this.isCountingIn = false;
    this.countInTimers = [];
    this.isPlaying = false;
    this.countInEnabled = true;
    this.mediaStream = null;
    this.recorder = null;
    this.chunks = [];
    this.activeSource = null;

    this.autoTuneStrength = 0.0;
    this.voiceFx = "pub_crowd";
    this.vocalVol = 1.05;
    this.beatVol = 0.80;
    this.syncMs = 0;

    // Section-by-section recording + full-song mixer state
    this.sectionTakes = {};
    this.activeSectionId = "intro";
    this.sfxEvents = [];
    this.sfxOverdubEnabled = true;
    this.activeSources = [];
    this.mixMasterGain = null;
    this.playheadTimer = null;
    this.autoStopTimer = null;
    this.progressTimer = null;
    this.fullSongStartCtxTime = 0;
    this.fullSongTotalSec = 0;
    this.isPlayingFullSong = false;
  }

  // ---- Pure state helpers ----
  getSectionTake(stageId) { return this.sectionTakes[stageId] || null; }
  setSectionMuted(stageId, muted) { if (this.sectionTakes[stageId]) this.sectionTakes[stageId].muted = !!muted; }
  clearSectionTake(stageId) { delete this.sectionTakes[stageId]; }
  hasAnyTake() { return Object.keys(this.sectionTakes).length > 0 || !!this.rawVocalBuf; }
  getRecordedSectionIds() { return Object.keys(this.sectionTakes); }
  addSfxEvent(sfxType, timeSec) { this.sfxEvents.push({ sfxType, timeSec: Math.max(0, Number(timeSec) || 0) }); }
  clearSfxEvents() { this.sfxEvents = []; }

  _playStickClick(ctx, t, accent = false) {
    // Crisp wooden drumstick count-in click (1-2-3-4!)
    const o = ctx.createOscillator();
    const bp = ctx.createBiquadFilter();
    const g = ctx.createGain();
    o.type = "triangle";
    o.frequency.setValueAtTime(accent ? 1950 : 1480, t);
    o.frequency.exponentialRampToValueAtTime(accent ? 1200 : 900, t + 0.025);
    bp.type = "bandpass";
    bp.frequency.value = accent ? 2200 : 1650;
    bp.Q.value = 3.0;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(accent ? 0.52 : 0.36, t + 0.002);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.045);
    o.connect(bp);
    bp.connect(g);
    g.connect(ctx.destination);
    o.start(t);
    o.stop(t + 0.05);
  }

  _cancelCountIn() {
    this.countInTimers.forEach((id) => clearTimeout(id));
    this.countInTimers = [];
    this.isCountingIn = false;
    if (this.autoStopTimer) { clearTimeout(this.autoStopTimer); this.autoStopTimer = null; }
  }

  _clearRecTimers() {
    if (this.autoStopTimer) { clearTimeout(this.autoStopTimer); this.autoStopTimer = null; }
    if (this.progressTimer) { clearInterval(this.progressTimer); this.progressTimer = null; }
  }

  async toggleRecord(onStatus, onDone, onCountIn) {
    return this.recordSection(this.activeSectionId, { onStatus, onDone, onCountIn });
  }

  async recordSection(stageId, { onStatus, onDone, onCountIn, onBarProgress } = {}) {
    const ctx = this.engine.ensureContext();
    if (this.isCountingIn) {
      this._cancelCountIn();
      if (this.mediaStream) {
        this.mediaStream.getTracks().forEach((t) => t.stop());
        this.mediaStream = null;
      }
      if (onCountIn) onCountIn(null);
      if (onStatus) onStatus("Count-in cancelled — tap Record whenever you're ready!");
      return;
    }
    if (this.isRecording && this.recorder && this.recorder.state === "recording") {
      this.recorder.stop();
      return;
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      if (onStatus) onStatus("Mic requires HTTPS (or localhost) on your phone/browser.");
      return;
    }
    try {
      this.mediaStream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (err) {
      if (onStatus) onStatus("Microphone permission denied: " + err.message);
      return;
    }

    const range = getStageTimeRange(this.engine.arrangementKey, stageId, this.engine.bpm, this.engine.stageBars);
    this.activeSectionId = range.stageId;
    this.stopMix();
    this.engine.stop();
    this.engine.jumpToStage(range.stageIndex);

    const mime = detectSupportedRecorderMime();
    this.chunks = [];
    this.recorder = mime ? new MediaRecorder(this.mediaStream, { mimeType: mime }) : new MediaRecorder(this.mediaStream);

    this.recorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) this.chunks.push(e.data);
    };

    this.recorder.onstop = async () => {
      this.isRecording = false;
      this._clearRecTimers();
      this.engine.stop();
      if (this.mediaStream) {
        this.mediaStream.getTracks().forEach((t) => t.stop());
        this.mediaStream = null;
      }
      try {
        const blob = new Blob(this.chunks, { type: mime || "audio/webm" });
        const arr = await blob.arrayBuffer();
        const buffer = await ctx.decodeAudioData(arr.slice(0));
        this.rawVocalBuf = buffer;
        this.sectionTakes[range.stageId] = { buffer, duration: buffer.duration, muted: false, volume: 1.0 };
        if (onStatus) onStatus(`✅ ${range.name} saved (${buffer.duration.toFixed(1)}s)!`);
        if (onDone) onDone(buffer, range);
      } catch (err) {
        if (onStatus) onStatus("Could not decode vocal recording: " + err.message);
      }
    };

    const beginRecordingNow = () => {
      this._cancelCountIn();
      this.isRecording = true;
      this.engine.start();
      this.recorder.start();
      const t0 = performance.now();
      const loopMode = !!(ARRANGEMENT_PRESETS[this.engine.arrangementKey] || {}).loopSingle;
      if (onCountIn) onCountIn("🎤 GO! SING NOW!");
      if (onStatus) onStatus(`● Recording ${range.name} over your beat... tap again to finish!`);
      this.progressTimer = setInterval(() => {
        const el = (performance.now() - t0) / 1000;
        const barInStage = Math.min(range.bars, Math.floor(el / range.barSec) + 1);
        const pct = Math.min(100, (el / range.durSec) * 100);
        if (onBarProgress) onBarProgress({ barInStage, barsInStage: range.bars, pct, elapsedSec: el });
      }, 80);
      if (!loopMode) {
        this.autoStopTimer = setTimeout(() => {
          if (this.recorder && this.recorder.state === "recording") this.recorder.stop();
        }, (range.durSec + 0.30) * 1000);
      }
    };

    if (!this.countInEnabled) {
      beginRecordingNow();
      return;
    }

    // 4-Beat Drummer Count-In (1... 2... 3... 4... GO!) locked to active BPM
    this.isCountingIn = true;
    const beatSec = 60.0 / Math.max(65, Math.min(168, this.engine.bpm));
    const beatMs = Math.round(beatSec * 1000);
    const t0 = ctx.currentTime + 0.05;

    for (let b = 0; b < 4; b++) {
      this._playStickClick(ctx, t0 + b * beatSec, b === 0);
      const id = setTimeout(() => {
        if (!this.isCountingIn) return;
        if (onCountIn) onCountIn(`🥁 ${b + 1}...`);
        if (onStatus) onStatus(`Drummer count-in: ${b + 1} of 4 — get ready to jump in on GO!`);
      }, b * beatMs);
      this.countInTimers.push(id);
    }

    const goId = setTimeout(() => {
      if (!this.isCountingIn) return;
      beginRecordingNow();
    }, 4 * beatMs);
    this.countInTimers.push(goId);
  }

  _wireFx(ctx, vocalBuf, dest, startAt, volScale = 1.0, maxDurSec = null) {
    const src = ctx.createBufferSource();
    src.buffer = vocalBuf;
    if (this.voiceFx === "deep_drill") src.playbackRate.value = 0.84;

    const outG = ctx.createGain();
    outG.gain.value = this.vocalVol * volScale;

    const hp = ctx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.value = this.voiceFx === "honky_radio" ? 420 : 85;
    src.connect(hp);

    let tail = hp;
    if (this.voiceFx === "honky_radio") {
      const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 2600;
      hp.connect(lp); tail = lp;
    } else if (this.voiceFx === "metal_scream") {
      // Overdriven metalcore / Knotfest megaphone scream distortion + mid-bite
      const sh = ctx.createWaveShaper();
      const curve = new Float32Array(256);
      for (let i = 0; i < 256; i++) {
        const x = (i * 2) / 256 - 1;
        curve[i] = ((3 + 48) * x * 20 * (Math.PI / 180)) / (Math.PI + 48 * Math.abs(x));
      }
      sh.curve = curve;
      const mid = ctx.createBiquadFilter(); mid.type = "peaking"; mid.frequency.value = 2200; mid.gain.value = 6.0;
      hp.connect(sh); sh.connect(mid); tail = mid;
    } else if (this.voiceFx === "studio_1k" || this.voiceFx === "disco_70s") {
      const hi = ctx.createBiquadFilter(); hi.type = "highshelf"; hi.frequency.value = 4200; hi.gain.value = 4.5;
      hp.connect(hi); tail = hi;
    }

    tail.connect(outG);

    if (this.voiceFx === "pub_crowd" || this.voiceFx === "disco_70s" || this.voiceFx === "stadium_80s" || this.voiceFx === "metal_scream") {
      const d1 = ctx.createDelay(0.5), d2 = ctx.createDelay(0.5);
      const g1 = ctx.createGain(), g2 = ctx.createGain();
      d1.delayTime.value = this.voiceFx === "stadium_80s" ? 0.22 : (this.voiceFx === "pub_crowd" ? 0.028 : 0.042);
      d2.delayTime.value = this.voiceFx === "stadium_80s" ? 0.37 : (this.voiceFx === "pub_crowd" ? 0.047 : 0.075);
      g1.gain.value = this.voiceFx === "pub_crowd" ? 0.56 : 0.38;
      g2.gain.value = this.voiceFx === "pub_crowd" ? 0.46 : 0.28;
      tail.connect(d1); d1.connect(g1); g1.connect(outG);
      tail.connect(d2); d2.connect(g2); g2.connect(outG);
    }

    outG.connect(dest);
    const offSec = this.syncMs / 1000.0;
    if (offSec >= 0) {
      if (maxDurSec) src.start(startAt + offSec, 0, maxDurSec);
      else src.start(startAt + offSec);
    } else {
      const trim = Math.min(Math.max(0, vocalBuf.duration - 0.05), Math.abs(offSec));
      if (maxDurSec) src.start(startAt, trim, maxDurSec);
      else src.start(startAt, trim);
    }
    return src;
  }

  _scheduleBeatForDuration(ctx, dest, startAt, totalSec) {
    if (this.beatVol <= 0.01) return;
    const bg = ctx.createGain();
    bg.gain.value = this.beatVol;
    bg.connect(dest);
    const stepSec = 60.0 / this.engine.bpm / 4.0;
    const totalSteps = Math.ceil(totalSec / stepSec);
    for (let i = 0; i < totalSteps; i++) {
      const s = i % 16;
      const sw = s % 2 === 1 ? stepSec * this.engine.swing : 0;
      const barIdx = (this.engine.selectedStageStartBar || 0) + Math.floor(i / 16);
      const stageInfo = this.engine.getStageInfo ? this.engine.getStageInfo(barIdx) : null;
      this.engine.scheduleStep(ctx, bg, s, startAt + i * stepSec + sw, stageInfo, barIdx);
    }
  }

  // Schedules `bars` bars of the dynamic arranged beat beginning at song bar `startBar`
  _scheduleBeatBars(ctx, dest, startAt, startBar, bars) {
    if (this.beatVol <= 0.01) return;
    const bg = ctx.createGain();
    bg.gain.value = this.beatVol;
    bg.connect(dest);
    const stepSec = 60.0 / this.engine.bpm / 4.0;
    for (let i = 0; i < bars * 16; i++) {
      const s = i % 16;
      const sw = s % 2 === 1 ? stepSec * this.engine.swing : 0;
      const bIdx = startBar + Math.floor(i / 16);
      const stageInfo = this.engine.getStageInfo(bIdx);
      this.engine.scheduleStep(ctx, bg, s, startAt + i * stepSec + sw, stageInfo, bIdx);
    }
  }

  stopMix() {
    this.isPlaying = false;
    this.isPlayingFullSong = false;
    if (this.playheadTimer) {
      clearInterval(this.playheadTimer);
      this.playheadTimer = null;
    }
    if (this.activeSource) {
      try { this.activeSource.stop(); } catch (_) {}
      this.activeSource = null;
    }
    this.activeSources.forEach((s) => { try { s.stop(); } catch (_) {} });
    this.activeSources = [];
    if (this.mixMasterGain) {
      try {
        this.mixMasterGain.gain.setValueAtTime(0, this.engine.ctx.currentTime);
        this.mixMasterGain.disconnect();
      } catch (_) {}
      this.mixMasterGain = null;
    }
  }

  _newMixBus(ctx) {
    this.mixMasterGain = ctx.createGain();
    this.mixMasterGain.gain.value = 1.0;
    this.mixMasterGain.connect(ctx.destination);
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -6;
    comp.ratio.value = 6;
    comp.connect(this.mixMasterGain);
    return comp;
  }

  previewSection(stageId, onEnded) {
    const ctx = this.engine.ensureContext();
    this.stopMix();
    this.engine.stop();
    const range = getStageTimeRange(this.engine.arrangementKey, stageId, this.engine.bpm, this.engine.stageBars);
    const isMinor = this.engine.keyName.includes("Minor");
    const comp = this._newMixBus(ctx);
    const startAt = ctx.currentTime + 0.06;
    this._scheduleBeatBars(ctx, comp, startAt, range.startBar, range.bars);
    const take = this.sectionTakes[range.stageId];
    if (take && !take.muted) {
      const tuned = applyAutoTuneBuffer(ctx, take.buffer, this.autoTuneStrength, 36, isMinor);
      this.activeSources.push(this._wireFx(ctx, tuned, comp, startAt, take.volume, range.durSec + 0.35));
    }
    this.isPlaying = true;
    this.playheadTimer = setTimeout(() => {
      this.stopMix();
      if (onEnded) onEnded();
    }, (range.durSec + 0.45) * 1000);
  }

  playFullSong({ onProgress, onEnded } = {}) {
    const ctx = this.engine.ensureContext();
    this.stopMix();
    this.engine.stop();
    const key = this.engine.arrangementKey;
    const preset = ARRANGEMENT_PRESETS[key] || ARRANGEMENT_PRESETS.standard;
    const totalBars = getTotalArrangementBars(key, this.engine.stageBars);
    const barSec = (60.0 / this.engine.bpm) * 4.0;
    const totalSec = totalBars * barSec;
    const isMinor = this.engine.keyName.includes("Minor");
    const comp = this._newMixBus(ctx);
    const startAt = ctx.currentTime + 0.08;

    this._scheduleBeatBars(ctx, comp, startAt, 0, totalBars);
    preset.stages.forEach((stg, idx) => {
      const take = this.sectionTakes[stg.id];
      if (!take || take.muted) return;
      const r = getStageTimeRange(key, idx, this.engine.bpm, this.engine.stageBars);
      const tuned = applyAutoTuneBuffer(ctx, take.buffer, this.autoTuneStrength, 36, isMinor);
      this.activeSources.push(this._wireFx(ctx, tuned, comp, startAt + r.startSec, take.volume, r.durSec + 0.35));
    });
    this.sfxEvents.forEach((ev) => {
      if (ev.timeSec < totalSec) this.engine.triggerSfxAt(ctx, comp, ev.sfxType, startAt + ev.timeSec);
    });

    this.fullSongStartCtxTime = startAt;
    this.fullSongTotalSec = totalSec;
    this.isPlaying = true;
    this.isPlayingFullSong = true;
    this.playheadTimer = setInterval(() => {
      const elapsed = Math.max(0, ctx.currentTime - startAt);
      const stageInfo = this.engine.getStageInfo(Math.min(totalBars - 1, Math.floor(elapsed / barSec)));
      if (onProgress) onProgress({ elapsedSec: elapsed, totalSec, pct: Math.min(100, (elapsed / totalSec) * 100), stageInfo });
      if (elapsed >= totalSec + 0.25) {
        this.stopMix();
        if (onEnded) onEnded();
      }
    }, 60);
  }

  stampLiveSfx(sfxType) {
    this.engine.playSfx(sfxType);
    if (this.isPlayingFullSong && this.sfxOverdubEnabled && this.engine.ctx) {
      const elapsed = Math.max(0, this.engine.ctx.currentTime - this.fullSongStartCtxTime);
      if (elapsed <= this.fullSongTotalSec) {
        this.addSfxEvent(sfxType, elapsed);
        return { stamped: true, timeSec: elapsed };
      }
    }
    return { stamped: false };
  }

  playMix(onEnded) {
    if (!this.rawVocalBuf) return;
    const ctx = this.engine.ensureContext();
    this.stopMix();
    const isMinor = this.engine.keyName.includes("Minor");
    const tuned = applyAutoTuneBuffer(ctx, this.rawVocalBuf, this.autoTuneStrength, 36, isMinor);

    const comp = this._newMixBus(ctx);
    const startAt = ctx.currentTime + 0.06;
    this._scheduleBeatForDuration(ctx, comp, startAt, tuned.duration + 0.4);
    const src = this._wireFx(ctx, tuned, comp, startAt);
    this.activeSource = src;
    this.isPlaying = true;
    src.onended = () => {
      this.isPlaying = false;
      if (onEnded) onEnded();
    };
  }

  async bounceFullSongWav() {
    const ctx = this.engine.ensureContext();
    const key = this.engine.arrangementKey;
    const preset = ARRANGEMENT_PRESETS[key] || ARRANGEMENT_PRESETS.standard;
    const totalBars = getTotalArrangementBars(key, this.engine.stageBars);
    const barSec = (60.0 / this.engine.bpm) * 4.0;
    const totalSec = totalBars * barSec;
    const isMinor = this.engine.keyName.includes("Minor");
    const sr = 44100;
    const dur = totalSec + 0.75;
    const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    const off = new OAC(2, Math.ceil(dur * sr), sr);
    const comp = off.createDynamicsCompressor();
    comp.threshold.value = -5;
    comp.ratio.value = 7;
    comp.connect(off.destination);

    this._scheduleBeatBars(off, comp, 0.04, 0, totalBars);
    let vocalSections = 0;
    preset.stages.forEach((stg, idx) => {
      const take = this.sectionTakes[stg.id];
      if (!take || take.muted) return;
      const r = getStageTimeRange(key, idx, this.engine.bpm, this.engine.stageBars);
      const tuned = applyAutoTuneBuffer(ctx, take.buffer, this.autoTuneStrength, 36, isMinor);
      this._wireFx(off, tuned, comp, 0.04 + r.startSec, take.volume, r.durSec + 0.35);
      vocalSections++;
    });
    this.sfxEvents.forEach((ev) => {
      if (ev.timeSec < totalSec) this.engine.triggerSfxAt(off, comp, ev.sfxType, 0.04 + ev.timeSec);
    });
    const rendered = await off.startRendering();
    return { blob: encodeAudioBufferToWavBlob(rendered), duration: rendered.duration, bars: totalBars, vocalSections, sfxCount: this.sfxEvents.length };
  }

  async bounceMasterWav() {
    if (Object.keys(this.sectionTakes).length > 0) return this.bounceFullSongWav();
    if (!this.rawVocalBuf) throw new Error("Record a vocal take first!");
    const ctx = this.engine.ensureContext();
    const isMinor = this.engine.keyName.includes("Minor");
    const tuned = applyAutoTuneBuffer(ctx, this.rawVocalBuf, this.autoTuneStrength, 36, isMinor);
    const sr = 44100;
    const dur = tuned.duration + 0.75;
    const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    const off = new OAC(2, Math.ceil(dur * sr), sr);
    const comp = off.createDynamicsCompressor();
    comp.threshold.value = -5;
    comp.ratio.value = 7;
    comp.connect(off.destination);

    this._scheduleBeatForDuration(off, comp, 0.04, dur - 0.2);
    this._wireFx(off, tuned, comp, 0.04);
    const rendered = await off.startRendering();
    return { blob: encodeAudioBufferToWavBlob(rendered), duration: rendered.duration };
  }
}
