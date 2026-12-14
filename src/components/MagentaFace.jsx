import { useEffect, useRef } from "react";
import { drawMagentaTV, mouthOpen } from "../game/sprites.js";

// Magenta, the AI gardener, as a little animated TV (see drawMagentaTV for the moods).
// size: CSS pixels across; talking: move the mouth; sync: 0-1, the hive's glitches (Act III).
export default function MagentaFace({ mood = "happy", size = 56, talking = false, sync = 0, className = "", title }) {
  const ref = useRef(null);
  const props = useRef({ mood, talking, sync });
  props.current = { mood, talking, sync };
  useEffect(() => {
    let id;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const c = ref.current;
    c.width = Math.round(size * dpr); c.height = Math.round(size * dpr);
    const draw = (ms) => {
      const ctx = c.getContext("2d"), t = ms / 1000, p = props.current;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, c.width, c.height);
      // the TV with its antennas is about 116 wide and 120 tall
      const s = (c.width / 124);
      drawMagentaTV(ctx, c.width / 2, c.height * 0.58, s, t, { mood: p.mood, talk: p.talking ? mouthOpen(t) : 0, sync: p.sync });
      id = requestAnimationFrame(draw);
    };
    id = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(id);
  }, [size]);
  return <canvas ref={ref} className={`magenta-face ${className}`} style={{ width: size, height: size }} role="img" aria-label={title || `Magenta looks ${mood}`} title={title} />;
}
