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
});
export const MOTIF_INSTRUMENTS = ["lead", "brass", "musicbox", "organ", "calliope", "bell"];

// Semitone offset of a motif note in major or minor.
export function motifPitch(n, minor) {
  if (!minor) return n;
  const pc = ((n % 12) + 12) % 12;
  return pc === 4 || pc === 9 || pc === 11 ? n - 1 : n;
}
