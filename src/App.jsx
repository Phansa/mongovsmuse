import { useCallback, useEffect, useRef, useState } from "react";
import { createState, musesLeft, update, cellAt, plant, recall, cooldownLeft } from "./game/engine.js";
import { clientToBoard } from "./game/geometry.js";
import { drawPlant } from "./game/render.js";
import { PLANTS } from "./game/config.js";
import GameCanvas from "./components/GameCanvas.jsx";
import Hud from "./components/Hud.jsx";
import Overlay from "./components/Overlay.jsx";
import SideCharacter from "./components/SideCharacter.jsx";
import { MONGO_LINES, MONGO_EVENTS, MUSE_LINES, MUSE_EVENTS, pick } from "./game/quotes.js";
import { getVolumes, setMusicVolume, setSfxVolume, unlock, isMuted, setMuted, restartMusic, setTempoScale, trackName, nextTrack, isShuffle, setShuffle } from "./game/audio.js";
import "./App.css";

function snapshot(st) {
  const lastT = st.schedule[st.schedule.length - 1].t;
  return {
    dew: st.dew,
    left: musesLeft(st),
    status: st.status,
    progress: Math.min(1, st.time / lastT),
    countdown: Math.max(0, Math.ceil(st.schedule[0].t - st.time)),
    checkpointAt: st.checkpoint.t / lastT,
    phase: st.checkpoint.phase,
    surgeIn: Math.max(0, Math.ceil(st.checkpoint.t - st.time)),
    track: trackName(),
    cooldowns: Object.fromEntries(Object.entries(PLANTS).map(([k, d]) => {
      const left = cooldownLeft(st, k);
      return [k, d.cooldown && left > 0 ? { left, frac: left / d.cooldown } : null];
    })),
  };
}

