/**
 * 2-in-1 All-Ages Cross-Mash Presets:
 *  - world: "rocket"  (🚀 Modern Hip-Hop, Drill, Trap, Grime, Phonk, Country-Trap)
 *  - world: "jukebox" (🪩 Retro 50s Rock 'n' Roll, 60s Motown/Surf, 70s Disco, 80s Pub Rock, Country, Reggae)
 */

export const MUSICAL_KEYS = {
  "C Minor (Drill / Trap)": 36,
  "D Minor (Soul / Reggae)": 38,
  "E Minor (70s Disco / Funk)": 40,
  "A Minor (80s Synth / Grime)": 45,
  "F Minor (Dark Trap / Phonk)": 41,
  "A Major (80s Pub Rock / Country)": 45,
  "G Major (Classic Country / Surf)": 43,
  "E Major (50s Rock 'n' Roll)": 40,
  "D Major (Honky-Tonk / Folk)": 38,
  "C Major (Pop / Singalong)": 36,
};

export const DRUM_ERAS = {
  // 🚀 SOUND ROCKET (Modern)
  "🚀 Aussie / UK Drill": {
    world: "rocket", bpm: 142, swing: 0.12, grit: 0.58,
    kick:    [1,0,0,0, 0,0,0,1, 0,0,1,0, 0,0,0,0],
    snare:   [0,0,0,0, 0,0,0,0, 1,0,0,0, 0,0,1,0],
    hat:     [1,0,0,1, 0,0,1,0, 1,0,0,1, 0,0,1,0],
    cowbell: [0,0,0,0, 0,0,0,0, 0,0,0,0, 0,0,0,0],
  },
  "🚀 Trap 808 Bounce": {
    world: "rocket", bpm: 140, swing: 0.08, grit: 0.52,
    kick:    [1,0,0,0, 0,0,1,0, 0,0,1,0, 0,0,0,0],
    snare:   [0,0,0,0, 0,0,0,0, 1,0,0,0, 0,0,0,0],
    hat:     [1,1,1,1, 1,1,1,1, 1,1,1,1, 1,1,1,1],
    cowbell: [0,0,0,0, 0,0,0,0, 0,0,0,0, 0,0,0,0],
  },
  "🚀 Memphis Phonk Cowbell": {
    world: "rocket", bpm: 132, swing: 0.06, grit: 0.72,
    kick:    [1,0,0,1, 0,0,1,0, 1,0,0,0, 0,0,1,0],
    snare:   [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,0],
    hat:     [1,0,1,0, 1,0,1,1, 1,0,1,0, 1,0,1,1],
    cowbell: [1,0,1,0, 0,1,0,1, 1,0,1,0, 0,1,1,0],
  },
  "🚀 Country-Trap / Outlaw": {
    world: "rocket", bpm: 88, swing: 0.14, grit: 0.44,
    kick:    [1,0,0,0, 0,0,1,0, 1,0,0,1, 0,0,0,0],
    snare:   [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,0],
    hat:     [1,0,1,1, 1,0,1,0, 1,0,1,1, 1,0,1,1],
    cowbell: [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,0],
  },
  "🚀 90s Boom Bap": {
    world: "rocket", bpm: 92, swing: 0.22, grit: 0.32,
    kick:    [1,0,0,0, 0,0,0,1, 0,0,1,0, 0,0,0,0],
    snare:   [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,0],
    hat:     [1,0,1,0, 1,0,1,0, 1,0,1,0, 1,0,1,0],
    cowbell: [0,0,0,0, 0,0,0,0, 0,0,0,0, 0,0,0,0],
  },
  "🚀 Sydney / Melb Grime 140": {
    world: "rocket", bpm: 140, swing: 0.04, grit: 0.65,
    kick:    [1,0,0,1, 0,0,0,0, 0,0,1,0, 0,1,0,0],
    snare:   [0,0,0,0, 0,0,0,0, 1,0,0,0, 0,0,0,0],
    hat:     [1,0,1,0, 1,1,1,0, 1,0,1,0, 1,1,1,0],
    cowbell: [0,0,0,0, 0,0,0,0, 0,0,0,0, 0,0,0,0],
  },
  "🚀 West Coast G-Funk": {
    world: "rocket", bpm: 96, swing: 0.18, grit: 0.30,
    kick:    [1,0,0,0, 0,0,1,0, 0,1,0,0, 0,0,0,0],
    snare:   [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,0],
    hat:     [1,0,1,0, 1,0,1,0, 1,0,1,0, 1,0,1,1],
    cowbell: [0,0,0,0, 0,0,0,0, 0,0,0,0, 0,0,0,0],
  },
  "🚀 Jersey / Fast Club": {
    world: "rocket", bpm: 144, swing: 0.05, grit: 0.48,
    kick:    [1,0,0,0, 1,0,0,0, 1,0,0,1, 0,0,1,0],
    snare:   [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,0],
    hat:     [0,0,1,0, 0,0,1,0, 0,0,1,0, 0,0,1,0],
    cowbell: [0,0,0,0, 0,0,0,0, 0,0,0,0, 0,0,0,0],
  },

  // 🪩 PUB JUKEBOX (Retro)
  "🪩 70s Disco Four-on-the-Floor": {
    world: "jukebox", bpm: 122, swing: 0.04, grit: 0.22,
    kick:    [1,0,0,0, 1,0,0,0, 1,0,0,0, 1,0,0,0],
    snare:   [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,0],
    hat:     [0,0,1,0, 0,0,1,0, 0,0,1,0, 0,0,1,1],
    cowbell: [0,0,0,0, 1,0,0,1, 0,0,0,0, 1,0,1,0],
  },
  "🪩 80s Aussie Pub Rock Stomp": {
    world: "jukebox", bpm: 126, swing: 0.02, grit: 0.56,
    kick:    [1,0,0,0, 0,0,1,0, 1,0,0,0, 0,0,1,0],
    snare:   [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,0],
    hat:     [1,0,1,0, 1,0,1,0, 1,0,1,0, 1,0,1,0],
    cowbell: [1,0,0,0, 1,0,0,0, 1,0,0,0, 1,0,0,0],
  },
  "🪩 50s Rock 'n' Roll Shuffle": {
    world: "jukebox", bpm: 146, swing: 0.28, grit: 0.36,
    kick:    [1,0,0,1, 0,0,1,0, 1,0,0,1, 0,0,1,0],
    snare:   [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,1],
    hat:     [1,0,1,1, 1,0,1,1, 1,0,1,1, 1,0,1,1],
    cowbell: [0,0,0,0, 0,0,0,0, 0,0,0,0, 0,0,0,0],
  },
  "🪩 Classic Country Train-Beat": {
    world: "jukebox", bpm: 112, swing: 0.14, grit: 0.24,
    kick:    [1,0,0,0, 0,0,0,0, 1,0,0,0, 0,0,0,0],
    snare:   [0,1,1,1, 1,1,1,1, 0,1,1,1, 1,1,1,1],
    hat:     [1,0,1,0, 1,0,1,0, 1,0,1,0, 1,0,1,0],
    cowbell: [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,0],
  },
  "🪩 60s Motown / Soul Pocket": {
    world: "jukebox", bpm: 116, swing: 0.10, grit: 0.20,
    kick:    [1,0,0,0, 1,0,0,1, 1,0,0,0, 1,0,1,0],
    snare:   [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,0],
    hat:     [1,1,1,1, 1,1,1,1, 1,1,1,1, 1,1,1,1],
    cowbell: [0,0,0,0, 0,0,0,0, 0,0,0,0, 0,0,0,0],
  },
  "🪩 80s Neon Synth-Pop": {
    world: "jukebox", bpm: 118, swing: 0.0, grit: 0.28,
    kick:    [1,0,0,0, 0,0,1,0, 1,0,1,0, 0,0,0,0],
    snare:   [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,0],
    hat:     [1,0,1,1, 1,0,1,1, 1,0,1,1, 1,0,1,1],
    cowbell: [0,0,0,0, 0,0,1,0, 0,0,0,0, 0,0,1,0],
  },
  "🪩 60s Surf Rock / Beach": {
    world: "jukebox", bpm: 142, swing: 0.05, grit: 0.42,
    kick:    [1,0,0,1, 0,0,1,0, 1,0,0,1, 0,0,0,0],
    snare:   [0,0,0,0, 1,0,0,1, 0,0,0,0, 1,0,1,1],
    hat:     [1,0,1,0, 1,0,1,0, 1,0,1,0, 1,0,1,0],
    cowbell: [0,0,0,0, 0,0,0,0, 0,0,0,0, 0,0,0,0],
  },
  "🪩 Pub Reggae / Ska Skank": {
    world: "jukebox", bpm: 96, swing: 0.16, grit: 0.16,
    kick:    [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,0],
    snare:   [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,0],
    hat:     [1,0,1,1, 1,0,1,0, 1,0,1,1, 1,0,1,0],
    cowbell: [0,0,1,0, 0,0,0,0, 0,0,1,0, 0,0,0,0],
  },

  // 🤘 HEAVY METAL / KNOTFEST
  "🤘 Double-Kick Thrash": {
    world: "metal", bpm: 160, swing: 0.0, grit: 0.92,
    kick:    [1,1,1,1, 1,1,1,1, 1,1,1,1, 1,1,1,1],
    snare:   [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,0],
    hat:     [1,0,1,0, 1,0,1,0, 1,0,1,0, 1,0,1,0],
    cowbell: [0,0,0,0, 0,0,0,0, 0,0,0,0, 0,0,0,0],
  },
  "🤘 Moshpit Breakdown": {
    world: "metal", bpm: 118, swing: 0.0, grit: 0.95,
    kick:    [1,0,1,0, 0,0,1,1, 0,0,1,0, 0,1,1,0],
    snare:   [0,0,0,0, 0,0,0,0, 1,0,0,0, 0,0,0,0],
    hat:     [1,0,0,0, 1,0,0,0, 1,0,0,0, 1,0,0,0],
    cowbell: [0,0,0,0, 0,0,0,0, 0,0,0,0, 0,0,0,0],
  },
  "🤘 80s Metal Gallop": {
    world: "metal", bpm: 148, swing: 0.02, grit: 0.85,
    kick:    [1,0,1,1, 1,0,1,1, 1,0,1,1, 1,0,1,1],
    snare:   [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,0],
    hat:     [1,0,1,0, 1,0,1,0, 1,0,1,0, 1,0,1,0],
    cowbell: [0,0,0,0, 0,0,0,0, 0,0,0,0, 0,0,0,0],
  },
  "🤘 Nu-Metal / Knotfest Bounce": {
    world: "metal", bpm: 104, swing: 0.08, grit: 0.90,
    kick:    [1,0,0,1, 0,0,1,0, 1,0,0,0, 0,1,1,0],
    snare:   [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,1],
    hat:     [1,0,1,1, 1,0,1,0, 1,0,1,1, 1,0,1,1],
    cowbell: [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,0],
  },

  // 🍄 BUSH DOOF / PSYTRANCE
  "🍄 142 BPM Bush Doof Psytrance": {
    world: "doof", bpm: 142, swing: 0.0, grit: 0.35,
    kick:    [1,0,0,0, 1,0,0,0, 1,0,0,0, 1,0,0,0],
    snare:   [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,0],
    hat:     [0,0,1,0, 0,0,1,0, 0,0,1,0, 0,0,1,1],
    cowbell: [0,0,0,0, 0,0,0,0, 0,0,0,0, 0,0,0,0],
  },
  "🍄 Dark Forest Psy 148": {
    world: "doof", bpm: 148, swing: 0.0, grit: 0.45,
    kick:    [1,0,0,0, 1,0,0,0, 1,0,0,0, 1,0,1,0],
    snare:   [0,0,0,0, 0,0,0,0, 1,0,0,0, 0,0,0,0],
    hat:     [1,1,1,1, 1,1,1,1, 1,1,1,1, 1,1,1,1],
    cowbell: [0,0,0,0, 0,0,0,0, 0,0,0,0, 0,0,0,0],
  },
  "🍄 Sunrise Bush Techno": {
    world: "doof", bpm: 128, swing: 0.04, grit: 0.30,
    kick:    [1,0,0,0, 1,0,0,0, 1,0,0,0, 1,0,0,0],
    snare:   [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,1],
    hat:     [0,0,1,0, 0,0,1,1, 0,0,1,0, 0,0,1,0],
    cowbell: [0,0,0,1, 0,0,0,0, 0,0,0,1, 0,0,0,0],
  },
};

