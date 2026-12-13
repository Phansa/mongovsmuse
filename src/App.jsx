import { useCallback, useEffect, useRef, useState } from "react";
import { createState, musesLeft, update } from "./game/engine.js";
import GameCanvas from "./components/GameCanvas.jsx";
import Hud from "./components/Hud.jsx";
import Overlay from "./components/Overlay.jsx";
import { unlock, isMuted, setMuted, restartMusic } from "./game/audio.js";
import "./App.css";

function snapshot(st) {
  const lastT = st.schedule[st.schedule.length - 1].t;
  return {
    dew: st.dew,
    left: musesLeft(st),
    status: st.status,
    progress: Math.min(1, st.time / lastT),
    countdown: Math.max(0, Math.ceil(st.schedule[0].t - st.time)),
  };
}

export default function App() {
  const stateRef = useRef(null);
  if (!stateRef.current) stateRef.current = createState();
  const [snap, setSnap] = useState(() => snapshot(stateRef.current));
  const [selected, setSelected] = useState(null);
  const [paused, setPaused] = useState(false);
  const [muted, setMutedState] = useState(isMuted());
  const toggleMute = () => { setMuted(!isMuted()); setMutedState(isMuted()); };

  const onTick = useCallback(() => setSnap(snapshot(stateRef.current)), []);
  const restart = () => {
    stateRef.current = createState();
    setSelected(null);
    setPaused(false);
    restartMusic();
    onTick();
  };

  useEffect(() => {
    // Browsers only allow sound after a click or key press.
    const wake = () => unlock();
    window.addEventListener("pointerdown", wake);
    const onKey = (e) => {
      unlock();
      if (e.key === "m" || e.key === "M") { setMuted(!isMuted()); setMutedState(isMuted()); }
      else if (e.key === "1") setSelected("leaf");
      else if (e.key === "2") setSelected("pod");
      else if (e.key === "Escape") setSelected(null);
      else if (e.key === "p" || e.key === " ") { e.preventDefault(); setPaused((p) => !p); }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", wake);
    };
  }, []);

  // For quick testing from the browser console.
  useEffect(() => { window.__mongo = { stateRef, update }; }, []);

  return (
    <main>
      <header>
        <h1><span className="mongo">MONGO</span> vs <span className="muse">MUSE</span></h1>
        <p>Pick a Mongo plant, tap a tile to plant it, tap the glowing dew drops. Don&apos;t let the Muses reach the Grove!</p>
      </header>
      <div className="game">
        <Hud snap={snap} selected={selected} setSelected={setSelected} />
        <div className="board-wrap">
          <GameCanvas
            stateRef={stateRef}
            selected={selected}
            setSelected={setSelected}
            paused={paused}
            onTick={onTick}
          />
          <Overlay status={snap.status} paused={paused} onRestart={restart} onResume={() => setPaused(false)} />
        </div>
        <div className="controls">
          <button onClick={() => setPaused((p) => !p)} disabled={snap.status !== "playing"}>
            {paused ? "Resume" : "Pause"}
          </button>
          <button onClick={restart}>Restart</button>
          <button onClick={toggleMute} aria-pressed={muted}>{muted ? "🔇 Sound off" : "🔊 Sound on"}</button>
        </div>
      </div>
      <footer>Keys: 1 and 2 pick plants, Esc cancels, Space pauses, M mutes. Right-click or Recall removes a plant for half its dew back.</footer>
    </main>
  );
}
