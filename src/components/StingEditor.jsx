import { useEffect, useRef, useState } from "react";
import { CUTSCENES, NAMES } from "../game/cutscenes.js";
import { CAMPAIGN } from "../game/levels.js";
import { EMOTIONS, EMOTION_IDS, loadStingEdits, saveStingEdits, stingFor, tuneOf } from "../game/stings.js";
import { playSting, stopSting, getVolumes, setSfxVolume } from "../game/audio.js";
import "./TrackEditor.css";
import "./StingEditor.css";

// Every campaign cutscene in story order, grouped by act, built from the level list so
// new levels' cutscenes show up here on their own. Scenes no level uses go under "Other".
function sceneGroups() {
  const groups = [], used = new Set();
  CAMPAIGN.forEach((lv, n) => {
    const act = `Act ${lv.act === 2 ? "II" : "I"}`;
    let g = groups.find((x) => x.act === act);
    if (!g) groups.push(g = { act, scenes: [] });
    for (const key of ["intro", "outro"]) {
      const id = lv[key];
      if (!id || !CUTSCENES[id] || used.has(id)) continue;
      used.add(id);
      g.scenes.push([id, `Level ${n + 1}: ${lv.title}${key === "outro" ? " (after the level)" : ""}`]);
    }
  });
  const rest = Object.keys(CUTSCENES).filter((id) => !used.has(id));
  if (rest.length) groups.push({ act: "Other", scenes: rest.map((id) => [id, id]) });
  return groups;
}
const SCENE_GROUPS = sceneGroups();

