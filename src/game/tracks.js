// The game's songs, as plain data. Edit them visually at ?editor (see MUSIC.md),
// then paste the exported JSON over a track below.
// Tracks are data for one shared breakcore-style sequencer. All written for this game.
// roots: 4-bar chord roots (MIDI); shapes: chord intervals; sections cycle every 4 bars;
// breaks: 16-step drum patterns (k kick, s snare, g ghost, . rest);
// hook: 2-bar 16th-note melody as chord-tone indexes (-1 rest); vocals: formant "ah/oh" chops;
// bass (optional): 2-bar line in semitones from each chord root (null rest), plays in every section;
// mix (optional): per-part volume, 0 = off, 1 = normal, up to 2;
// callouts (optional): spoken words, { bar: 0-15 in the 16-bar loop, step: 0-15, text };
// vox (optional): 2-bar vocal-chop line, { n: chord note 0-3, v: "ah"|"oh"|"ee"|"oo", o: octave } or null.
// motif (optional): stamped copies of a locked motif from motifs.js ("mongo-vs-muse" leitmotif, or Act II's "foundry"):
//   [{ id, bar: start bar 0-15 (lasts 2 bars), inst: "lead"|"brass"|"musicbox"|"organ"|"calliope"|"bell"|"gearbell", minor, key?, oct?,
//      alt?: a voice per pass through the song in the game, solo?: the hook rests under it }].
// smogcore (optional): { from: bar, bpm?: [start, end], sections }: from that bar the song plays those sections and gets
//   grittier (and, only if bpm is given, changes tempo and speeds up); the steam kit stops ("smog" sections bring their own).
// halfTime (optional): with smogcore, everything before its bar plays at half speed on the same tempo.
// act2 (optional): only plays on Act II levels (6-10), which play nothing else.
// decay (optional): the song rots as it plays (filter closes, detune, minor via decayShapes, crackle); used with "meadow" sections.
// steam (optional): steampunk colour: { clank: 16-step "x" metal / "o" pipe hits, anvil: 16-step "a" foundry strikes,
//   hiss: steam bursts, organ: wheezing organ pad, musicbox: detuned music-box lead, calliope: steam-calliope lead,
//   whistle: brief factory whistle, crackle: gramophone hiss and pops, drone: hurdy-gurdy drone,
//   bellows: breathing air swells, chime: 16-step "c" clockwork bell, static: loop bars (0-15) with radio static }.
// prog (optional): one chord per bar, [root, shape], for sections that follow it ("sunrise", "battle").
// bars (optional): song length in bars, a multiple of 4 (default 16); sections then has bars/4 entries and
//   every bar number (lines, motif, callouts) counts 0..bars-1.
// battle (optional): with "battle" sections, one band role per bar (see battleStep in audio.js).
// risers (optional): bars whose second half winds up (riser and snare roll) into the next bar.
// boss (optional): "overseer" or "oracle": plays while that boss is on the board, never in the playlist.
// lines (optional): written melodies, [{ bar, inst (or a list), alt?, oct?, notes: [[step, semitones above the key, length]] }].
// First Light in the Grove's own theme (semitones above D, an octave up), over D then A.
const THEME = [[0, 16, 3], [3, 19, 3], [6, 21, 2], [8, 19, 3], [11, 16, 1], [12, 14, 4],
  [16, 11, 3], [19, 14, 3], [22, 16, 2], [24, 19, 6], [30, 21, 2]];
// Root Note Showdown's riff and the sing-off phrases (semitones above A, see lines).
const RIFF = [[0, 19, 2], [2, 16, 1], [3, 19, 2], [6, 21, 2], [8, 19, 1], [9, 16, 1], [10, 12, 2], [12, 16, 3], [15, 14, 1],
  [16, 14, 2], [18, 11, 1], [19, 14, 2], [22, 16, 2], [24, 19, 3], [27, 21, 1], [28, 23, 2], [30, 19, 2]];
// The Grove shop song's theme (semitones above F, an octave up): Fmaj7 Dm7 Gm7 C7.
const GROVE_THEME = [[0, 12, 3], [3, 11, 1], [4, 12, 2], [6, 16, 2], [8, 14, 2], [10, 12, 2], [12, 9, 4],
  [16, 9, 2], [18, 12, 2], [20, 14, 2], [22, 16, 4], [26, 14, 2], [28, 12, 4],
  [32, 14, 3], [35, 12, 1], [36, 14, 2], [38, 17, 2], [40, 19, 4], [44, 17, 2], [46, 14, 2],
  [48, 11, 2], [50, 14, 2], [52, 16, 2], [54, 17, 2], [56, 19, 6]];
// Chord shapes for the boss songs' bar-by-bar progressions.
const AM = [0, 3, 7, 12], MIN8 = [0, 3, 7, 12], MIN7 = [0, 3, 7, 10], MAJ7 = [0, 4, 7, 11], MAJ8 = [0, 4, 7, 12], DOM7 = [0, 4, 7, 10];
// The Overseer's riffs (semitones above A, an octave up): a 3-3-2 jab over Am then F, and a climb over Dm then G.
const OVERSEER_RIFF = [[0, 0, 2], [3, 0, 1], [4, 3, 2], [6, 7, 2], [8, 10, 3], [11, 7, 1], [12, 12, 2], [14, 10, 2],
  [16, 8, 3], [19, 7, 3], [22, 5, 2], [24, 3, 2], [26, 5, 2], [28, 7, 4]];
const OVERSEER_CLIMB = [[0, 5, 2], [2, 7, 2], [4, 8, 3], [7, 7, 1], [8, 5, 2], [10, 3, 2], [12, 2, 4],
  [16, 3, 2], [18, 5, 2], [20, 7, 2], [22, 10, 2], [24, 12, 6], [30, 14, 2]];
// ---- Act III's songs (semitones above each song's key) ----
// Hello, Gardener (E minor): the glass-bell opening, the gardener's theme, and the sung hook.
const GARDEN_GLASS = [[0, 19, 4], [6, 15, 2], [8, 14, 6], [16, 12, 4], [22, 15, 2], [24, 19, 8],
  [32, 19, 4], [38, 22, 2], [40, 24, 6], [48, 22, 4], [52, 17, 4], [56, 14, 8]];
const GARDEN_THEME = [[0, 7, 2], [2, 10, 2], [4, 12, 3], [7, 14, 1], [8, 15, 4], [12, 14, 2], [14, 12, 2],
  [16, 12, 2], [18, 10, 2], [20, 7, 4], [24, 8, 2], [26, 7, 2], [28, 3, 4],
  [32, 15, 2], [34, 14, 2], [36, 10, 3], [39, 12, 1], [40, 14, 4], [44, 10, 2], [46, 7, 2],
  [48, 17, 2], [50, 14, 2], [52, 10, 4], [56, 10, 2], [58, 12, 2], [60, 14, 4]];
const GARDEN_HOOK = [[0, 12, 2, "oh"], [2, 15, 2, "ee"], [4, 19, 4, "ah"], [8, 15, 2, "oh"], [10, 12, 2, "ee"], [12, 15, 4, "ah"],
  [16, 14, 1, "ee"], [17, 17, 1, "ee"], [18, 22, 3, "ah"], [21, 19, 1, "oh"], [22, 17, 2, "oh"], [24, 14, 4, "ah"], [28, 10, 2, "oo"], [30, 14, 2, "ee"],
  [32, 19, 2, "oh"], [34, 22, 2, "ee"], [36, 26, 4, "ah"], [40, 22, 2, "oh"], [42, 19, 2, "ee"], [44, 17, 4, "oo"],
  [48, 15, 2, "oh"], [50, 19, 2, "ee"], [52, 24, 6, "ah"], [58, 22, 2, "oh"], [60, 19, 4, "ah"]];
// Fine Print (B minor): the Coalition's "suggestion", a pushy repeated-note figure, and the sung hook.
const PRINT_THEME = [[0, 7, 1], [1, 7, 1], [2, 7, 2], [4, 10, 2], [6, 7, 2], [8, 3, 4], [12, 5, 2], [14, 7, 2],
  [16, 7, 1], [17, 7, 1], [18, 7, 2], [20, 12, 2], [22, 10, 2], [24, 8, 4], [28, 7, 2], [30, 3, 2],
  [32, 10, 1], [33, 10, 1], [34, 10, 2], [36, 15, 2], [38, 14, 2], [40, 10, 4], [44, 7, 2], [46, 10, 2],
  [48, 14, 1], [49, 14, 1], [50, 14, 2], [52, 17, 2], [54, 15, 2], [56, 14, 4], [60, 10, 4]];
const PRINT_HOOK = [[0, 15, 2, "ee"], [2, 19, 2, "ah"], [4, 22, 3, "ee"], [7, 19, 1, "oh"], [8, 15, 4, "ah"], [12, 12, 2, "oh"], [14, 15, 2, "ee"],
  [16, 19, 2, "ee"], [18, 20, 2, "ah"], [20, 24, 3, "ee"], [23, 22, 1, "oh"], [24, 19, 4, "ah"], [28, 15, 4, "oo"],
  [32, 17, 2, "ee"], [34, 20, 2, "ah"], [36, 24, 3, "ee"], [39, 22, 1, "oh"], [40, 20, 2, "ah"], [42, 17, 2, "oh"], [44, 15, 4, "ah"],
  [48, 19, 2, "ee"], [50, 23, 2, "ah"], [52, 26, 4, "ee"], [56, 23, 2, "oh"], [58, 19, 2, "ah"], [60, 17, 2, "oh"], [62, 14, 2, "ee"]];
// Always Connected (G minor): the dream bells, the falling theme, and the "al-ways con-nec-ted" chant.
const DREAM_BELLS = [[0, 22, 4], [6, 19, 2], [8, 15, 8], [16, 19, 4], [22, 15, 2], [24, 12, 8],
  [32, 15, 4], [38, 17, 2], [40, 20, 8], [48, 19, 4], [54, 23, 2], [56, 26, 8]];
const DREAM_THEME = [[0, 7, 2], [2, 10, 2], [4, 15, 4], [8, 14, 2], [10, 12, 2], [12, 10, 4],
  [16, 12, 2], [18, 15, 2], [20, 19, 4], [24, 17, 2], [26, 15, 2], [28, 12, 4],
  [32, 15, 2], [34, 17, 2], [36, 20, 4], [40, 19, 2], [42, 17, 2], [44, 15, 4],
  [48, 14, 2], [50, 17, 2], [52, 19, 3], [55, 23, 1], [56, 19, 4], [60, 14, 4]];
