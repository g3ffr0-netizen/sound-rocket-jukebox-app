import { DRUM_ERAS, RIFF_ERAS, MUSICAL_KEYS, filterPresetsByVibe } from "./presets.js";
import { CrossMashAudioEngine, downloadBlob } from "./audio-engine.js";
import { FourMaterixLooper, FOUR_MATERIX_LABELS } from "./looper-engine.js";
import { VocalBoothEngine } from "./vocal-engine.js";
import { generateLyrics, extractOptionLines } from "./lyric-writer.js";
import { ARRANGEMENT_PRESETS, getTotalArrangementBars } from "./arranger.js";

const engine = new CrossMashAudioEngine();
const looper = new FourMaterixLooper(engine);
const booth = new VocalBoothEngine(engine);

let activeVibe = "crossmash";
let lastAiText = "";
let teleLines = [];

// DOM refs
const drumSel = document.getElementById("drumSel");
const riffSel = document.getElementById("riffSel");
const keySel = document.getElementById("keySel");
const dropSel = document.getElementById("dropSel");
const bpmSlider = document.getElementById("bpmSlider");
const bpmVal = document.getElementById("bpmVal");
const gritSlider = document.getElementById("gritSlider");
const gritVal = document.getElementById("gritVal");
const swingSlider = document.getElementById("swingSlider");
const swingVal = document.getElementById("swingVal");
const btnPlayBeat = document.getElementById("btnPlayBeat");
const btnWildMash = document.getElementById("btnWildMash");
const btnExportBeat = document.getElementById("btnExportBeat");
const seqGrid = document.getElementById("seqGrid");
const kCurr = document.getElementById("kCurr");
const kNext = document.getElementById("kNext");
const boothCurr = document.getElementById("boothCurr");
const beatStatus = document.getElementById("beatStatus");
const arrangeSel = document.getElementById("arrangeSel");
const stageStrip = document.getElementById("stageStrip");
const boothStageStrip = document.getElementById("boothStageStrip");
const stageCounter = document.getElementById("stageCounter");
const kTag = document.getElementById("kTag");
const boothTag = document.getElementById("boothTag");

const teleEditor = document.getElementById("teleEditor");
const aiOut = document.getElementById("aiOut");
const optBtnRow = document.getElementById("optBtnRow");

const btnRecVocal = document.getElementById("btnRecVocal");
const btnPlayMix = document.getElementById("btnPlayMix");
const btnBounceHit = document.getElementById("btnBounceHit");
const boothStatus = document.getElementById("boothStatus");

const loopGrid = document.getElementById("loopGrid");
const loopProg = document.getElementById("loopProg");
const loopStatus = document.getElementById("loopStatus");
const btnLoopPlay = document.getElementById("btnLoopPlay");

function fillSelect(el, items, selected) {
  el.innerHTML = "";
  items.forEach((k) => {
    const o = document.createElement("option");
    o.value = k;
    o.textContent = k;
    if (k === selected) o.selected = true;
    el.appendChild(o);
  });
}

function refreshTeleLines() {
  teleLines = teleEditor.value
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter(Boolean);
  if (teleLines.length) {
    kCurr.textContent = teleLines[0];
    kNext.textContent = teleLines[1] ? `Next: ${teleLines[1]}` : "";
    boothCurr.textContent = teleLines[0];
  }
}

function renderSequencer() {
  seqGrid.innerHTML = "";
  const rows = [
    ["kick", "Kick"],
    ["snare", "Snare/Clap"],
    ["hat", "Hi-Hat"],
    ["cowbell", "🔔 Cowbell"],
    ["bass", "Bass / 808"],
    ["chord", "Riff/Chord"],
  ];
  rows.forEach(([key, label]) => {
    const row = document.createElement("div");
    row.className = "seq-row";
    const lbl = document.createElement("div");
    lbl.className = "row-lbl";
    lbl.textContent = label;
    row.appendChild(lbl);
    for (let s = 0; s < 16; s++) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `pad ${key}${engine.grid[key][s] ? " on" : ""}`;
      btn.dataset.step = String(s);
      btn.addEventListener("click", () => {
        engine.grid[key][s] = engine.grid[key][s] ? 0 : 1;
        btn.classList.toggle("on", !!engine.grid[key][s]);
      });
      row.appendChild(btn);
    }
    seqGrid.appendChild(row);
  });
}

