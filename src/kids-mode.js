/**
 * 🤪 Song Lab Silly & Kids Novelty Sound Pack (Zero Locks, Pure Laughs!)
 * - 8 instant funny / novelty SFX pads (Whoopee, Boing, Quack, Ribbit, Slide Whistle, Robot, Kooka, Cowbell).
 * - 4 temporary "Record Your Own Stupid Sound" pads (up to 2.5s each) saved locally to the Silly/Kids pack
 *   with 1-tap Clear so your main Studio & Pub SFX pads stay 100% spotless.
 */

export const SILLY_CUSTOM_PADS_KEY = "songlab_silly_custom_pads_v1";

export const SILLY_PADS = [
  { sfx: "whoopee", emoji: "💨", label: "WHOOPEE!", bg: "linear-gradient(135deg,#84cc16,#4d7c0f)", border: "#d9f99d", color: "#052e16" },
  { sfx: "boing", emoji: "🌀", label: "BOING!", bg: "linear-gradient(135deg,#f59e0b,#ea580c)", border: "#fde68a", color: "#fff" },
  { sfx: "quack", emoji: "🦆", label: "QUACK!", bg: "linear-gradient(135deg,#eab308,#ca8a04)", border: "#fef08a", color: "#110d17" },
  { sfx: "ribbit", emoji: "🐸", label: "RIBBIT!", bg: "linear-gradient(135deg,#10b981,#047857)", border: "#a7f3d0", color: "#022c22" },
  { sfx: "slide", emoji: "🛸", label: "SLIDE!", bg: "linear-gradient(135deg,#06b6d4,#0284c7)", border: "#a5f3fc", color: "#fff" },
  { sfx: "robot", emoji: "🤖", label: "ROBOT", bg: "linear-gradient(135deg,#8b5cf6,#6d28d9)", border: "#ddd6fe", color: "#fff" },
  { sfx: "kookabell", emoji: "🐦", label: "KOOKA!", bg: "linear-gradient(135deg,#fb923c,#c2410c)", border: "#fed7aa", color: "#fff" },
  { sfx: "cowbell", emoji: "🔔", label: "COWBELL", bg: "linear-gradient(135deg,#ec4899,#be185d)", border: "#fbcfe8", color: "#fff" },
];

export const CUSTOM_SILLY_SLOTS = [
  { id: "silly_1", defaultLabel: "Stupid Sound #1", emoji: "🤪" },
  { id: "silly_2", defaultLabel: "Stupid Sound #2", emoji: "😂" },
  { id: "silly_3", defaultLabel: "Stupid Sound #3", emoji: "🐶" },
  { id: "silly_4", defaultLabel: "Stupid Sound #4", emoji: "😜" },
];

export function loadSavedSillyPads(storage = globalThis.localStorage) {
  try {
    const raw = storage?.getItem?.(SILLY_CUSTOM_PADS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object") return parsed;
    }
  } catch {}
  return {};
}

export function saveSillyPadsToStorage(map, storage = globalThis.localStorage) {
  try {
    storage?.setItem?.(SILLY_CUSTOM_PADS_KEY, JSON.stringify(map || {}));
  } catch {}
}

export function clearSavedSillyPads(storage = globalThis.localStorage) {
  try {
    storage?.removeItem?.(SILLY_CUSTOM_PADS_KEY);
  } catch {}
}

/**
 * Compact 16 kHz mono 16-bit PCM WAV encoder for short 2.5s kid mic recordings (~40-80 KB base64).
 */
export function encodeMonoPcmToDataUrl(samples, sampleRate = 16000) {
  const n = samples.length;
  const dataBytes = n * 2;
  const buf = new ArrayBuffer(44 + dataBytes);
  const v = new DataView(buf);
  const ws = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
  ws(0, "RIFF");
  v.setUint32(4, 36 + dataBytes, true);
  ws(8, "WAVE");
  ws(12, "fmt ");
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true);
  v.setUint16(22, 1, true);
  v.setUint32(24, sampleRate, true);
  v.setUint32(28, sampleRate * 2, true);
  v.setUint16(32, 2, true);
  v.setUint16(34, 16, true);
  ws(36, "data");
  v.setUint32(40, dataBytes, true);
  let off = 44;
  for (let i = 0; i < n; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    v.setInt16(off, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    off += 2;
  }
  const bytes = new Uint8Array(buf);
  let bin = "";
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return `data:audio/wav;base64,${btoa(bin)}`;
}
