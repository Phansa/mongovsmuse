// Turns typed orders into gardener settings. This is the one place a smarter
// interpreter (for example an LLM agent behind a small API) can plug in later:
// it only has to return the same { orders, notes } shape, sync or async.

const ROW_WORDS = { top: 0, first: 0, one: 0, second: 1, two: 1, middle: 2, center: 2, centre: 2, third: 2, three: 2, fourth: 3, four: 3, bottom: 4, fifth: 4, five: 4, last: 4 };

export const LABELS = {
  economy: { greedy: "greedy economy", balanced: "balanced economy", lean: "lean economy" },
  focus: { weakest: "defend the weakest lane", even: "spread defenses evenly" },
  style: { turtle: "turtle (walls up front)", balanced: "balanced style", glass: "glass cannon (shooters only)" },
  bombs: { save: "save bombs for surges and the boss", free: "use bombs freely" },
};

// Plants the gardener can be told to focus on, with the short and loose names people type.
export const FAVOR_PLANTS = {
  brace: { label: "Brace Sprout", names: ["brace", "sprout", "sprouts", "braces", "shooter", "shooters", "peashooter"] },
  twin: { label: "Twin Brace", names: ["twin", "twins", "double", "doubles"] },
  ivy: { label: "Index Ivy", names: ["ivy", "index", "slow", "slower", "slowers"] },
  shard: { label: "Shard Shrub", names: ["shard", "shards", "shrub", "shrubs", "sharding"] },
  root: { label: "Replica Set Root", names: ["root", "roots", "replica", "replicas"] },
  // Act III
  nettle: { label: "Neon Nettle", names: ["nettle", "nettles", "neon", "laser", "lasers", "beam", "beams"] },
  captcha: { label: "Captcha Cactus", names: ["cactus", "cacti", "captcha", "captchas"] },
};
// one typo allowed on longer words ("shrd", "shurb", "prioritise" vs "prioritize")
function near(a, b) {
  if (a === b) return true;
  if (Math.min(a.length, b.length) < 4 || Math.abs(a.length - b.length) > 1) return false;
  let i = 0, j = 0, edits = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) { i++; j++; continue; }
    if (++edits > 1) return false;
    if (a.length > b.length) i++; else if (b.length > a.length) j++; else if (a[i + 1] === b[j] && a[i] === b[j + 1]) { i += 2; j += 2; } else { i++; j++; }
  }
  return edits + (a.length - i) + (b.length - j) <= 1;
}
const plantIn = (word) => Object.keys(FAVOR_PLANTS).find((k) => FAVOR_PLANTS[k].names.some((n) => near(word, n)));
const FOCUS_WORDS = ["focus", "prioritise", "prioritize", "priority", "favour", "favor", "more", "mainly", "mostly", "spam", "only", "lots", "mass", "build", "plant", "use", "go"];

// "focus shard shrub", "spam twins", "mostly ivy", "prioritize shurbs": which plant to favour
function favorIn(t) {
  const words = t.replace(/[^a-z\s]/g, " ").split(/\s+/).filter(Boolean);
  for (let i = 0; i < words.length; i++) {
    if (!FOCUS_WORDS.some((f) => near(words[i], f))) continue;
    for (const w of words.slice(i + 1, i + 5)) {
      if (["on", "the", "a", "of", "some", "all", "in", "with"].includes(w)) continue;
      const k = plantIn(w);
      if (k) return { plant: k, span: new RegExp(`${words[i]}\\b.{0,25}?\\b${w}\\b`) };
    }
  }
  return null;
}

export function interpretOrders(text, current) {
  let t = ` ${text.toLowerCase()} `;
  const o = { ...current, priority: [...current.priority] };
  const notes = [];
  const set = (k, v) => { o[k] = v; if (!notes.includes(LABELS[k][v])) notes.push(LABELS[k][v]); };
  const has = (re) => re.test(t);

  // a favourite plant ("focus shard shrub"); taken out of the text so "focus" isn't read twice
  const stop = /(stop|no|forget|clear|drop)\s+(the\s+)?(focus|favou?rite|favou?ring|spam)\w*/;
  if (has(stop)) { o.favor = null; notes.push("no favourite plant"); t = t.replace(stop, " "); }
  else {
    const fav = favorIn(t);
    if (fav) {
      o.favor = fav.plant;
      notes.push(`focus on ${FAVOR_PLANTS[fav.plant].label}`);
      t = t.replace(fav.span, " ");
    }
  }

  if (has(/greed|more (dew|leaf|leaves)|lots of (dew|leaf|leaves)|econom|eco\b|farm|rich/)) set("economy", "greedy");
  if (has(/\blean\b|less (dew|leaf|leaves)|few(er)? (dew|leaf|leaves)|cheap|frugal/)) set("economy", "lean");
  if (has(/balanced econ|normal econ/)) set("economy", "balanced");

  if (has(/weak|focus|threat|danger|where (it|they)('s| are)? (needed|attacking)/)) set("focus", "weakest");
  if (has(/even|spread|every (lane|row)|all (lanes|rows)/)) set("focus", "even");

  if (has(/turtle|wall|defen[cs]|tank|root|fort|block/)) set("style", "turtle");
  if (has(/glass|cannon|aggress|attack|offen[cs]|shooters only|no walls?|all[- ]in|dps/)) set("style", "glass");
  if (has(/balanced style|normal style|mix/)) set("style", "balanced");

  if (has(/(save|hold|keep|conserve).{0,20}bomb|bombs? (for|until) (the )?(boss|surge)|no bombs/)) set("bombs", "save");
  if (has(/(use|spam|drop|throw).{0,12}bombs? (freely|often|a lot|whenever)|bombs? (freely|away|whenever)|nuke|blow (it|them|everything) up|bomb (everything|them)/)) set("bombs", "free");

  // rows: "row 3", "lanes 2 and 4", "rows 1-3", "the top row"
  const rows = new Set();
  for (const m of t.matchAll(/(?:rows?|lanes?)\s*((?:\d\s*(?:,|and|&|-|to|\s)\s*)*\d)/g)) {
    const nums = m[1].match(/\d/g).map(Number);
    if (/-|to/.test(m[1]) && nums.length === 2) for (let n = nums[0]; n <= nums[1]; n++) rows.add(n);
    else nums.forEach((n) => rows.add(n));
  }
  for (const m of t.matchAll(/\b(top|first|second|middle|center|centre|third|fourth|bottom|fifth|last|one|two|three|four|five)\s+(?:row|lane)/g)) rows.add(ROW_WORDS[m[1]] + 1);
  const valid = [...rows].filter((n) => n >= 1 && n <= 5).map((n) => n - 1);
  if (has(/(clear|reset|no|forget)( the)? priorit/)) { o.priority = []; notes.push("no priority rows"); }
  if (valid.length) {
    o.priority = [...new Set([...(has(/\b(only|just)\b/) ? [] : o.priority), ...valid])].sort();
    notes.push(`protect row${o.priority.length > 1 ? "s" : ""} ${o.priority.map((r) => r + 1).join(", ")} first`);
  }
  return { orders: o, notes };
}