const DREAM_HOOK = [[0, 10, 2, "ah"], [2, 10, 2, "oh"], [4, 12, 2, "ee"], [6, 15, 4, "ah"], [10, 14, 2, "oh"], [12, 12, 4, "ah"],
  [16, 15, 2, "ah"], [18, 15, 2, "oh"], [20, 19, 2, "ee"], [22, 20, 4, "ah"], [26, 19, 2, "oh"], [28, 15, 4, "oo"],
  [32, 15, 1, "ah"], [33, 15, 1, "ah"], [34, 19, 2, "oh"], [36, 22, 3, "ee"], [39, 26, 1, "ah"], [40, 24, 4, "ah"], [44, 19, 4, "oo"],
  [48, 19, 2, "ah"], [50, 17, 2, "oh"], [52, 14, 2, "ee"], [54, 11, 4, "ah"], [58, 14, 2, "oh"], [60, 7, 4, "oo"]];
export const DEFAULT_TRACKS = [
  {
    name: "Grove Overdrive", bpm: 172, vocals: false,
    motif: [{ id: "mongo-vs-muse", bar: 8, inst: "lead", minor: true }],
    roots: [49, 45, 52, 47], // C#m A E B
    shapes: [[0, 3, 7, 10], [0, 4, 7, 11], [0, 4, 7, 9], [0, 4, 7, 14]],
    sections: ["drop", "drop", "chop", "break"],
    breaks: ["k..ks.gk.kk.s.g.", "k.k.s..k..k.s.ss"],
    hook: [3, -1, 2, 3, -1, 1, 2, -1, 0, -1, 1, 2, 3, -1, 3, 2,
           2, -1, 1, 2, -1, 0, 1, -1, 3, 3, -1, 2, 1, -1, 0, -1],
  },
  {
    name: "Web Scale", bpm: 120, vocals: false,
    motif: [{ id: "mongo-vs-muse", bar: 12, inst: "brass", minor: true }],
    roots: [44, 49, 46, 51], // G#m C# A#m D#
    shapes: [[0, 3, 7, 12], [0, 4, 7, 11], [0, 3, 7, 10], [0, 4, 7, 12]],
    sections: ["breakcore", "drop", "breakcore", "chop"],
    breaks: ["k.sgks.gk.ssgks.", "k.s.gsksk.sgksss"],
    hook: [0, 1, 2, -1, 2, -1, 3, 2, 1, -1, 0, -1, 2, 2, -1, 3,
           3, -1, 2, -1, 1, 2, -1, 0, 0, 1, 2, 3, -1, 3, -1, -1],
    // Driving minor-pentatonic reese bass, semitones from each chord's root (null = rest).
    bass: [0, null, 0, 12, null, 0, 10, null, 7, null, 0, null, 3, 5, 7, null,
           0, 0, null, 12, 10, null, 7, null, 5, null, 3, null, 0, -2, -5, null],
    mix: { kick: 1, snare: 1.25, hats: 1, bass: 0.55, chords: 1, lead: 1, vocals: 0, fx: 1 },
  },
  {
    name: "Shard Storm", bpm: 168, vocals: true,
    motif: [{ id: "mongo-vs-muse", bar: 4, inst: "lead", minor: true }],
    roots: [50, 46, 43, 45], // Dm Bb G A
    shapes: [[0, 3, 7, 10], [0, 4, 7, 14], [0, 4, 7, 10], [0, 4, 7, 11]],
    sections: ["drop", "chop", "drop", "break"],
    breaks: ["kk.s.k.gk.ks..s.", "k.ks.gk..kk.s.ss"],
    hook: [2, -1, -1, 3, 2, -1, 1, -1, 0, 0, -1, 1, 2, -1, 1, -1,
           3, 2, -1, 3, -1, 2, 1, 0, -1, 0, 1, -1, 2, -1, 3, 3],
  },
  {
    // Victory theme: bright major-key anthem, plays on win screens and over the finale.
    name: "Web Scale Victory", bpm: 150, vocals: true,
    motif: [{ id: "mongo-vs-muse", bar: 0, inst: "brass", minor: false }, { id: "mongo-vs-muse", bar: 8, inst: "brass", minor: false, oct: 2 }],
    victory: true, // not in the normal playlist; the game switches to it when you win
    roots: [48, 43, 45, 41], // C G Am F, lifted at the end to keep it triumphant
    shapes: [[0, 4, 7, 12], [0, 4, 7, 14], [0, 3, 7, 10], [0, 4, 7, 11]],
    sections: ["drop", "chop", "drop", "drop"],
    breaks: ["k...s..kk.k.s...", "k.k.s..k.kk.s.ss"],
    hook: [3, -1, 3, 2, 3, -1, -1, 1, 2, -1, 2, 1, 0, -1, 1, -1,
           3, -1, 3, 2, 3, -1, -1, 3, 2, 3, -1, 2, 3, -1, 3, -1],
    bass: [0, null, 0, null, 7, null, 0, null, 12, null, 7, null, 5, null, 7, null,
           0, null, 0, 12, null, 7, null, 0, 5, null, 7, null, 12, 7, 5, 4],
    mix: { kick: 1, snare: 1, hats: 0.9, bass: 0.6, chords: 1.15, lead: 1.2, vocals: 0.8, fx: 0.9 },
  },
  {
    // Act I's sunrise: the bright Grove before the smog, with a theme of its own (it doesn't quote the
    // main leitmotif). One steady 120 bpm. Bars 1-4: dawn, no drums (kalimba, birdsong, a hummed
    // choir). Bars 5-8: the band arrives (snare-forward chopped breaks, a bouncy bass, stabs), the
    // song's theme on steel pan, then its sung synth-voice hook. Bars 9-12: a bridge with new harmony
    // (Bm G D A): half-time drums, a climbing marimba, a flute melody, an "ah" choir and rising bells.
    // Bars 13-16: the way home. The voice sings the theme while the dawn's kalimba, hum and birds
    // return over the band; bar 15 eases to half time, bar 16 is almost the dawn again, and the
    // closing phrase (harp, bell, voice) lands on the fifth so it flows into bar 1. Drums and bass
    // are cut up fresh
    // every bar, and in the game each pass hands the melodies to other voices. Vocals are synth
    // formant chops only.
    name: "First Light in the Grove", bpm: 120, vocals: false,
    roots: [50, 45, 54, 43], // D A F#m G (bars 9-12 and 15-16 change it up: see prog)
    shapes: [[0, 4, 7, 14], [0, 4, 7, 12], [0, 3, 7, 10], [0, 4, 7, 11]],
    // one chord per bar, all in D major: [root, shape]
    prog: [
      [50, [0, 4, 7, 14]], [45, [0, 4, 7, 12]], [54, [0, 3, 7, 10]], [43, [0, 4, 7, 11]],
      [50, [0, 4, 7, 14]], [45, [0, 4, 7, 12]], [54, [0, 3, 7, 10]], [43, [0, 4, 7, 11]],
      [47, [0, 3, 7, 10]], [43, [0, 4, 7, 11]], [50, [0, 4, 7, 14]], [45, [0, 4, 7, 12]],
      [50, [0, 4, 7, 14]], [45, [0, 4, 7, 12]], [52, [0, 3, 7, 10]], [45, [0, 4, 7, 10]],
    ],
    sections: ["sunrise", "sunrise", "sunrise", "sunrise"],
    // new in-key melodies (semitones above D, an octave up): the pan's answer, the bridge's flute, the closing phrase
    lines: [
      // its own theme (not the main leitmotif): a syncopated call that leaps to the sixth and floats down,
      // first on steel pan in bars 5-6, then sung (voice over pan) in bars 13-14
      { bar: 4, inst: "pan", alt: ["pan", "flute", "lead", "pan"], notes: THEME },
      { bar: 12, inst: ["voice", "pan"], notes: THEME.map((n, k) => [...n, ["oh", "ee", "ah", "oh", "ee", "ah", "oh", "ee", "oh", "ah", "ee"][k]]) },
      // the song's signature: a sung synth-voice hook (formant chops, no real voices) over a quiet pan
      { bar: 6, inst: ["voice", "pan"], alt: [["voice", "pan"], ["voice", "flute"], ["voice", "pan"], ["voice", "lead"]],
        notes: [[0, 16, 2, "oh"], [2, 14, 2, "ee"], [4, 16, 2, "oh"], [6, 19, 4, "ah"], [10, 16, 2, "oh"], [12, 14, 2, "ee"], [14, 11, 2, "ah"],
        [16, 12, 2, "oh"], [18, 14, 2, "ee"], [20, 16, 2, "oh"], [22, 19, 3, "ah"], [25, 17, 3, "oo"], [28, 19, 2, "ee"], [30, 21, 2, "ah"]] },
      { bar: 8, inst: "flute", notes: [[0, 9, 6], [6, 7, 2], [8, 4, 8], [16, 5, 4], [20, 7, 2], [22, 9, 2], [24, 12, 8],
        [32, 12, 4], [36, 14, 2], [38, 16, 2], [40, 19, 8], [48, 19, 4], [52, 21, 2], [54, 23, 10]] },
      { bar: 14, inst: ["harp", "bell", "voice"], oct: 0, notes: [[0, 21, 2], [2, 19, 2], [4, 17, 2], [6, 14, 2], [8, 12, 2], [10, 14, 2], [12, 17, 4],
        [16, 16, 2], [18, 14, 2], [20, 11, 4], [24, 9, 2], [26, 11, 2], [28, 7, 4]] },
    ],
    breaks: ["k..ks.gk.ks..s.g", "k.gks..sk..ks.ss"],
    hook: Array(32).fill(-1), // the theme and the written lines are the melody
    // root, fifth and octave only, so it sits in key under every chord
    bass: [0, null, 0, 12, null, 0, 7, null, 0, null, 12, null, 7, null, 12, 7,
           0, null, 0, null, 12, null, 7, 0, null, 0, 12, null, 7, 12, null, 7],
    mix: { kick: 1, snare: 1.25, hats: 0.85, bass: 0.6, chords: 0.9, lead: 1.15, vocals: 1, fx: 0.9 },
  },
  {
    // Act I's sing-off, in two parts (36 bars, about a minute; twice through in the game).
    // A bouncy, punchy rhythm-battle track where the Muse and Mongo trade sung phrases (synth
    // formant chops only, no real voices). One steady 150 bpm, all in A major.
    // PART ONE (bars 1-16, F#m D A E): a sung "three, two, one, go!" (later passes get a fill),
    // the band hits and square-lead arrows climb into the riff (bars 3-4). Two rounds: the Muse
    // sings high and needling ("ee") over off-beat stabs, Mongo answers lower and rounder ("oh")
    // ending on a "hey!" break; in round two the Muse runs in 16ths and Mongo climbs past it.
    // Bars 13-14: half time, and Mongo's last word is the main leitmotif on brass. Bars 15-16:
    // the riff returns on lead and bell.
    // PART TWO, "the rematch" (bars 17-36, new harmony: D E C#m F#m), a new groove every 4 bars,
    // each starting with a record scratch: a breakdown (music box, pan arpeggio, choir, the Muse
    // humming); breakcore drums and a new brass riff that climbs chord by chord; a trap-style
    // bounce (triplet hats, sliding 808, kalimba) for two-bar trades on flute and organ; four on
    // the floor (organ stabs, music box) for one-bar then half-bar trades on bell and brass; then
    // the two sing together in harmony over a full-time anthem (supersaws, choir, bells). The first
    // riff comes back for the finale and rolls into the top. Drums and bass are re-cut every bar,
    // and in the game each pass hands the parts to new voices.
    name: "Root Note Showdown", bpm: 150, vocals: false, bars: 36,
    roots: [54, 50, 45, 52], // F#m D A E (part two follows prog)
    shapes: [[0, 3, 7, 10], [0, 4, 7, 11], [0, 4, 7, 14], [0, 4, 7, 10]],
    prog: [
      ...Array.from({ length: 16 }, (_, k) => [[54, [0, 3, 7, 10]], [50, [0, 4, 7, 11]], [45, [0, 4, 7, 14]], [52, [0, 4, 7, 10]]][k % 4]),
      ...Array.from({ length: 16 }, (_, k) => [[50, [0, 4, 7, 11]], [52, [0, 4, 7, 10]], [49, [0, 3, 7, 10]], [54, [0, 3, 7, 10]]][k % 4]),
      [50, [0, 4, 7, 11]], [52, [0, 4, 7, 10]], [45, [0, 4, 7, 14]], [52, [0, 4, 7, 10]],
    ],
    sections: Array(9).fill("battle"),
    // what the band does under each bar (see "battle" in audio.js)
    battle: ["count", "intro", "riff", "riff", "muse", "muse", "mongo", "hey", "muse", "muse", "mongo", "mongo", "duet", "duet", "final", "final",
      "rematch", "rematch", "rematch", "rematch", "rush", "rush", "rush", "rush", "bounce", "bounce", "bounce", "bounce", "stomp", "stomp", "stomp", "stomp",
      "anthem", "anthem", "final", "final"],
    motif: [{ id: "mongo-vs-muse", bar: 12, inst: "brass", key: 45, minor: false, alt: ["brass", "lead"] }],
    lines: [
      // ---- part one ----
      // the riff, bars 3-4, and again (doubled on bell) in bars 15-16 and for the finale
      { bar: 2, key: 45, inst: "lead", alt: ["lead", "pan"], notes: RIFF },
      { bar: 14, key: 45, inst: ["lead", "bell"], alt: [["lead", "bell"], ["brass", "bell"]], notes: RIFF },
      // round one: the Muse (high, "ee") then Mongo (an octave lower, "oh")
      { bar: 4, key: 45, inst: ["voice", "lead"], alt: [["voice", "lead"], ["voice", "bell"]],
        notes: [[0, 21, 1, "ee"], [1, 21, 1, "ee"], [2, 24, 2, "ah"], [4, 21, 2, "ee"], [6, 16, 2, "oh"], [8, 19, 1, "ee"], [9, 21, 1, "ee"], [10, 24, 3, "ah"], [13, 23, 1, "ee"], [14, 21, 2, "ah"],
          [16, 17, 2, "ee"], [18, 21, 2, "ah"], [20, 24, 1, "ee"], [21, 24, 1, "ee"], [22, 26, 2, "ah"], [24, 24, 2, "oh"], [26, 21, 2, "ee"], [28, 17, 4, "ah"]] },
      { bar: 6, key: 45, oct: 0, inst: ["voice", "pan"], alt: [["voice", "pan"], ["voice", "brass"]],
        notes: [[0, 12, 2, "oh"], [2, 16, 2, "oh"], [4, 19, 2, "ah"], [6, 16, 1, "oh"], [7, 19, 1, "oh"], [8, 21, 2, "ah"], [10, 19, 2, "oh"], [12, 16, 2, "oo"], [14, 14, 2, "oh"],
          [16, 11, 2, "oh"], [18, 14, 2, "ah"], [20, 19, 3, "oh"], [23, 16, 1, "oo"], [24, 14, 2, "oh"], [26, 16, 2, "ah"]] },
      // round two, faster: the Muse runs in 16ths, Mongo matches it and climbs past it
      { bar: 8, key: 45, inst: ["voice", "lead"], alt: [["voice", "lead"], ["voice", "flute"]],
        notes: [[0, 24, 1, "ee"], [1, 23, 1, "ee"], [2, 21, 1, "ee"], [3, 19, 1, "ee"], [4, 21, 2, "ah"], [6, 16, 2, "ee"], [8, 21, 1, "ee"], [9, 24, 1, "ee"], [10, 28, 2, "ah"], [12, 26, 1, "ee"], [13, 24, 1, "ee"], [14, 21, 2, "ah"],
          [16, 21, 1, "ee"], [17, 24, 1, "ee"], [18, 26, 2, "ah"], [20, 24, 1, "ee"], [21, 21, 1, "ee"], [22, 17, 2, "oh"], [24, 21, 1, "ee"], [25, 24, 1, "ee"], [26, 29, 3, "ah"], [29, 26, 1, "ee"], [30, 24, 2, "ah"]] },
      { bar: 10, key: 45, oct: 0, inst: ["voice", "pan"], alt: [["voice", "pan"], ["voice", "organ"]],
        notes: [[0, 12, 1, "oh"], [1, 16, 1, "oh"], [2, 19, 1, "oh"], [3, 24, 1, "ah"], [4, 19, 2, "oh"], [6, 16, 2, "oh"], [8, 19, 1, "oh"], [9, 21, 1, "oh"], [10, 24, 2, "ah"], [12, 28, 2, "oh"], [14, 24, 2, "ah"],
          [16, 23, 2, "oh"], [18, 19, 1, "oh"], [19, 23, 1, "oh"], [20, 26, 3, "ah"], [23, 23, 1, "oh"], [24, 19, 2, "oh"], [26, 23, 2, "ah"], [28, 26, 4, "ah"]] },
      // ---- part two: the rematch ----
      // a music box opens the rematch, then the Muse hums over the breakdown
      { bar: 16, key: 45, oct: 0, inst: "musicbox", notes: [[0, 29, 2], [2, 24, 2], [4, 21, 2], [6, 24, 2], [8, 29, 4], [12, 28, 4],
        [16, 31, 2], [18, 26, 2], [20, 23, 2], [22, 26, 2], [24, 31, 4], [28, 29, 4]] },
      { bar: 18, key: 45, inst: "voice", notes: [[0, 16, 7, "oo"], [8, 19, 7, "oo"], [16, 21, 7, "oo"], [24, 24, 6, "ah"], [30, 28, 2, "ee"]] },
      // a new brass riff that climbs chord by chord, square lead on top
      { bar: 20, key: 45, inst: ["brass", "lead"], alt: [["brass", "lead"], ["brass", "bell"]],
        notes: [[0, 17, 1], [2, 21, 1], [3, 24, 2], [6, 21, 1], [7, 24, 1], [8, 29, 2], [10, 28, 2], [12, 24, 2], [14, 21, 2],
          [16, 19, 1], [18, 23, 1], [19, 26, 2], [22, 23, 1], [23, 26, 1], [24, 31, 2], [26, 29, 2], [28, 26, 2], [30, 23, 2],
          [32, 16, 1], [34, 19, 1], [35, 23, 2], [38, 19, 1], [39, 23, 1], [40, 28, 2], [42, 26, 1], [43, 23, 1], [44, 19, 4],
          [48, 21, 1], [50, 24, 1], [51, 28, 2], [54, 24, 1], [55, 28, 1], [56, 33, 3], [59, 31, 1], [60, 28, 4]] },
      // round three, over the bounce: two bars each
      { bar: 24, key: 45, inst: ["voice", "flute"], alt: [["voice", "flute"], ["voice", "musicbox"]],
        notes: [[0, 24, 1, "ee"], [1, 24, 1, "ee"], [2, 28, 2, "ah"], [4, 29, 2, "ee"], [6, 28, 1, "ee"], [7, 24, 1, "ee"], [8, 21, 2, "ah"], [10, 24, 2, "ee"], [12, 17, 2, "oh"], [14, 21, 2, "ee"],
          [16, 23, 1, "ee"], [17, 23, 1, "ee"], [18, 26, 2, "ah"], [20, 31, 2, "ee"], [22, 29, 2, "ah"], [24, 26, 1, "ee"], [25, 23, 1, "ee"], [26, 19, 2, "oh"], [28, 26, 4, "ah"]] },
      { bar: 26, key: 45, oct: 0, inst: ["voice", "organ"], alt: [["voice", "organ"], ["voice", "harp"]],
        notes: [[0, 16, 2, "oh"], [2, 19, 1, "oh"], [3, 23, 2, "ah"], [6, 19, 2, "oh"], [8, 16, 1, "oh"], [9, 19, 1, "oh"], [10, 23, 2, "ah"], [12, 28, 2, "oh"], [14, 26, 2, "oo"],
          [16, 24, 2, "oh"], [18, 21, 2, "ah"], [20, 24, 1, "oh"], [21, 28, 1, "oh"], [22, 33, 3, "ah"], [25, 28, 1, "oh"], [26, 24, 2, "oh"], [28, 21, 4, "ah"]] },
      // over the stomp: one bar each, then half a bar each
      { bar: 28, key: 45, inst: ["voice", "bell"], alt: [["voice", "bell"], ["voice", "lead"]],
        notes: [[0, 29, 1, "ee"], [1, 28, 1, "ee"], [2, 24, 2, "ah"], [4, 21, 1, "ee"], [5, 24, 1, "ee"], [6, 29, 2, "ah"], [8, 28, 1, "ee"], [9, 24, 1, "ee"], [10, 21, 2, "ee"], [12, 17, 4, "ah"],
          [32, 28, 1, "ee"], [33, 28, 1, "ee"], [34, 31, 2, "ah"], [36, 28, 2, "ee"], [38, 23, 2, "ah"],
          [48, 28, 1, "ee"], [49, 28, 1, "ee"], [50, 33, 2, "ah"], [52, 31, 2, "ee"], [54, 28, 2, "ah"]] },
      { bar: 29, key: 45, oct: 0, inst: ["voice", "brass"], alt: [["voice", "brass"], ["voice", "pan"]],
        notes: [[0, 19, 1, "oh"], [1, 23, 1, "oh"], [2, 26, 2, "ah"], [4, 23, 1, "oh"], [5, 26, 1, "oh"], [6, 31, 2, "ah"], [8, 29, 1, "oh"], [9, 26, 1, "oh"], [10, 23, 2, "oh"], [12, 26, 4, "ah"],
          [24, 16, 1, "oh"], [25, 19, 1, "oh"], [26, 23, 2, "ah"], [28, 28, 2, "oh"], [30, 23, 2, "ah"],
          [40, 21, 1, "oh"], [41, 24, 1, "oh"], [42, 28, 2, "ah"], [44, 33, 4, "ah"]] },
      // together at last: the Muse on top, Mongo a third below
      { bar: 32, key: 45, inst: ["voice", "lead"], alt: [["voice", "lead"], ["voice", "bell"]],
        notes: [[0, 24, 3, "ah"], [3, 28, 3, "ah"], [6, 29, 2, "ee"], [8, 28, 4, "ah"], [12, 24, 2, "oh"], [14, 21, 2, "ah"],
          [16, 23, 3, "ah"], [19, 26, 3, "ah"], [22, 28, 2, "ee"], [24, 31, 6, "ah"], [30, 29, 2, "ee"]] },
      { bar: 32, key: 45, inst: ["voice", "pan"], alt: [["voice", "pan"], ["voice", "brass"]],
        notes: [[0, 21, 3, "oh"], [3, 24, 3, "oh"], [6, 26, 2, "oh"], [8, 24, 4, "oh"], [12, 21, 2, "oh"], [14, 17, 2, "oh"],
          [16, 19, 3, "oh"], [19, 23, 3, "oh"], [22, 23, 2, "oh"], [24, 26, 6, "oh"], [30, 26, 2, "oh"]] },
      // the finale: the first riff again, bigger
      { bar: 34, key: 45, inst: ["lead", "brass", "bell"], alt: [["lead", "brass", "bell"], ["lead", "pan", "bell"]], notes: RIFF },
    ],
    breaks: ["k.....k...k.....", "k.....k.k......."], // the band picks its own kicks per bar (see "battle" in audio.js)
    hook: Array(32).fill(-1), // the riffs and the sung lines are the melody
    mix: { kick: 1, snare: 1.2, hats: 1.1, bass: 0.5, chords: 1, lead: 1.35, vocals: 1.4, fx: 0.9 },
  },
  // ---- Act II: bleak steampunk, for the smog levels ----
  {
    name: "Ashen Gears", bpm: 84, vocals: false, act2: true,
    // Act II's Foundry theme only (no main leitmotif): low organ in bars 5-6, music box in bars 13-14
    motif: [{ id: "foundry", bar: 4, inst: "organ", minor: true, oct: 0 }, { id: "foundry", bar: 12, inst: "musicbox", minor: true }],
    roots: [50, 46, 43, 45], // Dm Bb Gm A: slow and mournful
    shapes: [[0, 3, 7, 12], [0, 4, 7, 11], [0, 3, 7, 10], [0, 4, 7, 10]],
    sections: ["break", "drop", "break", "chop"],
    breaks: ["k.......s.......", "k......kk...s..g"],
    hook: [2, -1, -1, -1, 1, -1, -1, 0, -1, -1, -1, -1, 1, -1, 2, -1,
           3, -1, -1, 2, -1, -1, 1, -1, 0, -1, -1, -1, -1, -1, -1, -1],
    bass: [0, null, null, null, null, null, null, null, -5, null, null, null, -2, null, null, null,
           0, null, null, null, null, null, 3, null, -5, null, null, null, -7, null, null, null],
    steam: { static: [1, 2], clank: "....o.......o...", hiss: true, organ: true, whistle: true, crackle: true, drone: true, bellows: true, anvil: "................", chime: "c.......c......." },
    mix: { kick: 0.9, snare: 0.7, hats: 0.5, bass: 0.4, chords: 1.3, lead: 0.8, vocals: 0, fx: 1 },
  },
  {
    name: "Piston March", bpm: 104, vocals: false, act2: true,
    // Act II's Foundry theme (not the main leitmotif) in bars 9-10, on brass over Cm-Ab;
    // in the game each pass swaps it between brass and the square lead.
    motif: [{ id: "foundry", bar: 8, inst: "brass", minor: true, alt: ["brass", "lead", "brass", "lead"] }],
    roots: [48, 44, 41, 43], // Cm Ab Fm G: mechanical, marching
    shapes: [[0, 3, 7, 12], [0, 4, 7, 12], [0, 3, 7, 12], [0, 4, 7, 10]],
    sections: ["drop", "drop", "chop", "break"],
    breaks: ["k...s.k.k...s...", "k...s.k.k.k.s.ss"],
    hook: [0, -1, 0, -1, 2, -1, -1, -1, 1, -1, 1, -1, 3, -1, -1, -1,
           0, -1, 0, -1, 2, -1, 1, -1, 0, -1, -1, -1, -1, -1, -1, -1],
    bass: [0, null, 0, null, 7, null, 0, null, 0, null, 0, null, 7, null, 5, null,
           0, null, 0, null, 7, null, 0, null, 3, null, 2, null, 0, null, -5, null],
    steam: { static: [9], clank: "x.x.x.x.x.x.x.x.", hiss: true, anvil: "a.......a.......", whistle: true, bellows: true, chime: "....c.......c..." },
    mix: { kick: 1.1, snare: 0.9, hats: 0.6, bass: 0.65, chords: 0.9, lead: 0.9, vocals: 0, fx: 0.9 },
  },
  {
    name: "Soot Lullaby", bpm: 96, vocals: false, act2: true,
    // Act II's Foundry theme only (no main leitmotif). It opens hushed: the theme alone on a
    // music box over the half-time breakdown, like a wind-up toy in a soot-dark nursery. It
    // comes back on the calliope over the full band in bars 9-10 (the hook rests under it),
    // and the music box answers it an octave up in the last bars.
    motif: [
      { id: "foundry", bar: 0, inst: "musicbox", minor: true },
      { id: "foundry", bar: 8, inst: "calliope", minor: true, solo: true },
      { id: "foundry", bar: 12, inst: "musicbox", minor: true, oct: 2 },
    ],
    roots: [52, 48, 45, 47], // Em C Am B: tense and smoky
    shapes: [[0, 3, 7, 12], [0, 4, 7, 11], [0, 3, 7, 10], [0, 4, 7, 10]],
    sections: ["break", "chop", "drop", "break"],
    breaks: ["k.....g.s.....g.", "k..k..g.s...k.g."],
    hook: [3, -1, 2, -1, 1, -1, 2, -1, 0, -1, -1, -1, 1, -1, -1, -1,
           3, -1, 2, -1, 1, -1, 0, -1, 1, -1, 2, -1, 1, -1, -1, -1],
    bass: [0, 0, null, 0, null, 1, 0, null, 0, 0, null, 3, null, 1, 0, null,
           0, 0, null, 0, null, 1, 0, null, -1, -1, null, -1, -2, null, -1, null],
    steam: { static: [13], clank: "..x...x...x..x..", calliope: true, crackle: true, drone: true, anvil: "............a...", chime: "c...c...c...c..." },
    mix: { kick: 0.9, snare: 0.8, hats: 0.5, bass: 0.9, chords: 0.7, lead: 1.1, vocals: 0, fx: 0.8 },
  },
  {
    // Act II's sad one: no machines at first. The sunny Grove of Act I, slowly filling with soot.
    // It starts warm and major with birdsong and the leitmotif on a music box, then (decay: true)
    // the filter closes, notes detune and fall away, the chords turn minor and a cold tick creeps in.
    name: "Last Light Over the Grove", bpm: 80, vocals: false, act2: true, decay: true,
    aliases: ["lastlightongrove"], // extra link names for ?editor/<name>
    next: "Iron Bloom (Last Light, Part II)", // part one of two: part two always follows it
    motif: [{ id: "mongo-vs-muse", bar: 0, inst: "musicbox" }, { id: "mongo-vs-muse", bar: 8, inst: "lead" }],
    roots: [48, 43, 45, 41], // C G Am F: the sunny Grove
    shapes: [[0, 4, 7, 12], [0, 4, 7, 11], [0, 3, 7, 10], [0, 4, 7, 9]],
    decayShapes: [[0, 3, 7, 10], [0, 3, 7, 10], [0, 3, 6, 10], [0, 3, 7, 10]], // the same roots, gone minor
    sections: ["meadow", "meadow", "meadow", "meadow"],
    breaks: ["................", "................"],
    hook: Array(32).fill(-1),
    mix: { kick: 0.8, snare: 0, hats: 0.6, bass: 0.8, chords: 1.2, lead: 1, vocals: 0, fx: 1 },
  },
  {
    // Part two of "Last Light Over the Grove". One steady 80 bpm all the way through: it opens
    // where part one ends (the cold tick, the heartbeat, a low minor pad), then about 12 seconds
    // in a factory whistle breaks it into foundry breakcore ("smog" sections, cut up fresh every
    // bar) that gets grittier as the smog spreads. No "Mongo vs Muse" leitmotif: it carries
    // Act II's own "Foundry" theme on gear bells, calliope and organ.
    name: "Iron Bloom (Last Light, Part II)", bpm: 80, vocals: false, act2: true, partTwo: true,
    roots: [48, 44, 39, 43], // Cm Ab Eb G: out of part one's C minor, pulling somewhere new
    shapes: [[0, 3, 7, 10], [0, 4, 7, 11], [0, 4, 7, 9], [0, 4, 7, 10]],
    sections: ["foundry", "smog", "smog", "smog"],
    smogcore: { from: 4, sections: ["smog"] }, // no bpm: the tempo never changes
    // in the game, each pass through the song moves the theme to a different voice (alt)
    motif: [
      { id: "foundry", bar: 4, inst: "gearbell", minor: true, alt: ["gearbell", "organ", "calliope", "gearbell"] },
      { id: "foundry", bar: 8, inst: "calliope", minor: true, alt: ["calliope", "gearbell", "organ", "brass"] },
      { id: "foundry", bar: 12, inst: "gearbell", minor: true, oct: 2, alt: ["gearbell", "calliope", "gearbell", "organ"] },
    ],
    breaks: ["k.....k.s.......", "k.k...k.s..k.s.g"],
    hook: Array(32).fill(-1),
    steam: { clank: "x...x...x...x.x.", hiss: true, crackle: true, drone: true, bellows: true, anvil: "a.......a...a...", chime: "c.......c......." },
    mix: { kick: 1, snare: 0.9, hats: 0.6, bass: 0.65, chords: 1, lead: 1, vocals: 0, fx: 0.9 },
  },
  {
    // The theme on its own: the "Mongo vs Muse" leitmotif, arranged as a full piece.
    // Every 2 bars a different voice takes it: music box, lead, brass, organ, FM bells.
    // Then a bridge with no theme: a climbing harp counter-line and rising bell arpeggios,
    // and brass and bells together, an octave up, to finish.
    name: "Mongo vs Muse (Main Theme)", bpm: 140, vocals: false,
    editorOnly: true, // Song Studio only, not in the game's playlist
    motif: [
      { id: "mongo-vs-muse", bar: 0, inst: "musicbox" }, { id: "mongo-vs-muse", bar: 2, inst: "lead" },
      { id: "mongo-vs-muse", bar: 4, inst: "brass" }, { id: "mongo-vs-muse", bar: 6, inst: "organ" },
      { id: "mongo-vs-muse", bar: 8, inst: "bell" },
      // bridge (bars 11-14 on screen): no theme, new material that only climbs
      { id: "grove-rise", bar: 10, inst: "harp" },
      { id: "mongo-vs-muse", bar: 14, inst: "brass", oct: 2 }, { id: "mongo-vs-muse", bar: 14, inst: "bell", oct: 2 },
    ],
    arps: [{ from: 12, to: 13, inst: "bell", oct: 1 }], // rising bell arpeggios over A and E into the finale
    roots: [45, 52, 54, 50], // A E F#m D: bright and heroic
    shapes: [[0, 4, 7, 12], [0, 4, 7, 11], [0, 3, 7, 10], [0, 4, 7, 9]],
    sections: ["break", "drop", "chop", "drop"],
    breaks: ["k.....s...k.s...", "k.....s.k.k.s..g"],
    hook: Array(32).fill(-1), // the theme is the melody
    bass: [0, null, null, 0, null, null, 7, null, 0, null, null, 0, null, 5, 7, null,
           0, null, null, 0, null, null, 7, null, 12, null, 10, null, 7, null, 5, null],
    mix: { kick: 0.9, snare: 0.8, hats: 0.6, bass: 0.6, chords: 0.7, lead: 1.4, vocals: 0, fx: 0.7 },
  },
  {
    // The main theme reworked for the home screen: no bassline, gentler beat.
    name: "Mongo vs Muse (Home Screen)", bpm: 116, vocals: false,
    editorOnly: true, home: true, // plays on the home screen, not in battles
    motif: [
      { id: "mongo-vs-muse", bar: 0, inst: "musicbox" }, { id: "mongo-vs-muse", bar: 4, inst: "lead" },
      { id: "mongo-vs-muse", bar: 8, inst: "brass" }, { id: "grove-rise", bar: 10, inst: "harp" },
      { id: "mongo-vs-muse", bar: 14, inst: "brass", oct: 2 },
    ],
    arps: [{ from: 12, to: 13, inst: "harp", oct: 1 }],
    roots: [45, 52, 54, 50],
    shapes: [[0, 4, 7, 12], [0, 4, 7, 11], [0, 3, 7, 10], [0, 4, 7, 9]],
    sections: ["title", "title", "anthem", "anthem"],
    breaks: ["k.......k.......", "k.......k......."],
    hook: Array(32).fill(-1),
    mix: { kick: 0.8, snare: 0.8, hats: 0.7, bass: 0, chords: 0.9, lead: 1.3, vocals: 0, fx: 0.7 },
  },
  {
    // The Grove's shop song: Kero's Lily Pad Noodle Bar. An upbeat, laid-back shop tune in the
    // spirit of video game shop music (style cues only, all original): one steady 116 bpm with a
    // swing, F major with jazzy sevenths, a soft walking bass, rim clicks and brushes, offbeat
    // marimba comping, a shop doorbell on the way in, and Kero croaking "ribbit" (synthesized)
    // at the end of phrases. 24 bars, about 50 seconds, then it loops.
    // Bars 1-4: the theme on kalimba. 5-8: the answer on steel pan. 9-12: a flute bridge over
    // Bb C Am Dm, brushes only, and two frogs croaking back and forth. 13-16: the sung hook
    // (formant chops) with Kero answering. 17-20: the theme again on music box (other voices on
    // later passes). 21-24: the closing line and a kalimba pickup that rolls back into bar 1.
    name: "Lily Pad Noodle Bar (Grove Shop)", bpm: 116, vocals: false, bars: 24, grove: true, swing: 0.3,
    aliases: ["grove", "groveshop", "lilypad"],
    roots: [53, 50, 55, 48], // Fmaj7 Dm7 Gm7 C7 (see prog)
    shapes: [MAJ7, MIN7, MIN7, DOM7],
    prog: [
      [53, MAJ7], [50, MIN7], [55, MIN7], [48, DOM7], [57, MIN7], [50, MIN7], [55, MIN7], [48, DOM7],
      [46, MAJ7], [48, DOM7], [57, MIN7], [50, MIN7], [55, MIN7], [48, DOM7], [53, [0, 4, 7, 9]], [48, DOM7],
      [53, MAJ7], [50, MIN7], [55, MIN7], [48, DOM7], [46, MAJ7], [48, DOM7], [53, [0, 4, 7, 9]], [48, DOM7],
    ],
    sections: ["shop", "shop", "shop", "shop", "shop", "shop"],
    // melodies in semitones above F (an octave up), all in F major
    lines: [
      { bar: 0, inst: "kalimba", alt: ["kalimba", "marimba", "kalimba"], notes: GROVE_THEME },
      { bar: 4, inst: "pan", alt: ["pan", "flute", "pan"], notes: [[0, 16, 2], [2, 19, 2], [4, 23, 3], [7, 21, 1], [8, 19, 4], [12, 16, 4],
        [16, 21, 2], [18, 12, 2], [20, 16, 2], [22, 9, 2], [24, 16, 6], [30, 19, 2],
        [32, 17, 3], [35, 14, 1], [36, 17, 2], [38, 21, 2], [40, 19, 6], [46, 17, 2],
        [48, 16, 2], [50, 14, 2], [52, 11, 2], [54, 7, 2], [56, 9, 2], [58, 11, 2], [60, 14, 4]] },
      { bar: 8, inst: "flute", notes: [[0, 17, 6], [6, 16, 2], [8, 14, 4], [12, 12, 4], [16, 11, 6], [22, 12, 2], [24, 14, 4], [28, 16, 4],
        [32, 19, 8], [40, 16, 4], [44, 14, 4], [48, 12, 4], [52, 9, 4], [56, 12, 4], [60, 14, 4]] },
      { bar: 12, inst: ["voice", "pan"], notes: [[0, 14, 2, "oh"], [2, 17, 2, "ee"], [4, 19, 4, "ah"], [10, 17, 2, "oh"], [12, 14, 4, "ee"],
        [16, 16, 2, "oh"], [18, 19, 2, "ee"], [20, 21, 4, "ah"], [26, 19, 2, "oh"], [28, 16, 4, "ee"],
        [32, 12, 4, "ah"], [36, 16, 2, "oh"], [38, 19, 2, "ee"], [40, 21, 6, "ah"], [56, 16, 2, "oo"], [58, 19, 6, "ah"]] },
      { bar: 16, inst: ["musicbox", "bell"], alt: [["musicbox", "bell"], ["pan", "kalimba"], ["flute", "bell"]], notes: GROVE_THEME },
      { bar: 20, inst: ["kalimba", "bell"], notes: [[0, 21, 2], [2, 17, 2], [4, 14, 2], [6, 17, 2], [8, 21, 4], [12, 19, 4],
        [16, 16, 2], [18, 19, 2], [20, 21, 2], [22, 19, 2], [24, 16, 4], [28, 14, 4],
        [32, 12, 4], [36, 16, 4], [40, 19, 4], [44, 21, 4], [48, 19, 2], [50, 16, 2], [52, 14, 2], [54, 11, 2], [56, 7, 8]] },
    ],
    // Kero's croaks: [bar, step, pitch], placed at the ends of phrases
    ribbits: [[3, 12, 1], [7, 12, 1.06], [10, 8, 0.85], [10, 12, 1.15], [11, 8, 0.85], [11, 12, 1.15], [14, 12, 1], [15, 0, 1.08], [15, 6, 0.94],
      [19, 12, 1], [23, 2, 1.05], [23, 6, 0.9]],
    breaks: ["k.......k.......", "k.......k.....k."],
    hook: Array(32).fill(-1),
    mix: { kick: 0.6, snare: 0.8, hats: 0.8, bass: 0.45, chords: 0.9, lead: 1.15, vocals: 1, fx: 1 },
  },
  // ---- Act III: cyberpunk (neon, rain and the network), one song per level ----
  {
    // Level 11, Smart Garden (Act III, 104 bpm, E minor, 32 bars). The Coalition's gift arrives:
    // wonder with a cold edge. Its own theme, no main leitmotif. Bars 1-4: rain on glass, a
    // flickering sign and a glass-bell melody. Bars 5-8: Magenta boots up (a start-up chime, an
    // arpeggio whose filter opens, a robot voice saying "hel-lo"), then a soft kick. Bars 9-12: the
    // synthwave pulse and the gardener's theme on a synth lead. Bars 13-16: claps, a gated pad and the
    // sung hook (synth formant chops). Bars 17-20: four on the floor and a gated snare, the theme on
    // synth and bell. Bars 21-24: a half-time bridge with new harmony (Am Em C D), an "oo" voice, a
    // harp climbing. Bars 25-28: the hook again, bigger. Bars 29-32: the band powers down to rain, and
    // under it, quietly, the Hive (Act III's own motif) on a bell, the first hint that something is
    // listening. The glass melody and the "hel-lo" bring it back round to the top.
    name: "Hello, Gardener (Smart Garden)", bpm: 104, vocals: false, bars: 32, act3: true, level: "smartgarden",
    aliases: ["smartgarden", "hellogardener"],
    roots: [52, 48, 55, 50], // Em7 Cmaj7 G D (see prog)
    shapes: [MIN7, MAJ7, MAJ8, MAJ8],
    prog: [
      ...Array.from({ length: 12 }, (_, k) => [[52, MIN7], [48, MAJ7], [55, MAJ8], [50, MAJ8]][k % 4]),
      [48, MAJ7], [50, MAJ8], [47, MIN7], [52, MIN7], // 13-16 the hook
      [52, MIN7], [48, MAJ7], [55, MAJ8], [50, MAJ8], // 17-20 drive
      [45, MIN7], [52, MIN7], [48, MAJ7], [50, MAJ8], // 21-24 bridge
      [48, MAJ7], [50, MAJ8], [47, MIN7], [52, MIN7], // 25-28 the hook, bigger
      [52, MIN7], [48, MAJ7], [55, MAJ8], [50, MAJ8], // 29-32 back to the rain
    ],
    sections: Array(8).fill("neon"),
    neon: ["rain", "rain", "rain", "rain", "boot", "boot", "glow", "glow", "pulse", "pulse", "pulse", "pulse", "lift", "lift", "lift", "lift",
      "drive", "drive", "drive", "drive", "half", "half", "half", "half", "drive", "drive", "drive", "drive", "glow", "glow", "rain", "rain"],
    risers: [7, 15, 23],
    downs: [27],
    motif: [{ id: "hive", bar: 28, inst: "bell" }],
    lines: [
      { bar: 0, inst: "bell", oct: 0, notes: GARDEN_GLASS },
      // "hel-lo": the gardener wakes up
      { bar: 5, inst: "robo", notes: [[0, 15, 2, "ee"], [2, 12, 6, "oh"], [32, 17, 2, "ee"], [34, 14, 6, "oh"]] },
      { bar: 8, inst: "synth", alt: ["synth", "bell", "synth"], notes: GARDEN_THEME },
      { bar: 12, inst: ["voice", "bell"], oct: 0, alt: [["voice", "bell"], ["voice", "synth"]], notes: GARDEN_HOOK },
      { bar: 16, inst: ["synth", "bell"], alt: [["synth", "bell"], ["brass", "bell"]], notes: GARDEN_THEME },
      { bar: 20, inst: "voice", oct: 0, notes: [[0, 12, 8, "oo"], [8, 15, 8, "oo"], [16, 15, 8, "oo"], [24, 19, 8, "ah"],
        [32, 19, 8, "oo"], [40, 15, 8, "oo"], [48, 17, 8, "ah"], [56, 14, 8, "ee"]] },
      { bar: 24, inst: ["voice", "synth"], oct: 0, alt: [["voice", "synth"], ["voice", "bell"]], notes: GARDEN_HOOK },
      { bar: 30, inst: "bell", oct: 0, notes: GARDEN_GLASS.filter(([st]) => st >= 32).map(([st, n, len]) => [st - 32, n, len]) },
      { bar: 30, inst: "robo", notes: [[24, 17, 2, "ee"], [26, 14, 6, "oh"]] },
    ],
    arps: [{ from: 20, to: 23, inst: "harp", oct: 1 }],
    breaks: ["k.s..ks.k.s.gks.", "k..k.s.kk..ks.g."],
    hook: Array(32).fill(-1), // the theme, the hook and the written lines are the melody
    mix: { kick: 0.6, snare: 1.15, hats: 1, bass: 0.3, chords: 1.4, lead: 1.25, vocals: 1, fx: 1 },
  },
  {
    // Level 12, Terms of Service (Act III, 112 bpm, B minor, 40 bars). The suggestions get pushier.
    // Its own pushy theme, the Coalition's "suggestion": a note tapped three times, then a nudge.
    // Bars 1-4: the fine print (typing, a ticking clock, notification pings, a low heartbeat).
    // Bars 5-8: the pulse, the suggestion on synth, and a robot voice asking "ac-cept?". Bars 9-12:
    // the full drive, the robot asking again and again. Bars 13-16: the network glitches and the Hive
    // motif comes in clearly on the robot voice. Bars 17-20: the sweet pitch, a half-time bridge in
    // the relative major where a voice sings softly over a choir. Bars 21-28: built up to at last,
    // breakcore: the suggestion on brass, then the sung hook. Bars 29-32: Sync: every part locks to
    // one gated pulse while the Hive plays on robot voice, synth and bell together. Bars 33-36: the
    // drive and the suggestion once more; bars 37-40 power down to the fine print, one last "ac-cept?".
    name: "Fine Print (Terms of Service)", bpm: 112, vocals: false, bars: 40, act3: true, level: "terms",
    aliases: ["terms", "termsofservice", "fineprint"],
    roots: [47, 43, 50, 45], // Bm7 Gmaj7 D A (see prog)
    shapes: [MIN7, MAJ7, MAJ8, MAJ8],
    prog: [
      ...Array.from({ length: 8 }, (_, k) => [[47, MIN7], [43, MAJ7], [50, MAJ8], [45, MAJ8]][k % 4]),
      [47, MIN7], [43, MAJ7], [52, MIN7], [54, DOM7], // 9-12 drive: Bm G Em F#7
      [47, MIN7], [47, MIN7], [43, MAJ7], [54, DOM7], // 13-16 glitch
      [43, MAJ7], [45, MAJ8], [50, MAJ8], [47, MIN7], // 17-20 the sweet pitch: G A D Bm
      [47, MIN7], [43, MAJ7], [50, MAJ8], [45, MAJ8], // 21-24 breakcore
      [47, MIN7], [43, MAJ7], [52, MIN7], [54, DOM7], // 25-28 the hook
      [47, MIN7], [47, MIN7], [43, MAJ7], [54, DOM7], // 29-32 sync
      [47, MIN7], [43, MAJ7], [50, MAJ8], [45, MAJ8], // 33-36 drive
      [47, MIN7], [43, MAJ7], [52, MIN7], [54, DOM7], // 37-40 the fine print, F#7 back round to Bm
    ],
    sections: Array(10).fill("neon"),
    neon: ["type", "type", "type", "type", "pulse", "pulse", "pulse", "pulse", "drive", "drive", "drive", "drive", "glitch", "glitch", "glitch", "glitch",
      "half", "half", "half", "half", "core", "core", "core", "core", "core", "core", "core", "core", "sync", "sync", "sync", "sync",
      "drive", "drive", "drive", "drive", "type", "type", "type", "type"],
    risers: [3, 19, 27, 31],
    downs: [11, 35],
    motif: [
      { id: "hive", bar: 12, inst: "robo" },
      { id: "hive", bar: 28, inst: "robo" }, { id: "hive", bar: 28, inst: "synth" }, { id: "hive", bar: 28, inst: "bell" },
    ],
    lines: [
      { bar: 4, inst: "synth", alt: ["synth", "bell"], notes: PRINT_THEME },
      // "ac-cept?"
      { bar: 4, inst: "robo", oct: 2, notes: [[28, 7, 2, "ah"], [30, 10, 2, "ee"], [60, 14, 2, "ah"], [62, 17, 2, "ee"]] },
      { bar: 8, inst: ["synth", "bell"], notes: PRINT_THEME.filter(([st]) => st < 32) },
      { bar: 10, inst: "robo", oct: 2, notes: [[0, 5, 2, "ah"], [2, 8, 4, "ee"], [8, 12, 2, "ah"], [10, 15, 4, "ee"],
        [16, 7, 2, "ah"], [18, 11, 4, "ee"], [24, 14, 2, "ah"], [26, 17, 4, "ee"]] },
      // the sweet pitch
      { bar: 16, inst: "voice", notes: [[0, 19, 4, "oo"], [4, 15, 4, "oo"], [8, 12, 4, "ah"], [12, 15, 4, "oo"],
        [16, 17, 4, "oo"], [20, 14, 4, "oo"], [24, 10, 8, "ah"], [32, 15, 4, "oo"], [36, 19, 4, "oo"], [40, 22, 6, "ah"], [46, 19, 2, "oo"],
        [48, 15, 4, "oo"], [52, 12, 4, "oo"], [56, 10, 8, "ah"]] },
      { bar: 20, inst: "brass", alt: ["brass", "synth"], notes: PRINT_THEME },
      { bar: 24, inst: ["voice", "bell"], oct: 0, alt: [["voice", "bell"], ["voice", "synth"]], notes: PRINT_HOOK },
      // in sync: one climbing line in unison
      { bar: 30, inst: ["robo", "synth"], notes: [[0, 8, 2], [2, 12, 2], [4, 15, 2], [6, 19, 2], [8, 15, 2], [10, 19, 2], [12, 24, 4],
        [16, 7, 2], [18, 11, 2], [20, 14, 2], [22, 17, 2], [24, 14, 2], [26, 17, 2], [28, 19, 4]] },
      { bar: 32, inst: ["bell", "synth"], alt: [["bell", "synth"], ["brass", "bell"]], notes: PRINT_THEME },
      { bar: 39, inst: "robo", oct: 2, notes: [[8, 14, 2, "ah"], [10, 17, 4, "ee"]] },
    ],
    arps: [{ from: 16, to: 19, inst: "harp", oct: 1 }],
    breaks: ["k.s..ks.k.s.gks.", "k..k.s.kk..ks.g."],
    hook: Array(32).fill(-1),
    mix: { kick: 0.6, snare: 1.15, hats: 1, bass: 0.3, chords: 1.4, lead: 1.25, vocals: 1, fx: 1 },
  },
  {
    // Level 13, Hallucination (Act III, 96 bpm, G minor, 48 bars, about 2 minutes). The dream turns,
    // and ends on the twist: everything is always connected. The pad wobbles and phantom bells drift
    // in and out all the way through (track.dream). Bars 1-4: the dream, rain and slow bells. Bars
    // 5-12: the pulse, then the drive, with the song's own falling theme on synth and bell. Bars
    // 13-16: the allies glitch, and the Muse theme stutters out of a robot voice. Bars 17-20: a
    // half-time bridge (Bb F Eb D), a soft "oo" voice and a harp. Bars 21-28: breakcore at last, the
    // theme on brass, then the "al-ways con-nec-ted" chant. Bars 29-32: it breaks up and powers down.
    // Bars 33-36: blackout. Static, a heartbeat, and the Hive alone on a bell: it was there all
    // along. Bars 37-44: the hivemind: every part on one pulse, the Hive on robot voice, synth, brass
    // and bell together, then the chant sung by robot voices in unison over breakcore. Bars 45-48:
    // the dream again, ending on D so it loops back into G minor.
    name: "Always Connected (Hallucination)", bpm: 96, vocals: false, bars: 48, act3: true, level: "hallucination", dream: true,
    aliases: ["hallucination", "alwaysconnected"],
    roots: [43, 51, 48, 50], // Gm7 Ebmaj7 Cm7 D7 (see prog)
    shapes: [MIN7, MAJ7, MIN7, DOM7],
    prog: [
      ...Array.from({ length: 12 }, (_, k) => [[43, MIN7], [51, MAJ7], [48, MIN7], [50, DOM7]][k % 4]),
      [43, MIN7], [43, MIN7], [51, MAJ7], [50, DOM7], // 13-16 glitch
      [46, MAJ7], [53, MAJ8], [51, MAJ7], [50, DOM7], // 17-20 bridge: Bb F Eb D7
      [43, MIN7], [51, MAJ7], [48, MIN7], [50, DOM7], // 21-24 breakcore
      [43, MIN7], [51, MAJ7], [46, MAJ7], [50, DOM7], // 25-28 the chant: Gm Eb Bb D7
      [43, MIN7], [43, MIN7], [48, MIN7], [50, DOM7], // 29-32 breaking up
      [43, MIN7], [43, MIN7], [51, MAJ7], [50, DOM7], // 33-36 blackout
      [43, MIN7], [43, MIN7], [51, MAJ7], [50, DOM7], // 37-40 the hivemind
      [43, MIN7], [51, MAJ7], [46, MAJ7], [50, DOM7], // 41-44 the chant, in unison
      [43, MIN7], [51, MAJ7], [48, MIN7], [50, DOM7], // 45-48 the dream again
    ],
    sections: Array(12).fill("neon"),
    neon: ["rain", "rain", "rain", "rain", "pulse", "pulse", "pulse", "pulse", "drive", "drive", "drive", "drive", "glitch", "glitch", "glitch", "glitch",
      "half", "half", "half", "half", "core", "core", "core", "core", "core", "core", "core", "core", "glitch", "glitch", "glitch", "glitch",
      "static", "static", "static", "static", "sync", "sync", "sync", "sync", "hive", "hive", "hive", "hive", "rain", "rain", "rain", "rain"],
    risers: [7, 19, 35, 39],
    downs: [11, 31, 43],
    motif: [
      { id: "muse", bar: 12, inst: "robo" }, // the allies glitch
      { id: "hive", bar: 32, inst: "bell", solo: true }, // the reveal
      { id: "hive", bar: 36, inst: "robo" }, { id: "hive", bar: 36, inst: "synth" }, { id: "hive", bar: 36, inst: "brass" }, { id: "hive", bar: 36, inst: "bell", oct: 2 },
    ],
    lines: [
      { bar: 0, inst: "bell", oct: 0, notes: DREAM_BELLS },
      { bar: 4, inst: "synth", alt: ["synth", "bell"], notes: DREAM_THEME },
      { bar: 8, inst: ["synth", "bell"], alt: [["synth", "bell"], ["brass", "bell"]], notes: DREAM_THEME },
      { bar: 16, inst: "voice", notes: [[0, 15, 8, "oo"], [8, 19, 8, "oo"], [16, 17, 8, "oo"], [24, 14, 8, "ah"],
        [32, 15, 8, "oo"], [40, 19, 8, "oo"], [48, 19, 8, "ah"], [56, 23, 8, "ee"]] },
      { bar: 20, inst: "brass", alt: ["brass", "synth"], notes: DREAM_THEME },
      { bar: 24, inst: ["voice", "bell"], alt: [["voice", "bell"], ["voice", "synth"]], notes: DREAM_HOOK },
      { bar: 34, inst: "robo", notes: [[0, 15, 8, "oo"], [16, 14, 8, "oo"]] },
      { bar: 38, inst: ["robo", "synth"], notes: [[0, 8, 2], [2, 12, 2], [4, 15, 2], [6, 19, 2], [8, 15, 2], [10, 19, 2], [12, 20, 4],
        [16, 7, 2], [18, 11, 2], [20, 14, 2], [22, 17, 2], [24, 14, 2], [26, 19, 2], [28, 23, 4]] },
      { bar: 40, inst: ["robo", "synth"], notes: DREAM_HOOK },
      { bar: 44, inst: "bell", oct: 0, notes: DREAM_BELLS },
    ],
    arps: [{ from: 16, to: 19, inst: "harp", oct: 1 }],
    breaks: ["k..s..k.k.s..ks.", "k.ks..s.k..k.s.g"],
    hook: Array(32).fill(-1),
    mix: { kick: 0.6, snare: 1.15, hats: 1, bass: 0.3, chords: 1.4, lead: 1.25, vocals: 1, fx: 1 },
  },
  // ---- Boss fights: twice as long (about 2 minutes), a chord in every bar ----
  {
    // The Overseer's battle (Act I boss, level 5). One steady 128 bpm in A minor, 64 bars.
    // Built on the new Muse theme (motifs.js "muse"), which moves through a different voice each
    // time: music box, brass, sung formant chops, low organ, square lead, bells. The breakcore is
    // held back: bars 1-4 are the alarm (siren, ticks, the theme alone on a music box), then bars
    // 5-16 are the Overseer's march, a straight heavy beat that grows block by block (kick and
    // rolling octave bass, then offbeat stabs and the Overseer's riffs, then formant shouts) and
    // winds up into the breakcore. It lands at bar 17 (0:30): the assault, cut up fresh every bar,
    // then a stuck-record glitch. Bars 25-28: the Grove regroups, the Mongo vs Muse leitmotif on a
    // music box and a climbing harp. Bars 29-40: the alarm again (now pounding), then the duel: the
    // leitmotif on brass, answered by the Muse theme. Bars 41-48 trade riffs and chops, bars 49-52
    // drop back to the march under an eerie music-box Muse theme, and the last 12 bars are the duel
    // again, a glitch and a hot finale with the theme on brass and bells an octave up before looping.
    name: "Enterprise Scale (Overseer Battle)", bpm: 128, vocals: true, bars: 64, boss: "overseer",
    roots: [45, 48, 41, 43], // Am C F G
    shapes: [AM, MAJ8, MAJ7, DOM7],
    prog: [
      [45, AM], [48, MAJ8], [41, MAJ7], [40, DOM7], // 1-4 alarm: Am C F E7
      [45, AM], [48, MAJ8], [45, AM], [41, MAJ7], // 5-8 the march
      [50, MIN7], [43, DOM7], [45, AM], [48, MAJ8], // 9-12 the march: Dm G Am C
      [41, MAJ7], [43, DOM7], [52, MIN7], [40, DOM7], // 13-16 the march at full stride: F G Em E7
      [45, AM], [41, MAJ7], [48, MAJ8], [43, DOM7], // 17-20 the breakcore lands: Am F C G
      [45, AM], [41, MAJ7], [50, MIN7], [40, DOM7], // 21-24 glitch
      [45, AM], [48, MAJ8], [41, MAJ7], [43, DOM7], // 25-28 break: the Grove regroups
      [45, AM], [48, MAJ8], [41, MAJ7], [40, DOM7], // 29-32 alarm, pounding now
      [45, AM], [48, MAJ8], [45, AM], [48, MAJ8], // 33-36 assault: the duel
      [50, MIN7], [43, DOM7], [52, MIN7], [40, DOM7], // 37-40 glitch
      [50, MIN7], [43, DOM7], [45, AM], [41, MAJ7], // 41-44 assault
      [45, AM], [41, MAJ7], [50, MIN7], [40, DOM7], // 45-48 chop
      [45, AM], [48, MAJ8], [41, MAJ7], [40, DOM7], // 49-52 the march returns
      [45, AM], [48, MAJ8], [45, AM], [48, MAJ8], // 53-56 assault: the duel again
      [41, MAJ7], [43, DOM7], [52, MIN7], [40, DOM7], // 57-60 glitch
      [45, AM], [48, MAJ8], [41, MAJ7], [40, DOM7], // 61-64 the finale, E7 back round to the alarm
    ],
    sections: ["alarm", "march", "march", "march", "assault", "glitch", "break", "alarm",
      "assault", "glitch", "assault", "chop", "march", "assault", "glitch", "assault"],
    motif: [
      { id: "muse", bar: 0, inst: "musicbox" },
      { id: "muse", bar: 4, inst: "brass" },
      { id: "muse", bar: 10, inst: "voice" }, { id: "muse", bar: 10, inst: "bell", oct: 2 },
      { id: "mongo-vs-muse", bar: 24, inst: "musicbox", minor: true }, // the Grove regroups
      { id: "muse", bar: 28, inst: "organ", oct: 0 },
      { id: "mongo-vs-muse", bar: 32, inst: "brass", minor: true }, { id: "muse", bar: 34, inst: "lead" }, // the duel
      { id: "muse", bar: 48, inst: "musicbox", oct: 2 },
      { id: "mongo-vs-muse", bar: 52, inst: "lead", minor: true, oct: 2 }, { id: "muse", bar: 54, inst: "voice" }, { id: "muse", bar: 54, inst: "brass" },
      { id: "muse", bar: 60, inst: "brass", oct: 2 }, { id: "muse", bar: 60, inst: "bell", oct: 2 },
    ],
    // the Overseer's riffs (semitones above A): one over Am-F, one climbing over Dm-G; and the harp's climb
    lines: [
      { bar: 6, inst: "lead", oct: 2, notes: OVERSEER_RIFF },
      { bar: 8, inst: "lead", oct: 2, notes: OVERSEER_CLIMB },
      { bar: 16, inst: "brass", notes: OVERSEER_RIFF },
      { bar: 26, inst: "harp", notes: [[0, 8, 4], [4, 12, 4], [8, 15, 4], [12, 20, 4], [16, 10, 4], [20, 14, 4], [24, 17, 4], [28, 22, 4]] },
      { bar: 40, inst: "brass", notes: OVERSEER_CLIMB },
      { bar: 42, inst: "lead", oct: 2, notes: OVERSEER_RIFF },
    ],
    arps: [{ from: 18, to: 19, inst: "bell", oct: 1 }, { from: 62, to: 62, inst: "bell", oct: 2 }],
    breaks: ["k..s..ksk.k.s.gs", "k.ks.gs.k..ks.ss"],
    hook: Array(32).fill(-1), // the themes and riffs are the melody
    // sung chops for the "chop" sections (synth formant vowels, no real voices)
    vox: [{ n: 0, v: "ah" }, null, { n: 0, v: "ah" }, null, { n: 2, v: "ee" }, null, null, { n: 1, v: "oh" },
      null, { n: 2, v: "ah" }, null, { n: 3, v: "ee" }, null, null, { n: 2, v: "oh" }, null,
      { n: 1, v: "ah" }, null, { n: 1, v: "ah" }, { n: 2, v: "ee" }, null, { n: 3, v: "oh" }, null, null,
      { n: 2, v: "ah" }, null, { n: 1, v: "ee" }, null, { n: 0, v: "oh" }, null, null, null],
    mix: { kick: 0.55, snare: 1.2, hats: 0.8, bass: 0.2, chords: 0.9, lead: 1.25, vocals: 0.9, fx: 0.9 },
  },
  {
    // The Oracle's battle (Act II finale, level 10). One steady 96 bpm in C minor, 48 bars.
    // Act II's Foundry theme is the Oracle's world; the Muse theme is the Muses coming to help.
    // Gritty throughout the Oracle's parts: tuned steam whistles, a fuzz lead,
    // distorted power-chord chugs, sheet metal, chains and crushed snares (track.grit). The Muses stay clean.
    // Bars 1-8: the Oracle's cathedral (pipe organ, choir, crackle, blown-out timpani): Foundry
    // on a steam whistle over a low clanging gear bell, then she sings her prophecy (synth voice over gear bells) over huge half-time
    // drums and ringing power chords. Bars 9-16: foundry breakcore with chugs, Foundry on fuzz lead,
    // a steam-whistle counter-line. Bars 17-20: the smog chokes it all
    // to a heartbeat, and through radio static the Muse theme comes in on a music box. Bars 21-28:
    // the Muses join: the Act I band breaks through (supersaws, choir, bouncing bass), the Muse theme
    // on brass and voice, then their own climbing melody. Bars 29-48: the Oracle strikes back
    // (Foundry on fuzz, calliope above), the Muse theme an octave up over the cathedral, the two themes trading
    // phrases, a last breakcore assault and the finale. Ends on G so it loops back into C minor.
    name: "Last Prophecy (Oracle Battle)", bpm: 96, vocals: false, bars: 48, boss: "oracle", act2: true,
    roots: [48, 44, 41, 43], // Cm Ab Fm G
    shapes: [MIN8, MAJ7, MIN7, DOM7],
    prog: [
      [48, MIN8], [44, MAJ7], [41, MIN7], [43, DOM7], // 1-4 the cathedral
      [48, MIN8], [44, MAJ7], [41, MIN7], [43, DOM7], // 5-8 the prophecy
      [48, MIN8], [44, MAJ7], [48, MIN8], [43, DOM7], // 9-12 foundry breakcore
      [41, MIN7], [44, MAJ7], [43, DOM7], [43, DOM7], // 13-16
      [48, MIN8], [39, MAJ8], [44, MAJ7], [46, MAJ8], // 17-20 the smog chokes; the Muses' signal: Cm Eb Ab Bb
      [48, MIN8], [39, MAJ8], [44, MAJ7], [46, MAJ8], // 21-24 the Muses join
      [44, MAJ7], [46, MAJ8], [39, MAJ8], [48, MIN8], // 25-28 Ab Bb Eb Cm
      [48, MIN8], [44, MAJ7], [41, MIN7], [43, DOM7], // 29-32 the Oracle strikes back
      [48, MIN8], [44, MAJ7], [39, MAJ8], [46, MAJ8], // 33-36 the cathedral, Muse theme up high
      [48, MIN8], [44, MAJ7], [39, MAJ8], [46, MAJ8], // 37-40 the two themes trade phrases
      [48, MIN8], [44, MAJ7], [41, MIN7], [43, DOM7], // 41-44 the last assault
      [48, MIN8], [39, MAJ8], [44, MAJ7], [43, DOM7], // 45-48 the finale
    ],
    sections: ["oracle", "oracle", "smog", "smog", "foundry", "ascend", "ascend", "smog", "oracle", "ascend", "smog", "oracle"],
    motif: [
      { id: "foundry", bar: 0, inst: "whistle", minor: true }, { id: "foundry", bar: 0, inst: "gearbell", minor: true, oct: 0 },
      { id: "foundry", bar: 8, inst: "fuzz", minor: true }, { id: "foundry", bar: 8, inst: "gearbell", minor: true, oct: 2 },
      { id: "muse", bar: 16, inst: "musicbox" }, // the Muses' signal, through the static
      { id: "muse", bar: 20, inst: "brass" }, { id: "muse", bar: 20, inst: "voice" },
      { id: "foundry", bar: 28, inst: "fuzz", minor: true }, { id: "foundry", bar: 28, inst: "calliope", minor: true, oct: 2 },
      { id: "muse", bar: 32, inst: "brass", oct: 2 },
      { id: "foundry", bar: 36, inst: "calliope", minor: true }, { id: "foundry", bar: 36, inst: "gearbell", minor: true, oct: 2 }, { id: "muse", bar: 38, inst: "lead" },
      { id: "foundry", bar: 40, inst: "fuzz", minor: true }, { id: "foundry", bar: 40, inst: "gearbell", minor: true, oct: 2 },
      { id: "muse", bar: 44, inst: "voice" }, { id: "muse", bar: 44, inst: "brass", oct: 2 },
    ],
    // new in-key melodies, semitones above C
    lines: [
      // the Oracle's prophecy, sung (synth formant voice) over gear bells: Cm Ab Fm G
      { bar: 4, inst: ["voice", "gearbell"], notes: [[0, 7, 6, "oo"], [6, 8, 2, "oh"], [8, 7, 8, "oo"], [16, 12, 6, "ah"], [22, 10, 2, "oh"], [24, 8, 8, "oo"],
        [32, 5, 6, "oh"], [38, 7, 2, "ah"], [40, 8, 8, "oo"], [48, 7, 4, "oh"], [52, 11, 4, "ee"], [56, 14, 8, "ah"]] },
      // a steam-whistle counter-line over Fm Ab G G
      { bar: 12, inst: "whistle", notes: [[0, 5, 2], [2, 8, 2], [4, 12, 4], [8, 8, 2], [10, 12, 2], [12, 15, 4], [16, 15, 2], [18, 12, 2], [20, 8, 4],
        [24, 12, 4], [28, 15, 4], [32, 11, 2], [34, 14, 2], [36, 19, 4], [40, 17, 4], [44, 14, 4], [48, 14, 6], [54, 11, 2], [56, 7, 8]] },
      // the Muses' own climbing melody once they've joined: Ab Bb Eb Cm
      { bar: 24, inst: ["lead", "voice"], notes: [[0, 15, 2, "ah"], [2, 12, 2, "oh"], [4, 8, 4, "ah"], [8, 15, 2, "ee"], [10, 17, 2, "ah"], [12, 20, 4, "oh"],
        [16, 17, 2, "ah"], [18, 14, 2, "oh"], [20, 10, 4, "ah"], [24, 17, 2, "ee"], [26, 19, 2, "ah"], [28, 22, 4, "oh"],
        [32, 19, 4, "ah"], [36, 22, 4, "ee"], [40, 27, 8, "ah"], [48, 24, 6, "oh"], [54, 22, 2, "ah"], [56, 19, 8, "oo"]] },
      // the last words of the prophecy, on steam whistle and gear bell, over Ab and G
      { bar: 46, inst: ["whistle", "gearbell"], notes: [[0, 5, 6], [6, 7, 2], [8, 8, 8], [16, 7, 4], [20, 11, 4], [24, 14, 8]] },
    ],
    arps: [{ from: 18, to: 19, inst: "bell", oct: 1 }, { from: 34, to: 35, inst: "bell", oct: 2 }],
    risers: [19, 27],
    // the grit: distorted power-chord chugs, sheet metal, chains and crushed snares, and factory work. Never on the
    // Muses' bars (17-28), so they cut through clean and bright.
    grit: {
      chug: [
        { from: 4, to: 7, vol: 0.7, r: ["X.......x.x.....", "X.......x.x.x...", "X.......x.x.....", "X...x.x.X..x.x.."] }, // under the prophecy
        { from: 8, to: 15, r: ["x.xx.x.xx.x.x.xx", "X..x.xx.x.xx.x..", "x.xx.x.x..xx.x.x", "X..x.x..X..x.xxx",
          "xx.x.xx.x.x.xx.x", "X..xx.x.x.xx.x..", "x.x.xx.xx.x.x.x.", "X.......x.x.x.x."] }, // foundry breakcore
        { from: 28, to: 31, r: ["X..x.x..X..x.xx.", "x.xx.x.xx.x.x.xx", "X..x.x..X..x.xx.", "X...x.x.xxxxxxxx"] }, // the Oracle strikes back
        { from: 32, to: 35, vol: 0.8, r: ["X.......X.......", "X.......X...x.x.", "X.......X.......", "X...x.x.X.xxxxxx"] }, // the cathedral
        { from: 36, to: 37, r: ["X..x.x..X..x.xx.", "x.xx.x.xx.x.xxxx"] }, // her answer in the trade
        { from: 40, to: 43, r: ["x.xx.x.xx.x.x.xx", "X..x.xx.x.xx.x..", "xx.x.xx.x.x.xx.x", "X..x.x..xxxxxxxx"] }, // the last assault
        { from: 44, to: 46, r: ["X.......X.......", "X.......X.......", "X...X...X..x.x.x"] }, // the finale
      ],
      metal: [[0, 3, 0.5], [8, 15], [28, 31], [32, 35, 0.7], [40, 43]],
      // the factory at work all through the fight: whistles, pistons, ratchets, hammers, steam.
      // Sparse under the prophecy, thinner while the smog chokes and the Muses play, busiest at the end
      factory: [[0, 3, 0.8], [4, 7, 0.6], [8, 15, 1.3], [16, 19, 0.5], [20, 27, 0.6], [28, 46, 1.2]],
    },
    breaks: ["k..k..k.s.....g.", "k.....kks..k.s.."],
    hook: Array(32).fill(-1),
    steam: { static: [16, 17], clank: "x...x...x...x.x.", hiss: true, whistle: true, crackle: true, drone: true, bellows: true, anvil: "................", chime: "c.......c......." },
    mix: { kick: 0.95, snare: 1, hats: 0.65, bass: 0.48, chords: 0.95, lead: 1.2, vocals: 0.95, fx: 0.9 },
  },

];

