import { useRef } from "react";
import { CANVAS_W, CANVAS_H } from "../game/config.js";
import { update, cellAt, plant, recall, collectAt } from "../game/engine.js";
import { render } from "../game/render.js";
import { useGameLoop } from "../hooks/useGameLoop.js";

// Owns the canvas: steps the engine, draws, and turns clicks into game actions.
export default function GameCanvas({ stateRef, selected, setSelected, paused, onTick }) {
  const canvasRef = useRef(null);
  const hover = useRef(null);
  const sinceSnap = useRef(0);

  useGameLoop((dt) => {
    const st = stateRef.current;
    if (!paused) update(st, dt);
    const ctx = canvasRef.current?.getContext("2d");
    if (ctx) render(ctx, st, { selected, hover: hover.current });
    sinceSnap.current += dt;
    if (sinceSnap.current > 0.1) { sinceSnap.current = 0; onTick(); }
  });

  const toBoard = (e) => {
    const r = canvasRef.current.getBoundingClientRect();
    return { x: (e.clientX - r.left) * (CANVAS_W / r.width), y: (e.clientY - r.top) * (CANVAS_H / r.height) };
  };

  const onPointerDown = (e) => {
    if (e.button === 2 || paused) return;
    const st = stateRef.current;
    const p = toBoard(e);
    if (collectAt(st, p.x, p.y)) return;
    const cell = cellAt(p.x, p.y);
    if (!cell) { setSelected(null); return; }
    if (selected === "recall") { recall(st, cell.r, cell.c); setSelected(null); }
    else if (selected && plant(st, selected, cell.r, cell.c)) setSelected(null);
    onTick();
  };

  const onContextMenu = (e) => {
    e.preventDefault();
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
      onPointerMove={(e) => { hover.current = toBoard(e); }}
      onPointerLeave={() => { hover.current = null; }}
      onContextMenu={onContextMenu}
    />
  );
}
