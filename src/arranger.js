/**
 * 5-Stage Dynamic Song Arranger (pure JS, no browser globals).
 */

const st = (id, name, short, bars, style, cue) => ({ id, name, short, bars, style, cue });

export const ARRANGEMENT_PRESETS = {
  standard: {
    label: "🎬 5-Stage Full Song (Intro → Verse → Chorus → Breakdown → Outro)",
    loopSingle: false,
    stages: [
      st("intro", "1. Intro", "Intro", 2, "intro_strip", "🎸 INTRO — Feel the groove build..."),
      st("verse", "2. Verse", "Verse", 4, "verse_tight", "🎤 VERSE — Drop your story or bars!"),
      st("chorus", "3. Big Chorus", "Chorus", 4, "chorus_lift", "🔥 BIG CHORUS — Sing it loud!"),
      st("breakdown", "4. Breakdown", "Breakdown", 2, "clap_along", "👏 BREAKDOWN — Hands up & breathe!"),
      st("outro", "5. Final Chorus", "Outro", 4, "chorus_lift", "🚀 FINAL CHORUS — Big finish!"),
    ],
  },
  pub_anthem: {
    label: "🍺 Pub Singalong Build (Clap Intro → Verse → Pub Chorus → Solo → Finale)",
    loopSingle: false,
    stages: [
      st("intro", "1. Clap Intro", "Intro", 2, "clap_along", "👏 CLAP INTRO — Get the pub clapping!"),
      st("verse", "2. Pub Verse", "Verse", 4, "verse_tight", "🎤 PUB VERSE — Tell the story!"),
      st("chorus", "3. Pub Chorus", "Chorus", 4, "chorus_lift", "🍺 PUB CHORUS — Everybody sing!"),
      st("breakdown", "4. Riff Solo", "Solo", 2, "riff_solo", "🎸 RIFF SOLO — Let the guitar talk!"),
      st("outro", "5. Finale Chant", "Finale", 4, "chorus_lift", "🚀 FINALE CHANT — Big finish!"),
    ],
  },
  metal_mosh: {
    label: "🤘 Metal Breakdown Song (Riff Intro → Thrash Verse → Chorus → Moshpit → Blast)",
    loopSingle: false,
    stages: [
      st("intro", "1. Riff Intro", "Riff", 2, "riff_solo", "🎸 RIFF INTRO — Here it comes..."),
      st("verse", "2. Thrash Verse", "Verse", 4, "verse_tight", "🤘 THRASH VERSE — Bring the fury!"),
      st("chorus", "3. Heavy Chorus", "Chorus", 4, "chorus_lift", "🔥 HEAVY CHORUS — Scream it!"),
      st("breakdown", "4. Moshpit Drop", "Moshpit", 2, "halftime", "💥 MOSHPIT DROP — Heavy and slow!"),
      st("outro", "5. Final Blast", "Blast", 4, "chorus_lift", "🚀 FINAL BLAST — Give it everything!"),
    ],
  },
  doof_drop: {
    label: "🍄 Bush Doof Build & Drop (Synth Intro → Rolling → Peak Drop → Strip → Sunrise)",
    loopSingle: false,
    stages: [
      st("intro", "1. Synth Intro", "Intro", 2, "intro_strip", "🎹 SYNTH INTRO — Slow build..."),
      st("verse", "2. Rolling Bass", "Rolling", 4, "verse_tight", "🌀 ROLLING BASS — Lock in!"),
      st("chorus", "3. Peak Drop", "Drop", 4, "chorus_lift", "⚡ PEAK DROP — Let it rip!"),
      st("breakdown", "4. Synth Breather", "Breather", 2, "riff_solo", "🌅 BREATHER — Catch your breath..."),
      st("outro", "5. Sunrise Peak", "Sunrise", 4, "chorus_lift", "🌞 SUNRISE PEAK — One last drop!"),
    ],
  },
  loop: {
    label: "🔁 Single Beat Loop (Free Jam — Never Changes Stage)",
    loopSingle: true,
    stages: [st("loop", "Free Jam Loop", "Free Loop", 4, "full", "🔁 FREE JAM — Looping your 16-step beat")],
  },
};

function getPreset(key) {
  return ARRANGEMENT_PRESETS[key] || ARRANGEMENT_PRESETS.standard;
}

export function getStageBars(stage, barOverrides = null) {
  if (barOverrides && stage && Number(barOverrides[stage.id]) > 0) {
    return Math.max(1, Math.min(16, Number(barOverrides[stage.id]) | 0));
  }
  return stage ? stage.bars : 4;
}

export function getTotalArrangementBars(presetKey, barOverrides = null) {
  const p = getPreset(presetKey);
  if (p.loopSingle) return 8;
  return p.stages.reduce((n, s) => n + getStageBars(s, barOverrides), 0);
}

