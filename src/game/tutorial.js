// Day One walkthrough: what Mongo says at each step. The engine moves the steps along.
export const TUTORIAL = {
  leaf: { text: "Welcome to the Grove! Drag a Mongo Leaf onto any tile (or tap its card, then a tile).", card: "leaf" },
  dew: { text: "Mongo Leafs grow dew. Tap the glowing drop to collect it!" },
  brace: { text: "Dew buys plants. Now plant a Brace Sprout. It fires { } docs down its row.", card: "brace" },
  shoot: { text: "Here comes a Muse! Watch your Brace Sprout drop it. If a Muse reaches a plant it eats it, and a plant being eaten shoots slower, so stop them early!" },
  rollback: { text: "If a Muse gets to the end of a row, that row's Rollback rolls out once and clears it. After that the row is unprotected!" },
  gameover: { text: "That row's Rollback is used up now. Watch: if another Muse gets through there... it's GAME OVER! (Just a demo.)" },
  recall: {
    text: "Need room or dew back? Right-click a plant to remove it for half its dew. Try it on any plant!",
    touchText: "Need room or dew back? Tap the Recall card, then tap a plant to remove it for half its dew. Try it!",
    card: "recall",
  },
  speed: {
    text: "One more thing: the 1x button next to Pause is fast forward. Click it (or press F) to play at 2x speed, and click again for normal speed.",
    touchText: "One more thing: the 1x button next to Pause is fast forward. Tap it to play at 2x speed, and tap again for normal speed.",
  },
  done: { text: "That's it! Grow dew, plant defenders, protect every row. The real Muses are coming. Good luck!" },
};
export const tutorialSeen = () => localStorage.getItem("mvm-tutorial-done") === "1";
export const markTutorialSeen = () => localStorage.setItem("mvm-tutorial-done", "1");
