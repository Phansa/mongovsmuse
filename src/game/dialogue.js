// How cutscene dialogue plays: shared by the cutscene player (components/Cutscene.jsx) and the
// dialogue tests (tests/dialogue.test.mjs), so the tests check the rules the game really uses.

// Which actor on the stage is talking for each speaker ("who" in cutscenes.js). A speaker not
// listed here is an actor of the same name; narrator and voice are offstage.
export const SPEAKER_ACTORS = {
  architect: ["architect"], overseer: ["architect"], scout: ["scout1"], mega: ["mega1"],
  tusker: ["tusker1"], belcher: ["tusker1"], spare: ["tusker1"], drone: ["tusker2"],
  duet: ["duet1"], dots: ["dots1"],
};
// narrator and voice are offstage; so is the Singularity: only a voice. Magenta (the AI gardener)
// is on stage as a floating TV (actor "magenta", form = its mood, see MAGENTA_MOODS in sprites.js).
export const OFFSTAGE = ["narrator", "voice", "singularity"];
export const isTalking = (speaker, actor) => speaker === actor || !!SPEAKER_ACTORS[speaker]?.includes(actor);

export const TYPE_MS = 26; // the typewriter shows one character this often
export const READ_PAUSE_MS = 350; // a finished line ignores presses this long, so a double tap can't skip it

// What a press (tap, Space or Enter) does to the line on screen:
// "finish" shows the rest of a line still typing, "wait" ignores a press that comes too soon after
// the line was whole, "next" moves to the next line, "end" closes the cutscene after its last line.
// shown: characters typed so far; fullAt: when the line became whole (0 = not yet, Infinity = already moving on).
export function pressLine({ text, shown, fullAt, now, last }) {
  if (shown < text.length) return "finish";
  if (now - fullAt < READ_PAUSE_MS) return "wait";
  return last ? "end" : "next";
}
