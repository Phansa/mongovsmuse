import { useEffect, useRef } from "react";
import { drawMuse, mouthOpen } from "../game/sprites.js";

// Level 10: an allied Muse pops up on the left of the board now and then to say where it's
// charging. A framed portrait (the Muse facing right, talking) with a speech bubble.
export default function AllyPortrait({ portrait }) {
  const ref = useRef(null);
  useEffect(() => {
    if (!portrait) return;
    let id;
    const start = performance.now() / 1000;
    const talkFor = Math.min(3.2, 0.6 + portrait.text.length * 0.05);
    const draw = (ms) => {
      const c = ref.current, ctx = c?.getContext("2d");
      if (ctx) {
        const t = ms / 1000;
        ctx.clearRect(0, 0, c.width, c.height);
        ctx.save();
        const arch = portrait.who === "overseer"; // the Architect, golden
        ctx.translate(c.width / 2, c.height / 2 + (arch ? 44 : 30));
        ctx.scale(arch ? -1.35 : -2.1, arch ? 1.35 : 2.1); // face right, toward the lanes
        drawMuse(ctx, { type: portrait.who, golden: arch, x: 0, y: 0, hp: 1, maxHp: 1, flash: 0, phase: t, attacking: false, slowed: 0, noBar: true,
          talk: t - start < talkFor ? mouthOpen(t) : 0 });
        ctx.restore();
      }
      id = requestAnimationFrame(draw);
    };
    id = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(id);
  }, [portrait?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!portrait) return null;
  return (
    <div className={`ally-portrait${portrait.who === "overseer" ? " golden" : ""}`} key={portrait.id} aria-live="polite">
      <div className="ally-frame">
        <canvas ref={ref} width={120} height={120} />
        <span className="ally-name">{portrait.name}</span>
      </div>
      <div className="ally-bubble">{portrait.text}</div>
    </div>
  );
}
