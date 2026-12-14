---
name: compose-music
description: How to compose or rework a song for Mongo vs Muse so it sounds like the game and fits the owner's taste. Use for any new track, any edit to src/game/tracks.js or src/game/motifs.js, or any music feedback.
---

# Composing music for Mongo vs Muse

Every song is data in `src/game/tracks.js`, played live by the Web Audio engine in `src/game/audio.js`. There are no audio files and no samples. Read `MUSIC.md` for the full track format and the Song Studio (`?editor`) first; this skill is the method and the taste rules learned from the songs the owner approved.

## Hard rules (never break these)

1. **Original only.** Take style cues from real songs or games, never melodies, basslines, lyrics or samples. No real vocals: use the synthesized formant chops (`vocals`, `vox`) or spoken `callouts` (browser speech).
2. **One steady tempo per song.** No tempo changes, speed-ups or "accelerating breakcore". Intensity comes from density, texture and drums, never bpm. The Magenta 2x-5x speed and checkpoint surges must not change music tempo either.
3. **Never "just pitch down" a theme.** Repeating a phrase lower, or the same phrase shifted into minor, reads as "going off key" to the owner. When a section needs to change, write new in-key material (a new counter-line, arpeggios, a different voice).
4. **Right motif for the right act** (see below). Act II industrial tracks never use the main leitmotif.
5. **Less repetition.** The owner notices a 2-bar loop repeating. Vary something every 2-4 bars: pass the theme to a new instrument, open or close the drums, add or remove a layer, use the `alt` instrument rotation.
6. **Bass present but never overwhelming.** Typical `mix.bass` is 0.4-0.65. The home screen has no bass at all (`bass: 0`). The owner asked for more snare/breakcore energy rather than more bass.
7. **No real names, logos or company references** in song names or callouts.

## The motifs (src/game/motifs.js, locked)

Motifs are stamped into a track with `motif: [{ id, bar, inst, minor?, oct?, alt?, solo? }]`. `bar` is 0 to bars-1 (shown from 1 in the editor). `inst` is one of `lead, brass, musicbox, organ, calliope, bell, gearbell, harp, pan, flute, voice, fuzz, grindorgan, whistle`. `minor: true` flattens the 3rd/6th/7th so it stays in key over minor chords. `alt` rotates the instrument each time the song loops in-game. `solo: true` rests the hook under it.

| Motif | Meaning | Where it belongs |
|---|---|---|
| `mongo-vs-muse` | The game's leitmotif: rising call (root, fifth, octave), falling reply. | Act I tracks, the Main Theme, the Home Screen, victory. Last Light (the bridge into Act II) uses it on music box then lead before the smog kills it. |
| `grove-rise` | A counter-line that only climbs. | The Main Theme bridge (bar 10, harp). Use it, or write a new climbing line, wherever the theme needs a lift without repeating. |
| `muse` | The Muses' theme: a sly 3-3-2 pulse on the flat sixth, a leap, a glitchy stutter. | Boss fights (the Muses' side). In Last Prophecy it is the Muses arriving to help. |
| `foundry` | Act II's own theme: hammered root, climb through the tritone, unresolved fall. | ONLY Act II industrial tracks (Ashen Gears, Piston March, Soot Lullaby, Iron Bloom). Best on gearbell, calliope, organ, brass or music box, always `minor: true`. |

Don't edit locked motifs. To add a new one, add a new frozen entry with a clear `about`, and say which act it belongs to.

## Worked examples (approved by the owner)

- **Last Prophecy (Oracle Battle)** (Act II final boss, 96 bpm, C minor, 48 bars, `boss: "oracle"`): Foundry for the Oracle, the Muse theme for the Muses. On v1 the owner asked for grittier instruments, so v2 added `grit` (distorted power-chord chugs, sheet metal, chains, crushed snares) and a `fuzz` lead. They also asked for steampunk whistles and factory work scattered throughout (`grit.factory`). They rejected the overdriven organ (`grindorgan`) and wanted tuned steam whistles (`whistle`) in its place. The Muses' bars stay clean, for contrast.