// Built-in songs that were removed: old saved edits of them are not brought back.
const RETIRED = ["Bass & Breaks"];

// Tracks saved from the editor in this browser override the defaults by name.
// A fingerprint of a built-in song as shipped. A saved edit remembers the fingerprint it was
// made from; when we later update that song, the old edit is "stale" and the new version plays.
function fingerprint(t) {
  const str = JSON.stringify(t);
  let h = 5381;
  for (let i = 0; i < str.length; i++) h = ((h * 33) ^ str.charCodeAt(i)) >>> 0;
  return h.toString(36);
}
const shipped = (name) => DEFAULT_TRACKS.find((d) => d.name === name);
const readSaved = () => { try { return JSON.parse(localStorage.getItem("mvm-tracks") || "{}"); } catch { return {}; } };
const strip = (t) => { const c = { ...t }; delete c._base; return c; };

// Built-in songs whose saved edit is older than the shipped version (name -> the old edit).
export function staleEdits() {
  const saved = readSaved(), out = {};
  for (const [name, t] of Object.entries(saved)) {
    const d = shipped(name);
    if (d && t._base !== fingerprint(d)) out[name] = strip(t);
  }
  return out;
}

export function loadTracks() {
  const saved = readSaved(), stale = staleEdits();
  // an edit made before we updated a song is set aside, so the update is what you hear
  const tracks = DEFAULT_TRACKS.map((t) => (saved[t.name] && !stale[t.name] ? { ...t, ...strip(saved[t.name]) } : structuredClone(t)));
  // brand-new songs made in the editor join the playlist in this browser
  for (const [name, t] of Object.entries(saved)) {
    if (RETIRED.includes(name)) continue;
    if (!shipped(name)) tracks.push({ ...blankTrack(name), ...strip(t) });
  }
  return tracks;
}
export function saveTrack(track) {
  const saved = readSaved();
  const d = shipped(track.name);
  saved[track.name] = d ? { ...strip(track), _base: fingerprint(d) } : strip(track);
  localStorage.setItem("mvm-tracks", JSON.stringify(saved));
}
export const isDefaultTrack = (name) => DEFAULT_TRACKS.some((t) => t.name === name);

// A simple starting point for a new song.
export function blankTrack(name = "New Track") {
  return {
    name, bpm: 170, vocals: false,
    roots: [45, 41, 48, 43], // Am F C G
    shapes: [[0, 3, 7, 12], [0, 4, 7, 12], [0, 4, 7, 12], [0, 4, 7, 12]],
    sections: ["drop", "drop", "drop", "drop"],
    breaks: ["k...s...k...s...", "k...s...k.k.s..."],
    hook: Array(32).fill(-1),
    bass: Array.from({ length: 32 }, (_, i) => (i % 4 === 0 ? 0 : null)),
  };
}

export function resetTrack(name) {
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem("mvm-tracks") || "{}"); } catch { saved = {}; }
  delete saved[name];
  localStorage.setItem("mvm-tracks", JSON.stringify(saved));
}
