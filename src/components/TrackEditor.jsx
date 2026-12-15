import { useEffect, useRef, useState } from "react";
import { DEFAULT_TRACKS, saveTrack, resetTrack, blankTrack, isDefaultTrack, staleEdits } from "../game/tracks.js";
import { editorPlay, editorStop, editorUpdate, editorSetLoop, audition, playheadStep, trackList, PARTS, speak, auditionMotif, getVolumes, setMusicVolume, renderSong } from "../game/audio.js";
import { MOTIFS, MOTIF_INSTRUMENTS } from "../game/motifs.js";
import { MAX_BARS, barsOf, spliceBars, setLength } from "../game/songLength.js";
import "./TrackEditor.css";

const NOTE_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
const noteName = (m) => NOTE_NAMES[m % 12] + (Math.floor(m / 12) - 1);
const ROOT_CHOICES = Array.from({ length: 24 }, (_, i) => 40 + i); // E2..D#4
const SHAPES = {
  "minor 7": [0, 3, 7, 10], "major 7": [0, 4, 7, 11], "major 6": [0, 4, 7, 9], "add 9": [0, 4, 7, 14],
  "minor + octave": [0, 3, 7, 12], "major + octave": [0, 4, 7, 12], "dominant 7": [0, 4, 7, 10],
};
const shapeName = (sh) => Object.keys(SHAPES).find((k) => SHAPES[k].join() === sh.join()) || sh.join(",");
const chordLabel = (root, sh) => NOTE_NAMES[root % 12] + (sh[1] === 3 ? "m" : "");
const SECTION_INFO = {
  breakcore: "Frantic chopped breaks: stutters, pitched snare edits, rolls, dotted stabs",
  drop: "Full band: breakbeat, pumping supersaws, the hook",
  chop: "Stutter chops (vocal 'ah/oh' chops if vocals are on)",
  break: "Breakdown: half-time drums, pad, riser on the last bar",
  title: "Home screen: soft pads, music-box arpeggio, snaps and shaker (no bass)",
  anthem: "Home screen, fuller: the title groove with a stronger beat and a counter-line",
  foundry: "Cold tick, slow heartbeat and a low minor pad: where Last Light leaves off",
  smog: "Fast foundry breakcore, cut up fresh every bar: reese bass, steam-organ stabs, anvil, pistons, gear-bell sparks",
  sunrise: "Act I's sunny arc, all 16 bars: dawn (no drums), the band, a half-time bridge, the full grove. Drums and bass vary every bar",
  battle: "Act I's sing-off band for the whole song: each bar's role (count-in, riff, Muse, Mongo, duet, rematch, rush, trade, finale) is set in the song's battle list. Drums and bass vary every bar",
  meadow: "No machines: warm pad, plucked figure, birdsong. In a decay song it sours into soot as it plays",
  alarm: "Boss incoming: dark pad, siren, data ticks and bleeps. A heartbeat at the start of a song, a pounding kick later on; winds up on its last bar",
  assault: "Boss fight breakcore, cut up fresh every bar: reese bass, supersaw stabs in a new rhythm each bar, chops, a choke every 8 bars",
  glitch: "A stuck record: each half bar repeats a slice of the break, creeping up, with stuttering vocal chops",
  march: "Boss march, no breakcore: a straight heavy beat, rolling octave bass, offbeat stabs. Grows over a run of blocks and winds up into what comes next",
  oracle: "Act II boss cathedral: pipe organ, choir, huge half-time drums with anvil and tom runs (no drums at the very top of the song)",
  neon: "Act III's cyberpunk band for the whole song: each bar's role (rain, type, boot, glow, pulse, lift, drive, half, glitch, core, static, sync, hive) is set in the song's neon list. Drums and arpeggios vary every bar",
  ascend: "The Muses join the Grove: pumping supersaws, a driving breakbeat, bouncing bass, an 'ah' choir and climbing bells",
};
// the chord in a bar: the song's chord-per-bar list (prog) if it has one, else the 4-chord loop
const chordOf = (t, b) => (t.prog?.[b] ? t.prog[b] : [t.roots[b % 4], t.shapes[b % 4]]);
const DRUMS = [["k", "Kick"], ["s", "Snare"], ["g", "Ghost"]];
const VOWELS = ["ah", "oh", "ee", "oo"];
const DEFAULT_VOX = Array.from({ length: 32 }, (_, i) => (i % 8 === 0 ? { n: 2, v: VOWELS[(i / 8) % 4] } : null));
const PART_LABELS = {
  kick: "Kick", snare: "Snare", hats: "Hi-hats", bass: "Bass", chords: "Chords (supersaw)",
  lead: "Lead / hook", vocals: "Vocal chops", fx: "FX (risers, crashes)",
};
// Bass rows: semitones above each chord's root (minor-pentatonic friendly).
const BASS_ROWS = [[12, "Root +8va"], [10, "♭7"], [7, "5th"], [5, "4th"], [3, "♭3"], [0, "Root"], [-2, "♭7 low"], [-5, "5th low"]];
const DEFAULT_BASS = [0, null, 0, 12, null, 0, 10, null, 7, null, 0, null, 3, 5, 7, null,
  0, 0, null, 12, 10, null, 7, null, 5, null, 3, null, 0, -2, -5, null];

