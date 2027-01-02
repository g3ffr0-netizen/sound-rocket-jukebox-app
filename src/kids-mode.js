/**
 * 🧸 Song Lab Kids Mode — Parent-Proof Locked Soundboard & Bouncy Groove Toy (100% Offline)
 * Giant colourful SFX pads + safe volume cap + 3-second hold & grown-up math unlock gate.
 */

export const KIDS_LOCK_STORAGE_KEY = "songlab_kids_locked_v1";
export const KIDS_SAFE_MASTER_GAIN = 0.38;
export const NORMAL_MASTER_GAIN = 0.55;
export const PARENT_HOLD_MS = 3000;

export const KIDS_PADS = [
  { sfx: "kookabell", emoji: "🐦", label: "KOOKA!", bg: "linear-gradient(135deg,#f59e0b,#ea580c)", border: "#fde68a", color: "#fff" },
  { sfx: "cowbell", emoji: "🔔", label: "COWBELL", bg: "linear-gradient(135deg,#eab308,#ca8a04)", border: "#fef08a", color: "#110d17" },
  { sfx: "jinglebell", emoji: "🛎️", label: "JINGLE!", bg: "linear-gradient(135deg,#fb923c,#f59e0b)", border: "#ffedd5", color: "#110d17" },
  { sfx: "clap", emoji: "👏", label: "CLAP!", bg: "linear-gradient(135deg,#10b981,#059669)", border: "#a7f3d0", color: "#022c22" },
  { sfx: "whistle", emoji: "📯", label: "WHISTLE", bg: "linear-gradient(135deg,#06b6d4,#0284c7)", border: "#a5f3fc", color: "#fff" },
  { sfx: "horn", emoji: "📣", label: "HONK!", bg: "linear-gradient(135deg,#ec4899,#db2777)", border: "#fbcfe8", color: "#fff" },
  { sfx: "crash", emoji: "🥁", label: "CRASH!", bg: "linear-gradient(135deg,#8b5cf6,#6d28d9)", border: "#ddd6fe", color: "#fff" },
  { sfx: "laser", emoji: "⚡", label: "ZAP!", bg: "linear-gradient(135deg,#22c55e,#0ea5e9)", border: "#bbf7d0", color: "#022c22" },
];

export const KIDS_GROOVES = [
  {
    name: "🕺 Disco Dance Party",
    drum: "🪩 70s Disco Four-on-the-Floor",
    riff: "🪩 70s Disco Octave Bass + Strings",
    bpm: 118,
  },
  {
    name: "🏄 Beach Surf Bounce",
    drum: "🪩 60s Surf Rock / Beach",
    riff: "🪩 Surf Twang Reverb Guitar",
    bpm: 124,
  },
  {
    name: "🤠 Happy Country Hop",
    drum: "🪩 Classic Country Train-Beat",
    riff: "🪩 Honky-Tonk Piano & Country Twang",
    bpm: 114,
  },
  {
    name: "🚀 Space Robot Groove",
    drum: "🪩 80s Neon Synth-Pop",
    riff: "🪩 80s Keytar & Synth Brass",
    bpm: 120,
  },
];

/**
 * Generate a simple grown-up addition sum with 4 distinct answer choices (blocks toddler mashing).
 */
export function generateParentChallenge(rng = Math.random) {
  const a = 4 + Math.floor(rng() * 6); // 4..9
  const b = 5 + Math.floor(rng() * 5); // 5..9
  const answer = a + b;
  const wrongs = new Set();
  const offsets = [-3, -2, -1, 1, 2, 3, 4];
  let guard = 0;
  while (wrongs.size < 3 && guard < 30) {
    guard++;
    const off = offsets[Math.floor(rng() * offsets.length)];
    const cand = answer + off;
    if (cand > 2 && cand !== answer) wrongs.add(cand);
  }
  const choices = [answer, ...wrongs].sort(() => rng() - 0.5);
  return {
    question: `${a} + ${b} = ?`,
    a,
    b,
    answer,
    choices,
  };
}

export function verifyParentChallenge(challenge, picked) {
  if (!challenge || !Number.isFinite(Number(picked))) return false;
  return Number(picked) === Number(challenge.answer);
}
