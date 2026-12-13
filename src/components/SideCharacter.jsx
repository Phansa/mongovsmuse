import { useEffect, useRef } from "react";
import { drawLeafPlant, drawMuse } from "../game/sprites.js";

// A big animated character beside the board with a speech bubble.
export default function SideCharacter({ who, quote, line }) {
  const ref = useRef(null);
  useEffect(() => {
    let id;
    const muse = { type: "mega", x: 0, y: 0, hp: 1, maxHp: 1, flash: 0, phase: 0, attacking: true, slowed: 0 };
    const draw = (now) => {
      const c = ref.current;
      const ctx = c?.getContext("2d");
      if (ctx) {
        const t = now / 1000;
        ctx.clearRect(0, 0, c.width, c.height);
        ctx.save();
        if (who === "mongo") {
          drawLeafPlant(ctx, c.width / 2, c.height / 2, 2.6, t, false);
        } else {
          // looming: slow breathing scale, occasional glitch jolt
          const loom = 2.3 + Math.sin(t * 1.5) * 0.08;
          const jolt = Math.random() < 0.04 ? (Math.random() - 0.5) * 10 : 0;
          ctx.translate(c.width / 2 + jolt, c.height / 2 + 10);
          ctx.scale(loom, loom);
          muse.phase = t;
          drawMuse(ctx, muse);
        }
        ctx.restore();
      }
      id = requestAnimationFrame(draw);
    };
    id = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(id);
  }, [who]);

  return (
    <aside className={`side ${who}`}>
      <div key={line || quote} className={`bubble${line ? " talking" : ""}`}>{line || quote}</div>
      <canvas ref={ref} width={220} height={300} />
    </aside>
  );
}
