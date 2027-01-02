import { DRUM_ERAS, RIFF_ERAS, MUSICAL_KEYS, filterPresetsByVibe } from "./presets.js";
import { CrossMashAudioEngine, ACCENT_SOUNDS, downloadBlob } from "./audio-engine.js";
import { FourMaterixLooper, FOUR_MATERIX_LABELS } from "./looper-engine.js";
import { VocalBoothEngine } from "./vocal-engine.js";
import { generateLyrics, extractOptionLines } from "./lyric-writer.js";
import { ARRANGEMENT_PRESETS, CHORD_PROGRESSIONS, CHORD_CHOICES, SECTION_STYLES, formatChordToken, getTotalArrangementBars, getStageTimeRange, getStageBars } from "./arranger.js";
import { SILLY_PADS, CUSTOM_SILLY_SLOTS, loadSavedSillyPads, saveSillyPadsToStorage, clearSavedSillyPads, encodeMonoPcmToDataUrl } from "./kids-mode.js";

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
const btnAutoShuffle = document.getElementById("btnAutoShuffle");
const btnShuffleNext = document.getElementById("btnShuffleNext");
const shuffleGenreSel = document.getElementById("shuffleGenreSel");
const shuffleBarsSel = document.getElementById("shuffleBarsSel");
const shuffleStatus = document.getElementById("shuffleStatus");
const btnPlayBeat = document.getElementById("btnPlayBeat");
const btnSeqPlay = document.getElementById("btnSeqPlay");
const btnWildMash = document.getElementById("btnWildMash");
const btnStudioKit = document.getElementById("btnStudioKit");
const btnStudioBand = document.getElementById("btnStudioBand");
const btnExportBeat = document.getElementById("btnExportBeat");
const saveBeatName = document.getElementById("saveBeatName");
const btnSaveBeat = document.getElementById("btnSaveBeat");
const savedBeatSel = document.getElementById("savedBeatSel");
const btnLoadBeat = document.getElementById("btnLoadBeat");
const btnDeleteBeat = document.getElementById("btnDeleteBeat");
const savedBeatCount = document.getElementById("savedBeatCount");
const mixDrums = document.getElementById("mixDrums");
const mixBass = document.getElementById("mixBass");
const mixGuitar = document.getElementById("mixGuitar");
const mixSfx = document.getElementById("mixSfx");
const mixDrumsVal = document.getElementById("mixDrumsVal");
const mixBassVal = document.getElementById("mixBassVal");
const mixGuitarVal = document.getElementById("mixGuitarVal");
const mixSfxVal = document.getElementById("mixSfxVal");
const seqGrid = document.getElementById("seqGrid");
const kCurr = document.getElementById("kCurr");
const kNext = document.getElementById("kNext");
const boothCurr = document.getElementById("boothCurr");
const beatStatus = document.getElementById("beatStatus");
const arrangeSel = document.getElementById("arrangeSel");
const accentSoundSel = document.getElementById("accentSoundSel");
const chordProgSel = document.getElementById("chordProgSel");
const chordBarStrip = document.getElementById("chordBarStrip");
const liveChordBadge = document.getElementById("liveChordBadge");
const stageStrip = document.getElementById("stageStrip");
const boothStageStrip = document.getElementById("boothStageStrip");
const stageCounter = document.getElementById("stageCounter");
const secEditTitle = document.getElementById("secEditTitle");
const secStyleSel = document.getElementById("secStyleSel");
const secBarsSel = document.getElementById("secBarsSel");
const btnCopySectionAll = document.getElementById("btnCopySectionAll");
const btnResetSection = document.getElementById("btnResetSection");
const seqSectionBadge = document.getElementById("seqSectionBadge");
const kTag = document.getElementById("kTag");
const boothTag = document.getElementById("boothTag");

const teleEditor = document.getElementById("teleEditor");
const aiOut = document.getElementById("aiOut");
const optBtnRow = document.getElementById("optBtnRow");

const btnOpenRecOverlay = document.getElementById("btnOpenRecOverlay");
const btnPlayFullSong = document.getElementById("btnPlayFullSong");
const songMixProg = document.getElementById("songMixProg");
const sectionMixList = document.getElementById("sectionMixList");
const sfxOverdubCount = document.getElementById("sfxOverdubCount");
const recOverlay = document.getElementById("recOverlay");
const ovStageBadge = document.getElementById("ovStageBadge");
const ovCue = document.getElementById("ovCue");
const ovLyrics = document.getElementById("ovLyrics");
const ovNext = document.getElementById("ovNext");
const ovBarLabel = document.getElementById("ovBarLabel");
const ovBarCount = document.getElementById("ovBarCount");
const ovBarFill = document.getElementById("ovBarFill");
const btnOverlayBigRec = document.getElementById("btnOverlayBigRec");
const ovBigMain = document.getElementById("ovBigMain");
const ovBigSub = document.getElementById("ovBigSub");
const ovPostActions = document.getElementById("ovPostActions");
const btnOvHear = document.getElementById("btnOvHear");
const btnOvRedo = document.getElementById("btnOvRedo");
const btnOvNext = document.getElementById("btnOvNext");
const btnCloseOverlay = document.getElementById("btnCloseOverlay");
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

function syncSectionEditorBar() {
  const preset = ARRANGEMENT_PRESETS[engine.arrangementKey] || ARRANGEMENT_PRESETS.standard;
  const stg = preset.stages.find((s) => s.id === engine.editingStageId) || preset.stages[0];
  if (!stg) return;
  const curStyle = engine.sectionStyles[stg.id] || stg.style || "full";
  const curBars = getStageBars(stg, engine.stageBars);
  if (secEditTitle) secEditTitle.textContent = `🎛️ Editing: ${stg.name}`;
  if (seqSectionBadge) seqSectionBadge.textContent = `Editing: ${stg.name}`;
  if (secStyleSel && secStyleSel.options.length) secStyleSel.value = curStyle;
  if (secBarsSel) {
    secBarsSel.disabled = !!preset.loopSingle;
    secBarsSel.value = String(curBars);
  }
}

function renderSequencer() {
  seqGrid.innerHTML = "";
  const activeGrid = engine.getActiveEditGrid();
  syncSectionEditorBar();
  const rows = [
    ["kick", "Kick"],
    ["snare", "Snare/Clap"],
    ["hat", "Hi-Hat"],
    ["cowbell", (ACCENT_SOUNDS[engine.accentSound] || ACCENT_SOUNDS.cowbell).rowLabel],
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
      btn.className = `pad ${key}${activeGrid[key][s] ? " on" : ""}`;
      btn.dataset.step = String(s);
      btn.addEventListener("click", () => {
        activeGrid[key][s] = activeGrid[key][s] ? 0 : 1;
        btn.classList.toggle("on", !!activeGrid[key][s]);
      });
      row.appendChild(btn);
    }
    seqGrid.appendChild(row);
  });
}

