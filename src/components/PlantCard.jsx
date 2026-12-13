import { useEffect, useRef } from "react";
import { drawPlant } from "../game/render.js";

// A clickable card with a live drawing of the plant on it.
export default function PlantCard({ type, def, selected, affordable, onPick }) {
  const ref = useRef(null);
  useEffect(() => {
    let id;
    const draw = (now) => {
      const ctx = ref.current?.getContext("2d");
      if (ctx) {
        ctx.clearRect(0, 0, 64, 64);
        drawPlant(ctx, type, 32, 30, 0.7, now / 1000);
      }
      id = requestAnimationFrame(draw);
    };
    id = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(id);
  }, [type]);

  return (
    <button
      className={`card${selected ? " selected" : ""}${affordable ? "" : " poor"}`}
      onPointerDown={onPick}
      title={`${def.name} (${def.hotkey})`}
    >
      <canvas ref={ref} width={64} height={64} />
      <span className="card-text">
        <span className="cost">{def.cost}</span>
        <span className="name">{def.name}</span>
        <span className="blurb">{def.blurb}</span>
      </span>
    </button>
  );
}
