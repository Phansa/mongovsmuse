// Changing how long a song is. Songs are made of sections of 4 bars (track.sections, one name per
// section) and can be any number of them, up to MAX_BARS (track.bars; 16 when it's missing).
// Everything that names a bar (motif, lines, callouts, arps, steam.static, smogcore.from, and the
// per-bar lists prog and battle) moves with the bars around it, so inserting or removing a
// section in the middle keeps the rest of the song where it was.
export const MAX_BARS = 256;
export const barsOf = (t) => t.bars || 16;

// Remove `remove` bars at bar `at`, then insert `insert` new bars there (all multiples of 4).
// New bars copy the section just before them (its section type, chords and battle roles), or the
// first section when inserting at the very start; melodies are not copied, so the new bars are the
// band alone, ready to write over. Returns a new track; the original is left alone.
export function spliceBars(track, at, remove = 0, insert = 0) {
  const t = JSON.parse(JSON.stringify(track));
  const old = barsOf(t);
  remove = Math.max(0, Math.min(remove, old - at));
  const n = old - remove + insert;
  if (at % 4 || remove % 4 || insert % 4 || n < 4 || n > MAX_BARS) return track;
  // bar b of the old song is bar map(b) of the new one, or -1 if it was removed
  const map = (b) => (b < at ? b : b < at + remove ? -1 : b - remove + insert);
  const src = at >= 4 ? at - 4 : remove ? at + remove : 0; // the section the new bars copy
  const copyBars = (list) => {
    if (!Array.isArray(list)) return list;
    const added = Array.from({ length: insert }, (_, k) => list[src + (k % 4)] ?? list[k % list.length]);
    return [...list.slice(0, at), ...added, ...list.slice(at + remove)];
  };
  // sections are one per 4 bars
  const secs = t.sections, sa = at / 4, sr = remove / 4;
  const srcSec = secs[src / 4] ?? secs[0];
  t.sections = [...secs.slice(0, sa), ...Array(insert / 4).fill(srcSec), ...secs.slice(sa + sr)];
  if (t.prog) t.prog = copyBars(t.prog);
  if (t.battle) t.battle = copyBars(t.battle);
  // things placed on a bar move with it, and go when their bar does
  if (t.motif) t.motif = t.motif.filter((m) => map(m.bar) >= 0 && map(m.bar) + 1 < n).map((m) => ({ ...m, bar: map(m.bar) }));
  if (t.callouts) t.callouts = t.callouts.filter((c) => map(c.bar) >= 0).map((c) => ({ ...c, bar: map(c.bar) }));
  if (t.lines) t.lines = t.lines.filter((l) => map(l.bar) >= 0).map((l) => ({ ...l, bar: map(l.bar) }));
  if (t.arps) t.arps = t.arps.map((a) => ({ ...a, from: map(a.from), to: map(a.to) })).filter((a) => a.from >= 0 && a.to >= a.from);
  if (t.steam?.static) t.steam.static = t.steam.static.map(map).filter((b) => b >= 0);
  if (t.smogcore && map(t.smogcore.from) >= 0) t.smogcore.from = map(t.smogcore.from);
  if (n === 16) delete t.bars; else t.bars = n;
  return t;
}

// Make a song a given length by adding or removing whole sections at the end.
export function setLength(track, n) {
  n = Math.max(4, Math.min(MAX_BARS, Math.round(n / 4) * 4));
  const old = barsOf(track);
  return n > old ? spliceBars(track, old, 0, n - old) : n < old ? spliceBars(track, n, old - n, 0) : track;
}