function syncSlidersFromEngine() {
  bpmSlider.value = String(engine.bpm);
  bpmVal.textContent = String(engine.bpm);
  if (mixDrums && engine.mix) {
    mixDrums.value = String(Math.round(engine.mix.drums * 100));
    if (mixDrumsVal) mixDrumsVal.textContent = `${mixDrums.value}%`;
    engine.setMix("drums", engine.mix.drums);
  }
  if (mixBass && engine.mix) {
    mixBass.value = String(Math.round(engine.mix.bass * 100));
    if (mixBassVal) mixBassVal.textContent = `${mixBass.value}%`;
    engine.setMix("bass", engine.mix.bass);
  }
  if (mixGuitar && engine.mix) {
    mixGuitar.value = String(Math.round(engine.mix.guitar * 100));
    if (mixGuitarVal) mixGuitarVal.textContent = `${mixGuitar.value}%`;
    engine.setMix("guitar", engine.mix.guitar);
  }
  if (mixSfx && engine.mix) {
    mixSfx.value = String(Math.round(engine.mix.sfx * 100));
    if (mixSfxVal) mixSfxVal.textContent = `${mixSfx.value}%`;
    engine.setMix("sfx", engine.mix.sfx);
  }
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
      const recorded = !!booth.getSectionTake(stg.id);
      const sBars = getStageBars(stg, engine.stageBars);
      btn.className = `stage-pill${active ? " active" : ""}${recorded ? " recorded" : ""}`;
      const sub = preset.loopSingle ? "Looping" : (active && engine.isPlaying ? `Bar ${info.barInStage} of ${info.barsInStage}` : `${sBars} Bar${sBars === 1 ? "" : "s"}`);
      btn.innerHTML = `<span>${recorded ? "✅ " : ""}${stg.name}</span><small>${sub}</small>`;
      btn.addEventListener("click", () => {
        booth.activeSectionId = stg.id;
        engine.jumpToStage(idx);
        const si = engine.getStageInfo(engine.barCount);
        renderStageStrips(si);
        renderSequencer();
        if (kTag) kTag.textContent = si.cue;
        if (boothTag) boothTag.textContent = si.cue;
        beatStatus.textContent = `🎛️ Editing ${si.name} — tap any square below to customize just this section!`;
      });
      strip.appendChild(btn);
    });
  });
  stageCounter.textContent = preset.loopSingle
    ? `Free Loop · Bar ${info.barInStage}`
    : `${info.short} · Bar ${info.barInSong} / ${info.totalBars}`;
  const activeStg = preset.stages.find((s) => s.id === booth.activeSectionId) || preset.stages[0];
  if (btnOpenRecOverlay) {
    btnOpenRecOverlay.textContent = booth.getSectionTake(activeStg.id)
      ? `🔄 RE-RECORD: ${activeStg.name.toUpperCase()} (Saved ✅)`
      : `🔴 HIT HERE TO RECORD SECTION: ${activeStg.name.toUpperCase()}`;
  }
  const totalSongBars = getTotalArrangementBars(engine.arrangementKey, engine.stageBars);
  if (btnPlayFullSong && !booth.isPlayingFullSong) {
    btnPlayFullSong.textContent = `▶ Play Full Song (${totalSongBars} Bars)`;
  }
  renderSectionMixList();
  btnExportBeat.textContent = preset.loopSingle ? "💾 Download 8-Bar Beat Only (.WAV)" : `💾 Download ${totalSongBars}-Bar Beat Only (.WAV)`;
  syncSectionEditorBar();
}

if (secStyleSel) {
  Object.entries(SECTION_STYLES).forEach(([k, label]) => {
    const o = document.createElement("option");
    o.value = k;
    o.textContent = label;
    secStyleSel.appendChild(o);
  });
  secStyleSel.addEventListener("change", () => {
    engine.setStageStyle(engine.editingStageId, secStyleSel.value);
    renderSequencer();
    beatStatus.textContent = `🎛️ Updated ${secEditTitle ? secEditTitle.textContent.replace("🎛️ Editing: ", "") : engine.editingStageId} feel to ${SECTION_STYLES[secStyleSel.value]}!`;
  });
}

if (secBarsSel) {
  secBarsSel.addEventListener("change", () => {
    const bars = Number(secBarsSel.value) || 2;
    engine.setStageBars(engine.editingStageId, bars);
    const si = engine.getStageInfo(engine.barCount);
    renderStageStrips(si);
    beatStatus.textContent = `🎛️ Section length set to ${bars} bar${bars === 1 ? "" : "s"} (${getTotalArrangementBars(engine.arrangementKey, engine.stageBars)} bars total)!`;
  });
}

if (btnCopySectionAll) {
  btnCopySectionAll.addEventListener("click", () => {
    engine.copySectionGridToAll(engine.editingStageId);
    renderSequencer();
    beatStatus.textContent = `📋 Copied this section's 16-step beat to all sections!`;
  });
}

if (btnResetSection) {
  btnResetSection.addEventListener("click", () => {
    engine.resetSectionGrid(engine.editingStageId);
    renderStageStrips(engine.getStageInfo(engine.barCount));
    renderSequencer();
    beatStatus.textContent = `↩ Reset this section back to its preset default!`;
  });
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
  booth.activeSectionId = (ARRANGEMENT_PRESETS[arrangeSel.value] || ARRANGEMENT_PRESETS.standard).stages[0].id;
  const si = engine.getStageInfo(0);
  renderStageStrips(si);
  renderSequencer();
  if (kTag) kTag.textContent = si.cue;
  if (boothTag) boothTag.textContent = si.cue;
  beatStatus.textContent = `Arrangement set: ${ARRANGEMENT_PRESETS[arrangeSel.value].label}`;
});

Object.entries(ACCENT_SOUNDS).forEach(([k, info]) => {
  const o = document.createElement("option");
  o.value = k;
  o.textContent = info.label;
  if (k === engine.accentSound) o.selected = true;
  accentSoundSel.appendChild(o);
});
accentSoundSel.addEventListener("change", () => {
  engine.accentSound = accentSoundSel.value;
  renderSequencer();
  engine.playSfx(engine.accentSound);
  beatStatus.textContent = `Row 4 / Chorus Hook swapped to ${ACCENT_SOUNDS[engine.accentSound].label}!`;
});

// 🎸 4-Bar Live Chord Progression Builder
Object.entries(CHORD_PROGRESSIONS).forEach(([k, info]) => {
  const o = document.createElement("option");
  o.value = k;
  o.textContent = info.label;
  if (k === engine.chordProgKey) o.selected = true;
  chordProgSel.appendChild(o);
});

function renderChordStrip(activeBar = engine.barCount) {
  const root = MUSICAL_KEYS[engine.keyName] || 36;
  const activeBars = engine.getActiveChordBars();
  const activeSlot = ((activeBar % 4) + 4) % 4;
  const curChord = engine.getChordForBar(activeBar);
  if (liveChordBadge) {
    liveChordBadge.textContent = curChord.active
      ? `Playing Bar ${activeSlot + 1}: ${curChord.label}`
      : `Auto Riff Key: ${curChord.label}`;
  }
  chordBarStrip.innerHTML = "";
  const displayBars = activeBars || engine.customChords;
  for (let i = 0; i < 4; i++) {
    const tok = displayBars[i] || "0_m";
    const card = document.createElement("div");
    card.className = `chord-card${engine.isPlaying && i === activeSlot ? " now" : ""}`;
    const barLbl = document.createElement("div");
    barLbl.className = "cbar";
    barLbl.textContent = `Bar ${i + 1}`;
    const nameEl = document.createElement("div");
    nameEl.className = "cname";
    nameEl.textContent = activeBars ? formatChordToken(tok, root) : "Auto";
    const sel = document.createElement("select");
    CHORD_CHOICES.forEach((c) => {
      const opt = document.createElement("option");
      opt.value = c.token;
      opt.textContent = `${formatChordToken(c.token, root)} (${c.deg.split(" ")[0]})`;
      if (c.token === tok) opt.selected = true;
      sel.appendChild(opt);
    });
    sel.addEventListener("change", () => {
      if (engine.chordProgKey !== "custom") {
        engine.customChords = [...(activeBars || engine.customChords)];
        engine.chordProgKey = "custom";
        chordProgSel.value = "custom";
      }
      engine.customChords[i] = sel.value;
      renderChordStrip(engine.barCount);
      beatStatus.textContent = `🎸 Custom Bar ${i + 1} set to ${formatChordToken(sel.value, root)}!`;
    });
    card.appendChild(barLbl);
    card.appendChild(nameEl);
    card.appendChild(sel);
    chordBarStrip.appendChild(card);
  }
}

chordProgSel.addEventListener("change", () => {
  engine.chordProgKey = chordProgSel.value;
  const p = CHORD_PROGRESSIONS[engine.chordProgKey];
  if (p && p.bars) engine.customChords = [...p.bars];
  renderChordStrip(engine.barCount);
  beatStatus.textContent = `🎸 Chord Progression: ${p.label}`;
});

// Step visual callback + Auto-Shuffle Jukebox bar counter
let autoShuffleOn = false;
let autoShuffleBarsLeft = 8;

