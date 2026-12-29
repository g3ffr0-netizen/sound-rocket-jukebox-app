/**
 * Zero-Reload 4-Track Live Looper ("The Four Materix"):
 *  - Direct MediaRecorder mic capture (iPhone audio/mp4 -> audio/aac -> audio/webm)
 *  - In-memory auto-trim leading silence + exact BPM bar-quantization with click-free crossfade
 *  - True overdubbing: Mate 2 records while Mate 1 stays looping live!
 *  - 1-click Stereo .WAV Bounce
 */

import { encodeAudioBufferToWavBlob } from "./audio-engine.js";

export const FOUR_MATERIX_LABELS = [
  "Track 1 · Beatbox / Table Beat",
  "Track 2 · Bass / Hummed Groove",
  "Track 3 · Main Hook / Chorus",
  "Track 4 · Ad-Libs / Pub Chant",
];

export function detectSupportedRecorderMime() {
  if (typeof MediaRecorder === "undefined" || !MediaRecorder.isTypeSupported) return "";
  for (const mime of ["audio/mp4", "audio/aac", "audio/webm;codecs=opus", "audio/webm"]) {
    if (MediaRecorder.isTypeSupported(mime)) return mime;
  }
  return "";
}

export function trimAndQuantizeAudioBuffer(ctx, srcBuf, bpm, bars, silenceThresh = 0.015) {
  const sr = srcBuf.sampleRate;
  const nch = srcBuf.numberOfChannels;
  const ch0 = srcBuf.getChannelData(0);

  let first = 0;
  for (let i = 0; i < ch0.length; i++) {
    if (Math.abs(ch0[i]) >= silenceThresh) {
      first = Math.max(0, i - Math.floor(sr * 0.015));
      break;
    }
  }

  const loopSec = (60.0 / Math.max(65, Math.min(168, bpm))) * 4.0 * Math.max(1, Math.min(8, bars));
  const targetLen = Math.max(Math.floor(sr * 0.5), Math.round(loopSec * sr));
  const out = ctx.createBuffer(nch, targetLen, sr);
  const fadeIn = Math.min(Math.floor(sr * 0.008), Math.floor(targetLen / 8));
  const fadeOut = Math.min(Math.floor(sr * 0.012), Math.floor(targetLen / 8));

  for (let c = 0; c < nch; c++) {
    const src = srcBuf.getChannelData(c);
    const dst = out.getChannelData(c);
    for (let i = 0; i < targetLen; i++) {
      const si = first + i;
      let val = si < src.length ? src[si] : 0;
      if (i < fadeIn) val *= i / Math.max(1, fadeIn);
      if (i >= targetLen - fadeOut) val *= (targetLen - 1 - i) / Math.max(1, fadeOut);
      dst[i] = val;
    }
  }
  return out;
}

export class FourMaterixLooper {
  constructor(audioEngine) {
    this.engine = audioEngine;
    this.bars = 2;
    this.isPlaying = false;
    this.clickEnabled = true;
    this.recordingIdx = -1;
    this.mediaStream = null;
    this.recorder = null;
    this.chunks = [];

    this.buffers = [null, null, null, null];
    this.sources = [null, null, null, null];
    this.gains = [null, null, null, null];
    this.muted = [false, false, false, false];
    this.volumes = [0.95, 0.9, 1.0, 0.9];
    this.labels = ["", "", "", ""];

    this.loopStart = 0;
    this.rafId = null;
    this.clickTimer = null;
    this.nextClick = 0;
    this.clickBeat = 0;
    this.onProgress = null;
    this.onStateChange = null;
  }

  getLoopDurSec() {
    return (60.0 / this.engine.bpm) * 4.0 * this.bars;
  }

  _playClick(ctx, t, accent) {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = "triangle";
    o.frequency.setValueAtTime(accent ? 1320 : 880, t);
    g.gain.setValueAtTime(0.22, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.055);
    o.connect(g);
    g.connect(ctx.destination);
    o.start(t);
    o.stop(t + 0.06);
  }

