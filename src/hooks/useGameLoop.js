import { useEffect, useRef } from "react";

// Calls onFrame(dt) every animation frame. dt is in seconds, capped so a
// background tab doesn't cause a huge jump.
export function useGameLoop(onFrame) {
  const cb = useRef(onFrame);
  cb.current = onFrame;
  useEffect(() => {
    let id;
    let last = performance.now();
    const tick = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      cb.current(dt);
      id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, []);
}
