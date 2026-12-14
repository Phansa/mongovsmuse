// Lines for the two side characters. Original, playful, and a little nerdy.
export const MONGO_LINES = [
  "Sharded and ready!",
  "Schemaless and fearless!",
  "That Muse got garbage collected.",
  "Indexed. Queried. Defeated.",
  "Write acknowledged!",
  "Eventually consistent, eventually victorious.",
  "Documents > Muses.",
  "Horizontal scaling, baby!",
  "Nice placement. Very optimal.",
  "That query returned zero Muses.",
  "Aggregation pipeline: engaged!",
  "Another Muse, dropped like a collection.",
];
export const MONGO_EVENTS = {
  rollback: ["Rolled back to a safe state!", "Rollback! Like it never happened."],
  failover: ["Failover complete. Still standing!", "Replica promoted to primary!"],
  calm: ["Surge survived. Web scale!", "Uptime: 100%. Still web scale."],
  won: ["MongoDB is web scale!"],
};
export const MUSE_LINES = [
  "Muse is enterprise scale.",
  "All your Grove are belong to us.",
  "Your schema can't contain me.",
  "Prepare for a hostile takeover.",
  "We have synergy. You have documents.",
  "Migrating your Grove to our platform.",
  "Your uptime ends now.",
  "I've been fine-tuned for this.",
  "Scaling horizontally... into your Grove.",
  "Resistance is a deprecated feature.",
  "This quarter's target: your Grove.",
  "Let's circle back to your defeat.",
  "Per my last surge...",
];
export const MUSE_EVENTS = {
  warning: ["Incoming all-hands meeting.", "Big launch incoming. Brace yourselves."],
  lost: ["Acquisition complete.", "Your Grove has been onboarded."],
};

// Pick a random line that isn't the one just said.
export function pick(list, last) {
  if (list.length === 1) return list[0];
  let l;
  do { l = list[Math.floor(Math.random() * list.length)]; } while (l === last);
  return l;
}
