# Editing the music

All songs are generated live in the browser from plain data in `src/game/tracks.js`. There are no audio files.

## The visual editor

Open **https://phansa.github.io/mongovsmuse/?editor** (or click **🎛 Song editor** under the game).

- **Track picker / ▶ Play:** pick a song and play it on loop. Every edit is heard immediately.
- **Song map:** the 16-bar loop. Each block of 4 bars is one *section* played over the 4-chord progression. The yellow outline is where the playhead is.
  - `drop`: full band: breakbeat, pumping supersaw chords, the hook melody.
  - `chop`: stuttering chops (synthesized "ah/oh/ee" vocal chops when *Vocal chops* is on).
  - `break`: half-time breakdown with a pad, plus a riser on its last bar.
- **Sections / Chords:** change what each 4-bar block does, and each chord's root note and type.
- **Drums:** two one-bar patterns that alternate (A on odd bars, B on even bars). Orange = kick, cyan = snare, faint cyan = ghost snare. One hit per step.
- **Hook:** two bars of 16th notes. Rows are the notes of whatever chord is playing (Note 1 = root, Note 4 = highest), so the melody follows the chords automatically.
- **BPM / Vocal chops:** tempo and whether the chop sections use vocal-like synth chops.

## Keeping your changes

- **💾 Use in my game:** saves the song in this browser only. The game uses your version right away. **↺ Reset** goes back to the original.
- **📋 Copy JSON:** copies the song as JSON. To make it permanent for everyone, paste it over that song's entry in `DEFAULT_TRACKS` in `src/game/tracks.js` and push to `main`. The site redeploys in about a minute.

## Track format

```js
{
  name: "Web Scale",        // must be unique
  bpm: 176,
  vocals: true,             // formant "ah/oh" chops in chop sections
  roots: [44, 49, 46, 51],  // 4 chord roots as MIDI note numbers (60 = middle C)
  shapes: [[0,3,7,12], ...],// 4 chords as semitone intervals above the root (4 notes each)
  sections: ["chop", "drop", "drop", "break"], // one per 4-bar block
  breaks: ["k.s..ks.k.s.gks.", "k..k.s.kk..ks.g."], // 16 steps: k kick, s snare, g ghost, . rest
  hook: [0, 1, 2, -1, ...]  // 32 steps: chord-note index 0-3, or -1 for a rest
}
```

To add a new song, add another object to `DEFAULT_TRACKS`. It joins the rotation and the Next/Shuffle buttons automatically.
