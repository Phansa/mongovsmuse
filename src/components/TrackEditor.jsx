import { useEffect, useState } from "react";
import { DEFAULT_TRACKS, saveTrack, resetTrack } from "../game/tracks.js";
import { editorPlay, editorStop, editorUpdate, playheadStep, trackList } from "../game/audio.js";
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
};
const DRUMS = [["k", "Kick"], ["s", "Snare"], ["g", "Ghost"]];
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
function sharedTrack() {
  const m = location.hash.match(/t=([^&]+)/);
  return m ? decode(m[1]) : null;
}

function clone(t) { return JSON.parse(JSON.stringify(t)); }

export default function TrackEditor() {
  const tracks = trackList();
  const shared = sharedTrack();
  const [idx, setIdx] = useState(() => {
    const want = shared?.name || "Web Scale";
    return Math.max(0, tracks.findIndex((t) => t.name === want));
  });
  const [track, setTrack] = useState(() => (shared && shared.roots ? { ...clone(tracks[idx]), ...shared } : clone(tracks[idx])));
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
  const pickTrack = (i) => { setIdx(i); const t = clone(tracks[i]); setTrack(t); if (playing) editorPlay(t); };
  const play = () => { editorPlay(track); setPlaying(true); };
  const stop = () => { editorStop(); setPlaying(false); };
  const flash = (m) => { setMsg(m); setTimeout(() => setMsg(""), 2500); };

  const bar = head >= 0 ? Math.floor(head / 16) % 16 : -1;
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
        <a className="back" href="./">← Back to the game</a>
      </header>

      <div className="row toolbar">
        <select value={idx} onChange={(e) => pickTrack(+e.target.value)}>
          {tracks.map((t, i) => <option key={t.name} value={i}>{t.name}</option>)}
        </select>
        <button id="playbtn" className={`play${playing ? " on" : ""}`} onClick={playing ? stop : play}>{playing ? "■ Stop" : "▶ Play"}</button>
        <label>BPM <input type="number" min="100" max="240" value={track.bpm}
          onChange={(e) => edit((t) => { t.bpm = Math.max(60, Math.min(260, +e.target.value || 170)); })} /></label>
        <label><input type="checkbox" checked={track.vocals} onChange={(e) => edit((t) => { t.vocals = e.target.checked; })} /> Vocal chops</label>
        <button onClick={() => { saveTrack(track); flash("Saved. The game in this browser now uses your version."); }}>💾 Use in my game</button>
        <button onClick={() => {
          resetTrack(track.name);
          const d = clone(DEFAULT_TRACKS.find((t) => t.name === track.name));
          setTrack(d); flash("Reset to the original.");
        }}>↺ Reset</button>
        <button onClick={share}>🔗 Share link</button>
        <button onClick={() => { navigator.clipboard?.writeText(json); flash("JSON copied. Paste it over this track in src/game/tracks.js."); }}>📋 Copy JSON</button>
        {msg && <span className="msg">{msg}</span>}
      </div>

      <h2>Song map <small>16 bars, then it loops. Each block of 4 bars plays one section over the 4-chord progression. Hover a block for what it does.</small></h2>
      <div className="songmap">
        {Array.from({ length: 16 }, (_, b) => {
          const sec = track.sections[Math.floor(b / 4)];
          const c = b % 4;
          return (
            <div key={b} className={`bar sec-${sec}${bar === b ? " now" : ""}`} title={SECTION_INFO[sec]}>
              <span className="sec">{c === 0 ? sec : ""}</span>
              <span className="chord">{chordLabel(track.roots[c], track.shapes[c])}</span>
            </div>
          );
        })}
      </div>

      <div className="cols">
        <section>
          <h2>Sections</h2>
          {track.sections.map((sec, i) => (
            <div key={i} className="row">
              <span className="lbl">Bars {i * 4 + 1}–{i * 4 + 4}</span>
              <select value={sec} onChange={(e) => edit((t) => { t.sections[i] = e.target.value; })}>
                {Object.keys(SECTION_INFO).map((k) => <option key={k}>{k}</option>)}
              </select>
            </div>
          ))}
        </section>
        <section>
          <h2>Chords</h2>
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
                  onClick={() => edit((t) => { t.bass[ci] = t.bass[ci] === iv ? null : iv; })} />
              )),
            ])}
          </div>
          <button className="small" onClick={() => edit((t) => { delete t.bass; })}>Remove bass line</button>
        </div>
      ) : (
        <button onClick={() => edit((t) => { t.bass = [...DEFAULT_BASS]; })}>＋ Add a bass line</button>
      )}

      <h2>Hook <small>Two bars of 16th notes. Rows are the notes of the current chord (4 = highest). Played two octaves up in "drop" sections.</small></h2>
      <div className="grid-wrap">
        <div className="grid hook" style={{ gridTemplateColumns: `70px repeat(32, 1fr)` }}>
          {[3, 2, 1, 0].map((tone) => [
            <div key={"l" + tone} className="rowlbl">Note {tone + 1}</div>,
            ...track.hook.map((v, ci) => (
              <button key={tone + "-" + ci}
                className={`cell hookcell${v === tone ? " on" : ""}${ci % 4 === 0 ? " beat" : ""}${ci === 16 ? " barline" : ""}${hookCol === ci ? " now" : ""}`}
                onClick={() => edit((t) => { t.hook[ci] = t.hook[ci] === tone ? -1 : tone; })} />
            )),
          ])}
        </div>
      </div>

      <h2>Track data <small>Copy this into <code>src/game/tracks.js</code> to make it permanent for everyone.</small></h2>
      <textarea readOnly value={json} rows={12} onFocus={(e) => e.target.select()} />
    </div>
  );
}