export const RIFF_ERAS = {
  // 🚀 SOUND ROCKET (Modern)
  "🚀 Dark Operatic Strings + 808": {
    world: "rocket", voice: "strings",
    bass:        [1,0,0,0, 0,0,1,0, 0,0,1,0, 0,0,0,1],
    bass_notes:  [0,0,0,0, 0,0,3,0, 0,0,7,0, 0,0,0,12],
    chord:       [1,0,0,0, 0,0,0,0, 1,0,0,0, 0,0,1,0],
    chord_roots: [0,0,0,0, 0,0,0,0, 3,0,0,0, 0,0,7,0],
  },
  "🚀 Drill Sliding Sub 808": {
    world: "rocket", voice: "drill_808",
    bass:        [1,0,0,1, 0,0,1,0, 0,0,1,0, 0,1,0,1],
    bass_notes:  [0,0,0,12, 0,0,3,0, 0,0,7,0, 0,10,0,12],
    chord:       [1,0,0,0, 0,0,0,0, 0,0,1,0, 0,0,0,0],
    chord_roots: [0,0,0,0, 0,0,0,0, 0,0,5,0, 0,0,0,0],
  },
  "🚀 Country Banjo / Twang 808": {
    world: "rocket", voice: "banjo",
    bass:        [1,0,0,0, 0,0,1,0, 1,0,0,0, 0,0,1,0],
    bass_notes:  [0,0,0,0, 0,0,7,0, 5,0,0,0, 0,0,7,0],
    chord:       [1,0,1,0, 1,0,1,0, 1,0,1,0, 1,0,1,0],
    chord_roots: [0,0,4,0, 7,0,4,0, 5,0,9,0, 7,0,4,0],
  },
  "🚀 Moody Trap Piano": {
    world: "rocket", voice: "piano",
    bass:        [1,0,0,0, 0,0,0,0, 1,0,0,0, 0,0,1,0],
    bass_notes:  [0,0,0,0, 0,0,0,0, 5,0,0,0, 0,0,3,0],
    chord:       [1,0,0,1, 0,0,1,0, 1,0,0,1, 0,0,1,0],
    chord_roots: [0,0,0,3, 0,0,7,0, 5,0,0,8, 0,0,7,0],
  },
  "🚀 G-Funk High Whistle": {
    world: "rocket", voice: "gfunk",
    bass:        [1,0,0,1, 0,0,1,0, 0,1,0,0, 1,0,0,0],
    bass_notes:  [0,0,0,3, 0,0,5,0, 0,7,0,0, 5,0,0,0],
    chord:       [1,0,0,0, 0,0,1,0, 1,0,0,0, 0,0,1,0],
    chord_roots: [0,0,0,0, 0,0,3,0, 5,0,0,0, 0,0,7,0],
  },
  "🚀 Dusty Boom Bap Rhodes": {
    world: "rocket", voice: "rhodes",
    bass:        [1,0,0,0, 0,0,0,1, 0,0,1,0, 0,0,0,0],
    bass_notes:  [0,0,0,0, 0,0,0,3, 0,0,5,0, 0,0,0,0],
    chord:       [1,0,0,0, 0,0,1,0, 0,0,0,0, 1,0,0,0],
    chord_roots: [0,0,0,0, 0,0,5,0, 0,0,0,0, 7,0,0,0],
  },

  // 🪩 PUB JUKEBOX (Retro)
  "🪩 70s Disco Octave Bass + Strings": {
    world: "jukebox", voice: "disco",
    bass:        [1,0,1,0, 1,0,1,0, 1,0,1,0, 1,0,1,0],
    bass_notes:  [0,0,12,0, 0,0,12,0, 5,0,17,0, 7,0,19,0],
    chord:       [1,0,0,0, 0,0,1,0, 1,0,0,0, 0,0,1,0],
    chord_roots: [0,0,0,0, 0,0,0,0, 5,0,0,0, 0,0,7,0],
  },
  "🪩 80s Pub Rock Power Chords": {
    world: "jukebox", voice: "pub_rock",
    bass:        [1,0,1,0, 1,0,1,0, 1,0,1,0, 1,0,1,0],
    bass_notes:  [0,0,0,0, 0,0,0,0, 5,0,5,0, 7,0,7,0],
    chord:       [1,0,0,0, 0,0,1,0, 1,0,0,0, 1,0,0,0],
    chord_roots: [0,0,0,0, 0,0,5,0, 7,0,0,0, 5,0,0,0],
  },
  "🪩 Honky-Tonk Piano & Country Twang": {
    world: "jukebox", voice: "country",
    bass:        [1,0,0,0, 1,0,0,0, 1,0,0,0, 1,0,0,0],
    bass_notes:  [0,0,0,0, 7,0,0,0, 5,0,0,0, 7,0,0,0],
    chord:       [0,0,1,0, 0,0,1,0, 0,0,1,0, 0,0,1,0],
    chord_roots: [0,0,0,0, 0,0,0,0, 0,0,5,0, 0,0,7,0],
  },
  "🪩 50s Walking Rockabilly Bass": {
    world: "jukebox", voice: "rockabilly",
    bass:        [1,0,0,0, 1,0,0,0, 1,0,0,0, 1,0,0,0],
    bass_notes:  [0,0,0,0, 4,0,0,0, 7,0,0,0, 9,0,0,0],
    chord:       [1,0,0,1, 0,0,1,0, 1,0,0,1, 0,0,1,0],
    chord_roots: [0,0,0,0, 0,0,5,0, 7,0,0,7, 0,0,5,0],
  },
  "🪩 80s Keytar & Synth Brass": {
    world: "jukebox", voice: "synthpop",
    bass:        [1,0,1,0, 1,0,1,0, 1,0,1,0, 1,0,1,0],
    bass_notes:  [0,0,0,0, 0,0,3,0, 5,0,5,0, 7,0,5,0],
    chord:       [1,0,0,1, 0,0,0,0, 1,0,0,1, 0,0,0,0],
    chord_roots: [0,0,0,3, 0,0,0,0, 5,0,0,7, 0,0,0,0],
  },
  "🪩 60s Motown Funk Bass & Organ": {
    world: "jukebox", voice: "motown",
    bass:        [1,0,0,1, 0,0,1,0, 1,0,0,1, 0,1,0,0],
    bass_notes:  [0,0,0,3, 0,0,5,0, 7,0,0,5, 0,3,0,0],
    chord:       [0,0,1,0, 0,0,1,0, 0,0,1,0, 0,0,1,0],
    chord_roots: [0,0,0,0, 0,0,5,0, 0,0,7,0, 0,0,5,0],
  },
  "🪩 Surf Twang Reverb Guitar": {
    world: "jukebox", voice: "surf",
    bass:        [1,0,0,1, 0,0,1,0, 1,0,0,1, 0,0,1,0],
    bass_notes:  [0,0,0,4, 0,0,7,0, 5,0,0,7, 0,0,4,0],
    chord:       [1,1,1,0, 1,0,1,0, 1,1,1,0, 1,0,1,0],
    chord_roots: [0,0,0,0, 4,0,7,0, 5,5,5,0, 7,0,4,0],
  },
  "🪩 Island Dub Organ Skank": {
    world: "jukebox", voice: "reggae",
    bass:        [1,0,0,0, 0,0,1,0, 0,0,1,0, 0,0,0,0],
    bass_notes:  [0,0,0,0, 0,0,5,0, 0,0,7,0, 0,0,0,0],
    chord:       [0,0,1,0, 0,0,1,0, 0,0,1,0, 0,0,1,0],
    chord_roots: [0,0,0,0, 0,0,0,0, 0,0,5,0, 0,0,7,0],
  },

  // 🤘 HEAVY METAL / KNOTFEST
  "🤘 Drop-D Heavy Chug Guitars": {
    world: "metal", voice: "metal_chug",
    bass:        [1,0,1,0, 0,0,1,1, 1,0,1,0, 0,1,1,0],
    bass_notes:  [0,0,0,0, 0,0,1,0, 0,0,3,0, 0,1,0,0],
    chord:       [1,0,1,0, 0,0,1,1, 1,0,1,0, 0,1,1,0],
    chord_roots: [0,0,0,0, 0,0,1,0, 0,0,3,0, 0,1,0,0],
  },
  "🤘 Thrash Palm-Mute Riff": {
    world: "metal", voice: "metal_thrash",
    bass:        [1,1,1,0, 1,1,1,0, 1,1,1,0, 1,0,1,0],
    bass_notes:  [0,0,0,0, 0,0,3,0, 0,0,5,0, 6,0,5,0],
    chord:       [1,0,1,0, 1,0,1,0, 1,0,1,0, 1,0,1,0],
    chord_roots: [0,0,0,0, 0,0,3,0, 0,0,5,0, 6,0,5,0],
  },
  "🤘 Doom / Sludge Sub-Bass": {
    world: "metal", voice: "metal_doom",
    bass:        [1,0,0,0, 0,0,0,0, 1,0,0,0, 0,0,1,0],
    bass_notes:  [0,0,0,0, 0,0,0,0, 3,0,0,0, 0,0,1,0],
    chord:       [1,0,0,0, 0,0,0,0, 1,0,0,0, 0,0,1,0],
    chord_roots: [0,0,0,0, 0,0,0,0, 3,0,0,0, 0,0,1,0],
  },
  "🤘 Arena Metal Power Lead": {
    world: "metal", voice: "metal_lead",
    bass:        [1,0,1,1, 1,0,1,1, 1,0,1,1, 1,0,1,1],
    bass_notes:  [0,0,0,0, 0,0,0,0, 5,0,5,5, 7,0,7,7],
    chord:       [1,0,0,1, 0,0,1,0, 1,0,0,1, 0,0,1,0],
    chord_roots: [0,0,0,3, 0,0,7,0, 5,0,0,8, 0,0,7,0],
  },

  // 🍄 BUSH DOOF / PSYTRANCE
  "🍄 Rolling 16th Psytrance Bass": {
    world: "doof", voice: "psy_rolling",
    bass:        [0,1,1,1, 0,1,1,1, 0,1,1,1, 0,1,1,1],
    bass_notes:  [0,0,0,0, 0,0,0,0, 0,0,0,3, 0,0,5,3],
    chord:       [1,0,0,1, 0,0,1,0, 0,1,0,0, 1,0,0,1],
    chord_roots: [0,0,0,7, 0,0,12,0, 0,3,0,0, 7,0,0,10],
  },
  "🍄 Acid 303 Squelch Sweep": {
    world: "doof", voice: "acid_303",
    bass:        [1,0,1,1, 0,1,1,0, 1,0,1,1, 0,1,0,1],
    bass_notes:  [0,0,12,0, 0,3,7,0, 0,0,12,3, 0,7,0,10],
    chord:       [1,0,0,0, 0,0,1,0, 1,0,0,0, 0,0,1,0],
    chord_roots: [0,0,0,0, 0,0,3,0, 5,0,0,0, 0,0,7,0],
  },
  "🍄 Sunrise Bush Doof Arp": {
    world: "doof", voice: "doof_arp",
    bass:        [0,0,1,0, 0,0,1,0, 0,0,1,0, 0,0,1,0],
    bass_notes:  [0,0,0,0, 0,0,0,0, 0,0,3,0, 0,0,5,0],
    chord:       [1,0,1,0, 1,1,0,1, 1,0,1,0, 1,1,0,1],
    chord_roots: [0,0,3,0, 7,12,0,7, 3,0,7,0, 10,12,0,7],
  },
};

export function filterPresetsByVibe(presetMap, vibe) {
  const keys = Object.keys(presetMap);
  if (vibe === "crossmash") return keys;
  return keys.filter((k) => presetMap[k].world === vibe);
}
