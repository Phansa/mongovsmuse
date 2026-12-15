// Locked motif library. These are read-only: the Song Studio can audition them and
// stamp a copy into a track (track.motif), but never edits the originals here.
// notes: { s: step 0-31 across two bars, n: semitones above the key's root, len: steps }.
// In a minor setting, the major third (4) and sixth (9) drop a semitone.
export const MOTIFS = Object.freeze({
  "mongo-vs-muse": Object.freeze({
    name: "Mongo vs Muse",
    about: "The game's leitmotif: a rising call (root, fifth, octave) answered by a falling reply that lands back on the fifth.",
    notes: Object.freeze([
      { s: 0, n: 0, len: 2 }, { s: 2, n: 7, len: 2 }, { s: 4, n: 12, len: 3 }, { s: 7, n: 11, len: 1 },
      { s: 8, n: 9, len: 4 },
      { s: 16, n: 7, len: 2 }, { s: 18, n: 4, len: 2 }, { s: 20, n: 5, len: 2 }, { s: 22, n: 7, len: 8 },
    ].map(Object.freeze)),
  }),
  "grove-rise": Object.freeze({
    name: "Grove Rise",
    about: "A counter-line for the main theme's bridge: chord tones that keep climbing over F#m then D (in A major), never falling back.",
    notes: Object.freeze([
      { s: 0, n: 9, len: 2 }, { s: 2, n: 12, len: 2 }, { s: 4, n: 16, len: 2 }, { s: 6, n: 21, len: 2 },
      { s: 8, n: 16, len: 2 }, { s: 10, n: 21, len: 2 }, { s: 12, n: 24, len: 2 }, { s: 14, n: 28, len: 2 },
      { s: 16, n: 17, len: 2 }, { s: 18, n: 21, len: 2 }, { s: 20, n: 24, len: 2 }, { s: 22, n: 29, len: 2 },
      { s: 24, n: 24, len: 2 }, { s: 26, n: 29, len: 2 }, { s: 28, n: 33, len: 2 }, { s: 30, n: 36, len: 2 },
    ].map(Object.freeze)),
  }),
  // Act II's own theme, for Iron Bloom and the foundry. Nothing like the main theme: no rising
  // call. It hammers the root like a piston, climbs through the tritone, and grinds back down
  // to an unresolved minor third. Best on the gear bell, calliope or organ, in minor.
  "foundry": Object.freeze({
    name: "Foundry",
    about: "Act II's own theme: a hammered root like a piston, a climb through the tritone to the fifth, then a grinding fall that never resolves.",
    notes: Object.freeze([
      { s: 0, n: 0, len: 2 }, { s: 2, n: 0, len: 1 }, { s: 3, n: 3, len: 2 }, { s: 6, n: 6, len: 2 },
      { s: 8, n: 7, len: 3 }, { s: 11, n: 3, len: 1 }, { s: 12, n: 5, len: 4 },
      { s: 16, n: 0, len: 2 }, { s: 18, n: 0, len: 1 }, { s: 19, n: 3, len: 2 }, { s: 22, n: 8, len: 2 },
      { s: 24, n: 7, len: 2 }, { s: 26, n: 5, len: 2 }, { s: 28, n: 3, len: 4 },
    ].map(Object.freeze)),
  }),
  // The Muses' own theme, for the boss fights: the Overseer's battle (Act I) and the finale, where
  // the Muses join the Grove against the Oracle. Sly and digital: a 3-3-2 pulse that leans on the
  // flat sixth, leaps up to the minor third, slides down, then stutters on one note like a glitch
  // before dropping home. It is minor by nature (no major third or sixth), so it sounds the same
  // with or without minor: true. Nothing like the leitmotif's rising call or Foundry's hammering.
  "muse": Object.freeze({
    name: "Muse",
    about: "The Muses' theme, for boss fights: a sly 3-3-2 pulse leaning on the flat sixth, a leap to the minor third, a slide down and a glitchy stutter before it drops home.",
    notes: Object.freeze([
      { s: 0, n: 7, len: 3 }, { s: 3, n: 8, len: 3 }, { s: 6, n: 7, len: 2 },
      { s: 8, n: 15, len: 3 }, { s: 11, n: 14, len: 3 }, { s: 14, n: 12, len: 2 },
      { s: 16, n: 10, len: 3 }, { s: 19, n: 7, len: 3 }, { s: 22, n: 3, len: 2 },
      { s: 24, n: 7, len: 1 }, { s: 25, n: 7, len: 1 }, { s: 26, n: 7, len: 2 }, { s: 28, n: 0, len: 4 },
    ].map(Object.freeze)),
  }),
  // Act III's own theme, the Hive (the Singularity's network): a line that climbs step by step
  // while an octave "ping" answers every note, like a network checking in, until the line reaches
  // the ping and the two hold the same note: everything is connected. Minor by nature (no major
  // third or sixth). Only for Act III songs; best on the robot voice, synth, bell or music box.
  "hive": Object.freeze({
    name: "Hive",
    about: "Act III's theme, the Singularity's network: a line climbing step by step under an octave ping that answers every note, until both land on the same note and hold.",
    notes: Object.freeze([
      { s: 0, n: 0, len: 2 }, { s: 2, n: 12, len: 1 }, { s: 4, n: 2, len: 2 }, { s: 6, n: 12, len: 1 },
      { s: 8, n: 3, len: 2 }, { s: 10, n: 12, len: 1 }, { s: 12, n: 5, len: 2 }, { s: 14, n: 12, len: 1 },
      { s: 16, n: 7, len: 3 }, { s: 19, n: 12, len: 1 }, { s: 20, n: 10, len: 2 }, { s: 22, n: 12, len: 2 },
      { s: 24, n: 12, len: 8 },
    ].map(Object.freeze)),
  }),
});
export const MOTIF_INSTRUMENTS = ["lead", "brass", "musicbox", "organ", "calliope", "bell", "gearbell", "harp", "pan", "flute", "voice", "fuzz", "grindorgan", "whistle", "robo", "synth"];

// Semitone offset of a motif note in major or minor.
export function motifPitch(n, minor) {
  if (!minor) return n;
  const pc = ((n % 12) + 12) % 12;
  return pc === 4 || pc === 9 || pc === 11 ? n - 1 : n;
}