export function getStageStartBar(presetKey, stageIndex, barOverrides = null) {
  const p = getPreset(presetKey);
  if (p.loopSingle) return 0;
  const idx = Math.max(0, Math.min(p.stages.length - 1, stageIndex | 0));
  let sum = 0;
  for (let i = 0; i < idx; i++) sum += getStageBars(p.stages[i], barOverrides);
  return sum;
}

export function getStageTimeRange(presetKey, stageIdOrIndex, bpm = 120, barOverrides = null) {
  const key = ARRANGEMENT_PRESETS[presetKey] ? presetKey : "standard";
  const p = ARRANGEMENT_PRESETS[key];
  let idx = 0;
  if (typeof stageIdOrIndex === "number") idx = Math.max(0, Math.min(p.stages.length - 1, stageIdOrIndex | 0));
  else {
    const f = p.stages.findIndex((s) => s.id === stageIdOrIndex);
    idx = f >= 0 ? f : 0;
  }
  const stage = p.stages[idx];
  const barSec = (60.0 / Math.max(40, bpm)) * 4.0;
  const totalSongBars = p.loopSingle ? 8 : p.stages.reduce((n, s) => n + getStageBars(s, barOverrides), 0);
  const startBar = p.loopSingle ? 0 : getStageStartBar(key, idx, barOverrides);
  const bars = getStageBars(stage, barOverrides);
  return {
    stageIndex: idx, stageId: stage.id, name: stage.name, short: stage.short,
    startBar, bars, startSec: startBar * barSec, durSec: bars * barSec,
    totalSongBars, totalSongSec: totalSongBars * barSec, barSec,
  };
}

export function resolveStageAtBar(presetKey, barIndex = 0, barOverrides = null) {
  const key = ARRANGEMENT_PRESETS[presetKey] ? presetKey : "standard";
  const p = ARRANGEMENT_PRESETS[key];
  if (p.loopSingle) {
    const s = p.stages[0];
    const b = Math.max(0, barIndex);
    return {
      presetKey: "loop", loopSingle: true, stageIndex: 0, stageId: "loop",
      name: s.name, short: s.short, barInStage: (b % 4) + 1, barsInStage: 4, totalBars: 4,
      barInSong: b + 1, style: "full", cue: s.cue, isStageStart: b === 0, isLastBarOfStage: false,
    };
  }
  const totalBars = p.stages.reduce((n, s) => n + getStageBars(s, barOverrides), 0);
  const wrapped = ((barIndex % totalBars) + totalBars) % totalBars;
  let acc = 0;
  for (let i = 0; i < p.stages.length; i++) {
    const s = p.stages[i];
    const sBars = getStageBars(s, barOverrides);
    if (wrapped < acc + sBars) {
      const barInStage = wrapped - acc + 1;
      return {
        presetKey: key, loopSingle: false, stageIndex: i, stageId: s.id,
        name: s.name, short: s.short, barInStage, barsInStage: sBars, totalBars,
        barInSong: wrapped + 1, style: s.style, cue: s.cue,
        isStageStart: barInStage === 1, isLastBarOfStage: barInStage === sBars,
      };
    }
    acc += sBars;
  }
  return null;
}

export const SECTION_STYLES = {
  full: "🎛️ Full Band / Custom",
  intro_strip: "🎸 Intro Strip (Build-Up)",
  verse_tight: "🎤 Tight Verse Pocket",
  chorus_lift: "🔥 Big Chorus Lift (+Hook)",
  halftime: "💥 Half-Time Heavy Drop",
  clap_along: "👏 Pub Clap-Along",
  riff_solo: "🎸 Riff / Melody Solo",
  acapella: "🎤 Acapella Stop (Silent)",
};