- **Last Light Over the Grove** (the owner's favourite): an arc, not a loop. Starts warm and major (`meadow` sections, birdsong, leitmotif on music box), then `decay: true` closes the filter, detunes and drops notes, and `decayShapes` turns the same roots minor. The story is told by texture, not by pitching the tune down. It's part one of two: `next` points at Iron Bloom.
- **Iron Bloom (Last Light, Part II)**: `partTwo: true`. Picks up exactly where part one ends (cold tick, heartbeat, low minor pad), then a factory whistle breaks into foundry breakcore (`smog` sections, cut up fresh every bar, `smogcore`). It stays at one steady 80 bpm, so the energy rises with no tempo change. It uses no main leitmotif; Foundry moves between gearbell, calliope and organ via `alt`.
- **Ashen Gears**: slow (84 bpm) and mournful, Dm Bb Gm A. Foundry on low organ (bar 4, `oct: 0`), answered on music box (bar 12). Subtle radio static on bars 2-3 (`steam.static: [1, 2]`). Full steam kit used sparingly. The owner called it "fire".
- **Mongo vs Muse (Main Theme)**: every 2 bars a different voice takes the leitmotif (music box, lead, brass, organ, bell). Bars 11-16 were rejected twice for "pitching down"; the fix was a bridge with no theme: `grove-rise` harp climbing, rising bell `arps`, then brass and bell together an octave up (`oct: 2`) for the finale.
- **Mongo vs Muse (Home Screen)**: the theme reworked gently (`title`/`anthem` sections, `home: true`, no bass, `editorOnly`).
- **First Light in the Grove** (Act I, 120 bpm, D major): one `sunrise` section plays a whole 16-bar arc (dawn with no drums, the band, a half-time bridge with new harmony from `prog`, the full grove). The owner asked it NOT to quote the main leitmotif ("do its own thing"): it has its own theme and a sung formant-chop hook, written as `lines`. Not every Act I track has to use the leitmotif. The owner liked its unique bars and wanted vocals (formant chops) here, unlike Web Scale. Drums and bass are re-cut every bar.
- **Piston March / Soot Lullaby**: Foundry only. Piston March alternates brass and square lead per pass; Soot Lullaby opens with Foundry alone on a music box like a wind-up toy, brings it back on calliope with `solo: true`, and answers an octave up at the end.

## Palette by act

- **Act I (the Grove)**: bright and heroic, major keys (A E F#m D, C G Am F), 120-176 bpm breakcore/digicore. Sections `breakcore`, `drop`, `chop`, `break`. Supersaw chords, chopped breaks, formant chops.
- **Act II (the Smog of Monolith)**: bleak steampunk, minor keys (Dm, Cm, Em), 80-104 bpm. Add `act2: true` and a `steam` kit: `clank`, `hiss`, `organ`, `calliope`, `whistle` (brief), `crackle`, `drone`, `bellows`, `anvil` (sparingly), `chime`, `static` (bar list, subtle). Sections can also be `foundry` and `smog`. Act II levels play only Act II tracks.

## How to compose

1. Pick the act, key (4 `roots` + `shapes`), a steady `bpm`, and a one-line story for the song (what changes from the start to the end).
2. Lay out the 4 sections so the 16 bars build or turn, not loop: e.g. hushed open, full band, chop or bridge, return with something new.
3. Place the right motif (table above) and give each statement a different voice, octave or `alt` rotation. Leave bars without the theme for new material.
4. Write `breaks`, `bass` (or omit it for the default sub) and `hook`; set `hook: Array(32).fill(-1)` when the motif is the melody.
5. Set `mix` (bass 0.4-0.65, lead 0.8-1.4) and, for Act II, the `steam` kit.
6. Add a code comment above the track describing its arc and instruments, like the existing tracks.
7. New in-game songs join the playlist automatically; use `editorOnly: true` for Studio-only pieces, `next`/`partTwo` for linked songs, and `aliases` for extra `?editor/<name>` links.

## Listen before you ship

- Run `npm run build && npx vite preview`, open `?editor/<songname lowercase, no spaces>`, and play each section (the section buttons loop one part; multi-select loops several).
- Use **Download MP3** in the Studio: it renders the whole song offline (no live capture) so you can check length, peaks and the full arc. In Playwright, click the button and save the download; listen or inspect the file rather than trusting the data alone.
- When the owner gives feedback in seconds, convert to bars: `bar = seconds * bpm / 240` (16 steps per bar).

## Ship checklist

- [ ] Original melody, bass and drums; nothing traced from a real song.
- [ ] One bpm; no `bpm` in `smogcore` or anywhere else that changes tempo.
- [ ] Correct motif for the act; Act II industrial tracks use only Foundry, `minor: true`.
- [ ] No phrase repeated lower or shifted into minor as a "variation".
- [ ] Something changes at least every 4 bars; theme moves between voices.
- [ ] Bass audible but under the lead; no vocals beyond formant chops and callouts.
- [ ] Rendered with Download MP3 and listened to start to finish; no clipping, nothing off key.
- [ ] Unique `name`; `?editor/<slug>` opens it.
- [ ] `npm test` passes.
- [ ] Version bumped per AGENTS.md (new track = minor, rework = patch) with a CHANGELOG.md line; pushed to `main`; Pages deploy green.
- [ ] Changed a shipped track? Saved browser edits made before the change are set aside automatically (the `_base` fingerprint), so no migration is needed.
