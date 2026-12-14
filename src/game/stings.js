// Cutscene stings: a short dramatic sound for the emotion of a cutscene line.
// A beat in cutscenes.js opts in with `sting: "<emotion>"`. Most lines have none on purpose.
// The review page (?stings) can change any line's sting and tune each emotion; those
// changes are saved in this browser and the game uses them too, until reset.
// The sounds themselves are synthesized in audio.js (STING_SOUNDS).

export const EMOTIONS = {
  hopeful:    { label: "Hopeful",    color: "#8be05a", about: "Soft rising major arpeggio. Warm starts, new plants, kind words." },
  triumphant: { label: "Triumphant", color: "#ffd166", about: "Brassy short-short-long chord stabs. Rallying cries and victories." },
  ominous:    { label: "Ominous",    color: "#7b6cff", about: "Low rubbing drone swelling in, distant boom. Threats and dark turns." },
  betrayal:   { label: "Betrayal",   color: "#ff4d6d", about: "A sucking reverse swell into a sour, sagging chord. The turn of the coat." },
  comic:      { label: "Comic",      color: "#5ef2ff", about: "Slide whistle up and down, then a pop. Jokes and silly moments." },
  sad:        { label: "Sad",        color: "#9bb4d6", about: "Two slow falling notes with a wobble over a quiet minor pad." },
  tense:      { label: "Tense",      color: "#ff8a3d", about: "Fast tremolo climbing in pitch over a riser. Something is building." },
  shock:      { label: "Shock",      color: "#ffffff", about: "A hard hit and a shrill ringing cluster. Reveals and surprises." },
};
export const EMOTION_IDS = Object.keys(EMOTIONS);

const KEY = "mvm-stings";
// { lines: { "scene:index": "emotion" | "none" }, tune: { emotion: { vol, pitch } } }
export function loadStingEdits() {
  try {
    const o = JSON.parse(localStorage.getItem(KEY) || "{}");
    return { lines: o.lines || {}, tune: o.tune || {} };
  } catch { return { lines: {}, tune: {} }; }
}
export function saveStingEdits(o) {
  const empty = !Object.keys(o.lines).length && !Object.keys(o.tune).length;
  if (empty) localStorage.removeItem(KEY); else localStorage.setItem(KEY, JSON.stringify(o));
}
export const tuneOf = (edits, emo) => ({ vol: 1, pitch: 0, ...(edits.tune[emo] || {}) });

// The sting for one cutscene line, with any review-page changes applied: { emotion, vol, pitch } or null.
export function stingFor(beat, sceneId, index, edits = loadStingEdits()) {
  const over = edits.lines[`${sceneId}:${index}`];
  const emo = over === undefined ? beat?.sting : over === "none" ? null : over;
  if (!emo || !EMOTIONS[emo]) return null;
  return { emotion: emo, ...tuneOf(edits, emo) };
}

// Which cutscenes belong to which act, in story order, for the review page.
export const STING_SCENES = [
  { act: "Act I", scenes: [["prologue", "Level 1 intro"], ["defection", "After level 1"], ["recruiting", "Level 2"], ["takeover", "Level 3"], ["merger", "Level 4"], ["boss", "Level 5 (boss)"], ["ending", "Ending"]] },
  { act: "Act II", scenes: [["smog", "Level 6"], ["river", "Level 7"]] },
];