function syncSlidersFromEngine() {
  bpmSlider.value = String(engine.bpm);
  bpmVal.textContent = String(engine.bpm);
  gritSlider.value = String(Math.round(engine.grit * 100));
  gritVal.textContent = `${Math.round(engine.grit * 100)}%`;
  swingSlider.value = String(Math.round(engine.swing * 100));
  swingVal.textContent = `${Math.round(engine.swing * 100)}%`;
}

function applyVibe(vibe) {
  activeVibe = vibe;
  document.querySelectorAll(".vibe-btn").forEach((b) => {
    b.classList.toggle("active", b.dataset.vibe === vibe);
  });
  const drums = filterPresetsByVibe(DRUM_ERAS, vibe);
  const riffs = filterPresetsByVibe(RIFF_ERAS, vibe);
  if (!drums.includes(engine.drumName)) engine.loadDrum(drums[0]);
  if (!riffs.includes(engine.riffName)) engine.loadRiff(riffs[0]);
  fillSelect(drumSel, drums, engine.drumName);
  fillSelect(riffSel, riffs, engine.riffName);
  syncSlidersFromEngine();
  renderSequencer();
  beatStatus.textContent =
    vibe === "crossmash"
      ? "⚡ CROSS-MASH UNLOCKED: All 23 Drum Eras × 21 Melody/Riff Eras ready!"
      : vibe === "rocket"
      ? "🚀 Sound Rocket Mode: Drill, Trap, Phonk, Country-Trap & Boom Bap!"
      : vibe === "metal"
      ? "🤘 METAL MODE: Double-Kick Thrash, Moshpit Breakdowns & Drop-D Chug Guitars!"
      : vibe === "doof"
      ? "🍄 BUSH DOOF MODE: 142 BPM Rolling Psytrance, Acid 303 Squelch & Laser Zaps!"
      : "🪩 Pub Jukebox Mode: 50s Rock 'n' Roll, 70s Disco, 80s Pub Rock & Classic Country!";
}

// Song Arrangement stage strips
function renderStageStrips(info = engine.getStageInfo(0)) {
  const preset = ARRANGEMENT_PRESETS[engine.arrangementKey] || ARRANGEMENT_PRESETS.standard;
  [stageStrip, boothStageStrip].forEach((strip) => {
    if (!strip) return;
    strip.innerHTML = "";
    preset.stages.forEach((stg, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      const active = idx === info.stageIndex;
      btn.className = `stage-pill${active ? " active" : ""}`;
      const sub = preset.loopSingle ? "Looping" : (active && engine.isPlaying ? `Bar ${info.barInStage} of ${info.barsInStage}` : `${stg.bars} Bars`);
      btn.innerHTML = `<span>${stg.name}</span><small>${sub}</small>`;
      btn.addEventListener("click", () => {
        engine.jumpToStage(idx);
        const si = engine.getStageInfo(engine.barCount);
        renderStageStrips(si);
        if (kTag) kTag.textContent = si.cue;
        if (boothTag) boothTag.textContent = si.cue;
        beatStatus.textContent = `Jumped to ${si.name}!`;
      });
      strip.appendChild(btn);
    });
  });
  stageCounter.textContent = preset.loopSingle
    ? `Free Loop · Bar ${info.barInStage}`
    : `${info.short} · Bar ${info.barInSong} / ${info.totalBars}`;
  btnExportBeat.textContent = preset.loopSingle ? "⬇ 8-Bar Beat (.WAV)" : `⬇ ${getTotalArrangementBars(engine.arrangementKey)}-Bar Full Song Beat (.WAV)`;
}

