import { useEffect, useRef } from "react";
import { drawLeafPlant, drawMuse, drawMagentaTV, mouthOpen } from "../game/sprites.js";

// A big animated character beside the board with a speech bubble.
export default function SideCharacter({ who, quote, line }) {
  const ref = useRef(null);
  // talk for about as long as the line takes to say
  const talkUntil = useRef(0);
  useEffect(() => {
    if (line) talkUntil.current = performance.now() / 1000 + Math.min(3.2, 0.5 + line.length * 0.055);
  }, [line]);
  useEffect(() => {
    let id;
    const muse = { type: who === "tusker" ? "bull" : "mega", noBar: true, x: 0, y: 0, hp: 1, maxHp: 1, flash: 0, phase: 0, attacking: true, slowed: 0 };
    const draw = (now) => {
      const c = ref.current;
      const ctx = c?.getContext("2d");
      if (ctx) {
        const t = now / 1000;
        ctx.clearRect(0, 0, c.width, c.height);
        ctx.save();
        const talk = t < talkUntil.current ? mouthOpen(t) : 0;
        if (who === "mongo") {
          const bob = talk > 0 ? Math.abs(Math.sin(t * 6)) * 2.5 : 0;
          drawLeafPlant(ctx, c.width / 2, c.height / 2 - bob, 2.6, t, false, talk);
        } else if (who === "magenta") {
          // Magenta, the AI gardener: its TV floating in place, grinning
          const bob = Math.sin(t * 1.8) * 5;
          drawMagentaTV(ctx, c.width / 2, c.height / 2 + 20 + bob, 1.55, t, { talk });
        } else if (who === "oracle") {
          // the Oracle hovering in place, crystal ball flaring while she speaks
          const bob = Math.sin(t * 1.4) * 4;
          ctx.translate(c.width / 2 + 24, c.height / 2 + 50 + bob);
          ctx.scale(1.35, 1.35);
          drawMuse(ctx, { type: "oracle", noBar: true, x: 0, y: 0, hp: 1, maxHp: 1, flash: 0, phase: t, attacking: talk > 0, slowed: 0 });
        } else if (who === "tusker") {
          // a Bull Tusker stomping in place, trunk swinging while it talks
          const loom = 1.75 + Math.sin(t * 1.2) * 0.04;
          const stomp = Math.abs(Math.sin(t * 2.4)) * 4;
          ctx.translate(c.width / 2 + 18, c.height / 2 + 30 - stomp);
          ctx.scale(loom, loom);
          muse.phase = t; muse.attacking = talk > 0;
          drawMuse(ctx, muse);
        } else {
          // looming: slow breathing scale, occasional glitch jolt
          const loom = 2.3 + Math.sin(t * 1.5) * 0.08;
          const jolt = Math.random() < 0.04 ? (Math.random() - 0.5) * 10 : 0;
          ctx.translate(c.width / 2 + jolt, c.height / 2 + 10);
          ctx.scale(loom, loom);
          muse.phase = t;
          muse.talk = talk;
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
    <aside className={`side ${who}${who === "tusker" || who === "oracle" || who === "magenta" ? " muse" : ""}`}>
      <div key={line || quote} className={`bubble${line ? " talking" : ""}`}>{line || quote}</div>
      <canvas ref={ref} width={220} height={300} />
    </aside>
  );
}
