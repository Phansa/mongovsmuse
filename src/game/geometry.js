import { CANVAS_W, CANVAS_H } from "./config.js";

// Convert a page (client) position into board coordinates for this canvas.
export function clientToBoard(canvas, p) {
  if (!canvas) return null;
  const r = canvas.getBoundingClientRect();
  return { x: (p.x - r.left) * (CANVAS_W / r.width), y: (p.y - r.top) * (CANVAS_H / r.height) };
}