Object.entries(ARRANGEMENT_PRESETS).forEach(([k, p]) => {
  const o = document.createElement("option");
  o.value = k;
  o.textContent = p.label;
  if (k === engine.arrangementKey) o.selected = true;
  arrangeSel.appendChild(o);
});
arrangeSel.addEventListener("change", () => {
  engine.setArrangement(arrangeSel.value);
  const si = engine.getStageInfo(0);
  renderStageStrips(si);
  if (kTag) kTag.textContent = si.cue;
  if (boothTag) boothTag.textContent = si.cue;
  beatStatus.textContent = `Arrangement set: ${ARRANGEMENT_PRESETS[arrangeSel.value].label}`;
});

// Step visual callback
engine.onStep = (step, bar, stageInfo) => {
  seqGrid.querySelectorAll(".pad.now").forEach((el) => el.classList.remove("now"));
  seqGrid.querySelectorAll(`.pad[data-step="${step}"]`).forEach((el) => el.classList.add("now"));
  if (step === 0 && stageInfo) {
    renderStageStrips(stageInfo);
    const tag = `🎤 ${stageInfo.name.toUpperCase()} (BAR ${stageInfo.barInStage}/${stageInfo.barsInStage}) — ${stageInfo.cue}`;
    if (kTag) kTag.textContent = tag;
    if (boothTag) boothTag.textContent = tag;
  }
  if (step === 0 && teleLines.length) {
    const idx = bar % teleLines.length;
    kCurr.textContent = teleLines[idx];
    kNext.textContent = teleLines[(idx + 1) % teleLines.length] ? `Next: ${teleLines[(idx + 1) % teleLines.length]}` : "";
    boothCurr.textContent = teleLines[idx];
  }
};

// Vibe Switcher
document.querySelectorAll(".vibe-btn").forEach((b) => {
  b.addEventListener("click", () => applyVibe(b.dataset.vibe));
});

// Bottom Navigation
document.querySelectorAll(".nav-btn").forEach((b) => {
  b.addEventListener("click", () => {
    document.querySelectorAll(".nav-btn").forEach((x) => x.classList.remove("active"));
    document.querySelectorAll(".tab-panel").forEach((p) => p.classList.remove("active"));
    b.classList.add("active");
    document.getElementById(b.dataset.tab).classList.add("active");
  });
});

// Beat Lab Controls
drumSel.addEventListener("change", () => {
  engine.loadDrum(drumSel.value);
  syncSlidersFromEngine();
  renderSequencer();
});
riffSel.addEventListener("change", () => {
  engine.loadRiff(riffSel.value);
  renderSequencer();
});
keySel.addEventListener("change", () => { engine.keyName = keySel.value; });
dropSel.addEventListener("change", () => { engine.dropMode = dropSel.value; });
bpmSlider.addEventListener("input", () => { engine.bpm = Number(bpmSlider.value); bpmVal.textContent = String(engine.bpm); });
gritSlider.addEventListener("input", () => { engine.grit = Number(gritSlider.value) / 100; gritVal.textContent = `${gritSlider.value}%`; });
swingSlider.addEventListener("input", () => { engine.swing = Number(swingSlider.value) / 100; swingVal.textContent = `${swingSlider.value}%`; });

btnPlayBeat.addEventListener("click", () => {
  if (engine.isPlaying) {
    engine.stop();
    btnPlayBeat.textContent = "▶ PLAY BEAT";
    btnPlayBeat.classList.remove("playing");
  } else {
    engine.start();
    btnPlayBeat.textContent = "■ STOP BEAT";
    btnPlayBeat.classList.add("playing");
  }
});