// Review page for cutscene stings (?stings): audition every line with its sound,
// change or mute it, and tune each emotion. Changes are saved in this browser.
export default function StingEditor() {
  const [edits, setEdits] = useState(loadStingEdits);
  const [playing, setPlaying] = useState(null); // "scene:index" being shown
  const [walk, setWalk] = useState(null); // scene id being played through
  const [sfx, setSfx] = useState(getVolumes().sfx);
  const [copied, setCopied] = useState("");
  const timer = useRef(null);

  const update = (fn) => setEdits((e) => { const n = fn({ lines: { ...e.lines }, tune: { ...e.tune } }); saveStingEdits(n); return n; });
  const setLine = (scene, i, value) => update((e) => {
    const k = `${scene}:${i}`;
    const def = CUTSCENES[scene][i].sting || "none";
    if (value === def) delete e.lines[k]; else e.lines[k] = value;
    return e;
  });
  const setTune = (emo, field, v) => update((e) => {
    const t = { ...tuneOf(e, emo), [field]: v };
    if (t.vol === 1 && t.pitch === 0) delete e.tune[emo]; else e.tune[emo] = t;
    return e;
  });

  const playLine = (scene, i) => {
    setPlaying(`${scene}:${i}`);
    const st = stingFor(CUTSCENES[scene][i], scene, i, edits);
    if (st) playSting(st.emotion, { ...st, loud: true }); else stopSting();
  };
  const stopWalk = () => { clearTimeout(timer.current); setWalk(null); setPlaying(null); stopSting(); };
  // play a whole scene: each line in turn, with its sting, at about reading pace
  const walkScene = (scene) => {
    stopWalk();
    setWalk(scene);
    const beats = CUTSCENES[scene];
    const go = (i) => {
      if (i >= beats.length) { setWalk(null); setPlaying(null); return; }
      playLine(scene, i);
      document.getElementById(`line-${scene}-${i}`)?.scrollIntoView({ block: "nearest", behavior: "smooth" });
      timer.current = setTimeout(() => go(i + 1), Math.max(1800, beats[i].text.length * 40));
    };
    go(0);
  };
  useEffect(() => () => clearTimeout(timer.current), []);

  const changes = Object.keys(edits.lines).length + Object.keys(edits.tune).length;
  const copy = async () => {
    const text = JSON.stringify(edits, null, 1);
    try { await navigator.clipboard.writeText(text); setCopied("Copied! Paste it to Claude to make it the default."); }
    catch { setCopied(text); }
  };

  return (
    <div className="editor stings">
      <header className="hero">
        <div>
          <div className="kicker"><span className="mongo">MONGO</span> vs <span className="muse">MUSE</span></div>
          <h1>Cutscene Sounds</h1>
          <p>Each emotion has a short sound. Lines with an emotion play it as they appear in a cutscene. Click ▶ to hear a line, pick another emotion or "None" to change it.</p>
        </div>
        <div className="links"><a className="back" href="./">← Back to the game</a> <a href="?editor">Song Studio</a></div>
      </header>

      <div className="toolbar row">
        <span>Effects volume</span>
        <input type="range" min="0" max="100" value={Math.round(sfx * 100)} onChange={(e) => { const v = e.target.value / 100; setSfx(v); setSfxVolume(v); }} aria-label="Effects volume" />
        <span className="msg">{changes ? `${changes} change${changes > 1 ? "s" : ""} saved in this browser (the game here uses them too).` : "Showing the defaults."}</span>
        <button onClick={copy} disabled={!changes}>Copy my changes</button>
        <button onClick={() => { if (confirmReset()) { saveStingEdits({ lines: {}, tune: {} }); setEdits({ lines: {}, tune: {} }); } }} disabled={!changes}>Reset all</button>
      </div>
      {copied && <textarea readOnly rows={copied.startsWith("{") ? 6 : 1} value={copied} onFocus={(e) => e.target.select()} />}

      <h2>Emotions <small>tune the sound for every line that uses it</small></h2>
      <div className="emotions">
        {EMOTION_IDS.map((emo) => {
          const e = EMOTIONS[emo], t = tuneOf(edits, emo);
          return (
            <div key={emo} className="emo" style={{ borderColor: e.color }}>
              <div className="emo-top">
                <button className="play" onClick={() => playSting(emo, { ...t, loud: true })} aria-label={`Play ${e.label}`}>▶</button>
                <b style={{ color: e.color }}>{e.label}</b>
              </div>
              <div className="about">{e.about}</div>
              <label>Volume {Math.round(t.vol * 100)}%
                <input type="range" min="0" max="200" step="5" value={Math.round(t.vol * 100)} onChange={(ev) => setTune(emo, "vol", ev.target.value / 100)} /></label>
              <label>Pitch {t.pitch > 0 ? "+" : ""}{t.pitch}
                <input type="range" min="-12" max="12" value={t.pitch} onChange={(ev) => setTune(emo, "pitch", +ev.target.value)} /></label>
            </div>
          );
        })}
      </div>

      {SCENE_GROUPS.map(({ act, scenes }) => (
        <section key={act}>
          <h2>{act}</h2>
          {scenes.map(([scene, label]) => (
            <div key={scene} className="scene">
              <div className="scene-head">
                <b>{label}</b> <span className="sid">{scene}</span>
                {walk === scene ? <button onClick={stopWalk}>■ Stop</button> : <button onClick={() => walkScene(scene)}>▶ Play scene</button>}
              </div>
              {CUTSCENES[scene].map((beat, i) => {
                const k = `${scene}:${i}`;
                const value = edits.lines[k] ?? (beat.sting || "none");
                const changed = k in edits.lines;
                const color = EMOTIONS[value]?.color;
                return (
                  <div key={i} id={`line-${scene}-${i}`} className={`line${playing === k ? " now" : ""}${value === "none" ? " quiet" : ""}`} style={color ? { borderLeftColor: color } : undefined}>
                    <button className="play" onClick={() => playLine(scene, i)} aria-label="Play line">▶</button>
                    <span className="who">{NAMES[beat.who] || (beat.who === "narrator" ? "Narrator" : beat.who)}</span>
                    <span className="text">{beat.text}</span>
                    <select value={value} onChange={(e) => { setLine(scene, i, e.target.value); const v = e.target.value; if (v !== "none") playSting(v, { ...tuneOf(edits, v), loud: true }); }} style={color ? { color } : undefined}>
                      <option value="none">None</option>
                      {EMOTION_IDS.map((emo) => <option key={emo} value={emo}>{EMOTIONS[emo].label}</option>)}
                    </select>
                    {changed ? <button className="undo" title={`Back to the draft: ${EMOTIONS[beat.sting]?.label || "None"}`} onClick={() => setLine(scene, i, beat.sting || "none")}>↺</button> : <span className="undo" />}
                  </div>
                );
              })}
            </div>
          ))}
        </section>
      ))}
    </div>
  );
}

const confirmReset = () => window.confirm("Put every line and emotion back to the defaults?");