  startPlayback() {
    const ctx = this.engine.ensureContext();
    this.stopPlayback();
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -6;
    comp.ratio.value = 6;
    comp.connect(ctx.destination);

    const startAt = ctx.currentTime + 0.05;
    this.loopStart = startAt;
    const loopDur = this.getLoopDurSec();

    for (let i = 0; i < 4; i++) {
      if (!this.buffers[i]) continue;
      const src = ctx.createBufferSource();
      src.buffer = this.buffers[i];
      src.loop = true;
      src.loopStart = 0;
      src.loopEnd = Math.min(this.buffers[i].duration, loopDur);
      const g = ctx.createGain();
      g.gain.value = this.muted[i] ? 0.0 : this.volumes[i];
      src.connect(g);
      g.connect(comp);
      src.start(startAt);
      this.sources[i] = src;
      this.gains[i] = g;
    }

    const beatSec = 60.0 / this.engine.bpm;
    this.nextClick = startAt;
    this.clickBeat = 0;
    this.clickTimer = setInterval(() => {
      if (!this.isPlaying) return;
      while (this.nextClick < ctx.currentTime + 0.12) {
        if (this.clickEnabled) this._playClick(ctx, this.nextClick, this.clickBeat % 4 === 0);
        this.nextClick += beatSec;
        this.clickBeat++;
      }
    }, 25);

    this.isPlaying = true;
    const tick = () => {
      if (!this.isPlaying) return;
      const elapsed = (ctx.currentTime - this.loopStart) % loopDur;
      if (this.onProgress) this.onProgress(Math.max(0, Math.min(100, (elapsed / loopDur) * 100)));
      this.rafId = requestAnimationFrame(tick);
    };
    tick();
    if (this.onStateChange) this.onStateChange();
  }

  stopPlayback() {
    this.isPlaying = false;
    if (this.clickTimer) { clearInterval(this.clickTimer); this.clickTimer = null; }
    if (this.rafId) { cancelAnimationFrame(this.rafId); this.rafId = null; }
    for (let i = 0; i < 4; i++) {
      if (this.sources[i]) {
        try { this.sources[i].stop(); } catch (_) {}
        this.sources[i] = null;
      }
    }
    if (this.onProgress) this.onProgress(0);
    if (this.onStateChange) this.onStateChange();
  }

  toggleMute(idx) {
    if (!this.buffers[idx]) return;
    this.muted[idx] = !this.muted[idx];
    if (this.gains[idx] && this.engine.ctx) {
      this.gains[idx].gain.setTargetAtTime(this.muted[idx] ? 0.0 : this.volumes[idx], this.engine.ctx.currentTime, 0.015);
    }
    if (this.onStateChange) this.onStateChange();
  }

  setVolume(idx, val) {
    this.volumes[idx] = val;
    if (this.gains[idx] && this.engine.ctx && !this.muted[idx]) {
      this.gains[idx].gain.setTargetAtTime(val, this.engine.ctx.currentTime, 0.02);
    }
  }

  clearTrack(idx) {
    this.buffers[idx] = null;
    this.labels[idx] = "";
    this.muted[idx] = false;
    if (this.sources[idx]) {
      try { this.sources[idx].stop(); } catch (_) {}
      this.sources[idx] = null;
    }
    if (this.onStateChange) this.onStateChange();
  }

  clearAll() {
    this.stopPlayback();
    for (let i = 0; i < 4; i++) {
      this.buffers[i] = null;
      this.labels[i] = "";
      this.muted[i] = false;
    }
    if (this.onStateChange) this.onStateChange();
  }

  async toggleRecordTrack(idx, onStatus) {
    const ctx = this.engine.ensureContext();
    if (this.recordingIdx === idx && this.recorder && this.recorder.state === "recording") {
      this.recorder.stop();
      return;
    }
    if (this.recordingIdx !== -1) return;

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      if (onStatus) onStatus("Mic requires HTTPS (or localhost) on your phone/browser.");
      return;
    }