btnWildMash.addEventListener("click", () => {
  applyVibe("crossmash");
  const dKeys = Object.keys(DRUM_ERAS);
  const rKeys = Object.keys(RIFF_ERAS);
  const kKeys = Object.keys(MUSICAL_KEYS);
  const pickD = dKeys[Math.floor(Math.random() * dKeys.length)];
  const pickR = rKeys[Math.floor(Math.random() * rKeys.length)];
  const pickK = kKeys[Math.floor(Math.random() * kKeys.length)];
  engine.loadDrum(pickD);
  engine.loadRiff(pickR);
  engine.keyName = pickK;
  drumSel.value = pickD;
  riffSel.value = pickR;
  keySel.value = pickK;
  syncSlidersFromEngine();
  renderSequencer();
  beatStatus.textContent = `⚡ WILD CROSS-MASH: ${pickD} × ${pickR}!`;
});

btnExportBeat.addEventListener("click", async () => {
  btnExportBeat.disabled = true;
  const totalBars = getTotalArrangementBars(engine.arrangementKey);
  beatStatus.textContent = `Rendering ${totalBars}-Bar Song Beat (.WAV)...`;
  try {
    const res = await engine.renderBarsWav(totalBars);
    downloadBlob(res.blob, `song_lab_${totalBars}bar_${engine.arrangementKey}_${engine.bpm}bpm.wav`);
    beatStatus.textContent = `✅ Downloaded ${totalBars}-bar beat (${res.duration.toFixed(1)}s stereo .WAV)!`;
  } catch (err) {
    beatStatus.textContent = "Export error: " + err.message;
  } finally {
    btnExportBeat.disabled = false;
  }
});

document.querySelectorAll(".sfx-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    engine.playSfx(btn.dataset.sfx);
    beatStatus.textContent = `Triggered ${btn.textContent}!`;
  });
});

// Song Lab Writer (Serious Songs, Anthems, Bars & Pub Roasts)
document.getElementById("btnGenLyrics").addEventListener("click", async () => {
  const mode = document.getElementById("lyricMode").value;
  const mood = document.getElementById("lyricMood").value;
  const style = document.getElementById("lyricStyle").value;
  const subject = document.getElementById("lyricSubject").value;
  const facts = document.getElementById("lyricFacts").value;
  const apiKey = localStorage.getItem("rj_gemini_key") || "";
  aiOut.style.display = "block";
  aiOut.textContent = "Writing 3 song options...";
  try {
    lastAiText = await generateLyrics({ mode, mood, subject, facts, style, apiKey });
    aiOut.textContent = lastAiText;
    optBtnRow.style.display = "flex";
  } catch (err) {
    aiOut.textContent = "Writer error: " + err.message;
  }
});

document.querySelectorAll("[data-load-opt]").forEach((b) => {
  b.addEventListener("click", () => {
    const clean = extractOptionLines(lastAiText, Number(b.dataset.loadOpt));
    teleEditor.value = clean;
    refreshTeleLines();
    beatStatus.textContent = `Loaded Option ${b.dataset.loadOpt} onto Giant Karaoke Screen!`;
  });
});

document.getElementById("btnSyncTele").addEventListener("click", refreshTeleLines);

// Vocal Booth
document.getElementById("chkCountIn").addEventListener("change", (e) => {
  booth.countInEnabled = e.target.checked;
});

btnRecVocal.addEventListener("click", async () => {
  await booth.toggleRecord(
    (msg) => {
      boothStatus.textContent = msg;
      btnRecVocal.textContent = booth.isCountingIn
        ? "✕ Cancel Count-In"
        : booth.isRecording
        ? "■ Stop Recording"
        : "● Record Over Beat";
      btnRecVocal.classList.toggle("recording", booth.isRecording || booth.isCountingIn);
    },
    () => {
      btnRecVocal.textContent = "● Record Over Beat";
      btnRecVocal.classList.remove("recording");
      btnPlayMix.disabled = false;
      btnBounceHit.disabled = false;
      refreshTeleLines();
    },
    (cueText) => {
      if (cueText === null) {
        refreshTeleLines();
      } else {
        boothCurr.textContent = cueText;
      }
    }
  );
});

