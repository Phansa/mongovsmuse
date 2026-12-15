// Golden skins from the Grove shop: a gilded Mongo Leaf and Brace Sprout.
// No imports, so the sprite and render code can read it without a cycle; App.jsx tells it which
// skins are switched on (from the Grove save) and whether Magenta's pink tint is over the screen.
//
// "Always gold": smog levels gray the board and Magenta mode tints the whole screen pink. Smog is
// handled in render.js (the golden plants are cut out of the gray and the smog). Magenta's tint
// is a CSS "color" blend over everything, so here each gold colour is pre-shifted so that, once the
// pink blend lands on top of it, it comes out as the gold we want.

// The normal green look (the colours sprites.js always used).
export const GREEN = {
  leafA: "#7bd65a", leafB: "#55b843", leafMid: "#5cbf4a", vein: "#2f7a2a", stem: "#3f8f3a", pot: "#6b4a2c",
  glow: "#b6ff7a", brace: "#4fc24a", braceGlow: "#b7ff5a", skin: "#f3d3a4", ear: "#e8bf86", patch: "#fffaf0", rim: null,
};
// Gilded: gold leaves, a gold stem, a gold pot, and Mongo's face cast in pale gold.
export const GOLD = {
  leafA: "#ffe066", leafB: "#e6a91c", leafMid: "#f2c230", vein: "#8a5a00", stem: "#d39a14", pot: "#b8860b",
  glow: "#fff1a0", brace: "#f5c21b", braceGlow: "#ffe680", skin: "#fbe2a6", ear: "#e9bd5c", patch: "#fff6da", rim: "#ffe98a",
};

let on = new Set();
export function setGoldSkins(types) { on = new Set(types || []); }
export const goldSkin = (type) => on.has(type);

// Magenta's tint, as App.css draws it: a "color" blend of this colour at this opacity.
export const TINTS = { light: { color: "#ff2bd6", alpha: 0.35 }, duotone: { color: "#ff00c8", alpha: 0.8 } };
let tint = null;
export function setTint(name) { tint = name && TINTS[name] ? name : null; }

const hexToRgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
const rgbToHex = (c) => "#" + c.map((v) => Math.round(Math.max(0, Math.min(1, v)) * 255).toString(16).padStart(2, "0")).join("");
// The W3C compositing spec's luminosity helpers for the "color" blend mode.
const lum = ([r, g, b]) => 0.3 * r + 0.59 * g + 0.11 * b;
function clipColor(c) {
  const l = lum(c), n = Math.min(...c), x = Math.max(...c);
  if (n < 0) c = c.map((v) => l + ((v - l) * l) / (l - n));
  if (x > 1) c = c.map((v) => l + ((v - l) * (1 - l)) / (x - l));
  return c;
}
const setLum = (c, l) => { const d = l - lum(c); return clipColor(c.map((v) => v + d)); };
// What the tint turns a colour into: the blend (the tint's hue, the colour's brightness), mixed in at the tint's opacity.
export function tinted(rgb, name) {
  const t = TINTS[name], m = setLum(hexToRgb(t.color), lum(rgb));
  return rgb.map((v, i) => v * (1 - t.alpha) + m[i] * t.alpha);
}
// The colour to draw so that it reads as `hex` under the tint (as close as the screen's range allows).
export function untint(hex, name) {
  const want = hexToRgb(hex);
  let c = want.slice();
  for (let k = 0; k < 24; k++) {
    const got = tinted(c, name);
    c = c.map((v, i) => Math.max(0, Math.min(1, v + (want[i] - got[i]) * 1.2)));
  }
  return rgbToHex(c);
}

const cache = {};
// The gold palette to draw with right now (shifted when Magenta's tint is on).
export function goldPalette() {
  if (!tint) return GOLD;
  return (cache[tint] ||= Object.fromEntries(Object.entries(GOLD).map(([k, v]) => [k, v && untint(v, tint)])));
}
// The palette for a plant type: gold if its skin is on, otherwise undefined (the plant's own colours).
export const skinFor = (type) => (on.has(type) ? goldPalette() : undefined);
