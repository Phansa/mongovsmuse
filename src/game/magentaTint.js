// When the screen wears Magenta's pink tint: all of Magenta mode, and Act III campaign levels
// (played with the Magenta gardener). In Act III it stays on through the "Start!" splash that
// follows the demos or a restart, so the level never swaps back to green for a moment; it is off
// on the home screen, the level map, cutscenes, the Grove and the finale, which have their own looks.
// Root Access (time stop) drops it while the time-stop effect plays.
export const PLAY_VIEWS = [null, "start"];
export function magentaTintOn({ mode, act3, intro, timeStop }) {
  if (timeStop) return false;
  if (mode === "magenta") return true;
  return mode === "campaign" && !!act3 && PLAY_VIEWS.includes(intro);
}
// The Act III orders panel follows the same rule, so it doesn't blink out during "Start!".
export const act3PanelOn = ({ mode, act3, intro }) => mode === "campaign" && !!act3 && PLAY_VIEWS.includes(intro);