document.getElementById("fxMode").addEventListener("change", (e) => { booth.voiceFx = e.target.value; });
document.getElementById("atStrength").addEventListener("change", (e) => { booth.autoTuneStrength = Number(e.target.value); });
document.getElementById("vVolSlider").addEventListener("input", (e) => {
  booth.vocalVol = Number(e.target.value) / 100;
  document.getElementById("vVolVal").textContent = `${e.target.value}%`;
});
document.getElementById("bVolSlider").addEventListener("input", (e) => {
  booth.beatVol = Number(e.target.value) / 100;
  document.getElementById("bVolVal").textContent = `${e.target.value}%`;
});
document.getElementById("syncSlider").addEventListener("input", (e) => {
  booth.syncMs = Number(e.target.value);
  document.getElementById("syncVal").textContent = `${e.target.value} ms`;
});

btnPlayMix.addEventListener("click", () => {
  if (booth.isPlaying) {
    booth.stopMix();
    btnPlayMix.textContent = "▶ Play Beat + Vocal";
    btnPlayMix.classList.remove("playing");
  } else {
    booth.playMix(() => {
      btnPlayMix.textContent = "▶ Play Beat + Vocal";
      btnPlayMix.classList.remove("playing");
    });
    btnPlayMix.textContent = "■ Stop Mix";
    btnPlayMix.classList.add("playing");
  }
});

btnBounceHit.addEventListener("click", async () => {
  btnBounceHit.disabled = true;
  boothStatus.textContent = "Bouncing Master Hit (.WAV)...";
  try {
    const res = await booth.bounceMasterWav();
    downloadBlob(res.blob, `song_lab_master_${engine.bpm}bpm.wav`);
    boothStatus.textContent = `✅ Master Hit downloaded (${res.duration.toFixed(1)}s stereo .WAV)!`;
  } catch (err) {
    boothStatus.textContent = "Bounce error: " + err.message;
  } finally {
    btnBounceHit.disabled = false;
  }
});

// Zero-Reload Four Materix Looper UI
function renderLooperCards() {
  loopGrid.innerHTML = "";
  for (let i = 0; i < 4; i++) {
    const has = !!looper.buffers[i];
    const isRec = looper.recordingIdx === i;
    const isMuted = looper.muted[i];

    const card = document.createElement("div");
    card.className = "loop-card";

    const pad = document.createElement("button");
    pad.type = "button";
    pad.className = `loop-pad c${i} ${has ? (isMuted ? "muted" : "live") : "empty"}`;
    pad.innerHTML = `<div>${FOUR_MATERIX_LABELS[i]}</div><div style="font-size:11px;opacity:0.85;">${
      isRec ? "● RECORDING..." : has ? (isMuted ? "MUTED (Tap to Drop In)" : `LIVE · ${looper.labels[i]}`) : "Empty — Tap Record Below"
    }</div>`;
    pad.addEventListener("click", () => looper.toggleMute(i));

    const row = document.createElement("div");
    row.className = "btn-row";
    const recBtn = document.createElement("button");
    recBtn.type = "button";
    recBtn.className = `btn btn-rec${isRec ? " recording" : ""}`;
    recBtn.style.flex = "1";
    recBtn.textContent = isRec ? "■ Stop" : (has ? "● Re-Rec" : "● Record");
    recBtn.addEventListener("click", () => looper.toggleRecordTrack(i, (m) => { loopStatus.textContent = m; }));

    const clrBtn = document.createElement("button");
    clrBtn.type = "button";
    clrBtn.className = "btn";
    clrBtn.textContent = "✕";
    clrBtn.disabled = !has;
    clrBtn.addEventListener("click", () => looper.clearTrack(i));

    row.appendChild(recBtn);
    row.appendChild(clrBtn);

    const vol = document.createElement("input");
    vol.type = "range";
    vol.min = "0";
    vol.max = "130";
    vol.value = String(Math.round(looper.volumes[i] * 100));
    vol.disabled = !has;
    vol.addEventListener("input", (e) => looper.setVolume(i, Number(e.target.value) / 100));

    card.appendChild(pad);
    card.appendChild(row);
    card.appendChild(vol);
    loopGrid.appendChild(card);
  }
  btnLoopPlay.textContent = looper.isPlaying ? "■ Stop Looper" : "▶ Play Looper";
  btnLoopPlay.classList.toggle("playing", looper.isPlaying);
}

