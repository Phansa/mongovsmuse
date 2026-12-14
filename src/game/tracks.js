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
// prog (optional): 16 chords, one per bar, [root, shape], for sections that follow it ("sunrise").
// lines (optional): written melodies, [{ bar, inst (or a list), alt?, oct?, notes: [[step, semitones above the key, length]] }].
// First Light in the Grove's own theme (semitones above D, an octave up), over D then A.
const THEME = [[0, 16, 3], [3, 19, 3], [6, 21, 2], [8, 19, 3], [11, 16, 1], [12, 14, 4],
  [16, 11, 3], [19, 14, 3], [22, 16, 2], [24, 19, 6], [30, 21, 2]];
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
