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

export function interpretOrders(text, current) {
  const t = ` ${text.toLowerCase()} `;
  const o = { ...current, priority: [...current.priority] };
  const notes = [];
  const set = (k, v) => { o[k] = v; if (!notes.includes(LABELS[k][v])) notes.push(LABELS[k][v]); };
  const has = (re) => re.test(t);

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
