import { useRef } from "react";
import { clientToBoard } from "../game/geometry.js";
import { CANVAS_W, CANVAS_H } from "../game/config.js";
import { update, cellAt, plant, recall, collectAt, hackRack } from "../game/engine.js";
import { render } from "../game/render.js";
import { play, setIntensity } from "../game/audio.js";
import { useGameLoop } from "../hooks/useGameLoop.js";

// Owns the canvas: steps the engine, draws, and turns clicks into game actions.
export default function GameCanvas({ stateRef, canvasRef, pointerRef, selected, setSelected, paused, speed = 1, onTick, onEvents, beforeStep, handsOff, onBoardTap }) {
  const sinceSnap = useRef(0);

  useGameLoop((dt) => {
    const st = stateRef.current;
    // At 2x the simulation runs two normal-sized steps per frame, so collisions stay accurate.
    if (!paused) for (let i = 0; i < speed; i++) { if (!st.demo) beforeStep?.(dt); update(st, dt); }
    if (st.events.length) { play(st.events); onEvents?.(st.events); st.events.length = 0; }
    setIntensity(st.muses.length > 0 ? 1 : 0);
    const ctx = canvasRef.current?.getContext("2d");
    // Hover is computed every frame from the latest pointer position, so the
    // snapped preview tracks the cursor even while dragging from a card.
    const hover = pointerRef.current ? clientToBoard(canvasRef.current, pointerRef.current) : null;
    if (ctx) render(ctx, st.demo ? st.demo.sim : st, st.demo ? {} : { selected, hover });
    sinceSnap.current += dt;
    if (sinceSnap.current > 0.1) { sinceSnap.current = 0; onTick(); }
  });

  const toBoard = (e) => clientToBoard(canvasRef.current, { x: e.clientX, y: e.clientY });

  const onPointerDown = (e) => {
    if (e.button === 2 || paused) return;
    // hands-off modes: the gardener plants, but Act III lets a tap dispel or send help to a lane
    if (handsOff) { if (onBoardTap) onBoardTap(toBoard(e), selected); return; }
    const st = stateRef.current;
    const p = toBoard(e);
    if (collectAt(st, p.x, p.y)) return;
    const cell = cellAt(p.x, p.y);
    if (!cell) { setSelected(null); return; }
    if (selected === "recall") { recall(st, cell.r, cell.c); setSelected(null); }
    else if (!selected && hackRack(st, cell.r, cell.c)) { /* level 9: a tapped server rack is hacked */ }
    else if (selected && plant(st, selected, cell.r, cell.c)) setSelected(null);
    onTick();
  };

  const onContextMenu = (e) => {
    e.preventDefault();
    if (handsOff) return;
    const p = toBoard(e);
    const cell = cellAt(p.x, p.y);
    if (cell) { recall(stateRef.current, cell.r, cell.c); onTick(); }
  };

  return (
    <canvas
      ref={canvasRef}
      className="board"
      width={CANVAS_W}
      height={CANVAS_H}
      onPointerDown={onPointerDown}
      onContextMenu={onContextMenu}
    />
  );
}