function pickPoolForShuffleGenre(genre) {
  if (genre === "dance") {
    const dKeys = Object.keys(DRUM_ERAS).filter((k) => {
      const w = DRUM_ERAS[k].world;
      return w === "doof" || k.includes("Disco") || k.includes("Synth") || k.includes("Miami");
    });
    const rKeys = Object.keys(RIFF_ERAS).filter((k) => {
      const w = RIFF_ERAS[k].world;
      return w === "doof" || k.includes("Disco") || k.includes("Synth");
    });
    return { dKeys: dKeys.length ? dKeys : Object.keys(DRUM_ERAS), rKeys: rKeys.length ? rKeys : Object.keys(RIFF_ERAS) };
  }
  const dKeys = filterPresetsByVibe(DRUM_ERAS, genre);
  const rKeys = filterPresetsByVibe(RIFF_ERAS, genre);
  return { dKeys: dKeys.length ? dKeys : Object.keys(DRUM_ERAS), rKeys: rKeys.length ? rKeys : Object.keys(RIFF_ERAS) };
}

function loadNextShuffledBeat() {
  const genre = (shuffleGenreSel && shuffleGenreSel.value) || "crossmash";
  const { dKeys, rKeys } = pickPoolForShuffleGenre(genre);
  const kKeys = Object.keys(MUSICAL_KEYS);
  const pickDifferent = (arr, cur) => {
    if (arr.length <= 1) return arr[0];
    let c = arr[Math.floor(Math.random() * arr.length)];
    if (c === cur) c = arr[(arr.indexOf(cur) + 1) % arr.length];
    return c;
  };
  const pickD = pickDifferent(dKeys, engine.drumName);
  const pickR = pickDifferent(rKeys, engine.riffName);
  const pickK = kKeys[Math.floor(Math.random() * kKeys.length)];
  const vibeToApply = genre === "dance" ? "crossmash" : genre;
  applyVibe(vibeToApply);
  engine.loadDrum(pickD);
  engine.loadRiff(pickR);
  engine.keyName = pickK;
  drumSel.value = pickD;
  riffSel.value = pickR;
  keySel.value = pickK;
  syncSlidersFromEngine();
  renderSequencer();
  renderChordStrip(engine.barCount);
  const every = Number(shuffleBarsSel ? shuffleBarsSel.value : 8) || 8;
  autoShuffleBarsLeft = every;
  if (shuffleStatus && autoShuffleOn) shuffleStatus.textContent = `ON · ${autoShuffleBarsLeft} bars left`;
  beatStatus.textContent = `🔀 AUTO-SHUFFLE: ${pickD} × ${pickR} (${engine.bpm} BPM)!`;
}

