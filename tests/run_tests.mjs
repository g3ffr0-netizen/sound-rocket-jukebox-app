import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { DRUM_ERAS, RIFF_ERAS, MUSICAL_KEYS, filterPresetsByVibe } from "../src/presets.js";
import { detectPitchYIN } from "../src/vocal-engine.js";
import { generateLyrics, extractOptionLines } from "../src/lyric-writer.js";
import { FOUR_MATERIX_LABELS } from "../src/looper-engine.js";
import { ARRANGEMENT_PRESETS, CHORD_PROGRESSIONS, resolveStageAtBar, getStageStartBar, getTotalArrangementBars, getStageTimeRange, resolveChordForBar, formatChordToken, buildStageGridFromStyle } from "../src/arranger.js";
import { VocalBoothEngine } from "../src/vocal-engine.js";
import { ACCENT_SOUNDS, CrossMashAudioEngine } from "../src/audio-engine.js";
import { KIDS_PADS, KIDS_GROOVES, KIDS_SAFE_MASTER_GAIN, NORMAL_MASTER_GAIN, generateParentChallenge, verifyParentChallenge } from "../src/kids-mode.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");

// 1. Validate 23 Drum Eras x 21 Riff Eras & Vibe Filtering (Rocket + Jukebox + Metal + Bush Doof)
assert.equal(Object.keys(DRUM_ERAS).length, 23, "Expected 23 Drum Eras (8 Rocket + 8 Jukebox + 4 Metal + 3 Doof)");
assert.equal(Object.keys(RIFF_ERAS).length, 21, "Expected 21 Riff Eras (6 Rocket + 8 Jukebox + 4 Metal + 3 Doof)");
assert.equal(filterPresetsByVibe(DRUM_ERAS, "rocket").length, 8);
assert.equal(filterPresetsByVibe(DRUM_ERAS, "jukebox").length, 8);
assert.equal(filterPresetsByVibe(DRUM_ERAS, "metal").length, 4);
assert.equal(filterPresetsByVibe(DRUM_ERAS, "doof").length, 3);
assert.equal(filterPresetsByVibe(DRUM_ERAS, "crossmash").length, 23);
assert.equal(filterPresetsByVibe(RIFF_ERAS, "crossmash").length, 21);
assert.ok(Object.keys(MUSICAL_KEYS).length >= 10);

for (const [name, d] of Object.entries(DRUM_ERAS)) {
  for (const row of ["kick", "snare", "hat", "cowbell"]) {
    assert.equal(d[row].length, 16, `${name}.${row} must have 16 steps`);
  }
}
for (const [name, r] of Object.entries(RIFF_ERAS)) {
  for (const row of ["bass", "bass_notes", "chord", "chord_roots"]) {
    assert.equal(r[row].length, 16, `${name}.${row} must have 16 steps`);
  }
}

// 2. Validate YIN Pitch Detection DSP (220 Hz sine wave)
const sr = 44100;
const frame = new Float32Array(1024);
for (let i = 0; i < frame.length; i++) {
  frame[i] = 0.6 * Math.sin((2 * Math.PI * 220 * i) / sr);
}
const hz = detectPitchYIN(frame, sr);
assert.ok(Math.abs(hz - 220) < 3.0, `Expected ~220Hz from YIN, got ${hz}`);

// 3. Validate Offline 2-in-1 Lyric & Roast Generator
const roast = await generateLyrics({ mode: "roast", subject: "Dazza", facts: "burnt snags, lost thongs", style: "80s Pub Rock" });
assert.ok(roast.includes("Dazza"));
assert.ok(extractOptionLines(roast, 1).split("\n").length >= 4);

const bars = await generateLyrics({ mode: "bars", subject: "Sound Rocket", facts: "coast, midnight", style: "Aussie Drill" });
assert.ok(bars.includes("Sound Rocket"));

const metal = await generateLyrics({ mode: "metal", subject: "Tait", facts: "shredded the riff", style: "Knotfest" });
assert.ok(metal.includes("TAIT"));

