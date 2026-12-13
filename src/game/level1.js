// The first level: a list of { t: seconds, type } spawns, sorted by time.
export function level1() {
  const s = [];
  const add = (t, type, n = 1, gap = 0.9) => {
    for (let i = 0; i < n; i++) s.push({ t: t + i * gap, type });
  };
  add(22, "muse"); add(40, "muse"); add(55, "muse", 2, 4);
  add(75, "muse", 3, 3); add(95, "mega"); add(100, "muse", 2, 3);
  add(120, "muse", 4, 2.5); add(135, "mega", 2, 6);
  // final surge
  add(160, "muse", 8, 0.8); add(164, "mega", 3, 2);
  return s.sort((a, b) => a.t - b.t);
}
