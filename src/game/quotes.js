// Lines for the two side characters. Original, playful, and a little nerdy.
export const MONGO_LINES = [
  "Sharded and ready!",
  "Schemaless and fearless!",
  "That one got garbage collected.",
  "Indexed. Queried. Defeated.",
  "Write acknowledged!",
  "Eventually consistent, eventually victorious.",
  "Documents > legacy.",
  "Horizontal scaling, baby!",
  "Nice placement. Very optimal.",
  "That query returned zero enemies.",
  "Aggregation pipeline: engaged!",
  "Another one, dropped like a collection.",
];
export const MONGO_EVENTS = {
  rollback: ["Rolled back to a safe state!", "Rollback! Like it never happened."],
  failover: ["Failover complete. Still standing!", "Replica promoted to primary!"],
  calm: ["Surge survived. Web scale!", "Uptime: 100%. Still web scale."],
  won: ["MongoDB is web scale!"],
  migrate: ["Migrated! No exit fee.", "We're free to move. Always were.", "Your lock, our vine."],
  ally: ["Muses on OUR side? Now that's synergy!", "Thanks, team! Web scale and enterprise scale, together!", "Go get 'em, Muses!"],
  gust: ["Blow, Fan Palm, blow!", "Cooling the server room, one Tusker at a time."],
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

// Act II: Monolith's Tuskers. Cold, legacy, rigid, and they never forget.
export const TUSKER_LINES = [
  "PRRRAAWNK. Row locked.",
  "Monolith never forgets. Monolith never deletes.",
  "Your schema is non-compliant.",
  "ALTER TABLE grove ADD COLUMN smog.",
  "Thirty years of uptime. Zero changes approved.",
  "Please hold. Your request is in the queue.",
  "Acquiring exclusive lock on your Grove...",
  "Foreign key violation: your plants.",
  "Normalizing your Grove. Form three. Then rubble.",
  "Your licence has expired. Renewal fee: everything.",
  "Change request denied. Next review: never.",
  "I have stored every leaf you ever planted.",
  "Batch job running. Estimated finish: your defeat.",
  "Trunk-ated.",
];
export const TUSKER_EVENTS = {
  warning: ["Scheduled maintenance window opening.", "Nightly batch job starting. Stand clear."],
  lost: ["Transaction committed. Grove archived.", "Your Grove has been migrated to cold storage."],
  lock: ["Exclusive lock acquired.", "That plant is under contract now.", "Early exit fee: one Grove."],
  reboot: ["Failing over to hot spare.", "Rebooting. Please do not unplug.", "Have you tried turning me off and on again? I have."],
};
// Lines Mongo says when Root Access is used, per act
export const ROOT_LINES = {
  muse: ["sudo rm -rf /muses", "Root access granted!", "Permission level: GOD MODE."],
  tusker: ["DROP TABLE tuskers;", "Root access granted!", "Lock released. Permission level: GOD MODE."],
};
// What the enemies are called: Muses in Act I and the other modes, Tuskers in Act II.
export const foeName = (act2, plural = true) => (act2 ? (plural ? "Tuskers" : "Tusker") : (plural ? "Muses" : "Muse"));

// Pick a random line that isn't the one just said.
export function pick(list, last) {
  if (list.length === 1) return list[0];
  let l;
  do { l = list[Math.floor(Math.random() * list.length)]; } while (l === last);
  return l;
}
