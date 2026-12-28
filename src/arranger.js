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

export function getTotalArrangementBars(presetKey) {
  const p = getPreset(presetKey);
  if (p.loopSingle) return 8;
  return p.stages.reduce((n, s) => n + s.bars, 0);
}

export function getStageStartBar(presetKey, stageIndex) {
  const p = getPreset(presetKey);
  if (p.loopSingle) return 0;
  const idx = Math.max(0, Math.min(p.stages.length - 1, stageIndex | 0));
  let sum = 0;
  for (let i = 0; i < idx; i++) sum += p.stages[i].bars;
  return sum;
}

export function getStageTimeRange(presetKey, stageIdOrIndex, bpm = 120) {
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
  const totalSongBars = p.loopSingle ? 8 : p.stages.reduce((n, s) => n + s.bars, 0);
  const startBar = p.loopSingle ? 0 : getStageStartBar(key, idx);
  const bars = stage.bars;
  return {
    stageIndex: idx, stageId: stage.id, name: stage.name, short: stage.short,
    startBar, bars, startSec: startBar * barSec, durSec: bars * barSec,
    totalSongBars, totalSongSec: totalSongBars * barSec, barSec,
  };
}

export function resolveStageAtBar(presetKey, barIndex = 0) {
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
  const totalBars = p.stages.reduce((n, s) => n + s.bars, 0);
  const wrapped = ((barIndex % totalBars) + totalBars) % totalBars;
  let acc = 0;
  for (let i = 0; i < p.stages.length; i++) {
    const s = p.stages[i];
    if (wrapped < acc + s.bars) {
      const barInStage = wrapped - acc + 1;
      return {
        presetKey: key, loopSingle: false, stageIndex: i, stageId: s.id,
        name: s.name, short: s.short, barInStage, barsInStage: s.bars, totalBars,
        barInSong: wrapped + 1, style: s.style, cue: s.cue,
        isStageStart: barInStage === 1, isLastBarOfStage: barInStage === s.bars,
      };
    }
    acc += s.bars;
  }
  return null;
}