    try {
      this.mediaStream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (err) {
      if (onStatus) onStatus("Microphone access denied: " + err.message);
      return;
    }

    const mime = detectSupportedRecorderMime();
    this.chunks = [];
    this.recorder = mime ? new MediaRecorder(this.mediaStream, { mimeType: mime }) : new MediaRecorder(this.mediaStream);
    this.recordingIdx = idx;
    if (this.onStateChange) this.onStateChange();

    // Auto-start metronome/existing loops while recording so mates stay locked in!
    if (!this.isPlaying) this.startPlayback();

    const loopMs = Math.round(this.getLoopDurSec() * 1000);
    if (onStatus) onStatus(`● Recording ${FOUR_MATERIX_LABELS[idx]} (${this.bars} bars)... tap again to stop early!`);

    this.recorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) this.chunks.push(e.data);
    };

    const autoStopTimer = setTimeout(() => {
      if (this.recorder && this.recorder.state === "recording") this.recorder.stop();
    }, loopMs + 250);

    this.recorder.onstop = async () => {
      clearTimeout(autoStopTimer);
      if (this.mediaStream) {
        this.mediaStream.getTracks().forEach((t) => t.stop());
        this.mediaStream = null;
      }
      this.recordingIdx = -1;
      try {
        const blob = new Blob(this.chunks, { type: mime || "audio/webm" });
        const arr = await blob.arrayBuffer();
        const rawBuf = await ctx.decodeAudioData(arr.slice(0));
        this.buffers[idx] = trimAndQuantizeAudioBuffer(ctx, rawBuf, this.engine.bpm, this.bars);
        this.labels[idx] = `${this.bars}b @ ${this.engine.bpm} BPM`;
        this.muted[idx] = false;
        this.startPlayback();
        if (onStatus) onStatus(`✅ ${FOUR_MATERIX_LABELS[idx]} locked in & looping! Pass the phone to the next mate!`);
      } catch (err) {
        if (onStatus) onStatus("Could not decode loop take: " + err.message);
      }
      if (this.onStateChange) this.onStateChange();
    };

    this.recorder.start();
  }

  async loadBeatIntoTrack(idx = 0, onStatus) {
    this.engine.ensureContext();
    const sr = 44100;
    const stepSec = 60.0 / this.engine.bpm / 4.0;
    const totalSteps = 16 * this.bars;
    const loopSec = totalSteps * stepSec;
    const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    const off = new OAC(2, Math.round(loopSec * sr), sr);
    const comp = off.createDynamicsCompressor();
    comp.threshold.value = -6;
    comp.ratio.value = 6;
    comp.connect(off.destination);
    for (let i = 0; i < totalSteps; i++) {
      const s = i % 16;
      const sw = s % 2 === 1 ? stepSec * this.engine.swing : 0;
      this.engine.scheduleStep(off, comp, s, i * stepSec + sw, "full", Math.floor(i / 16));
    }
    const rendered = await off.startRendering();
    this.buffers[idx] = rendered;
    this.labels[idx] = `Beat · ${this.bars}b @ ${this.engine.bpm} BPM`;
    this.muted[idx] = false;
    this.startPlayback();
    if (onStatus) onStatus(`⚡ Loaded current Beat Mash into Track ${idx + 1} (${this.bars} bars @ ${this.engine.bpm} BPM) — now layer Tracks 2–4!`);
    if (this.onStateChange) this.onStateChange();
  }

  async bounceWav() {
    this.engine.ensureContext();
    const active = [0, 1, 2, 3].filter((i) => this.buffers[i] && !this.muted[i]);
    if (!active.length) throw new Error("Record and unmute at least 1 track first!");
    const sr = 44100;
    const loopDur = this.getLoopDurSec();
    const totalDur = loopDur * 4 + 0.15;
    const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    const off = new OAC(2, Math.ceil(totalDur * sr), sr);
    const comp = off.createDynamicsCompressor();
    comp.threshold.value = -5;
    comp.ratio.value = 7;
    comp.connect(off.destination);

    for (const i of active) {
      const src = off.createBufferSource();
      src.buffer = this.buffers[i];
      src.loop = true;
      src.loopStart = 0;
      src.loopEnd = Math.min(this.buffers[i].duration, loopDur);
      const g = off.createGain();
      g.gain.value = this.volumes[i];
      src.connect(g);
      g.connect(comp);
      src.start(0.02);
      src.stop(loopDur * 4 + 0.02);
    }
    const rendered = await off.startRendering();
    return { blob: encodeAudioBufferToWavBlob(rendered), duration: rendered.duration };
  }
}