export function buildStageGridFromStyle(baseGrid, style = "full") {
  const zeros = () => new Array(16).fill(0);
  const copy = (row) => (Array.isArray(row) && row.length === 16 ? [...row] : zeros());
  const g = {
    kick: copy(baseGrid.kick),
    snare: copy(baseGrid.snare),
    hat: copy(baseGrid.hat),
    cowbell: copy(baseGrid.cowbell),
    bass: copy(baseGrid.bass),
    chord: copy(baseGrid.chord),
  };
  if (style === "acapella") {
    return { kick: zeros(), snare: zeros(), hat: zeros(), cowbell: zeros(), bass: zeros(), chord: zeros() };
  }
  if (style === "intro_strip") {
    return {
      kick: zeros(),
      snare: zeros(),
      hat: Array.from({ length: 16 }, (_, s) => (s % 4 === 0 ? 1 : 0)),
      cowbell: zeros(),
      bass: Array.from({ length: 16 }, (_, s) => ((s === 0 || s === 8) && g.bass[s] ? 1 : 0)),
      chord: g.chord,
    };
  }
  if (style === "verse_tight") {
    return {
      kick: g.kick,
      snare: g.snare,
      hat: g.hat,
      cowbell: zeros(),
      bass: g.bass,
      chord: Array.from({ length: 16 }, (_, s) => (s % 4 === 0 && g.chord[s] ? 1 : 0)),
    };
  }
  if (style === "chorus_lift") {
    const hook = [...g.cowbell];
    hook[0] = 1;
    hook[8] = 1;
    return {
      kick: g.kick,
      snare: g.snare,
      hat: Array.from({ length: 16 }, (_, s) => (s % 4 === 2 ? 1 : g.hat[s])),
      cowbell: hook,
      bass: g.bass,
      chord: g.chord,
    };
  }
  if (style === "halftime") {
    return {
      kick: Array.from({ length: 16 }, (_, s) => (s === 0 || s === 10 ? 1 : 0)),
      snare: Array.from({ length: 16 }, (_, s) => (s === 8 ? 1 : 0)),
      hat: Array.from({ length: 16 }, (_, s) => (s % 4 === 0 ? 1 : 0)),
      cowbell: zeros(),
      bass: g.bass,
      chord: g.chord,
    };
  }
  if (style === "clap_along") {
    return {
      kick: zeros(),
      snare: Array.from({ length: 16 }, (_, s) => (s % 4 === 0 ? 1 : 0)),
      hat: zeros(),
      cowbell: zeros(),
      bass: g.bass,
      chord: zeros(),
    };
  }
  if (style === "riff_solo") {
    return {
      kick: zeros(),
      snare: zeros(),
      hat: Array.from({ length: 16 }, (_, s) => (s % 4 === 0 ? 1 : 0)),
      cowbell: zeros(),
      bass: g.bass,
      chord: g.chord,
    };
  }
  return g;
}

// ---- 🎸 4-Bar Live Chord Progression Engine (Works across all 10 keys & future .WAV guitars!) ----
export const NOTE_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];

export const CHORD_CHOICES = [
  { token: "0_M", deg: "I (Major)" },
  { token: "0_m", deg: "i (Minor)" },
  { token: "2_m", deg: "ii (Minor)" },
  { token: "3_M", deg: "bIII (Rock)" },
  { token: "4_m", deg: "iii (Minor)" },
  { token: "5_M", deg: "IV (Major)" },
  { token: "5_m", deg: "iv (Minor)" },
  { token: "7_M", deg: "V (Major)" },
  { token: "7_m", deg: "v (Minor)" },
  { token: "8_M", deg: "bVI (Epic)" },
  { token: "9_m", deg: "vi (Minor)" },
  { token: "10_M", deg: "bVII (Pub Rock)" },
];

export const CHORD_PROGRESSIONS = {
  preset: { label: "🎛️ Follow Riff Preset (Auto)", bars: null },
  pop_anthem: { label: "🔥 Pop / Stadium Anthem (I – V – vi – IV)", bars: ["0_M", "7_M", "9_m", "5_M"] },
  pub_rock: { label: "🍺 Aussie Pub Rock (I – bVII – IV – I)", bars: ["0_M", "10_M", "5_M", "0_M"] },
  epic_metal: { label: "🤘 Epic Metal / Wonder-Rock (i – bVI – bVII – i)", bars: ["0_m", "8_M", "10_M", "0_m"] },
  sad_ballad: { label: "💔 Real-Story Anthem (i – bVI – bIII – bVII)", bars: ["0_m", "8_M", "3_M", "10_M"] },
  blues_rock: { label: "🤠 Classic Rock / Blues (I – I – IV – V)", bars: ["0_M", "0_M", "5_M", "7_M"] },
  dark_drill: { label: "🚀 Dark Drill / Club (i – i – bVI – V)", bars: ["0_m", "0_m", "8_M", "7_M"] },
  custom: { label: "✍️ Custom (Pick Your Own 4 Bars!)", bars: ["0_m", "8_M", "10_M", "0_m"] },
};

export function formatChordToken(token, rootMidi = 36) {
  const [semiStr, qual] = String(token || "0_m").split("_");
  const semi = Number(semiStr) || 0;
  const note = NOTE_NAMES[((rootMidi + semi) % 12 + 12) % 12];
  return qual === "m" ? `${note}m` : note;
}

export function resolveChordForBar(progressionBars, barIndex = 0, rootMidi = 36, keyName = "C Minor") {
  const slot = ((barIndex % 4) + 4) % 4;
  if (!progressionBars || !progressionBars.length) {
    const isMin = String(keyName).includes("Minor");
    const note = NOTE_NAMES[((rootMidi % 12) + 12) % 12];
    return { active: false, semitone: 0, quality: isMin ? "m" : "M", label: isMin ? `${note}m` : note, barSlot: slot };
  }
  const tok = progressionBars[slot % progressionBars.length] || "0_m";
  const [semiStr, qual] = String(tok).split("_");
  const semitone = Number(semiStr) || 0;
  const quality = qual === "m" ? "m" : "M";
  return {
    active: true,
    semitone,
    quality,
    token: tok,
    label: formatChordToken(tok, rootMidi),
    barSlot: slot,
  };
}