export default function App() {
  const stateRef = useRef(null);
  if (!stateRef.current) stateRef.current = createState();
  const [snap, setSnap] = useState(() => snapshot(stateRef.current));
  const [selected, setSelected] = useState(null);
  const [paused, setPaused] = useState(false);
  // Start screen: "Begin?" until Space/tap, then a quick "Start!" flash.
  const [intro, setIntro] = useState("begin"); // begin | start | null
  const introRef = useRef("begin");
  useEffect(() => { introRef.current = intro; }, [intro]);
  const startTimer = useRef(null);
  const begin = useCallback(() => {
    if (introRef.current !== "begin") return;
    unlock();
    introRef.current = "start";
    setIntro("start");
    clearTimeout(startTimer.current);
    startTimer.current = setTimeout(() => { introRef.current = null; setIntro(null); }, 900);
  }, []);
  const [muted, setMutedState] = useState(isMuted());
  const [speed, setSpeed] = useState(1);
  const [vols, setVols] = useState(getVolumes);
  const changeVol = (kind, v) => {
    unlock();
    if (kind === "music") setMusicVolume(v); else setSfxVolume(v);
    setVols(getVolumes());
  };
  useEffect(() => { setTempoScale(speed); }, [speed]);
  const [shuffle, setShuffleState] = useState(isShuffle());
  const toggleShuffle = () => { setShuffle(!isShuffle()); setShuffleState(isShuffle()); };
  const skipTrack = () => { unlock(); nextTrack(); onTick(); };
  const toggleMute = () => { setMuted(!isMuted()); setMutedState(isMuted()); };

  const onTick = useCallback(() => setSnap(snapshot(stateRef.current)), []);

  // ---- Side characters talking ----
  const [lines, setLines] = useState({ mongo: null, muse: null });
  const talk = useRef({ mongo: { last: null, at: -99, timer: null }, muse: { last: null, at: -99, timer: null } });
  const say = useCallback((who, list, { minGap = 0, hold = 3.5 } = {}) => {
    const now = performance.now() / 1000;
    const tk = talk.current[who];
    if (now - tk.at < minGap) return;
    const line = pick(list, tk.last);
    tk.last = line; tk.at = now;
    setLines((l) => ({ ...l, [who]: line }));
    clearTimeout(tk.timer);
    tk.timer = setTimeout(() => setLines((l) => ({ ...l, [who]: null })), hold * 1000);
  }, []);
  const onEvents = useCallback((events) => {
    for (const e of events) {
      if (MONGO_EVENTS[e]) say("mongo", MONGO_EVENTS[e], { hold: 4 });
      else if (MUSE_EVENTS[e]) say("muse", MUSE_EVENTS[e], { hold: 4 });
      else if (e === "surge") say("muse", MUSE_LINES, { hold: 3 });
      else if (e === "poof") say("mongo", MONGO_LINES, { minGap: 7 });
      else if (e === "plant" && Math.random() < 0.35) say("mongo", MONGO_LINES, { minGap: 10 });
    }
    if (events.includes("won")) say("muse", ["Escalating this to leadership..."], { hold: 6 });
  }, [say]);
  // during the surge (and the final push) the Muse keeps rotating through taunts
  useEffect(() => {
    const busy = snap.status === "playing" && (snap.phase === "surge" || snap.progress >= 0.95);
    if (!busy) return;
    const id = setInterval(() => say("muse", MUSE_LINES, { hold: 3 }), 3200);
    return () => clearInterval(id);
  }, [snap.status, snap.phase, snap.progress >= 0.95, say]);

  // ---- Drag and drop from the cards ----
  // Press a card and drag straight onto a tile; or tap a card, then tap a tile.
  const canvasRef = useRef(null);
  const pointerRef = useRef(null); // latest pointer position (client coords)
  const ghostRef = useRef(null);
  const drag = useRef(null);
  const selectedRef = useRef(null);
  selectedRef.current = selected;

  const moveGhost = (x, y) => {
    const g = ghostRef.current;
    if (!g) return;
    g.style.transform = `translate(${x - 40}px, ${y - 44}px)`;
    // Over the board, the snapped preview in the tile takes over.
    const b = clientToBoard(canvasRef.current, { x, y });
    g.style.opacity = b && cellAt(b.x, b.y) ? "0" : "0.9";
  };

  const onPick = (e, key) => {
    if (e.button === 2) return;
    if (PLANTS[key] && cooldownLeft(stateRef.current, key) > 0) { e.preventDefault(); return; }
    e.preventDefault();
    unlock();
    drag.current = { key, x: e.clientX, y: e.clientY, moved: false, wasSelected: selectedRef.current === key };
    pointerRef.current = { x: e.clientX, y: e.clientY };
    setSelected(key);
    const g = ghostRef.current;
    if (g) {
      const ctx = g.getContext("2d");
      ctx.clearRect(0, 0, g.width, g.height);
      if (PLANTS[key]) drawPlant(ctx, key, 40, 48, 1, 0);
      else { ctx.font = "40px sans-serif"; ctx.textAlign = "center"; ctx.fillStyle = "#ffb0c8"; ctx.fillText("↩", 40, 58); }
      g.style.display = "none";
    }
  };

  useEffect(() => {
    const onMove = (e) => {
      pointerRef.current = { x: e.clientX, y: e.clientY };
      const d = drag.current;
      if (!d) return;
      if (!d.moved && Math.hypot(e.clientX - d.x, e.clientY - d.y) > 6) {
        d.moved = true;
        if (ghostRef.current) ghostRef.current.style.display = "block";
      }
      if (d.moved) moveGhost(e.clientX, e.clientY);
    };
    const onUp = (e) => {
      const d = drag.current;
      if (!d) return;
      drag.current = null;
      if (ghostRef.current) ghostRef.current.style.display = "none";
      if (!d.moved) {
        // A tap on a card: toggle it, then tap a tile to place.
        if (d.wasSelected) setSelected(null);
        return;
      }
      const b = clientToBoard(canvasRef.current, { x: e.clientX, y: e.clientY });
      const cell = b && cellAt(b.x, b.y);
      const st = stateRef.current;
      if (cell) {
        if (d.key === "recall") recall(st, cell.r, cell.c);
        else plant(st, d.key, cell.r, cell.c);
      }
      setSelected(null);
      onTick();
    };
    const onLeave = () => { if (!drag.current) pointerRef.current = null; };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    document.addEventListener("pointerleave", onLeave);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      document.removeEventListener("pointerleave", onLeave);
    };
  }, [onTick]);
  const restart = () => {
    stateRef.current = createState();
    setSelected(null);
    setPaused(false);
    clearTimeout(startTimer.current);
    introRef.current = "begin";
    setIntro("begin");
    restartMusic();
    onTick();
  };

  useEffect(() => {
    // Browsers only allow sound after a click or key press.
    const wake = () => unlock();
    window.addEventListener("pointerdown", wake);
    const onKey = (e) => {
      unlock();
      if (e.key === "n" || e.key === "N") nextTrack();
      else if (e.key === "f" || e.key === "F") setSpeed((v) => (v === 1 ? 2 : 1));
      else if (e.key === "m" || e.key === "M") { setMuted(!isMuted()); setMutedState(isMuted()); }
      else if (/^[1-9]$/.test(e.key) && Object.keys(PLANTS)[e.key - 1]) setSelected(Object.keys(PLANTS)[e.key - 1]);
      else if (e.key === "Escape") setSelected(null);
      else if (e.key === " " && introRef.current) { e.preventDefault(); begin(); }
      else if (e.key === "p" || e.key === " ") { e.preventDefault(); if (!introRef.current) setPaused((p) => !p); }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", wake);
    };
  }, [begin]);

  // For quick testing from the browser console.
  useEffect(() => { window.__mongo = { stateRef, update }; }, []);

  return (
    <main>
      <header>
        <h1><span className="mongo">MONGO</span> vs <span className="muse">MUSE</span></h1>
        <p>Drag a Mongo plant onto a tile (or tap a card, then a tile), and tap the glowing dew drops. Don&apos;t let the Muses reach the Grove!</p>
      </header>
      <div className="stage">
      <SideCharacter who="mongo" quote="MongoDB is web scale" line={lines.mongo} />
      <div className="game">
        <Hud snap={snap} selected={selected} onPick={onPick} />
        <div className={`board-wrap${snap.phase === "surge" && snap.status === "playing" ? " surging" : ""}`}>
          <GameCanvas
            stateRef={stateRef}
            canvasRef={canvasRef}
            pointerRef={pointerRef}
            selected={selected}
            setSelected={setSelected}
            paused={paused || intro !== null}
            speed={speed}
            onTick={onTick}
            onEvents={onEvents}
          />
          {snap.status === "playing" && (snap.phase === "warning" || snap.phase === "surge") && (
            <div className={`banner ${snap.phase}`}>
              {snap.phase === "warning" ? `Checkpoint! A huge wave of Muses arrives in ${snap.surgeIn}…` : "MUSE SURGE!"}
            </div>
          )}
          {intro && snap.status === "playing" && (
            <div className={`intro ${intro}`} onPointerDown={begin}>
              {intro === "begin" ? (
                <>
                  <div className="intro-word">Begin?</div>
                  <div className="intro-hint">Space to start</div>
                </>
              ) : (
                <div className="intro-word">Start!</div>
              )}
            </div>
          )}
          <Overlay status={snap.status} paused={paused} onRestart={restart} onResume={() => setPaused(false)} />
        </div>
        <div className="controls">
          <button onClick={() => setPaused((p) => !p)} disabled={snap.status !== "playing" || intro !== null}>
            {paused ? "Resume" : "Pause"}
          </button>
          <button onClick={() => setSpeed((v) => (v === 1 ? 2 : 1))} aria-pressed={speed === 2} className={speed === 2 ? "on" : ""} title="Fast forward (F)">
            {speed === 2 ? "⏩ 2x" : "▶ 1x"}
          </button>
          <button onClick={restart}>Restart</button>
          <button onClick={toggleMute} aria-pressed={muted}>{muted ? "🔇 Sound off" : "🔊 Sound on"}</button>
          <span className="volumes">
            <label title="Music volume">🎵
              <input type="range" min="0" max="100" value={Math.round(vols.music * 100)} onChange={(e) => changeVol("music", e.target.value / 100)} aria-label="Music volume" />
            </label>
            <label title="Effects volume">💥
              <input type="range" min="0" max="100" value={Math.round(vols.sfx * 100)} onChange={(e) => changeVol("sfx", e.target.value / 100)} aria-label="Effects volume" />
            </label>
          </span>
          <span className="now-playing">♪ {snap.track}</span>
          <button onClick={skipTrack} title="Next track (N)">⏭ Next</button>
          <button onClick={toggleShuffle} aria-pressed={shuffle} className={shuffle ? "on" : ""}>🔀 Shuffle {shuffle ? "on" : "off"}</button>
        </div>
      </div>
      <SideCharacter who="muse" quote="Muse is enterprise scale" line={lines.muse} />
      </div>
      <canvas ref={ghostRef} className="ghost" width={80} height={88} />
      <footer>Keys: 1 to 6 pick plants, Esc cancels, Space starts and pauses, M mutes, N skips the song, F toggles 2x speed. Right-click or Recall removes a plant for half its dew back. · <a href="?editor" style={{ color: "#8fffe6" }}>🎛 Song editor</a></footer>
    </main>
  );
}
