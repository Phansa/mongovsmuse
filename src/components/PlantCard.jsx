import { useEffect, useRef } from "react";
import { drawPlant } from "../game/render.js";

// A clickable card with a live drawing of the plant on it.
export default function PlantCard({ type, def, selected, affordable, cooldown, hotkey, highlight, onPick }) {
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
      className={`card${selected ? " selected" : ""}${!affordable ? " poor" : cooldown ? " cooling" : " ready"}${highlight ? " teach" : ""}`}
      onPointerDown={onPick}
      title={def.cooldown ? `${def.name} (${def.cooldown}s cooldown)` : def.name}
    >
      {hotkey && <span className="hotkey" aria-hidden="true">{hotkey}</span>}
      <canvas ref={ref} width={64} height={64} />
      <span className="card-text">
        <span className={`cost${def.wattCost ? " watt-cost" : ""}`}>{def.wattCost ? `⚡${def.wattCost}` : def.cost}</span>
        <span className="name">{def.name}</span>
        <span className="blurb">{def.blurb}</span>
      </span>
      {cooldown && (
        <span className="cooldown" aria-label={`Ready in ${Math.ceil(cooldown.left)} seconds`}>
          <span className="cooldown-fill" style={{ height: `${cooldown.frac * 100}%` }} />
          <span className="cooldown-num">{Math.ceil(cooldown.left)}s</span>
        </span>
      )}
    </button>
  );
}