engine.onStep = (step, bar, stageInfo) => {
  if (step === 0 && autoShuffleOn && bar > 0) {
    autoShuffleBarsLeft--;
    if (autoShuffleBarsLeft <= 0) {
      loadNextShuffledBeat();
    } else if (shuffleStatus) {
      shuffleStatus.textContent = `ON · ${autoShuffleBarsLeft} bar${autoShuffleBarsLeft === 1 ? "" : "s"} left`;
    }
  }
  if (step === 0 && stageInfo) {
    const stageChanged = engine.editingStageId !== stageInfo.stageId;
    engine.editingStageId = stageInfo.stageId;
    if (stageChanged) renderSequencer();
    renderStageStrips(stageInfo);
    renderChordStrip(bar);
    const chNow = engine.getChordForBar(bar);
    const chTxt = chNow.active ? ` · [${chNow.label}]` : "";
    const tag = `🎤 ${stageInfo.name.toUpperCase()} (BAR ${stageInfo.barInStage}/${stageInfo.barsInStage})${chTxt} — ${stageInfo.cue}`;
    if (kTag) kTag.textContent = tag;
    if (boothTag) boothTag.textContent = tag;
  }
  seqGrid.querySelectorAll(".pad.now").forEach((el) => el.classList.remove("now"));
  seqGrid.querySelectorAll(`.pad[data-step="${step}"]`).forEach((el) => el.classList.add("now"));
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
keySel.addEventListener("change", () => { engine.keyName = keySel.value; renderChordStrip(engine.barCount); });
dropSel.addEventListener("change", () => { engine.dropMode = dropSel.value; });
bpmSlider.addEventListener("input", () => { engine.bpm = Number(bpmSlider.value); bpmVal.textContent = String(engine.bpm); });

if (btnAutoShuffle) {
  btnAutoShuffle.addEventListener("click", () => {
    autoShuffleOn = !autoShuffleOn;
    const every = Number(shuffleBarsSel ? shuffleBarsSel.value : 8) || 8;
    autoShuffleBarsLeft = every;
    btnAutoShuffle.textContent = autoShuffleOn ? "🔀 SHUFFLE: ON!" : "🔀 SHUFFLE: OFF";
    btnAutoShuffle.style.background = autoShuffleOn ? "linear-gradient(135deg,#ec4899,#f59e0b)" : "rgba(236,72,153,0.18)";
    btnAutoShuffle.style.color = autoShuffleOn ? "#110d17" : "#fbcfe8";
    if (shuffleStatus) shuffleStatus.textContent = autoShuffleOn ? `ON · ${every} bars` : "OFF";
    if (autoShuffleOn) {
      loadNextShuffledBeat();
      if (!engine.isPlaying) {
        engine.start();
        syncPlayButtons();
      }
    } else {
      beatStatus.textContent = "Auto-Shuffle paused — staying locked on this groove!";
    }
  });
}

if (btnShuffleNext) {
  btnShuffleNext.addEventListener("click", () => {
    loadNextShuffledBeat();
    if (!engine.isPlaying) {
      engine.start();
      syncPlayButtons();
    }
  });
}

if (shuffleGenreSel) {
  shuffleGenreSel.addEventListener("change", () => {
    if (autoShuffleOn) loadNextShuffledBeat();
  });
}

if (shuffleBarsSel) {
  shuffleBarsSel.addEventListener("change", () => {
    autoShuffleBarsLeft = Number(shuffleBarsSel.value) || 8;
    if (shuffleStatus && autoShuffleOn) shuffleStatus.textContent = `ON · ${autoShuffleBarsLeft} bars`;
  });
}

// Live Mini Mixer sliders (Drums, Bass, Guitar, SFX) — real-time WebAudio sub-bus faders!
[
  [mixDrums, mixDrumsVal, "drums"],
  [mixBass, mixBassVal, "bass"],
  [mixGuitar, mixGuitarVal, "guitar"],
  [mixSfx, mixSfxVal, "sfx"],
].forEach(([sl, lbl, key]) => {
  if (!sl) return;
  const onSlide = () => {
    engine.setMix(key, Number(sl.value) / 100);
    if (lbl) lbl.textContent = `${sl.value}%`;
  };
  sl.addEventListener("input", onSlide);
  sl.addEventListener("change", onSlide);
});

// Pre-warm all 17 real studio WAV samples on the very first touch/click so even Tap #1 is instant!
const prewarmOnce = () => {
  engine.loadStudioSamples().catch(() => {});
  window.removeEventListener("pointerdown", prewarmOnce);
};
window.addEventListener("pointerdown", prewarmOnce, { passive: true });

function syncPlayButtons() {
  [btnPlayBeat, btnSeqPlay].forEach((b) => {
    if (!b) return;
    b.textContent = engine.isPlaying ? "■ STOP BEAT" : "▶ PLAY BEAT";
    b.classList.toggle("playing", engine.isPlaying);
  });
}

function toggleBeatPlayback() {
  if (engine.isPlaying) {
    engine.stop();
  } else {
    engine.start();
  }
  syncPlayButtons();
}

btnPlayBeat.addEventListener("click", toggleBeatPlayback);
if (btnSeqPlay) btnSeqPlay.addEventListener("click", toggleBeatPlayback);

// 💾 Saved Beats & Arrangements (100% offline localStorage)
const SAVED_BEATS_KEY = "song_lab_saved_beats_v1";

function readSavedBeats() {
  try {
    const raw = localStorage.getItem(SAVED_BEATS_KEY);
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list : [];
  } catch (_) {
    return [];
  }
}

function writeSavedBeats(list) {
  try {
    localStorage.setItem(SAVED_BEATS_KEY, JSON.stringify(list));
  } catch (_) {}
}

function renderSavedBeatsList(selectName = null) {
  if (!savedBeatSel) return;
  const list = readSavedBeats();
  savedBeatSel.innerHTML = "";
  if (savedBeatCount) savedBeatCount.textContent = `${list.length} Saved`;
  if (!list.length) {
    const o = document.createElement("option");
    o.value = "";
    o.textContent = "— No saved beats yet —";
    savedBeatSel.appendChild(o);
    if (btnLoadBeat) btnLoadBeat.disabled = true;
    if (btnDeleteBeat) btnDeleteBeat.disabled = true;
    return;
  }
  if (btnLoadBeat) btnLoadBeat.disabled = false;
  if (btnDeleteBeat) btnDeleteBeat.disabled = false;
  list.forEach((b, idx) => {
    const o = document.createElement("option");
    o.value = String(idx);
    const bars = getTotalArrangementBars(b.arrangementKey || "standard", b.stageBars || null);
    const icons = `${b.useRealDrums || (b.useRealDrums === undefined && b.useRealSamples) ? " 🥁" : ""}${b.useRealBand || (b.useRealBand === undefined && b.useRealSamples) ? " 🎸" : ""}`;
    o.textContent = `${b.name} (${b.bpm || 120} BPM · ${bars} Bars${icons})`;
    if (selectName && b.name === selectName) o.selected = true;
    savedBeatSel.appendChild(o);
  });
}

async function applyStudioButtonsUi(drumsOn, bandOn) {
  if (drumsOn || bandOn) {
    if (drumsOn && btnStudioKit) btnStudioKit.textContent = "⏳ Loading Drums...";
    if (bandOn && btnStudioBand) btnStudioBand.textContent = "⏳ Loading Bass & Guitar...";
    await engine.loadStudioSamples();
  }
  engine.useRealDrums = !!drumsOn;
  engine.useRealBand = !!bandOn;
  if (btnStudioKit) {
    btnStudioKit.textContent = engine.useRealDrums ? "🥁 REAL STUDIO DRUMS: ON!" : "🥁 REAL STUDIO DRUMS: OFF";
    btnStudioKit.style.background = engine.useRealDrums ? "linear-gradient(135deg,#059669,#10b981)" : "rgba(16,185,129,0.18)";
    btnStudioKit.style.color = engine.useRealDrums ? "#052e16" : "#a7f3d0";
  }
  if (btnStudioBand) {
    btnStudioBand.textContent = engine.useRealBand ? "🎸 REAL BASS & GUITAR: ON!" : "🎸 REAL BASS & GUITAR: OFF";
    btnStudioBand.style.background = engine.useRealBand ? "linear-gradient(135deg,#f59e0b,#ea580c)" : "rgba(245,158,11,0.18)";
    btnStudioBand.style.color = engine.useRealBand ? "#110d17" : "#fde68a";
  }
}

async function loadSavedBeatByIndex(idx) {
  const list = readSavedBeats();
  const snap = list[idx];
  if (!snap) return;
  applyVibe("crossmash");
  engine.importBeatSnapshot(snap);
  drumSel.value = engine.drumName;
  riffSel.value = engine.riffName;
  keySel.value = engine.keyName;
  dropSel.value = engine.dropMode;
  arrangeSel.value = engine.arrangementKey;
  accentSoundSel.value = engine.accentSound;
  chordProgSel.value = engine.chordProgKey;
  booth.activeSectionId = (ARRANGEMENT_PRESETS[engine.arrangementKey] || ARRANGEMENT_PRESETS.standard).stages[0].id;
  syncSlidersFromEngine();
  renderStageStrips(engine.getStageInfo(0));
  renderChordStrip(0);
  renderSequencer();
  if (saveBeatName) saveBeatName.value = snap.name;
  const wantDrums = snap.useRealDrums !== undefined ? !!snap.useRealDrums : !!snap.useRealSamples;
  const wantBand = snap.useRealBand !== undefined ? !!snap.useRealBand : !!snap.useRealSamples;
  try {
    await applyStudioButtonsUi(wantDrums, wantBand);
  } catch (_) {}
  beatStatus.textContent = `📂 Loaded saved beat "${snap.name}" (${engine.bpm} BPM, all custom sections restored)!`;
}

if (btnSaveBeat) {
  btnSaveBeat.addEventListener("click", () => {
    const list = readSavedBeats();
    const fallback = `My Beat ${list.length + 1}`;
    const name = (saveBeatName && saveBeatName.value.trim()) || fallback;
    const snap = engine.exportBeatSnapshot(name);
    const existingIdx = list.findIndex((x) => x.name.toLowerCase() === name.toLowerCase());
    if (existingIdx >= 0) list[existingIdx] = snap;
    else list.unshift(snap);
    writeSavedBeats(list);
    if (saveBeatName) saveBeatName.value = name;
    renderSavedBeatsList(name);
    beatStatus.textContent = `💾 Saved "${name}" (all custom sections, bar lengths & chords saved on this device)!`;
  });
}

if (btnLoadBeat) {
  btnLoadBeat.addEventListener("click", () => {
    if (!savedBeatSel || savedBeatSel.value === "") return;
    loadSavedBeatByIndex(Number(savedBeatSel.value));
  });
}

if (btnDeleteBeat) {
  btnDeleteBeat.addEventListener("click", () => {
    if (!savedBeatSel || savedBeatSel.value === "") return;
    const idx = Number(savedBeatSel.value);
    const list = readSavedBeats();
    const removed = list.splice(idx, 1)[0];
    writeSavedBeats(list);
    renderSavedBeatsList();
    if (removed) beatStatus.textContent = `🗑️ Deleted saved beat "${removed.name}".`;
  });
}

renderSavedBeatsList();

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

if (btnStudioKit) {
  btnStudioKit.addEventListener("click", async () => {
    const next = !engine.useRealDrums;
    try {
      await applyStudioButtonsUi(next, engine.useRealBand);
      beatStatus.textContent = next
        ? "🥁 Real Studio Drums LIVE! Acoustic Kick, Snare & Hi-Hat active — mix with synth OR Real Bass & Guitar!"
        : "Drums switched back to built-in synth kit.";
    } catch (err) {
      await applyStudioButtonsUi(false, engine.useRealBand);
      beatStatus.textContent = `Could not load studio drum WAVs: ${err.message}`;
    }
  });
}

if (btnStudioBand) {
  btnStudioBand.addEventListener("click", async () => {
    const next = !engine.useRealBand;
    try {
      await applyStudioButtonsUi(engine.useRealDrums, next);
      beatStatus.textContent = next
        ? "🎸 Real Studio Bass & Guitar LIVE! Unstacked raw amp tone auto-tuned to every chord!"
        : "Bass & Guitar switched back to built-in synth riffs.";
    } catch (err) {
      await applyStudioButtonsUi(engine.useRealDrums, false);
      beatStatus.textContent = `Could not load studio bass/guitar WAVs: ${err.message}`;
    }
  });
}

// 1-Tap Kookabell Nightclub Mix Preset
document.getElementById("btnKookabellMix").addEventListener("click", () => {
  applyVibe("crossmash");
  const dName = "🪩 70s Disco Four-on-the-Floor";
  const rName = "🍄 Acid 303 Squelch Sweep";
  const kName = "C Minor (Drill / Trap)";
  engine.loadDrum(dName);
  engine.loadRiff(rName);
  engine.keyName = kName;
  engine.bpm = 130;
  engine.swing = 0.08;
  engine.grit = 0.45;
  engine.setArrangement("doof_drop");
  booth.activeSectionId = ARRANGEMENT_PRESETS.doof_drop.stages[0].id;
  engine.accentSound = "kookabell";
  engine.grid.cowbell = [1, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 1, 0];
  engine.rebuildSectionGrids();

  drumSel.value = dName;
  riffSel.value = rName;
  keySel.value = kName;
  arrangeSel.value = "doof_drop";
  accentSoundSel.value = "kookabell";
  syncSlidersFromEngine();
  renderSequencer();
  renderStageStrips(engine.getStageInfo(0));
  renderChordStrip(0);

  teleEditor.value = [
    "Up before the sparrows when the sun starts to glow",
    "Bush telegraph ringing — everybody let's go!",
    "Hear the laugh in the gumtrees, turn the bass up loud",
    "When the Kookabell drops it's gonna shake the whole crowd!",
    "RING THE KOOKABELL! Hands up to the sky!",
    "From the bush to the nightclub taking everybody high!",
    "Feel the 303 drop, yeah the floor's on fire",
    "RING THE KOOKABELL — take it higher and higher!",
  ].join("\n");
  refreshTeleLines();
  engine.playSfx("kookabell");
  beatStatus.textContent = "🐦 KOOKABELL CLUB MIX LOADED! Hit ▶ PLAY BEAT (wait for Stage 3 Peak Drop!)";
});

// 1-Tap ⚡ WONDER-ROCK EPIC (Original Acoustic-to-Arena-Metal Fantasy Rock Homage!)
document.getElementById("btnWonderRock").addEventListener("click", () => {
  applyVibe("crossmash");
  const dName = "🤘 80s Metal Gallop";
  const rName = "🤘 Arena Metal Power Lead";
  const kName = "A Minor (80s Synth / Grime)";
  engine.loadDrum(dName);
  engine.loadRiff(rName);
  engine.keyName = kName;
  engine.bpm = 136;
  engine.swing = 0.04;
  engine.grit = 0.62;
  engine.setArrangement("metal_mosh");
  booth.activeSectionId = ARRANGEMENT_PRESETS.metal_mosh.stages[0].id;
  engine.accentSound = "cowbell";
  engine.chordProgKey = "epic_metal";
  engine.customChords = [...CHORD_PROGRESSIONS.epic_metal.bars];
  chordProgSel.value = "epic_metal";
  // Theatrical acoustic-to-epic-gallop stadium rock pattern
  engine.grid.kick    = [1, 0, 1, 0,  0, 0, 1, 0,  1, 0, 1, 0,  0, 1, 1, 0];
  engine.grid.snare   = [0, 0, 0, 0,  1, 0, 0, 0,  0, 0, 0, 0,  1, 0, 0, 1];
  engine.grid.hat     = [1, 0, 1, 0,  1, 0, 1, 0,  1, 0, 1, 0,  1, 0, 1, 1];
  engine.grid.cowbell = [1, 0, 0, 0,  0, 0, 0, 0,  1, 0, 0, 0,  0, 0, 1, 0];
  engine.grid.bass    = [1, 0, 1, 0,  0, 0, 1, 0,  1, 0, 1, 0,  1, 0, 1, 0];
  engine.grid.chord   = [1, 0, 0, 1,  0, 0, 1, 0,  1, 0, 0, 1,  0, 1, 1, 0];
  engine.rebuildSectionGrids();

  drumSel.value = dName;
  riffSel.value = rName;
  keySel.value = kName;
  arrangeSel.value = "metal_mosh";
  accentSoundSel.value = "cowbell";
  syncSlidersFromEngine();
  renderSequencer();
  renderStageStrips(engine.getStageInfo(0));
  renderChordStrip(0);

  teleEditor.value = [
    "High above the clouds where the thunder guitars roar...",
    "A legend grabs a pick and kicks open destiny's door!",
    "Strum the mighty acoustic — feel the dragon's fire rise!",
    "WONDER-ROCK HERO flying straight across the skies!",
    "What is the secret of that face-melting power chord?!",
    "Turning every amp to eleven with a mythical rock sword!",
    "Drop to half-time now... raise your horns up to the night —",
    "WONDER-ROCK FINALE — PURE GOLDEN ROCK 'N' ROLL MIGHT! 🤘⚡",
  ].join("\n");
  refreshTeleLines();
  engine.playSfx("subdrop");
  beatStatus.textContent = "⚡ WONDER-ROCK EPIC LOADED! Hit ▶ PLAY BEAT — Riff Intro → Gallop Verse → Arena Chorus → Half-Time Drop!";
});

// Giant Step-2 Button: Jump straight from Beat Mash -> Vocal Booth (no download/upload needed!)
document.getElementById("btnNextToBooth").addEventListener("click", () => {
  engine.stop();
  syncPlayButtons();
  document.querySelectorAll(".nav-btn").forEach((x) => x.classList.toggle("active", x.dataset.tab === "tab-booth"));
  document.querySelectorAll(".tab-panel").forEach((p) => p.classList.toggle("active", p.id === "tab-booth"));
  refreshStageUi();
  boothStatus.textContent = "✅ Your beat is already loaded & ready! Pick a section pill above and tap the big red Record button!";
  window.scrollTo({ top: 0, behavior: "smooth" });
});

// Pre-Loaded Basic Starter Beat per Genre (for beginners & young DJs to build layer-by-layer)
const GENRE_STARTERS = {
  rocket: {
    name: "Hip-Hop / Drill Basic Starter",
    bpm: 136,
    kick:    [1,0,0,0, 0,0,0,0, 0,0,1,0, 0,0,0,0],
    snare:   [0,0,0,0, 0,0,0,0, 1,0,0,0, 0,0,0,0],
    hat:     [1,0,1,0, 1,0,1,0, 1,0,1,0, 1,0,1,0],
    cowbell: [0,0,0,0, 0,0,0,0, 0,0,0,0, 0,0,0,0],
    bass:    [1,0,0,0, 0,0,0,0, 0,0,1,0, 0,0,0,0],
    chord:   [1,0,0,0, 0,0,0,0, 0,0,0,0, 0,0,0,0],
  },
  jukebox: {
    name: "Pub Rock / Disco Basic Starter",
    bpm: 120,
    kick:    [1,0,0,0, 0,0,0,0, 1,0,0,0, 0,0,0,0],
    snare:   [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,0],
    hat:     [1,0,1,0, 1,0,1,0, 1,0,1,0, 1,0,1,0],
    cowbell: [0,0,0,0, 0,0,0,0, 0,0,0,0, 0,0,0,0],
    bass:    [1,0,0,0, 0,0,0,0, 1,0,0,0, 0,0,0,0],
    chord:   [1,0,0,0, 0,0,0,0, 1,0,0,0, 0,0,0,0],
  },
  metal: {
    name: "Heavy Metal Basic Starter",
    bpm: 148,
    kick:    [1,0,1,0, 0,0,0,0, 1,0,1,0, 0,0,0,0],
    snare:   [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,0],
    hat:     [1,0,1,0, 1,0,1,0, 1,0,1,0, 1,0,1,0],
    cowbell: [0,0,0,0, 0,0,0,0, 0,0,0,0, 0,0,0,0],
    bass:    [1,0,1,0, 0,0,0,0, 1,0,1,0, 0,0,0,0],
    chord:   [1,0,0,0, 0,0,0,0, 1,0,0,0, 0,0,0,0],
  },
  doof: {
    name: "Club / Bush Doof Basic Starter",
    bpm: 132,
    kick:    [1,0,0,0, 1,0,0,0, 1,0,0,0, 1,0,0,0],
    snare:   [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,0],
    hat:     [0,0,1,0, 0,0,1,0, 0,0,1,0, 0,0,1,0],
    cowbell: [0,0,0,0, 0,0,0,0, 0,0,0,0, 0,0,0,0],
    bass:    [0,0,1,0, 0,0,1,0, 0,0,1,0, 0,0,1,0],
    chord:   [1,0,0,0, 0,0,0,0, 0,0,0,0, 0,0,0,0],
  },
};

document.getElementById("btnBasicStarter").addEventListener("click", () => {
  const key = GENRE_STARTERS[activeVibe] ? activeVibe : "jukebox";
  const st = GENRE_STARTERS[key];
  engine.bpm = st.bpm;
  const g = engine.getActiveEditGrid();
  g.kick = [...st.kick];
  g.snare = [...st.snare];
  g.hat = [...st.hat];
  g.cowbell = [...st.cowbell];
  g.bass = [...st.bass];
  g.chord = [...st.chord];
  syncSlidersFromEngine();
  renderSequencer();
  beatStatus.textContent = `🐣 Loaded ${st.name} into this section! Press ▶ PLAY BEAT and tap empty squares to build it up!`;
});

btnExportBeat.addEventListener("click", async () => {
  btnExportBeat.disabled = true;
  const totalBars = getTotalArrangementBars(engine.arrangementKey, engine.stageBars);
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

// Vocal Booth: section-by-section recorder + full-song mixer
document.getElementById("chkCountIn").addEventListener("change", (e) => {
  booth.countInEnabled = e.target.checked;
});

function activePreset() {
  return ARRANGEMENT_PRESETS[engine.arrangementKey] || ARRANGEMENT_PRESETS.standard;
}
function idleInfo() {
  const r = getStageTimeRange(engine.arrangementKey, booth.activeSectionId, engine.bpm, engine.stageBars);
  return engine.getStageInfo(r.startBar);
}
function refreshStageUi() {
  renderStageStrips(idleInfo());
}

function renderSectionMixList() {
  if (!sectionMixList) return;
  sectionMixList.innerHTML = "";
  activePreset().stages.forEach((stg) => {
    const take = booth.getSectionTake(stg.id);
    const row = document.createElement("div");
    row.className = "sec-mix-row";
    const name = document.createElement("div");
    name.className = "sec-name";
    name.innerHTML = `${stg.name}<small>${getStageBars(stg, engine.stageBars)} bars · ${take ? `✅ ${take.duration.toFixed(1)}s${take.muted ? " (muted)" : ""}` : "Beat only"}</small>`;
    row.appendChild(name);

    const mk = (label, fn, disabled = false) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "btn";
      b.textContent = label;
      b.disabled = disabled;
      b.addEventListener("click", fn);
      row.appendChild(b);
    };
    mk(take ? "🔄 Redo" : "🔴 Rec", () => openRecOverlay(stg.id));
    mk("▶ Solo", () => {
      if (booth.isPlaying) { booth.stopMix(); return; }
      booth.previewSection(stg.id, () => {});
    }, false);
    mk(take && take.muted ? "🔊 On" : "🔇 Mute", () => { booth.setSectionMuted(stg.id, !take.muted); refreshStageUi(); }, !take);
    mk("✕", () => { booth.clearSectionTake(stg.id); refreshStageUi(); }, !take);
    sectionMixList.appendChild(row);
  });
}

// ---- Giant Section Record Overlay ----
let ovStageId = "intro";

function setBigState(state, main, sub) {
  btnOverlayBigRec.className = `ov-big-btn ${state}`;
  if (main) ovBigMain.textContent = main;
  if (sub !== undefined) ovBigSub.textContent = sub;
}

function syncOverlayHeader(stageId) {
  const preset = activePreset();
  const idx = Math.max(0, preset.stages.findIndex((s) => s.id === stageId));
  const stg = preset.stages[idx];
  ovStageId = stg.id;
  booth.activeSectionId = stg.id;
  const stgBars = getStageBars(stg, engine.stageBars);
  ovStageBadge.textContent = `SECTION ${idx + 1} OF ${preset.stages.length} · ${stg.name.toUpperCase()} (${stgBars} BARS)`;
  ovCue.textContent = stg.cue;
  const n = preset.stages.length;
  let lines = teleLines.slice();
  if (lines.length > 4) {
    const per = Math.ceil(lines.length / n);
    lines = lines.slice(idx * per, idx * per + per);
  }
  ovLyrics.textContent = lines.length ? lines.join("\n") : "Sing or rap whatever you like for this section!";
  ovNext.textContent = "";
  ovBarLabel.textContent = "Ready to record this section";
  ovBarCount.textContent = `0 / ${stgBars} Bars`;
  ovBarFill.style.width = "0%";
  const next = preset.stages[idx + 1];
  btnOvNext.textContent = next ? `➡ Next: ${next.short}` : "🎧 Done — Mix Full Song";
}

function openRecOverlay(stageId) {
  engine.stop();
  booth.stopMix();
  resetFullSongButton();
  syncOverlayHeader(stageId);
  ovPostActions.style.display = "none";
  setBigState("ready", "🔴 HIT HERE TO RECORD", "1-2-3-4 Drummer Count-In → Auto-stops when section finishes");
  ovStatus.textContent = "Pop headphones on so the beat stays clean in your mic!";
  recOverlay.classList.add("open");
  refreshStageUi();
}

function closeRecOverlay() {
  if (booth.isRecording || booth.isCountingIn) booth.recordSection(ovStageId, {});
  booth.stopMix();
  recOverlay.classList.remove("open");
  refreshStageUi();
}

function startOverlayRecording() {
  const preset = activePreset();
  const stg = preset.stages.find((s) => s.id === ovStageId) || preset.stages[0];
  ovPostActions.style.display = "none";
  booth.recordSection(ovStageId, {
    onStatus: (m) => { ovStatus.textContent = m; },
    onCountIn: (t) => {
      if (t === null) setBigState("ready", "🔴 HIT HERE TO RECORD", "1-2-3-4 Drummer Count-In → Auto-stops when section finishes");
      else if (t.startsWith("🥁")) setBigState("countin", t, "Get ready...");
      else {
        setBigState("recording", `🎤 RECORDING — TAP HERE TO FINISH`, stg.name);
        ovBarLabel.textContent = "Recording...";
      }
    },
    onBarProgress: (p) => {
      ovBarFill.style.width = `${p.pct.toFixed(1)}%`;
      ovBarCount.textContent = `${p.barInStage} / ${p.barsInStage} Bars`;
    },
    onDone: () => {
      setBigState("saved", `✅ ${stg.name.toUpperCase()} SAVED!`, "Hear it, redo it, or move on");
      ovBarFill.style.width = "100%";
      ovBarLabel.textContent = "Section saved";
      ovPostActions.style.display = "grid";
      refreshStageUi();
    },
  });
}

btnOverlayBigRec.addEventListener("click", startOverlayRecording);
btnOvRedo.addEventListener("click", () => { setBigState("ready", "🔴 HIT HERE TO RECORD", ""); startOverlayRecording(); });
btnOvHear.addEventListener("click", () => {
  if (booth.isPlaying) { booth.stopMix(); btnOvHear.textContent = "▶ Hear My Take"; return; }
  btnOvHear.textContent = "■ Stop";
  booth.previewSection(ovStageId, () => { btnOvHear.textContent = "▶ Hear My Take"; });
});
btnOvNext.addEventListener("click", () => {
  booth.stopMix();
  btnOvHear.textContent = "▶ Hear My Take";
  const preset = activePreset();
  const idx = preset.stages.findIndex((s) => s.id === ovStageId);
  const next = preset.stages[idx + 1];
  if (next) openRecOverlay(next.id);
  else {
    recOverlay.classList.remove("open");
    boothStatus.textContent = "🎧 All sections done — tap ▶ Play Full Song!";
    refreshStageUi();
  }
});
btnCloseOverlay.addEventListener("click", closeRecOverlay);
btnOpenRecOverlay.addEventListener("click", () => openRecOverlay(booth.activeSectionId));

// ---- Full song playback, SFX overdubs, bounce ----
function resetFullSongButton() {
  btnPlayFullSong.textContent = `▶ Play Full Song (${getTotalArrangementBars(engine.arrangementKey, engine.stageBars)} Bars)`;
  btnPlayFullSong.classList.remove("playing");
  songMixProg.style.width = "0%";
}

function updateSfxCount() {
  sfxOverdubCount.textContent = `${booth.sfxEvents.length} SFX Stamped`;
}

btnPlayFullSong.addEventListener("click", () => {
  if (booth.isPlayingFullSong) {
    booth.stopMix();
    resetFullSongButton();
    refreshStageUi();
    return;
  }
  btnPlayFullSong.textContent = "■ Stop Full Song";
  btnPlayFullSong.classList.add("playing");
  let lastKey = "";
  booth.playFullSong({
    onProgress: (p) => {
      songMixProg.style.width = `${p.pct.toFixed(1)}%`;
      const key = `${p.stageInfo.stageIndex}-${p.stageInfo.barInStage}`;
      if (key !== lastKey) {
        lastKey = key;
        renderStageStrips(p.stageInfo);
        const tag = `🎤 ${p.stageInfo.name.toUpperCase()} (BAR ${p.stageInfo.barInStage}/${p.stageInfo.barsInStage}) — ${p.stageInfo.cue}`;
        if (boothTag) boothTag.textContent = tag;
        if (kTag) kTag.textContent = tag;
      }
    },
    onEnded: () => { resetFullSongButton(); refreshStageUi(); boothStatus.textContent = "Full song finished!"; },
  });
});

document.getElementById("chkSfxOverdub").addEventListener("change", (e) => { booth.sfxOverdubEnabled = e.target.checked; });
document.getElementById("btnClearSfx").addEventListener("click", () => { booth.clearSfxEvents(); updateSfxCount(); });
document.querySelectorAll(".booth-sfx").forEach((btn) => {
  btn.addEventListener("click", () => {
    const res = booth.stampLiveSfx(btn.dataset.sfx);
    updateSfxCount();
    boothStatus.textContent = res.stamped
      ? `🔥 Stamped ${btn.textContent} at ${res.timeSec.toFixed(1)}s into your song!`
      : `Previewed ${btn.textContent} (hit ▶ Play Full Song to stamp it in!)`;
  });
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

btnBounceHit.addEventListener("click", async () => {
  btnBounceHit.disabled = true;
  boothStatus.textContent = "Bouncing Full Song (.WAV)...";
  try {
    const res = await booth.bounceFullSongWav();
    downloadBlob(res.blob, `song_lab_full_song_${engine.arrangementKey}_${engine.bpm}bpm.wav`);
    boothStatus.textContent = `✅ Full song downloaded (${res.duration.toFixed(1)}s, ${res.vocalSections} vocal section(s), ${res.sfxCount} SFX)!`;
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

document.getElementById("btnLoopLoadBeat").addEventListener("click", async () => {
  const btn = document.getElementById("btnLoopLoadBeat");
  btn.disabled = true;
  loopStatus.textContent = "Loading your Beat Mash groove into Track 1...";
  try {
    engine.stop();
    await looper.loadBeatIntoTrack(0, (m) => { loopStatus.textContent = m; });
  } catch (err) {
    loopStatus.textContent = "Load beat error: " + err.message;
  } finally {
    btn.disabled = false;
  }
});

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

// 1-Tap Share Song Lab & Beta Tester Feedback Modal
document.getElementById("btnShareApp").addEventListener("click", async () => {
  const shareUrl = window.location.href;
  const shareText = "Check out Song Lab — free offline song-making app (iPhone & Android)! Tap 🐦 KOOKABELL CLUB MIX → ▶ PLAY BEAT!";
  try {
    if (navigator.share) {
      await navigator.share({ title: "🎵 Song Lab — All-Ages Music Studio", text: shareText, url: shareUrl });
      showHelpTip("✅ Shared Song Lab with a mate!");
      return;
    }
  } catch (err) {
    if (err && err.name === "AbortError") return;
  }
  try {
    await navigator.clipboard.writeText(`${shareText} ${shareUrl}`);
    showHelpTip("✅ Song Lab link copied — paste it into any text or chat!");
  } catch (_) {
    showHelpTip(`Share this link: ${shareUrl}`);
  }
});

const feedbackModal = document.getElementById("feedbackModal");
const fbNoteInput = document.getElementById("fbNoteInput");
const fbStatus = document.getElementById("fbStatus");
let selectedFbRating = "🔥 Love It!";

document.querySelectorAll(".fb-rate").forEach((btn) => {
  btn.addEventListener("click", () => {
    selectedFbRating = btn.dataset.rate;
    document.querySelectorAll(".fb-rate").forEach((b) => {
      b.style.borderColor = b === btn ? "#fde68a" : "";
      b.style.background = b === btn ? "rgba(245,158,11,0.28)" : "";
    });
  });
});

function buildFeedbackText() {
  const note = fbNoteInput.value.trim() || "(No extra notes)";
  return `🎵 Song Lab Beta Feedback\nRating: ${selectedFbRating}\nNotes: ${note}\nApp: ${window.location.href}`;
}

document.getElementById("btnOpenFeedback").addEventListener("click", () => {
  fbStatus.textContent = "";
  feedbackModal.classList.add("open");
});
document.getElementById("btnCloseFeedback").addEventListener("click", () => feedbackModal.classList.remove("open"));
document.getElementById("btnSendFeedbackShare").addEventListener("click", async () => {
  const text = buildFeedbackText();
  try {
    if (navigator.share) {
      await navigator.share({ title: "Song Lab Beta Feedback", text });
      fbStatus.textContent = "✅ Thanks heaps for sending your feedback!";
      return;
    }
  } catch (err) {
    if (err && err.name === "AbortError") return;
  }
  try {
    await navigator.clipboard.writeText(text);
    fbStatus.textContent = "✅ Feedback copied — paste it straight into your message reply!";
  } catch (_) {
    fbStatus.textContent = "Copy your note above and text it straight back — cheers!";
  }
});
document.getElementById("btnCopyFeedback").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(buildFeedbackText());
    fbStatus.textContent = "✅ Copied! Paste straight into a text or chat reply!";
  } catch (_) {
    fbStatus.textContent = "Select and copy your note above — cheers!";
  }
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

const btnClearCache = document.getElementById("btnClearCache");
if (btnClearCache) {
  btnClearCache.addEventListener("click", async () => {
    btnClearCache.disabled = true;
    btnClearCache.textContent = "⏳ Clearing old cache...";
    try {
      if ("caches" in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map((k) => caches.delete(k)));
      }
      if ("serviceWorker" in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map((r) => r.unregister()));
      }
    } catch (_) {}
    const cleanUrl = `${window.location.origin}${window.location.pathname}?refresh=${Date.now()}`;
    window.location.replace(cleanUrl);
  });
}

// 🤪 Silly / Kids Novelty SFX Pack + 4 Record-Your-Own Stupid Sound Pads (Zero Locks!)
const btnJumpSillyPads = document.getElementById("btnJumpSillyPads");
const btnPackStudio = document.getElementById("btnPackStudio");
const btnPackSilly = document.getElementById("btnPackSilly");
const studioSfxGrid = document.getElementById("studioSfxGrid");
const sillySfxWrap = document.getElementById("sillySfxWrap");
const sillySfxGrid = document.getElementById("sillySfxGrid");
const customSillyGrid = document.getElementById("customSillyGrid");
const sillyRecStatus = document.getElementById("sillyRecStatus");
const btnClearSillyMics = document.getElementById("btnClearSillyMics");

let savedSillyPads = loadSavedSillyPads(); // { silly_1: { label, dataUrl } }
const customSillyBuffers = {}; // decoded AudioBuffers cached in memory
let activeSillyRecSlot = null;
let activeSillyMediaRec = null;

function setSfxPack(pack) {
  const isSilly = pack === "silly";
  if (btnPackStudio) btnPackStudio.classList.toggle("active", !isSilly);
  if (btnPackSilly) btnPackSilly.classList.toggle("active", isSilly);
  if (studioSfxGrid) studioSfxGrid.style.display = isSilly ? "none" : "grid";
  if (sillySfxWrap) sillySfxWrap.style.display = isSilly ? "flex" : "none";
}

function renderSillyBuiltInPads() {
  if (!sillySfxGrid) return;
  sillySfxGrid.innerHTML = "";
  SILLY_PADS.forEach((pad) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "silly-pad";
    b.style.background = pad.bg;
    b.style.borderColor = pad.border;
    b.style.color = pad.color;
    b.innerHTML = `<span style="font-size:20px;line-height:1;">${pad.emoji}</span><span>${pad.label}</span>`;
    b.addEventListener("click", () => {
      engine.playSfx(pad.sfx);
    });
    sillySfxGrid.appendChild(b);
  });
}

async function decodeCustomSillySlot(slotId) {
  if (customSillyBuffers[slotId]) return customSillyBuffers[slotId];
  const entry = savedSillyPads[slotId];
  if (!entry || !entry.dataUrl) return null;
  try {
    const ctx = engine.ensureContext();
    const resp = await fetch(entry.dataUrl);
    const arr = await resp.arrayBuffer();
    const decoded = await ctx.decodeAudioData(arr);
    customSillyBuffers[slotId] = decoded;
    return decoded;
  } catch {
    return null;
  }
}

async function recordCustomSillySlot(slotId) {
  if (activeSillyRecSlot) {
    if (activeSillyMediaRec && activeSillyMediaRec.state === "recording") {
      try { activeSillyMediaRec.stop(); } catch (_) {}
    }
    return;
  }
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    if (sillyRecStatus) sillyRecStatus.textContent = "Microphone unavailable on this browser.";
    return;
  }
  activeSillyRecSlot = slotId;
  renderCustomSillyPads();
  if (sillyRecStatus) sillyRecStatus.textContent = "🔴 RECORDING (2.5s) — Make your stupid sound NOW! (Tap Stop early if done)";

  let stream = null;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const chunks = [];
    const mr = new MediaRecorder(stream);
    activeSillyMediaRec = mr;
    mr.ondataavailable = (ev) => { if (ev.data && ev.data.size > 0) chunks.push(ev.data); };

    const stopTimer = setTimeout(() => {
      if (mr.state === "recording") {
        try { mr.stop(); } catch (_) {}
      }
    }, 2500);

    mr.onstop = async () => {
      clearTimeout(stopTimer);
      try { stream.getTracks().forEach((tr) => tr.stop()); } catch (_) {}
      activeSillyMediaRec = null;
      const prevSlot = activeSillyRecSlot;
      activeSillyRecSlot = null;
      try {
        const blob = new Blob(chunks, { type: mr.mimeType || "audio/webm" });
        const arr = await blob.arrayBuffer();
        const ctx = engine.ensureContext();
        const rawBuf = await ctx.decodeAudioData(arr);
        // Downsample & trim to compact 16 kHz mono WAV (~40-80 KB) for offline Silly Pack storage
        const targetSr = 16000;
        const maxDur = Math.min(2.5, rawBuf.duration);
        const targetLen = Math.max(1, Math.floor(maxDur * targetSr));
        const srcData = rawBuf.getChannelData(0);
        const mono = new Float32Array(targetLen);
        const ratio = srcData.length / targetLen;
        let peak = 0.001;
        for (let i = 0; i < targetLen; i++) {
          const v = srcData[Math.min(srcData.length - 1, Math.floor(i * ratio))];
          mono[i] = v;
          if (Math.abs(v) > peak) peak = Math.abs(v);
        }
        const norm = Math.min(3.0, 0.9 / peak);
        for (let i = 0; i < targetLen; i++) mono[i] = Math.max(-1, Math.min(1, mono[i] * norm));

        const dataUrl = encodeMonoPcmToDataUrl(mono, targetSr);
        const slotMeta = CUSTOM_SILLY_SLOTS.find((s) => s.id === prevSlot);
        const curLabel = savedSillyPads[prevSlot]?.label || slotMeta?.defaultLabel || "Stupid Sound";
        savedSillyPads[prevSlot] = { label: curLabel, dataUrl };
        saveSillyPadsToStorage(savedSillyPads);

        const playBuf = ctx.createBuffer(1, targetLen, targetSr);
        playBuf.getChannelData(0).set(mono);
        customSillyBuffers[prevSlot] = playBuf;

        if (sillyRecStatus) sillyRecStatus.textContent = `✅ Saved "${curLabel}" to your Silly Pack — slam the green pad to hear it!`;
        engine.playCustomSfxBuffer(playBuf);
      } catch (err) {
        if (sillyRecStatus) sillyRecStatus.textContent = `Couldn't decode mic clip (${err.message}) — try tapping Rec again!`;
      }
      renderCustomSillyPads();
    };

    mr.start();
  } catch (err) {
    if (stream) { try { stream.getTracks().forEach((tr) => tr.stop()); } catch (_) {} }
    activeSillyRecSlot = null;
    activeSillyMediaRec = null;
    if (sillyRecStatus) sillyRecStatus.textContent = `Mic permission needed (${err.message}) to record stupid sounds!`;
    renderCustomSillyPads();
  }
}

function renderCustomSillyPads() {
  if (!customSillyGrid) return;
  customSillyGrid.innerHTML = "";
  CUSTOM_SILLY_SLOTS.forEach((slot) => {
    const entry = savedSillyPads[slot.id];
    const hasSound = Boolean(entry && entry.dataUrl);
    const isRec = activeSillyRecSlot === slot.id;
    const label = entry?.label || slot.defaultLabel;

    const card = document.createElement("div");
    card.className = `custom-silly-card${hasSound ? " ready" : ""}${isRec ? " recording" : ""}`;

    const playBtn = document.createElement("button");
    playBtn.type = "button";
    playBtn.className = "custom-play-btn";
    playBtn.textContent = hasSound ? `${slot.emoji} ${label}` : `${slot.emoji} (Empty Pad)`;
    playBtn.addEventListener("click", async () => {
      if (!hasSound) {
        recordCustomSillySlot(slot.id);
        return;
      }
      const buf = await decodeCustomSillySlot(slot.id);
      if (buf) engine.playCustomSfxBuffer(buf);
    });

    const row = document.createElement("div");
    row.style.cssText = "display:flex;gap:4px;";

    const recBtn = document.createElement("button");
    recBtn.type = "button";
    recBtn.className = `btn${isRec ? " btn-rec recording" : ""}`;
    recBtn.style.cssText = "flex:1;min-height:32px;padding:3px 6px;font-size:11px;";
    recBtn.textContent = isRec ? "⏹ Stop" : (hasSound ? "🎤 Redo" : "🎤 Rec 2.5s");
    recBtn.addEventListener("click", () => recordCustomSillySlot(slot.id));

    const nameBtn = document.createElement("button");
    nameBtn.type = "button";
    nameBtn.className = "btn";
    nameBtn.style.cssText = "min-height:32px;padding:3px 7px;font-size:11px;";
    nameBtn.title = "Rename funny pad";
    nameBtn.textContent = "✏️";
    nameBtn.addEventListener("click", () => {
      const next = prompt("Name this stupid sound pad:", label);
      if (next === null) return;
      const clean = next.trim().slice(0, 22) || slot.defaultLabel;
      if (savedSillyPads[slot.id]) {
        savedSillyPads[slot.id].label = clean;
      } else {
        savedSillyPads[slot.id] = { label: clean, dataUrl: "" };
      }
      saveSillyPadsToStorage(savedSillyPads);
      renderCustomSillyPads();
    });

    row.appendChild(recBtn);
    row.appendChild(nameBtn);
    if (hasSound) {
      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "btn";
      delBtn.style.cssText = "min-height:32px;padding:3px 7px;font-size:11px;";
      delBtn.title = "Clear this pad";
      delBtn.textContent = "✕";
      delBtn.addEventListener("click", () => {
        delete savedSillyPads[slot.id];
        delete customSillyBuffers[slot.id];
        saveSillyPadsToStorage(savedSillyPads);
        renderCustomSillyPads();
      });
      row.appendChild(delBtn);
    }

    card.appendChild(playBtn);
    card.appendChild(row);
    customSillyGrid.appendChild(card);
  });
}

if (btnPackStudio) btnPackStudio.addEventListener("click", () => setSfxPack("studio"));
if (btnPackSilly) btnPackSilly.addEventListener("click", () => setSfxPack("silly"));
if (btnJumpSillyPads) {
  btnJumpSillyPads.addEventListener("click", () => {
    // Switch straight to Beat tab & open Silly / Kids Pack with ZERO lock!
    document.querySelectorAll(".nav-btn").forEach((x) => x.classList.toggle("active", x.dataset.tab === "tab-beat"));
    document.querySelectorAll(".tab-panel").forEach((p) => p.classList.toggle("active", p.id === "tab-beat"));
    setSfxPack("silly");
    const sec = document.getElementById("sfxPadsSection");
    if (sec) sec.scrollIntoView({ behavior: "smooth", block: "center" });
  });
}
if (btnClearSillyMics) {
  btnClearSillyMics.addEventListener("click", () => {
    savedSillyPads = {};
    Object.keys(customSillyBuffers).forEach((k) => delete customSillyBuffers[k]);
    clearSavedSillyPads();
    renderCustomSillyPads();
    if (sillyRecStatus) sillyRecStatus.textContent = "🗑️ Cleared all temporary stupid sound pads — ready for fresh laughs!";
  });
}

// Boot
fillSelect(keySel, Object.keys(MUSICAL_KEYS), engine.keyName);
applyVibe("crossmash");
refreshTeleLines();
renderLooperCards();
renderStageStrips(engine.getStageInfo(0));
renderChordStrip(0);
renderSillyBuiltInPads();
renderCustomSillyPads();

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("./sw.js").catch(() => {});
}