looper.onProgress = (pct) => { loopProg.style.width = `${pct.toFixed(1)}%`; };
looper.onStateChange = renderLooperCards;

btnLoopPlay.addEventListener("click", () => {
  if (looper.isPlaying) looper.stopPlayback();
  else looper.startPlayback();
});
document.getElementById("loopBarsSel").addEventListener("change", (e) => { looper.bars = Number(e.target.value); });
document.getElementById("chkLoopClick").addEventListener("change", (e) => { looper.clickEnabled = e.target.checked; });
document.getElementById("btnLoopClearAll").addEventListener("click", () => { looper.clearAll(); loopStatus.textContent = "All 4 tracks cleared!"; });
document.getElementById("btnLoopBounce").addEventListener("click", async () => {
  try {
    loopStatus.textContent = "Bouncing Four Matetrix Mix (.WAV)...";
    const res = await looper.bounceWav();
    downloadBlob(res.blob, `the_four_matetrix_${engine.bpm}bpm.wav`);
    loopStatus.textContent = `✅ Downloaded Four Matetrix Mix (${res.duration.toFixed(1)}s stereo .WAV)!`;
  } catch (err) {
    loopStatus.textContent = err.message;
  }
});

// Tap-friendly ? Help Badges -> Instant Floating Tip Toast
const tipToast = document.getElementById("tipToast");
const tipText = document.getElementById("tipText");
let tipHideTimer = null;

function showHelpTip(msg) {
  tipText.textContent = msg;
  tipToast.classList.add("show");
  if (tipHideTimer) clearTimeout(tipHideTimer);
  tipHideTimer = setTimeout(() => tipToast.classList.remove("show"), 7500);
}

document.querySelectorAll(".help-q").forEach((btn) => {
  btn.addEventListener("click", (e) => {
    e.preventDefault();
    e.stopPropagation();
    showHelpTip(btn.dataset.tip || "");
  });
});
document.getElementById("btnCloseTip").addEventListener("click", () => {
  tipToast.classList.remove("show");
  if (tipHideTimer) clearTimeout(tipHideTimer);
});

// Step-by-Step Noob Guide Modal
const guideModal = document.getElementById("guideModal");
document.getElementById("btnOpenGuide").addEventListener("click", () => guideModal.classList.add("open"));
document.getElementById("btnCloseGuide").addEventListener("click", () => guideModal.classList.remove("open"));
document.getElementById("btnCloseGuideTop").addEventListener("click", () => guideModal.classList.remove("open"));
document.querySelectorAll("[data-guide-jump]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const tabId = btn.dataset.guideJump;
    guideModal.classList.remove("open");
    document.querySelectorAll(".nav-btn").forEach((x) => x.classList.toggle("active", x.dataset.tab === tabId));
    document.querySelectorAll(".tab-panel").forEach((p) => p.classList.toggle("active", p.id === tabId));
  });
});

// Settings / 2-in-1 Pass Modal
const passModal = document.getElementById("passModal");
const geminiKeyInput = document.getElementById("geminiKeyInput");
document.getElementById("btnOpenPass").addEventListener("click", () => {
  geminiKeyInput.value = localStorage.getItem("rj_gemini_key") || "";
  passModal.classList.add("open");
});
document.getElementById("btnClosePass").addEventListener("click", () => passModal.classList.remove("open"));
document.getElementById("btnSaveSettings").addEventListener("click", () => {
  localStorage.setItem("rj_gemini_key", geminiKeyInput.value.trim());
  passModal.classList.remove("open");
  beatStatus.textContent = "Settings saved on this device!";
});

// Boot
fillSelect(keySel, Object.keys(MUSICAL_KEYS), engine.keyName);
applyVibe("crossmash");
refreshTeleLines();
renderLooperCards();
renderStageStrips(engine.getStageInfo(0));

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("./sw.js").catch(() => {});
}
