import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { DRUM_ERAS, RIFF_ERAS, MUSICAL_KEYS, filterPresetsByVibe } from "../src/presets.js";
import { detectPitchYIN } from "../src/vocal-engine.js";
import { generateLyrics, extractOptionLines } from "../src/lyric-writer.js";
import { FOUR_MATERIX_LABELS } from "../src/looper-engine.js";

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

console.log("ALL PHONE STUDIO TESTS PASSED! (23 Drum Eras x 21 Riff Eras = 483 Cross-Mash combos, Metal + Bush Doof Packs, YIN DSP, Offline PWA)");
