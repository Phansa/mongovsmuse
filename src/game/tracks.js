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
export const DEFAULT_TRACKS = [
  {
    name: "Grove Overdrive", bpm: 172, vocals: false,
    roots: [49, 45, 52, 47], // C#m A E B
    shapes: [[0, 3, 7, 10], [0, 4, 7, 11], [0, 4, 7, 9], [0, 4, 7, 14]],
    sections: ["drop", "drop", "chop", "break"],
    breaks: ["k..ks.gk.kk.s.g.", "k.k.s..k..k.s.ss"],
    hook: [3, -1, 2, 3, -1, 1, 2, -1, 0, -1, 1, 2, 3, -1, 3, 2,
           2, -1, 1, 2, -1, 0, 1, -1, 3, 3, -1, 2, 1, -1, 0, -1],
  },
  {
    name: "Web Scale", bpm: 120, vocals: false,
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
    // A stripped-back test track: just the bass line and the breaks.
    name: "Bass & Breaks", bpm: 176, vocals: false,
    editorOnly: true, // lives in the Song Studio only, not the in-game playlist
    roots: [44, 49, 46, 51],
    shapes: [[0, 3, 7, 12], [0, 4, 7, 11], [0, 3, 7, 10], [0, 4, 7, 12]],
    sections: ["breakcore", "drop", "breakcore", "drop"],
    breaks: ["k.sgks.gk.ssgks.", "k.s.gsksk.sgksss"],
    hook: Array(32).fill(-1),
    bass: [0, null, 0, 12, null, 0, 10, null, 7, null, 0, null, 3, 5, 7, null,
           0, 0, null, 12, 10, null, 7, null, 5, null, 3, null, 0, -2, -5, null],
    // Spoken countdown at the end of the first progression, into the drop.
    callouts: [{ bar: 3, step: 4, text: "3" }, { bar: 3, step: 8, text: "2" }, { bar: 3, step: 12, text: "1" }],
    mix: { kick: 1, snare: 1.2, hats: 0.9, bass: 0.7, chords: 0, lead: 0, vocals: 1, fx: 0.4 },
  },
];

// Tracks saved from the editor in this browser override the defaults by name.
export function loadTracks() {
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem("mvm-tracks") || "{}"); } catch { saved = {}; }
  const tracks = DEFAULT_TRACKS.map((t) => (saved[t.name] ? { ...t, ...saved[t.name] } : structuredClone(t)));
  // brand-new songs made in the editor join the playlist in this browser
  for (const [name, t] of Object.entries(saved)) {
    if (!DEFAULT_TRACKS.some((d) => d.name === name)) tracks.push({ ...blankTrack(name), ...t });
  }
  return tracks;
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
export function saveTrack(track) {
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem("mvm-tracks") || "{}"); } catch { saved = {}; }
  saved[track.name] = track;
  localStorage.setItem("mvm-tracks", JSON.stringify(saved));
}
export function resetTrack(name) {
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem("mvm-tracks") || "{}"); } catch { saved = {}; }
  delete saved[name];
  localStorage.setItem("mvm-tracks", JSON.stringify(saved));
}
