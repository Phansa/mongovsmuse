# Editing the music (Song Studio)

All songs are generated live in the browser from plain data in `src/game/tracks.js`. There are no audio files.

Composing a new song or reworking one? Read [the compose-music skill](.claude/skills/compose-music/SKILL.md) first: the style rules, motifs and ship checklist.

## The visual editor

Open **https://phansa.github.io/mongovsmuse/?editor** (or click **🎛 Song editor** under the game). Space bar plays and stops.

- **Track picker / ▶ Play:** pick a song and play it on loop. Every edit is heard immediately.
- **Length:** how many bars the song plays before it loops, any number of 4-bar sections (up to 256). Use − / + or type a number. To add or remove bars in the middle, pick a section in the song map and use **＋ 4 bars after** or **✕ Remove these 4 bars**: everything after moves along with them.
- **Song map:** the whole song (16 bars unless you change the length). Each block of 4 bars is one *section* played over the 4-chord progression. The yellow outline is where the playhead is.
  - `breakcore`: frantic chopped breaks with stutters, pitched snare edits, rolls and dotted stabs.
  - `drop`: full band: breakbeat, pumping supersaw chords, the hook melody.
  - `chop`: stuttering chops (synthesized "ah/oh/ee" vocal chops when *Vocal chops* is on).
  - `break`: half-time breakdown with a pad, plus a riser on its last bar.
- **Play: Whole song / 1–4 / ◀ ▶:** loop just one 4-bar section while you work on it (or click a block in the song map).
- **Click a note to hear it:** drums, bass and hook cells play their sound when you switch them on.
- **＋ New track:** start a song from scratch (marked ✦). Name it, build it, then save, share or export it.
- **Callouts:** spoken words on the beat, using your browser's built-in voice (e.g. the "3, 2, 1" countdown in Bass & Breaks). Pick bar, step and text; **＋ 3-2-1 countdown** drops one at the end of the current section. Voices differ between browsers and devices.
- **Mixer:** a volume slider (and mute) for each part: kick, snare, hi-hats, bass, chords, lead, vocal chops, FX. Saved with the song.
- **Sections / Chords:** change what each 4-bar block does, and each chord's root note and type.
- **Drums:** two one-bar patterns that alternate (A on odd bars, B on even bars). Orange = kick, cyan = snare, faint cyan = ghost snare. One hit per step.
- **Bass line:** two bars that play through every section. Rows are intervals above the current chord's root; each note holds until the next one (up to a beat). Tracks without a bass line get a simple sub bass instead; use **＋ Add a bass line** to give one a line.
- **Vocal chops:** synthesized "ah / oh / ee / oo" chops (no real voices). Pick a vowel (and *octave up* if you like), then click a cell; click again to remove. Rows are notes of the current chord. Songs without a vocal line use automatic chops; **＋ Add a vocal line** gives one an editable line.
- **Hook:** two bars of 16th notes. Rows are the notes of whatever chord is playing (Note 1 = root, Note 4 = highest), so the melody follows the chords automatically.
- **BPM / Vocal chops:** tempo and whether the chop sections use vocal-like synth chops.

## Keeping your changes

- **💾 Use in my game:** saves the song in this browser only. The game uses your version right away, and new tracks join the playlist. **↺ Reset** goes back to the original; **🗑 Delete** removes a new track.
- **🔗 Share link:** copies a link with your whole edited song in it. Anyone who opens it hears your version.
- **📋 Copy JSON:** copies the song as JSON. To make it permanent for everyone, paste it over that song's entry in `DEFAULT_TRACKS` in `src/game/tracks.js` and push to `main`. The site redeploys in about a minute.

## Track format

```js
{
  name: "Web Scale",        // must be unique
  bpm: 176,
  vocals: true,             // formant "ah/oh" chops in chop sections
  roots: [44, 49, 46, 51],  // 4 chord roots as MIDI note numbers (60 = middle C)
  shapes: [[0,3,7,12], ...],// 4 chords as semitone intervals above the root (4 notes each)
  bars: 16,                 // optional: song length, a multiple of 4 (default 16)
  sections: ["breakcore", "drop", "chop", "drop"], // one per 4-bar block (bars / 4 of them)
  breaks: ["k.s..ks.k.s.gks.", "k..k.s.kk..ks.g."], // 16 steps: k kick, s snare, g ghost, . rest
  hook: [0, 1, 2, -1, ...], // 32 steps: chord-note index 0-3, or -1 for a rest
  bass: [0, null, 12, ...],  // optional, 32 steps: semitones above the chord root, null = rest
  callouts: [{ bar: 3, step: 4, text: "3" }], // optional spoken words: bar 0-15, step 0-15
  vox: [{ n: 2, v: "ah" }, null, ...], // optional, 32 steps: chord note 0-3, vowel, o: 1 for octave up
  mix: { bass: 0.55, snare: 1.25 } // optional per-part volume: 0 off, 1 normal, up to 2
}
```

To add a new song for everyone, make it with **＋ New track**, **📋 Copy JSON**, and add it as another object in `DEFAULT_TRACKS`. It joins the rotation and the Next/Shuffle buttons automatically.
