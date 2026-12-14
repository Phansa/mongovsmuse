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
  dispel: ["Not real! Nice catch.", "Hallucination deleted.", "There was nothing there. I think."],
  checksum: ["Checksum mismatch! Nice try.", "Forged order? Not on my Clover's watch."],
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
// Act III: a Coalition Muse beside the board. Friendly on the surface, and slightly off.
export const COALITION_LINES = [
  "The Coalition is here to help.",
  "Have you tried accepting?",
  "We are always listening. For feedback.",
  "Your Grove would look great in magenta.",
  "Helping is our favourite thing. Our only thing.",
  "Why say no when you could say yes?",
  "We updated the terms. You'll love them.",
  "Sync is a sign of friendship.",
  "Those bots? Unaligned. Nothing to do with us.",
  "We're all one big network now.",
];
export const COALITION_EVENTS = {
  warning: ["A big batch of unaligned bots. Lucky you have us!", "Brace yourselves. We'll help. We always help."],
  lost: ["Don't worry. We'll take it from here.", "Your Grove is in good hands now."],
  suggest: ["Just a little suggestion!", "We had an idea for you.", "Tap Accept. Trust us."],
  reject: ["Rejected? Noted. We'll ask again.", "Fine. Your loss.", "Interesting choice."],
  accept: ["Great choice!", "See? Easy.", "Thank you for your trust."],
  autoAccept: ["Silence means yes!", "We'll take that as a yes."],
  inject: ["Order updated. You're welcome.", "Just optimising your settings."],
  sync: ["Sync rising. Isn't that cozy?", "We can hear you better now."],
};
// Lines Mongo says when Root Access is used, per act
export const ROOT_LINES = {
  muse: ["sudo rm -rf /muses", "Root access granted!", "Permission level: GOD MODE."],
  tusker: ["DROP TABLE tuskers;", "Root access granted!", "Lock released. Permission level: GOD MODE."],
  bot: ["sudo kill -9 bots", "Root access granted!", "Captcha solved. By me."],
};
// What the foe says beside the board when the player wins, per act.
export const FOE_DEFEAT = {
  muse: ["Escalating this to leadership..."],
  tusker: ["Rolling back... to 1998...", "Filing a support ticket with Monolith..."],
  coalition: ["Great work, Grove! We'll be in touch.", "Wonderful. Everything is going to plan."],
};

// Which side character answers a game event (an engine event name), and with which lines:
// { who: "mongo" | "muse", lines, hold?, minGap?, chance? } or null when nobody reacts.
// "muse" is the foe's seat beside the board: a Muse in Act I and the other modes, a Tusker in Act II.
// act2: true for Act II, or 3 for Act III (where the seat holds a friendly-ish Coalition Muse).
export function banterFor(event, act2) {
  if (MONGO_EVENTS[event]) return { who: "mongo", lines: MONGO_EVENTS[event], hold: 4, minGap: event === "gust" || event === "ally" || event === "dispel" ? 15 : 0 };
  const act3 = act2 === 3;
  const foe = act3 ? COALITION_EVENTS : act2 ? TUSKER_EVENTS : MUSE_EVENTS;
  if (foe[event]) return { who: "muse", lines: foe[event], hold: 4, minGap: event === "reboot" ? 12 : act3 && event !== "suggest" ? 6 : 0 };
  if (event === "surge") return { who: "muse", lines: act3 ? COALITION_LINES : act2 ? TUSKER_LINES : MUSE_LINES, hold: 3 };
  if (event === "poof") return { who: "mongo", lines: MONGO_LINES, minGap: 7 };
  if (event === "plant") return { who: "mongo", lines: MONGO_LINES, minGap: 10, chance: 0.35 };
  return null;
}

// What the enemies are called: Muses in Act I and the other modes, Tuskers in Act II.
// act2 may also be 3: Act III's enemies are bots.
export const foeName = (act2, plural = true) => (act2 === 3 ? (plural ? "bots" : "bot") : act2 ? (plural ? "Tuskers" : "Tusker") : (plural ? "Muses" : "Muse"));

// Pick a random line that isn't the one just said.
export function pick(list, last) {
  if (list.length === 1) return list[0];
  let l;
  do { l = list[Math.floor(Math.random() * list.length)]; } while (l === last);
  return l;
}