const serious = await generateLyrics({ mode: "serious", mood: "Raw & Real", subject: "Standing Strong", facts: "long road, never quitting", style: "Modern Hip-Hop / Drill" });
assert.ok(serious.includes("Standing Strong"));

const anthem = await generateLyrics({ mode: "anthem", mood: "Uplifting & Anthemic", subject: "Friday Night", facts: "lights, crowd", style: "80s Aussie Pub Rock" });
assert.ok(anthem.includes("Friday Night"));

// 4. Validate Four Materix labels & PWA files exist with zero external CDNs
assert.equal(FOUR_MATERIX_LABELS.length, 4);
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
assert.ok(!/https?:\/\//i.test(html), "index.html must be 100% offline with zero external CDNs");
assert.ok(html.includes("DRILL SIREN") && html.includes("COWBELL") && html.includes("WHISTLE") && html.includes("KOOKABELL"));
assert.ok(html.includes("The Four Matetrix"));
assert.ok(html.includes("How to Make Your Own Song (Step-by-Step)"));
assert.ok((html.match(/class="help-q"/g) || []).length >= 10, "Expected at least 10 tap-friendly ? help badges");
assert.ok(html.includes("1-2-3-4 Count-In"), "Expected 4-beat drummer count-in toggle in Vocal Booth");
assert.ok(!/in \d+ minutes/i.test(html), "Guide must not pressure beginners with time frames");
assert.ok(fs.existsSync(path.join(root, "manifest.webmanifest")));
assert.ok(fs.existsSync(path.join(root, "sw.js")));
assert.ok(fs.existsSync(path.join(root, "capacitor.config.json")));

// 5. Song Arranger
for (const k of ["standard", "pub_anthem", "metal_mosh", "doof_drop", "loop"]) assert.ok(ARRANGEMENT_PRESETS[k], `missing preset ${k}`);
assert.equal(getTotalArrangementBars("standard"), 16);
assert.equal(getTotalArrangementBars("pub_anthem"), 16);
assert.equal(getTotalArrangementBars("loop"), 8);
const s0 = resolveStageAtBar("standard", 0);
assert.equal(s0.stageId, "intro"); assert.equal(s0.barInStage, 1); assert.ok(s0.isStageStart);
assert.ok(resolveStageAtBar("standard", 1).isLastBarOfStage);
assert.equal(resolveStageAtBar("standard", 2).stageId, "verse");
assert.equal(resolveStageAtBar("standard", 6).stageId, "chorus");
assert.equal(resolveStageAtBar("standard", 10).stageId, "breakdown");
assert.equal(resolveStageAtBar("standard", 12).stageId, "outro");
assert.equal(resolveStageAtBar("standard", 16).stageId, "intro");
assert.equal(resolveStageAtBar("standard", 16).barInSong, 1);
assert.equal(getStageStartBar("standard", 2), 6);
assert.equal(resolveStageAtBar("loop", 5).loopSingle, true);
const swSrc = fs.readFileSync(path.join(root, "sw.js"), "utf8");
assert.ok(swSrc.includes("song-lab-v46") && swSrc.includes("./src/kids-mode.js") && swSrc.includes("./src/arranger.js") && swSrc.includes("./assets/samples/guitar2.wav?v=43") && swSrc.includes("./assets/samples/cowbell1.wav?v=45") && swSrc.includes("./assets/samples/cowbell2.wav?v=45") && swSrc.includes("./assets/samples/whistle.wav?v=45") && swSrc.includes("./assets/samples/clap.wav?v=45") && swSrc.includes("./assets/samples/kooka.wav?v=45") && swSrc.includes("./assets/samples/horn.wav?v=45") && swSrc.includes("./assets/samples/crash.wav?v=45") && swSrc.includes("./assets/samples/siren.wav?v=45") && swSrc.includes("./assets/samples/lockdown.wav?v=45") && swSrc.includes("./assets/samples/powerstab.wav?v=45"));
assert.ok(html.includes('id="btnClearCache"'), "Expected 1-tap Clear Cache & Refresh App button in Settings");
assert.ok(html.includes('id="mixDrums"') && html.includes('id="mixBass"') && html.includes('id="mixGuitar"') && html.includes('id="mixSfx"'), "Expected Live Mini Mixer sliders");
assert.ok(html.includes('id="btnAutoShuffle"') && html.includes('id="shuffleGenreSel"') && html.includes('id="shuffleBarsSel"') && !html.includes('id="gritSlider"') && !html.includes('id="swingSlider"'), "Expected Auto-Shuffle Jukebox and removed Grit/Swing sliders");
// Verify real-time setMix clamping & snapshot persistence
const mixEng = new CrossMashAudioEngine();
mixEng.setMix("bass", 1.35);
mixEng.setMix("guitar", 0.65);
assert.equal(mixEng.mix.bass, 1.35);
assert.equal(mixEng.mix.guitar, 0.65);
const mixSnap = mixEng.exportBeatSnapshot("Mix Test");
const mixEng2 = new CrossMashAudioEngine();
mixEng2.importBeatSnapshot(mixSnap);
assert.equal(mixEng2.mix.bass, 1.35);
assert.equal(mixEng2.mix.guitar, 0.65);
// Validate Song Arrangement sits right above the 16-Step Sequencer, in-sequencer Play/Stop, split Studio Drums/Band, & Save/Load Beat slots
assert.ok(html.indexOf('id="arrangeSel"') > html.indexOf('id="chordBarStrip"') && html.indexOf('id="arrangeSel"') < html.indexOf('id="seqGrid"'), "Song Arrangement must sit right above the 16-Step Sequencer");
assert.ok(html.includes('id="btnStudioKit"') && html.includes('id="btnStudioBand"') && html.includes('id="btnSeqPlay"') && html.includes('id="btnSaveBeat"') && html.includes('id="savedBeatSel"') && html.includes('id="btnLoadBeat"'), "Expected split Studio Drums/Band, Play/Stop, and Save/Load Beat controls");
assert.ok(html.includes('id="secStyleSel"') && html.includes('id="secBarsSel"') && html.includes('id="btnCopySectionAll"') && html.includes('id="btnResetSection"'), "Expected per-section editor controls");
const eng = new CrossMashAudioEngine();
const introG = eng.getGridForStage("intro");
const chorusG = eng.getGridForStage("chorus");
introG.kick[0] = 1;
assert.equal(eng.getGridForStage("intro").kick[0], 1);
chorusG.kick[0] = 0;
assert.equal(eng.getGridForStage("intro").kick[0], 1, "Editing chorus must not overwrite intro grid");
eng.setStageBars("intro", 4);
assert.equal(getTotalArrangementBars("standard", eng.stageBars), 18, "Custom intro bar length (4 bars) should expand 16-bar song to 18 bars");
const htGrid = buildStageGridFromStyle(eng.grid, "halftime");
assert.equal(htGrid.kick[0], 1); assert.equal(htGrid.kick[10], 1); assert.equal(htGrid.snare[8], 1);
// Validate full beat + arrangement snapshot export/import round-trip
const snap = eng.exportBeatSnapshot("Test Riff 1");
const eng2 = new CrossMashAudioEngine();
assert.equal(eng2.importBeatSnapshot(snap), true);
assert.equal(eng2.getGridForStage("intro").kick[0], 1);
assert.equal(eng2.getGridForStage("chorus").kick[0], 0);
assert.equal(getTotalArrangementBars("standard", eng2.stageBars), 18);
for (const k of ["cowbell", "jinglebell", "kookabell", "ahh", "horn", "siren", "lockdown", "crash", "powerstab", "laser"]) assert.ok(ACCENT_SOUNDS[k], `missing accent sound ${k}`);
assert.ok(html.includes('id="accentSoundSel"') && html.includes('id="btnKookabellMix"') && html.includes('id="btnWonderRock"') && html.includes('id="chordProgSel"') && html.includes('id="chordBarStrip"') && html.includes('id="btnLoopLoadBeat"') && html.includes("Matetrix Looper") && html.includes('id="btnNextToBooth"') && html.includes('id="btnBasicStarter"') && html.includes('id="btnShareApp"') && html.includes('id="feedbackModal"'), "Expected v23 UX controls");
// 7. Validate 4-Bar Chord Progression math (A Minor = MIDI 45 -> Am, F, G, Am!)
assert.equal(formatChordToken("0_m", 45), "Am");
assert.equal(formatChordToken("8_M", 45), "F");
assert.equal(formatChordToken("10_M", 45), "G");
const c1 = resolveChordForBar(CHORD_PROGRESSIONS.epic_metal.bars, 1, 45, "A Minor");
assert.equal(c1.label, "F"); assert.equal(c1.semitone, 8); assert.equal(c1.quality, "M");
assert.ok(!html.includes("btnCowChicken") && !html.includes("chkElectroVoice"), "Cow & Chicken preset should be cleanly removed");

// 6. Section recorder / full-song mixer
const chorusR = getStageTimeRange("standard", "chorus", 120);
assert.equal(chorusR.stageIndex, 2); assert.equal(chorusR.startBar, 6); assert.equal(chorusR.bars, 4);
assert.equal(chorusR.startSec, 12); assert.equal(chorusR.durSec, 8);
assert.equal(chorusR.totalSongBars, 16); assert.equal(chorusR.totalSongSec, 32);
const outroR = getStageTimeRange("standard", "outro", 120);
assert.equal(outroR.startBar, 12); assert.equal(outroR.startSec, 24); assert.equal(outroR.durSec, 8);
const vb = new VocalBoothEngine({ arrangementKey: "standard", bpm: 120 });
assert.equal(vb.hasAnyTake(), false);
vb.addSfxEvent("kookabell", 12.4);
assert.equal(vb.sfxEvents.length, 1);
vb.clearSfxEvents();
assert.equal(vb.sfxEvents.length, 0);
vb.sectionTakes.chorus = { buffer: {}, duration: 8, muted: false, volume: 1 };
assert.equal(vb.hasAnyTake(), true);
vb.setSectionMuted("chorus", true);
assert.equal(vb.getSectionTake("chorus").muted, true);
vb.clearSectionTake("chorus");
assert.equal(vb.hasAnyTake(), false);
for (const id of ["recOverlay", "btnOverlayBigRec", "btnPlayFullSong", "boothSfxRow"]) assert.ok(html.includes(`id="${id}"`), `missing #${id}`);

// 8. Validate v46 Parent-Locked Kids Mode (8 valid SFX pads, 4 valid grooves, 3s hold + math gate, safe volume cap)
assert.equal(KIDS_PADS.length, 8);
for (const p of KIDS_PADS) assert.ok(ACCENT_SOUNDS[p.sfx], `Kids pad sfx '${p.sfx}' must exist in ACCENT_SOUNDS`);
assert.equal(KIDS_GROOVES.length, 4);
for (const g of KIDS_GROOVES) {
  assert.ok(DRUM_ERAS[g.drum], `Kids groove drum '${g.drum}' must exist in DRUM_ERAS`);
  assert.ok(RIFF_ERAS[g.riff], `Kids groove riff '${g.riff}' must exist in RIFF_ERAS`);
}
const ch = generateParentChallenge();
assert.equal(ch.choices.length, 4);
assert.ok(ch.choices.includes(ch.answer));
assert.equal(verifyParentChallenge(ch, ch.answer), true);
assert.equal(verifyParentChallenge(ch, ch.answer + 1), false);
assert.equal(eng.setKidsSafeVolume(true), KIDS_SAFE_MASTER_GAIN);
assert.equal(eng.kidsSafeVolume, true);
assert.equal(eng.setKidsSafeVolume(false), NORMAL_MASTER_GAIN);
assert.equal(eng.kidsSafeVolume, false);
for (const id of ["btnOpenKidsMode", "kidsOverlay", "kidsPadGrid", "btnKidsUnlock", "kidsMathGate", "kidsParentTip"]) {
  assert.ok(html.includes(`id="${id}"`), `missing Kids Mode #${id}`);
}

console.log("ALL PHONE STUDIO v46 TESTS PASSED! (Parent-Locked Kids Mode, 23 Drum Eras x 21 Riff Eras = 483 Cross-Mash combos, Real SFX Pads, YIN DSP, Offline PWA)");