// Share links carry a whole track in the URL hash.
const encode = (t) => btoa(unescape(encodeURIComponent(JSON.stringify(t)))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
function decode(str) {
  try {
    const b = str.replace(/-/g, "+").replace(/_/g, "/");
    return JSON.parse(decodeURIComponent(escape(atob(b))));
  } catch { return null; }
}
// Every song has its own link: ?editor/<name in lower case, letters and digits only>.
export const songSlug = (name) => name.toLowerCase().replace(/[^a-z0-9]/g, "");
const songLink = (t) => `${location.origin}${location.pathname}?editor/${songSlug(t.name)}`;
function linkedSong(list) {
  const m = location.search.match(/^\?editor\/([^&#]+)/);
  if (!m) return -1;
  const want = songSlug(decodeURIComponent(m[1]));
  return list.findIndex((t) => songSlug(t.name) === want || (t.aliases || []).includes(want));
}
// Why a parsed JSON value isn't a playable song (or null if it is).
function songProblem(t) {
  if (!t || typeof t !== "object" || Array.isArray(t)) return "it should be one song object";
  if (typeof t.bpm !== "number" || t.bpm < 40 || t.bpm > 300) return "bpm must be a number from 40 to 300";
  if (!Array.isArray(t.roots) || t.roots.length !== 4 || !t.roots.every((r) => Number.isFinite(r))) return "roots must be 4 note numbers";
  if (!Array.isArray(t.shapes) || t.shapes.length !== 4 || !t.shapes.every((sh) => Array.isArray(sh) && sh.length && sh.every(Number.isFinite))) return "shapes must be 4 chords";
  const bars = t.bars ?? 16;
  if (!Number.isInteger(bars) || bars < 4 || bars > MAX_BARS || bars % 4) return `bars must be a multiple of 4 from 4 to ${MAX_BARS}`;
  if (!Array.isArray(t.sections) || t.sections.length !== bars / 4 || !t.sections.every((x) => x in SECTION_INFO)) return `sections must be ${bars / 4} of: ${Object.keys(SECTION_INFO).join(", ")}`;
  if (t.prog && (!Array.isArray(t.prog) || t.prog.length !== bars)) return `prog must have one chord per bar (${bars})`;
  if (t.breaks && (!Array.isArray(t.breaks) || t.breaks.length !== 2 || !t.breaks.every((x) => typeof x === "string" && x.length === 16))) return "breaks must be two 16-step patterns";
  if (t.hook && (!Array.isArray(t.hook) || t.hook.length !== 32)) return "hook must have 32 steps";
  if (t.bass && (!Array.isArray(t.bass) || t.bass.length !== 32)) return "bass must have 32 steps";
  return null;
}
function sharedTrack() {
  const m = location.hash.match(/t=([^&]+)/);
  return m ? decode(m[1]) : null;
}

// Tempo control: type freely (applied on Enter or when you click away), nudge with − / +, or drag.
function BpmField({ value, onChange }) {
  const [draft, setDraft] = useState(String(value));
  useEffect(() => { setDraft(String(value)); }, [value]);
  const commit = (v) => {
    const n = Math.round(Number(v));
    if (!Number.isFinite(n) || n <= 0) { setDraft(String(value)); return; }
    const c = Math.max(60, Math.min(260, n));
    setDraft(String(c));
    if (c !== value) onChange(c);
  };
  return (
    <span className="bpm">
      BPM
      <button className="seg" onClick={() => commit(value - 5)} title="5 slower">−</button>
      <input type="text" inputMode="numeric" value={draft}
        onChange={(e) => setDraft(e.target.value.replace(/[^0-9]/g, "").slice(0, 3))}
        onBlur={() => commit(draft)}
        onKeyDown={(e) => { if (e.key === "Enter") { commit(draft); e.currentTarget.blur(); } if (e.key === "Escape") { setDraft(String(value)); e.currentTarget.blur(); } }} />
      <button className="seg" onClick={() => commit(value + 5)} title="5 faster">+</button>
      <input type="range" min="60" max="260" value={value} onChange={(e) => onChange(+e.target.value)} />
    </span>
  );
}

// Song length in bars: type a number (rounded to whole sections of 4), applied on Enter or blur.
function LengthField({ value, onChange }) {
  const [draft, setDraft] = useState(String(value));
  useEffect(() => { setDraft(String(value)); }, [value]);
  const commit = () => {
    const n = Math.round(Number(draft) / 4) * 4;
    if (!Number.isFinite(n) || n < 4) { setDraft(String(value)); return; }
    const c = Math.min(MAX_BARS, n);
    setDraft(String(c));
    if (c !== value) onChange(c);
  };
  return <input type="text" inputMode="numeric" className="lengthfield" value={draft} aria-label="Song length in bars"
    onChange={(e) => setDraft(e.target.value.replace(/[^0-9]/g, "").slice(0, 3))} onBlur={commit}
    onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); if (e.key === "Escape") { setDraft(String(value)); e.currentTarget.blur(); } }} />;
}

function clone(t) { return JSON.parse(JSON.stringify(t)); }

// "2, 3" in the box <-> [1, 2] in the track (bars are 1-based on screen, 0-based in data)
function StaticBars({ value, onChange, max = 16 }) {
  const [draft, setDraft] = useState(value.map((b) => b + 1).join(", "));
  useEffect(() => { setDraft(value.map((b) => b + 1).join(", ")); }, [value.join()]); // eslint-disable-line react-hooks/exhaustive-deps
  return <input className="name pattern" value={draft} placeholder="e.g. 2, 3" onChange={(e) => setDraft(e.target.value)}
    onBlur={() => onChange([...new Set(draft.split(/[^0-9]+/).map(Number).filter((n) => n >= 1 && n <= max).map((n) => n - 1))].sort((a, b) => a - b))} />;
}

export default function TrackEditor() {
  const [tracks, setTracks] = useState(() => trackList().map(clone));
  const [vol, setVol] = useState(() => getVolumes().music); // overall playback volume (shared with the game's music slider)
  const shared = sharedTrack();
  const [idx, setIdx] = useState(() => {
    const list = trackList();
    if (!shared) { const l = linkedSong(list); if (l >= 0) return l; }
    const want = shared?.name || "Web Scale";
    const i = list.findIndex((t) => t.name === want);
    if (i < 0 && shared?.roots) { list.push({ ...blankTrack(want), ...shared }); return list.length - 1; }
    return Math.max(0, i);
  });
  const [track, setTrackRaw] = useState(() => {
    const list = trackList();
    const base = list[idx] || blankTrack(shared?.name);
    return shared && shared.roots ? { ...clone(base), ...shared } : clone(base);
  });
  // keep the track list in step with the track being edited
  const setTrack = (fnOrVal) => setTrackRaw((prev) => {
    const next = typeof fnOrVal === "function" ? fnOrVal(prev) : fnOrVal;
    setTracks((ts) => { const c = [...ts]; c[idx] = next; return c; });
    return next;
  });
  const [savedName, setSavedName] = useState(null); // name this custom track was last saved under
  // Loop range in bars (inclusive), or null for the whole song.
  const [loop, setLoop] = useState(null);
  const NB = barsOf(track); // bars in this song
  // change the song's length: whole sections of 4 bars, added or removed anywhere
  const resize = (fn) => { setTrack((t) => fn(t)); setLoop(null); };
  const focus = loop && loop.a % 4 === 0 && loop.b === loop.a + 3 ? loop.a / 4 : null; // section being looped
  // whole sections being looped (one or several in a row), e.g. [2, 3] for parts 3 and 4
  const secRange = loop && loop.a % 4 === 0 && loop.b % 4 === 3 ? [loop.a / 4, (loop.b - 3) / 4] : null;
  const inSecRange = (i) => !!secRange && i >= secRange[0] && i <= secRange[1];
  const secCtx = loop ? Math.floor(loop.a / 4) : null; // section the loop starts in
  const loopLabel = !loop ? "" : (() => {
    const sa = Math.floor(loop.a / 4), sb = Math.floor(loop.b / 4);
    const name = (i) => `${i + 1}. ${track.sections[i]}`;
    if (secRange && sb > sa) return `Looping sections ${sa + 1}–${sb + 1} (${(sb - sa + 1) * 4} bars)`;
    if (sa === sb) {
      if (loop.b - loop.a === 3) return `Looping section ${name(sa)} (all 4 bars)`;
      return `Looping ${name(sa)} · ${loop.a === loop.b ? `bar ${(loop.a % 4) + 1}` : `bars ${(loop.a % 4) + 1}–${(loop.b % 4) + 1}`}`;
    }
    return `Looping ${name(sa)} bar ${(loop.a % 4) + 1} → ${name(sb)} bar ${(loop.b % 4) + 1}`;
  })();
  const setFocus = (i) => setLoop(i === null ? null : { a: i * 4, b: i * 4 + 3 });
  // Section buttons pick several parts: tap a part next to the selected ones to add it,
  // tap an end part again to drop it, shift-click to select everything in between.
  const pickSection = (i, shift) => {
    if (!secRange) { setFocus(i); return; }
    const [a, b] = secRange;
    let na = a, nb = b;
    if (shift) { na = Math.min(a, i); nb = Math.max(b, i); }
    else if (i === a - 1) na = i;
    else if (i === b + 1) nb = i;
    else if (a !== b && i === a) na = a + 1;
    else if (a !== b && i === b) nb = b - 1;
    else if (a === b && i === a) { setLoop(null); return; } // tap the only part again: whole song
    else { na = i; nb = i; }
    setLoop({ a: na * 4, b: nb * 4 + 3 });
  };
  const shiftLoop = (dir) => setLoop((l) => {
    if (!l) return dir > 0 ? { a: 0, b: 3 } : { a: NB - 4, b: NB - 1 };
    const len = l.b - l.a + 1;
    const a = (l.a + dir * len + NB) % NB;
    return { a, b: Math.min(NB - 1, a + len - 1) };
  });
  const drag = useRef(null);
  useEffect(() => {
    const up = () => { drag.current = null; };
    window.addEventListener("pointerup", up);
    return () => window.removeEventListener("pointerup", up);
  }, []);
  const [vowel, setVowel] = useState("ah");
  const [octUp, setOctUp] = useState(false);
  useEffect(() => { editorSetLoop(loop ? [loop.a, loop.b] : null); }, [loop]);
  const [playing, setPlaying] = useState(false);
  const [head, setHead] = useState(-1);
  const [msg, setMsg] = useState("");

  // live edits: what you change is what you hear
  useEffect(() => { editorUpdate(track); }, [track]);
  useEffect(() => {
    if (!playing) { setHead(-1); return; }
    let id;
    const tick = () => { setHead(playheadStep()); id = requestAnimationFrame(tick); };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [playing]);
  useEffect(() => () => editorStop(), []);
  // Space toggles play
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === " " && !["INPUT", "SELECT", "TEXTAREA"].includes(e.target.tagName)) {
        e.preventDefault();
        document.getElementById("playbtn")?.click();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const edit = (fn) => setTrack((t) => { const n = clone(t); fn(n); return n; });
  // keep the address bar on the song being edited, so it can be copied and shared
  useEffect(() => {
    if (location.hash.includes("t=")) return; // a shared, edited copy keeps its own link
    history.replaceState(null, "", `?editor/${songSlug(track.name)}`);
  }, [track.name]);
  const copyLink = () => {
    navigator.clipboard?.writeText(songLink(track)).then(() => flash("Song link copied"), () => flash(songLink(track)));
  };
  const pickTrack = (i) => { setIdx(i); setSavedName(tracks[i].name); const t = clone(tracks[i]); setTrackRaw(t); if (playing) editorPlay(t); };
  // ⬆ Upload song: open a song saved as JSON (from 📋 Copy JSON or ⬇ JSON file) as a new track.
  const fileRef = useRef(null);
  const uploadSong = async (file) => {
    if (!file) return;
    let t;
    try { t = JSON.parse(await file.text()); } catch { flash(`"${file.name}" isn't a JSON file.`); return; }
    const problem = songProblem(t);
    if (problem) { flash(`That file isn't a song: ${problem}.`); return; }
    const song = { ...blankTrack(), ...t };
    for (const k of ["home", "next", "partTwo", "victory", "aliases"]) delete song[k]; // game wiring stays with the built-in songs
    // never overwrite a song that's already here: an upload with the same name gets a new one
    let name = String(song.name || file.name.replace(/\.json$/i, "")).trim() || "Uploaded song", n = 1;
    const base = name;
    while (tracks.some((x) => x.name === name)) name = `${base} (uploaded${n > 1 ? " " + n : ""})`, n++;
    song.name = name;
    setTracks((ts) => [...ts, song]);
    setIdx(tracks.length);
    setTrackRaw(clone(song));
    setLoop(null);
    if (playing) editorPlay(song);
    flash(`Opened "${name}". Press 💾 Use in my game to keep it.`);
  };
  const downloadJson = () => {
    const url = URL.createObjectURL(new Blob([json], { type: "application/json" }));
    const a = document.createElement("a");
    a.href = url; a.download = `${track.name.replace(/[\\/:*?"<>|]/g, "").trim() || "song"}.json`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  };
  // a saved edit of a built-in song that we've since updated: offer to bring it back or drop it
  const [stale, setStale] = useState(staleEdits);
  const oldEdit = stale[track.name];
  const restoreOldEdit = () => {
    const t = { ...clone(oldEdit), name: track.name };
    saveTrack(t); setStale(staleEdits()); setTrack(t); if (playing) editorPlay(t);
    flash("Your saved version is back (and the game uses it again).");
  };
  const dropOldEdit = () => { resetTrack(track.name); setStale(staleEdits()); flash("Old saved version removed."); };
  const newTrack = () => {
    let n = 1;
    while (tracks.some((t) => t.name === `My Track ${n}`)) n++;
    const t = blankTrack(`My Track ${n}`);
    setTracks((ts) => [...ts, t]);
    setIdx(tracks.length);
    setTrackRaw(t);
    setLoop(null);
    if (playing) editorPlay(t);
    flash("New track started. Build it up, then 💾 save, 🔗 share or 📋 export it.");
  };
  const custom = !isDefaultTrack(track.name) || !DEFAULT_TRACKS.some((d) => d.name === tracks[idx]?.name);
  // which chord a click should sound against
  const chordFor = (col) => (head >= 0 ? Math.floor(head / 16) % 4 : ((loop ? loop.a : 0) + (col >= 16 ? 1 : 0)) % 4);
  const play = () => { editorPlay(track); setPlaying(true); };
  const stop = () => { editorStop(); setPlaying(false); };
  const flash = (m) => { setMsg(m); setTimeout(() => setMsg(""), 2500); };
  // ⬇ Download MP3: one press. The whole song (bars 1-16, once, with your edits, whatever is
  // looped or selected) is rendered silently and faster than real time, encoded to MP3 in the
  // browser and saved under the song's name. Nothing to play or wait through.
  const [rendering, setRendering] = useState(null); // progress text while working
  const downloadMp3 = async () => {
    if (rendering !== null) return;
    setRendering("Rendering…");
    await new Promise((r) => setTimeout(r, 30)); // let the button update first
    let pcm = null;
    try {
      // a long song renders 16 bars at a time (much faster than one huge render), then the pieces
      // are laid end to end, each one's ringing tail overlapping the start of the next
      const pieces = [];
      for (let a = 0; a < NB; a += 16) {
        if (NB > 16) { setRendering(`Rendering bars ${a + 1}–${Math.min(NB, a + 16)}…`); await new Promise((r) => setTimeout(r)); }
        const b = await renderSong(clone(track), NB > 16 ? { bars: [a, Math.min(NB, a + 16)] } : {});
        if (!b) throw new Error("no render");
        pieces.push(b);
      }
      const rate = pieces[0].sampleRate, tail = Math.ceil(3.1 * rate);
      const total = pieces.reduce((n, b) => n + b.length - tail, 0) + tail;
      const left = new Float32Array(total), right = new Float32Array(total);
      let at = 0;
      for (const b of pieces) {
        const l = b.getChannelData(0), r = b.getChannelData(1);
        for (let k = 0; k < b.length && at + k < total; k++) { left[at + k] += l[k]; right[at + k] += r[k]; }
        at += b.length - tail;
      }
      pcm = { left, right, rate };
    } catch { pcm = null; }
    if (!pcm) { setRendering(null); flash("This browser can't render audio files."); return; }
    // bring it up to a healthy level (peak about -1 dB)
    let peak = 0;
    for (const ch of [pcm.left, pcm.right]) for (let k = 0; k < ch.length; k++) peak = Math.max(peak, Math.abs(ch[k]));
    const gain = peak > 0 ? Math.min(4, 0.89 / peak) : 1;
    setRendering("Encoding… 0%");
    const { Mp3Encoder } = await import("@breezystack/lamejs"); // loaded only when needed
    const enc = new Mp3Encoder(2, pcm.rate, 192);
    const toI16 = (f) => { const o = new Int16Array(f.length); for (let k = 0; k < f.length; k++) { const v = Math.max(-1, Math.min(1, f[k] * gain)); o[k] = v < 0 ? v * 0x8000 : v * 0x7fff; } return o; };
    const l16 = toI16(pcm.left), r16 = toI16(pcm.right), parts = [];
    for (let k = 0; k < l16.length; k += 1152 * 20) {
      const b = enc.encodeBuffer(l16.subarray(k, k + 1152 * 20), r16.subarray(k, k + 1152 * 20));
      if (b.length) parts.push(b);
      if (k % (1152 * 400) === 0) { setRendering(`Encoding… ${Math.round((k / l16.length) * 100)}%`); await new Promise((r) => setTimeout(r)); } // keep the page responsive
    }
    parts.push(enc.flush());
    const url = URL.createObjectURL(new Blob(parts, { type: "audio/mpeg" }));
    const a = document.createElement("a");
    a.href = url; a.download = `${track.name.replace(/[\\/:*?"<>|]/g, "").trim() || "song"}.mp3`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    setRendering(null);
    flash("MP3 saved");
  };

  const bar = head >= 0 ? Math.floor(head / 16) % NB : -1;
  const s16 = head >= 0 ? head % 16 : -1;
  const hookCol = head >= 0 ? (Math.floor(head / 16) % 2) * 16 + (head % 16) : -1;
  const json = JSON.stringify(track, null, 2);
  const share = () => {
    const url = `${location.origin}${location.pathname}?editor#t=${encode(track)}`;
    navigator.clipboard?.writeText(url);
    history.replaceState(null, "", url);
    flash("Share link copied. Anyone who opens it hears your version.");
  };

  return (
    <div className="editor">
      <header className="hero">
        <div>
          <div className="kicker"><span className="mongo">MONGO</span> vs <span className="muse">MUSE</span></div>
          <h1>Song Studio</h1>
          <p>Every song in the game is built live in your browser from this chart. Change anything and hear it instantly.</p>
        </div>
        <div><a className="back" href="./">← Back to the game</a><br /><a href="?stings">🔊 Cutscene sounds</a></div>
      </header>

      <div className="row toolbar">
        <select value={idx} onChange={(e) => pickTrack(+e.target.value)}>
          {tracks.map((t, i) => <option key={i} value={i}>{t.name}{isDefaultTrack(t.name) ? "" : " ✦"}</option>)}
        </select>
        <button onClick={copyLink} title={songLink(track)}>🔗 Copy song link</button>
        <button onClick={newTrack}>＋ New track</button>
        {custom && (
          <input className="name" value={track.name} aria-label="Track name"
            onChange={(e) => { const v = e.target.value; edit((t) => { t.name = v; }); }} />
        )}
        <button onClick={downloadMp3} disabled={rendering !== null} title={`Saves the whole song (all ${NB} bars, once, with your edits) as an MP3. No need to play it.`}>
          {rendering !== null ? `⏳ ${rendering}` : "⬇ Download MP3"}
        </button>
        {oldEdit && (
          <div className="stale-note" role="status">
            We updated this song since you saved your own version of it, so the new version plays now (in the game too).
            <button onClick={restoreOldEdit}>↩ Use my old saved version</button>
            <button onClick={dropOldEdit}>✕ Forget it</button>
          </div>
        )}
        <button id="playbtn" className={`play${playing ? " on" : ""}`} onClick={playing ? stop : play}>{playing ? "■ Stop" : "▶ Play"}</button>
        <label className="vol" title="Overall playback volume (not saved in the song)">🔊 <input type="range" min="0" max="1" step="0.01" value={vol}
          onChange={(e) => { const v = +e.target.value; setVol(v); setMusicVolume(v); }} aria-label="Volume" /></label>
        <BpmField value={track.bpm} onChange={(v) => edit((t) => { t.bpm = v; })} />
        <span className="lengthctl" title="How many bars the song plays before it loops, in sections of 4 bars. Pick a section in the song map to insert or remove bars in the middle.">
          Length <button className="seg" disabled={NB <= 4} onClick={() => resize((t) => setLength(t, NB - 4))} title="Remove the last 4 bars">−</button>
          <LengthField value={NB} onChange={(n) => resize((t) => setLength(t, n))} />
          <button className="seg" disabled={NB >= MAX_BARS} onClick={() => resize((t) => setLength(t, NB + 4))} title="Add 4 bars at the end (a copy of the last section, without its melodies)">+</button> bars
        </span>
        <label><input type="checkbox" checked={track.vocals} onChange={(e) => edit((t) => { t.vocals = e.target.checked; })} /> Vocal chops</label>
        <button onClick={() => {
          if (custom && savedName && savedName !== track.name) resetTrack(savedName);
          saveTrack(track); setSavedName(track.name);
          flash(custom ? "Saved. It's now in the game's playlist in this browser." : "Saved. The game in this browser now uses your version.");
        }}>💾 Use in my game</button>
        {custom ? (
          <button onClick={() => {
            resetTrack(track.name);
            const rest = tracks.filter((_, i) => i !== idx);
            setTracks(rest); setIdx(0); setTrackRaw(clone(rest[0]));
            flash("Track deleted from this browser.");
          }}>🗑 Delete</button>
        ) : (
          <button onClick={() => {
            resetTrack(track.name);
            const d = clone(DEFAULT_TRACKS.find((t) => t.name === track.name));
            setTrack(d); flash("Reset to the original.");
          }}>↺ Reset</button>
        )}
        <button onClick={share}>🔗 Share link</button>
        <button onClick={() => { navigator.clipboard?.writeText(json); flash("JSON copied. Paste it over this track in src/game/tracks.js."); }}>📋 Copy JSON</button>
        <button onClick={downloadJson} title="Save this song as a .json file you can upload again later">⬇ JSON file</button>
        <button onClick={() => fileRef.current?.click()} title="Open a song saved as JSON as a new track">⬆ Upload song</button>
        <input ref={fileRef} type="file" accept=".json,application/json" style={{ display: "none" }}
          onChange={(e) => { uploadSong(e.target.files?.[0]); e.target.value = ""; }} />
        {msg && <span className="msg">{msg}</span>}
      </div>

      <h2>Song map <small>{NB} bars, then it loops (change it with Length above). Each block of 4 bars plays one section{track.prog ? ", with a chord per bar" : " over the 4-chord progression"}. Hover a block for what it does.</small></h2>
      <div className="row focusbar">
        <span className="lbl">Play</span>
        <button className={loop === null ? "seg on" : "seg"} onClick={() => setLoop(null)}>Whole song</button>
        {track.sections.map((sec, i) => (
          <button key={i} className={`seg sec-${sec}${inSecRange(i) ? " on" : secCtx === i ? " ctx" : ""}`} onClick={(e) => pickSection(i, e.shiftKey)}
            title="Tap to play this part. Tap the part next to it to add it (e.g. 3 then 4), tap an end part again to drop it.">
            {i + 1}. {sec}
          </button>
        ))}
        <button className="seg" title="Move the loop back" onClick={() => shiftLoop(-1)}>◀</button>
        <button className="seg" title="Move the loop forward" onClick={() => shiftLoop(1)}>▶</button>
        <span className="hint">{loopLabel || "Tip: pick a part (tap the next part to add it, e.g. 3 then 4), then a bar inside it. Or click / drag bars in the map below."}</span>
      </div>
      {secCtx !== null && !(secRange && secRange[1] > secRange[0]) && (
        <div className="row barpicker">
          <span className="lbl">{secCtx + 1}. {track.sections[secCtx]}</span>
          <button className={`seg${focus === secCtx ? " on" : ""}`} onClick={() => setFocus(secCtx)}>All 4 bars</button>
          {[0, 1, 2, 3].map((k) => {
            const gb = secCtx * 4 + k;
            const on = loop && gb >= loop.a && gb <= loop.b && !(focus === secCtx);
            return (
              <button key={k} className={`seg${on ? " on" : ""}`}
                title="Click to loop this bar. Shift-click to loop a range."
                onClick={(e) => {
                  if (e.shiftKey && loop) setLoop({ a: Math.min(loop.a, gb), b: Math.max(loop.b, gb) });
                  else setLoop({ a: gb, b: gb });
                }}>
                Bar {k + 1} <small>{chordLabel(...chordOf(track, gb))}</small>
              </button>
            );
          })}
          <button className="seg" disabled={NB >= MAX_BARS} title="Insert 4 new bars right after this section (a copy of it, without its melodies). Everything after moves along."
            onClick={() => resize((t) => spliceBars(t, secCtx * 4 + 4, 0, 4))}>＋ 4 bars after</button>
          <button className="seg" disabled={NB <= 4} title="Remove this section's 4 bars, and anything placed on them. Everything after moves up."
            onClick={() => resize((t) => spliceBars(t, secCtx * 4, 4, 0))}>✕ Remove these 4 bars</button>
        </div>
      )}
      <div className="songmap" onPointerMove={(e) => {
        if (drag.current === null) return;
        const el = document.elementFromPoint(e.clientX, e.clientY)?.closest("[data-bar]");
        if (!el) return;
        const b = +el.dataset.bar, a0 = drag.current;
        setLoop((l) => (l && l.a === Math.min(a0, b) && l.b === Math.max(a0, b) ? l : { a: Math.min(a0, b), b: Math.max(a0, b) }));
      }}>
        {Array.from({ length: NB }, (_, b) => {
          const sec = track.sections[Math.floor(b / 4)];
          const c = b % 4;
          return (
            <div key={b} className={`bar sec-${sec}${bar === b ? " now" : ""}${loop && (b < loop.a || b > loop.b) ? " dim" : ""}${loop && b >= loop.a && b <= loop.b ? " inloop" : ""}`}
              title={`Bar ${b + 1}: ${SECTION_INFO[sec]}. Click to loop this bar, drag to loop several.`}
              onPointerDown={(e) => {
                e.preventDefault();
                if (loop && loop.a === b && loop.b === b) { setLoop(null); return; } // click again to release
                drag.current = b; setLoop({ a: b, b });
              }}
              data-bar={b}>
              <span className="barno">{b + 1}</span>
              <span className="sec">{c === 0 ? sec : ""}</span>
              <span className="chord">{chordLabel(...chordOf(track, b))}</span>
              {(track.motif || []).some((m) => m.bar === b || m.bar + 1 === b) && <span className="callout-badge motif-badge">🎼 motif</span>}
              {(track.callouts || []).some((co) => co.bar === b) && (
                <span className="callout-badge">🗣 {(track.callouts || []).filter((co) => co.bar === b).map((co) => co.text).join(" ")}</span>
              )}
            </div>
          );
        })}
      </div>

      <div className="cols">
        <section>
          <h2>Sections</h2>
          {track.sections.map((sec, i) => (
            <div key={i} className={`row${inSecRange(i) ? " hl" : ""}`}>
              <span className="lbl">Bars {i * 4 + 1}–{i * 4 + 4}</span>
              <select value={sec} onChange={(e) => edit((t) => { t.sections[i] = e.target.value; })}>
                {Object.keys(SECTION_INFO).map((k) => <option key={k}>{k}</option>)}
              </select>
            </div>
          ))}
        </section>
        <section>
          <h2>Chords</h2>
          {track.prog && <p className="hint">This song sets its own chord for every bar (shown in the song map). These 4 are only used by sounds that ignore it; change the bar chords in the JSON (prog).</p>}
          {track.roots.map((r, i) => (
            <div key={i} className={`row${bar >= 0 && bar % 4 === i ? " hl" : ""}`}>
              <span className="lbl">Chord {i + 1}</span>
              <select value={r} onChange={(e) => edit((t) => { t.roots[i] = +e.target.value; })}>
                {ROOT_CHOICES.map((m) => <option key={m} value={m}>{noteName(m)}</option>)}
              </select>
              <select value={shapeName(track.shapes[i])} onChange={(e) => edit((t) => { t.shapes[i] = SHAPES[e.target.value]; })}>
                {Object.keys(SHAPES).map((k) => <option key={k}>{k}</option>)}
                {!SHAPES[shapeName(track.shapes[i])] && <option>{shapeName(track.shapes[i])}</option>}
              </select>
            </div>
          ))}
        </section>
      </div>

      <h2>Motifs <small>Locked themes you can reuse. The originals can't be edited here; "Stamp" puts a copy into this song at the bar you choose (lasts 2 bars), and you can change or remove the copy.</small></h2>
      <div className="callouts motifs">
        {Object.entries(MOTIFS).map(([id, m]) => (
          <div key={id} className="row motif-lib">
            <span className="motif-lock" title="Read-only">🔒</span>
            <b>{m.name}</b>
            <span className="motif-notes">{m.notes.map((n) => ["1", "♭2", "2", "♭3", "3", "4", "♯4", "5", "♭6", "6", "♭7", "7"][n.n % 12] + (n.n >= 12 ? "'" : "")).join(" ")}</span>
            <button className="seg" onClick={() => auditionMotif(id, { key: track.roots[0] + 12, inst: "lead", minor: false, bpm: track.bpm })}>🔈 Major</button>
            <button className="seg" onClick={() => auditionMotif(id, { key: track.roots[0] + 12, inst: "lead", minor: true, bpm: track.bpm })}>🔈 Minor</button>
            <button onClick={() => edit((t) => { t.motif = [...(t.motif || []), { id, bar: loop ? loop.a : 0, inst: "lead", minor: true }]; })}>＋ Stamp into this song</button>
            <small className="motif-about">{m.about}</small>
          </div>
        ))}
        {(track.motif || []).map((m, i) => (
          <div key={i} className="row">
            <span>🎼 {MOTIFS[m.id || "mongo-vs-muse"]?.name}</span>
            <label>Bar <select value={m.bar} onChange={(e) => edit((t) => { t.motif[i].bar = +e.target.value; })}>
              {Array.from({ length: NB - 1 }, (_, b) => <option key={b} value={b}>{b + 1}–{b + 2}</option>)}
            </select></label>
            <label>Sound <select value={m.inst || "lead"} onChange={(e) => edit((t) => { t.motif[i].inst = e.target.value; })}>
              {MOTIF_INSTRUMENTS.map((k) => <option key={k} value={k}>{k}</option>)}
            </select></label>
            <label>Mode <select value={m.minor ? "minor" : "major"} onChange={(e) => edit((t) => { t.motif[i].minor = e.target.value === "minor"; })}>
              <option value="major">major</option><option value="minor">minor</option>
            </select></label>
            <label>Octave <select value={m.oct ?? 1} onChange={(e) => edit((t) => { t.motif[i].oct = +e.target.value; })}>
              {[0, 1, 2].map((o) => <option key={o} value={o}>{o}</option>)}
            </select></label>
            <button className="seg" onClick={() => auditionMotif(m.id || "mongo-vs-muse", { key: (m.key ?? track.roots[0]) + 12 * (m.oct ?? 1), inst: m.inst, minor: m.minor, bpm: track.bpm })} title="Hear it">🔈</button>
            <button className="seg" onClick={() => edit((t) => { t.motif.splice(i, 1); })} title="Remove">✕</button>
          </div>
        ))}
      </div>

      <h2>Steam kit <small>Steampunk colour, used by the Act II songs. Tick a sound to add it to this song.</small></h2>
      <div className="callouts steam-kit">
        <div className="row">
          {[["hiss", "Steam hiss"], ["organ", "Wheezing organ"], ["musicbox", "Music box lead"], ["calliope", "Steam calliope lead"], ["whistle", "Factory whistle"], ["crackle", "Gramophone crackle"], ["drone", "Hurdy-gurdy drone"], ["bellows", "Bellows breath"]].map(([k, label]) => (
            <label key={k}><input type="checkbox" checked={!!track.steam?.[k]} onChange={(e) => { const v = e.target.checked; edit((t) => { t.steam = { ...(t.steam || {}), [k]: v }; }); }} /> {label}</label>
          ))}
        </div>
        <div className="row">
          <label>Pipe clanks <input className="name pattern" maxLength={16} value={track.steam?.clank || ""} placeholder="x = metal, o = pipe, . = rest"
            onChange={(e) => { const v = e.target.value; edit((t) => { t.steam = { ...(t.steam || {}), clank: v }; }); }} /></label>
          <label>Clock chime <input className="name pattern" maxLength={16} value={track.steam?.chime || ""} placeholder="c = bell, . = rest"
            onChange={(e) => { const v = e.target.value; edit((t) => { t.steam = { ...(t.steam || {}), chime: v }; }); }} /></label>
          <label>Anvil <input className="name pattern" maxLength={16} value={track.steam?.anvil || ""} placeholder="a = strike, . = rest"
            onChange={(e) => { const v = e.target.value; edit((t) => { t.steam = { ...(t.steam || {}), anvil: v }; }); }} /></label>
          <label title={`Bars 1–${NB} of the loop that get a wash of radio static, e.g. 2, 3`}>Radio static on bars <StaticBars max={NB} value={track.steam?.static || []}
            onChange={(bars) => edit((t) => { t.steam = { ...(t.steam || {}), static: bars }; })} /></label>
        </div>
      </div>

      <h2>Callouts <small>Spoken words on the beat (uses your browser's built-in voice). Bar 1–{NB} of the loop, step 1–16 within the bar (1, 5, 9, 13 are the beats).</small></h2>
      <div className="callouts">
        {(track.callouts || []).map((co, i) => (
          <div key={i} className="row">
            <label>Bar <select value={co.bar} onChange={(e) => edit((t) => { t.callouts[i].bar = +e.target.value; })}>
              {Array.from({ length: NB }, (_, b) => <option key={b} value={b}>{b + 1}</option>)}
            </select></label>
            <label>Step <select value={co.step} onChange={(e) => edit((t) => { t.callouts[i].step = +e.target.value; })}>
              {Array.from({ length: 16 }, (_, k) => <option key={k} value={k}>{k + 1}</option>)}
            </select></label>
            <input className="name" value={co.text} onChange={(e) => { const v = e.target.value; edit((t) => { t.callouts[i].text = v; }); }} />
            <button className="seg" onClick={() => speak(co.text, track.mix?.vocals ?? 1)} title="Hear it">🔈</button>
            <button className="seg" onClick={() => edit((t) => { t.callouts.splice(i, 1); })} title="Remove">✕</button>
          </div>
        ))}
        <div className="row">
          <button onClick={() => edit((t) => { t.callouts = [...(t.callouts || []), { bar: loop ? loop.a : 0, step: 0, text: "Web scale!" }]; })}>＋ Add callout</button>
          <button onClick={() => {
            const bar = loop ? loop.b : 3;
            edit((t) => { t.callouts = [...(t.callouts || []).filter((c) => c.bar !== bar), { bar, step: 4, text: "3" }, { bar, step: 8, text: "2" }, { bar, step: 12, text: "1" }]; });
          }}>＋ 3-2-1 countdown (in bar {loop ? loop.b + 1 : 4})</button>
        </div>
      </div>

      <h2>Mixer <small>How loud each part is. Saved with the song, so the game, share links and exports use it.</small></h2>
      <div className="mixer">
        {PARTS.map((part) => {
          const v = track.mix?.[part] ?? 1;
          return (
            <div key={part} className="fader">
              <label>{PART_LABELS[part]}</label>
              <input type="range" min="0" max="2" step="0.05" value={v}
                onChange={(e) => { const nv = +e.target.value; edit((t) => { t.mix = { ...(t.mix || {}), [part]: nv }; }); }} />
              <span className="val">{v === 0 ? "off" : `${Math.round(v * 100)}%`}</span>
              <button className={`mute${v === 0 ? " on" : ""}`} title={v === 0 ? "Unmute" : "Mute"}
                onClick={() => edit((t) => { t.mix = { ...(t.mix || {}), [part]: v === 0 ? 1 : 0 }; })}>{v === 0 ? "🔇" : "🔊"}</button>
            </div>
          );
        })}
      </div>

      <h2>Drums <small>Two one-bar patterns that alternate. Click a cell to place a hit (one hit per step).</small></h2>
      {track.breaks.map((pat, pi) => (
        <div key={pi} className="grid-wrap">
          <div className="grid-title">Pattern {pi ? "B" : "A"} <small>(bars {pi ? "2, 4, …" : "1, 3, …"})</small></div>
          <div className="grid" style={{ gridTemplateColumns: `70px repeat(16, 1fr)` }}>
            {DRUMS.map(([ch, label]) => [
              <div key={label} className="rowlbl">{label}</div>,
              ...pat.split("").map((c, si) => (
                <button key={label + si}
                  className={`cell drum-${ch}${c === ch ? " on" : ""}${si % 4 === 0 ? " beat" : ""}${bar >= 0 && bar % 2 === pi && s16 === si ? " now" : ""}`}
                  onClick={() => edit((t) => {
                    const arr = t.breaks[pi].split("");
                    if (arr[si] !== ch) audition(ch);
                    arr[si] = arr[si] === ch ? "." : ch;
                    t.breaks[pi] = arr.join("");
                  })} />
              )),
            ])}
          </div>
        </div>
      ))}

      <h2>Bass line <small>Two bars, plays through every section. Rows are intervals above the current chord's root; each note holds until the next one (up to a beat).</small></h2>
      {track.bass ? (
        <div className="grid-wrap">
          <div className="grid bassgrid" style={{ gridTemplateColumns: `70px repeat(32, 1fr)` }}>
            {BASS_ROWS.map(([iv, label]) => [
              <div key={"b" + iv} className="rowlbl">{label}</div>,
              ...track.bass.map((v, ci) => (
                <button key={iv + "-" + ci}
                  className={`cell basscell${v === iv ? " on" : ""}${ci % 4 === 0 ? " beat" : ""}${ci === 16 ? " barline" : ""}${hookCol === ci ? " now" : ""}`}
                  onClick={() => {
                    if (track.bass[ci] !== iv) audition("bass", iv, track.roots[chordFor(ci)]);
                    edit((t) => { t.bass[ci] = t.bass[ci] === iv ? null : iv; });
                  }} />
              )),
            ])}
          </div>
          <button className="small" onClick={() => edit((t) => { delete t.bass; })}>Remove bass line</button>
        </div>
      ) : (
        <button onClick={() => edit((t) => { t.bass = [...DEFAULT_BASS]; })}>＋ Add a bass line</button>
      )}

      <h2>Vocal chops <small>Two bars of synthesized "ah / oh / ee / oo" chops (no real voices). Pick a vowel, then click a cell; click again to remove. Rows are notes of the current chord. Plays in every section except breakdowns.</small></h2>
      {track.vox ? (
        <div className="grid-wrap">
          <div className="row vowelbar">
            <span className="lbl">Vowel</span>
            {VOWELS.map((v) => (
              <button key={v} className={`seg${vowel === v ? " on" : ""}`} onClick={() => { setVowel(v); audition("vox", { semis: track.shapes[0][2], v }, track.roots[0]); }}>{v}</button>
            ))}
            <label className="oct"><input type="checkbox" checked={octUp} onChange={(e) => setOctUp(e.target.checked)} /> octave up</label>
            {!track.vocals && <span className="hint">Vocal chops are switched off for this song: tick "Vocal chops" above to hear them.</span>}
          </div>
          <div className="grid voxgrid" style={{ gridTemplateColumns: `70px repeat(32, 1fr)` }}>
            {[3, 2, 1, 0].map((tone) => [
              <div key={"v" + tone} className="rowlbl">Note {tone + 1}</div>,
              ...track.vox.map((nv, ci) => (
                <button key={tone + "-" + ci}
                  className={`cell voxcell${nv && nv.n === tone ? " on" : ""}${nv && nv.n === tone && nv.o ? " up" : ""}${ci % 4 === 0 ? " beat" : ""}${ci === 16 ? " barline" : ""}${hookCol === ci ? " now" : ""}`}
                  onClick={() => {
                    const c = chordFor(ci);
                    const same = nv && nv.n === tone && nv.v === vowel && !!nv.o === octUp;
                    if (!same) audition("vox", { semis: track.shapes[c][tone] + (octUp ? 12 : 0), v: vowel }, track.roots[c]);
                    edit((t) => { t.vox[ci] = same ? null : { n: tone, v: vowel, ...(octUp ? { o: 1 } : {}) }; });
                  }}>{nv && nv.n === tone ? nv.v : ""}</button>
              )),
            ])}
          </div>
          <button className="small" onClick={() => edit((t) => { delete t.vox; })}>Remove vocal line (go back to automatic chops)</button>
        </div>
      ) : (
        <button onClick={() => edit((t) => { t.vox = DEFAULT_VOX.map((x) => (x ? { ...x } : null)); t.vocals = true; })}>＋ Add a vocal line</button>
      )}

      <h2>Hook <small>Two bars of 16th notes. Rows are the notes of the current chord (4 = highest). Played two octaves up in "drop" sections.</small></h2>
      <div className="grid-wrap">
        <div className="grid hook" style={{ gridTemplateColumns: `70px repeat(32, 1fr)` }}>
          {[3, 2, 1, 0].map((tone) => [
            <div key={"l" + tone} className="rowlbl">Note {tone + 1}</div>,
            ...track.hook.map((v, ci) => (
              <button key={tone + "-" + ci}
                className={`cell hookcell${v === tone ? " on" : ""}${ci % 4 === 0 ? " beat" : ""}${ci === 16 ? " barline" : ""}${hookCol === ci ? " now" : ""}`}
                onClick={() => {
                  const c = chordFor(ci);
                  if (track.hook[ci] !== tone) audition("hook", track.shapes[c][tone], track.roots[c]);
                  edit((t) => { t.hook[ci] = t.hook[ci] === tone ? -1 : tone; });
                }} />
            )),
          ])}
        </div>
      </div>

      <h2>Track data <small>Copy this into <code>src/game/tracks.js</code> to make it permanent for everyone.</small></h2>
      <textarea readOnly value={json} rows={12} onFocus={(e) => e.target.select()} />
    </div>
  );
}
