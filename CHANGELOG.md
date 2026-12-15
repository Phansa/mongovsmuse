# Changelog

This project follows [semantic versioning](https://semver.org): see AGENTS.md.

## 2.9.0
- New: golden skins in the Grove shop. Kero sells a Golden Mongo Leaf for 500 Atlas credits and a Golden Brace Sprout for 1000, under their own "Golden skins" heading, and you can switch each one on or off like a bowl. They work in every level and mode, and they stay gold on smog levels (cut out of the gray and the smog) and under Magenta's pink tint (drawn pre-shifted so they come out gold). Colours live in src/game/skins.js.

## 2.8.0
- New: Act III ends with its own victory dance and credits after the Singularity's ending scene. On a clear night in the neon city, the Act III plants dance while the Muse Scout, Duet, Mongo, Dots and the Architect hold one glowing green cable, with Magenta cheering above them at Sync 0%. The credits star Magenta, the Coalition, the Act III plants and the hive's cast. After the credits, the Oracle's crystal ball flickers back on: "I… foresee… a sequel." The Muses in the Act II dance keep smiling now too.

## 2.7.0
- New: Act II now ends with its own victory dance and credits after the Oracle's ending scene. Under a clear blue sky, the Act II plants line-dance while the Muses and the golden Architect hold up a vine and Mongo bounces on it like a trampoline. The credits star the Grove's Act II plants, the Muses, the Architect and Monolith's cast, and a post-credits tag switches on Magenta's TV and leads straight on to Act III. Credits live in src/game/credits.js; tests in tests/finale.test.mjs.

## 2.6.0
- New Overseer attack: **Hostile Takeover** now turns his target shooters around. The two front shooters fire backwards for 4 seconds (they face the Grove while it lasts), and each doc explodes on the first plant behind them for 50 damage, so the Mongo Leafs in the back row are usually the ones that pay. A doc with no plant behind it flies off the board. Before, the two shooters just stopped firing for 6 seconds. Tests in tests/overseer-takeover.test.mjs.

## 2.5.2
- Balance: Thermal Moss is easier to manage. Its Watt sparks now pile up on the Moss, up to 3, and wait there instead of fizzling out (a full Moss rests until you collect). One tap grabs the whole pile plus any sparks on Moss next to it. Sparks still fizzle if their Moss is eaten. Tests in tests/moss.test.mjs.

## 2.5.1
- Fix: Act III levels no longer flash back to green for a moment. Magenta's pink tint (and the orders panel) now stay on through the "Start!" splash after the demos or a restart, instead of switching off for about a second. Tests in tests/magenta-tint.test.mjs.

## 2.5.0
- New: **Act III's own music**, one song per level, played only in Act III: **Hello, Gardener** (Smart Garden), **Fine Print** (Terms of Service) and **Always Connected** (Hallucination). A new cyberpunk band (rain on glass, synthwave arpeggios, gated drums, a robot voice made of synth formant chops) and a new motif, **the Hive**, Act III's own theme, which grows from a quiet hint in level 11 to the hivemind taking every part over in level 13.

## 2.4.0
- Day One tutorial: a new step after Recall explains the 1x/2x fast forward button (it glows while Mongo talks about it; F on a keyboard).
- Magenta: the Act III "Magenta plays" demo says the speed menu goes up to 5x (the menu glows during it), and Magenta mode's opening log gives the same tip.

## 2.3.3
- Fix: the plain board no longer flashes up when a campaign level starts. Each cutscene now hands over to the board through a short dark fade, so "Start!" (or the new-plant demos) appears without a blink, most noticeable on iPhone. Tests in tests/scene-fade.test.mjs.

## 2.3.2
- Fix: on the home screen, highlighting Campaign Act III or Magenta (hover or arrow keys) now shows Magenta's TV on the right, saying hello. It stays there on the Act III level map.

## 2.3.1
- Fix: developer mode is now a checkbox next to "Report a bug" in the footer, instead of a button on the home screen that overlapped the other buttons on phones. The phone's full-screen home and level map pages show the footer links (and the checkbox) at the bottom. It works the same: every level opens and your real save is untouched.

## 2.3.0
- New: **Magenta is a character.** The AI gardener is now a little CRT telly with rabbit-ear antennas (one is a sprout) and a relentlessly cheerful line-art face on a pink screen. Nine faces: happy, planting (a wink), thinking, listening (REC), cheer, worried (clenched grin), sad, away (in a meeting) and hive (hexagon eyes).
- As Sync rises in Act III its picture tears, ghosts and fills with static. The smile never drops.
- Magenta floats over the board and flies to each tile it plants; its face sits on the orders panel (it reacts to your orders, forged orders, meetings, wins and losses), on the Coalition's suggestion cards and on the home screen's Magenta button.
- Magenta now appears on stage in every Act III cutscene it speaks in, and the order log says "Magenta:" instead of "Gardener:".

## 2.2.0
- New: **Level 15, The Singularity**, the boss fight that ends Act III. Inside the hive's data centre, Sync starts at 90%: Magenta is slow and seeing things, and you plant by hand where you need to.
- The Singularity (an original design: a knot of cables and old screens around one hexagon eye) has three telegraphed moves: **Brood** (hatches Spawnlings), **Assimilate** (two plants stop working) and **Many Voices** (forged orders flood Magenta and Sync rises).
- New plant: **Reboot Rose** (125 dew). You plant it yourself, anywhere. It blooms like a Drop Bloom but reboots instead of wiping: captured Muses, Duets and Dots in its 3x3 wake up and fight for the Grove, plants the hive took over work again, bots take a big hit, and Sync drops.
- New enemy: **Spawnlings**, little cable grubs. Every one you drop lowers Sync.
- At the gold flag, the Architect comes in golden to fight the Singularity. It can't be beaten by damage alone: at its last sliver, type "disconnect" to Magenta (or press the button) to finish it.
- Level 14 now leads into level 15, and Act III ends with a new finale scene where the freed Coalition apologises and Magenta comes home.

## 2.1.1
- Tests: the level 14 meeting test no longer depends on how a random game goes before the meeting.

## 2.1.0
- New: **Level 14, Consensus**, the fourth level of Act III. Sync starts at 75%, and the Coalition stops asking: its cards now say what it has decided, and it happens in a few seconds unless you **Veto** it.
- New plant: **Air-Gap Hedge** (25 dew). Plant it in a lane's first column to cut that lane off from Magenta and the hive. Magenta won't plant there, and no suggestion or forged order can touch it, so you plant that lane yourself: pick a card, then tap a tile. On this level Magenta keeps first columns free for hedges.
- New enemy: the **Assimilated Muse**, a Coalition Muse the hive has taken over, with hexagon eyes. It's tougher and quicker than the Muses of Act I.
- Halfway through, Magenta "takes a meeting" and plants nothing for a while, until the Architect talks it back.
- Level 13 now leads straight into level 14. The game ends on level 14 for now ("To be continued"), and level 15, The Singularity, shows on the map as coming soon.

## 2.0.0
- New: **Campaign Act III, "Always Connected"** (levels 11 to 13), unlocked by beating Act II. A neon, rainy cyberpunk night where the Muses, the Duet and the Dots have formed "the Coalition", and the whole act is played with Magenta, the AI gardener, plus new ways to step in: tap a lane to send help there, tap a hallucination to dispel it, and answer the Coalition's **suggestions** (Accept / Reject, Y / X keys) before the timer runs out and Magenta accepts on her own.
- **Sync** meter: every accepted bad suggestion or injected order raises it. Higher Sync makes Magenta think slower and, from 50%, see hallucinations (fake bots that nothing can hurt).
- New bots: Scraper Bot (drains dew), Crawler (big and slow), Prompt Injector (forges an order into Magenta's log, which you can undo), the Duet (a two-headed singer that speeds bots up and splits into a fast solo at half health) and the Dots (three orbs that split apart).
- New plants: Captcha Cactus (a wall bots must stop and solve), Neon Nettle (a laser down its whole row), Checksum Clover (blocks forged orders in its 3x3) and Lantern Lichen (lights its row and the rows beside it so hallucinations fade).
- Levels: 11 Smart Garden, 12 Terms of Service, 13 Hallucination, ending on the twist and "to be continued" (the villain, The Singularity, comes later). Demos before each level, new cutscenes, Coalition banter.

## 1.39.0
- New song: "Lily Pad Noodle Bar (Grove Shop)" plays in the Grove. It's an upbeat, swung shop tune (116 bpm, F major, about 50 seconds, then it loops). A doorbell dings as you walk in, then a walking bass, rim clicks and marimba comping play under a kalimba theme, a steel-pan answer, a flute bridge, a sung synth hook and the theme on music box. Kero the toad croaks "ribbit" (synthesized) at the ends of phrases. Open it in the Song Studio at `?editor/grove`.

## 1.38.0
- After you beat Day One for the first time, Kero the toad hops onto the win screen, introduces the Grove and Atlas credits, and a yellow arrow points at the Grove button. In the Grove, a second arrow points at his starter bowl.
- The starter bowl (Morning Dew Broth, +25 starting dew) now costs 10 credits instead of being free. Beating Day One always earns at least that, since every Muse in it has to be dropped. New integration tests play Day One to a win (tutorial played, or skipped at every step), bank the run as the game does and buy the bowl.

## 1.37.2
- Music now really comes back on iPhone after switching apps. Safari can hand back its sound silent for good, so on a phone the first tap after you return rebuilds the game's sound from scratch, and the song carries on where it was.

## 1.37.1
- Kero the toad now wears a headband with a metal plate engraved with a leaf in curly braces, { leaf }, the Grove's own emblem (it replaces his chef's bandana).

## 1.37.0
- New: **the Grove**, a village shop. Every Muse or Tusker you defeat earns 1 **Atlas credit** (shown as a little green atlas book). Open the Grove from the book button on the home screen or beside Pause, or from the end-of-level screen ("Spend your credits for power-ups"). In Mossgate Village, Kero the toad runs the Lily Pad Noodle Bar and sells power-up bowls for 100 credits each, each switchable on or off: Morning Dew Broth (+25 starting dew, free after you beat Day One), Second Ladle (+25 more), Tide Noodles (auto-collect dew and Watt sparks), Sprout Dumplings ×1/×2/×3 (start with 1, 2 or 3 Brace Sprouts in the far left column) and Ghost Pepper Ramen (hard mode: every enemy bigger with 60% more health, double credits).
- Power-ups and credits apply in the Campaign, Quick Battle and Atlas Infinite, not Magenta. The end-of-level JSON now shows `atlas_credits_earned` (and `hard_mode`). Developer mode has its own wallet of 9,999 credits; turning it off brings back your real balance and bowls.

## 1.36.7
- The Act III teaser on the home screen now reads "Coming soon · everything is always connected".

## 1.36.6
- The home screen now teases Act III: a "Campaign Act III · Coming soon" card in neon cyberpunk colours sits under Act I and Act II. It can't be picked yet.

## 1.36.5
- New dialogue tests (`tests/dialogue.test.mjs`, run by `npm test` before every deploy). They play every cutscene start to finish with tap-through (first press finishes a line, a quick second tap is ignored, the next press moves on), check every speaker is a known character standing on the stage in the right form, that lines only name plants the player has met and "New plant!" lines match each level's unlocks, that smog and power numbers match the level, that colour words describing a character match its art (this would have caught the old "gunmetal, red eyes" Tusker), and that the side characters' banter fires for real game events in each act, plus the demos, tutorial, boss taunts and level 10 ally portraits.
- Fixed the level 6 stampede demo naming Scrubber Fern, which the player doesn't get until level 7.

## 1.36.4
- Recolored Thermal Moss to green and added heat-up visuals: it warms from green through amber to a white-gold glow as its next Watt charges (with growing heat wisps and glowing spore tips), then cools back to green when it puffs the Watt out. The glow also brightens, so it reads in grey smog. Applies on the board, plant cards and demos.

## 1.36.3
- Phones and smaller screens now show the side-character banter. In portrait, Mongo and the Muse (or Tusker, or the Oracle) sit in a row under the controls, each a small portrait with its speech bubble; in landscape they sit in the gaps either side of the board. The idle catchphrase is dimmed so a new line stands out. Wide desktop is unchanged.

## 1.36.2
- Fixed the Act II opening cutscene describing the Tusker as gunmetal with red eyes: it now matches the cobalt redesign (cobalt plates, steel-grey trunk, silver eyes).

## 1.36.1
- Music comes back after switching to another app on a phone. The game now pauses its sound while the page is hidden and resumes it when you return (or on your next tap, if the phone insists on one), picking the song up where it left off instead of staying silent.

## 1.36.0
- New Act I boss song "Enterprise Scale (Overseer Battle)" (128 bpm, A minor, about 2 minutes). It plays while the Overseer is on the board in level 5. It opens on an alarm with the new Muse theme on a music box. Then the Overseer's march (a new "march" section: a straight, heavy beat with no breakcore yet) builds for 12 bars, and the breakcore lands at 0:30. The Grove regroups with the Mongo vs Muse leitmotif, then the two themes duel to the finale. Bass and kick sit low in the mix. Open it at ?editor/enterprisescaleoverseerbattle.
- The "glitch" boss section is gentler: a stuck kick only booms once and its repeats are light ticks, and its closing snare roll is softer.

## 1.35.1
- A Fan Palm gust blows the smog off its row for a moment: colour sweeps down the row with the wind, then fades back to gray over about 3 seconds.

## 1.35.0
- New Act II final boss song "Last Prophecy (Oracle Battle)" (96 bpm, C minor, about 2 minutes). It plays while the Oracle is on the board in level 10. The Oracle's cathedral (choir, organ pad, timpani) plays the Foundry theme on a tuned steam whistle, then her sung prophecy, then gritty foundry breakcore with distorted power chords, a fuzz lead, sheet metal and chains. The smog chokes it down to a heartbeat, and the new Muse theme breaks through on a music box, then on brass and voice as the Muses join. The two themes trade to the finale. Steam whistles, pistons, ratchets, hammers and steam vents are scattered all through it. Open it at ?editor/lastprophecyoraclebattle.
- Boss fights can have their own song (`boss` on a track): it takes over while that boss is on the board.
- New Muse theme (motif "muse"), and new motif voices: fuzz lead, grind organ and steam whistle.
- Fixed a low rumble (DC offset) under songs with the reese bass.

## 1.34.0
- Clean air brings the colour back: the 3x3 pocket round every Scrubber Fern and Kanopy Leaf is drawn in full colour while the rest of the board stays as gray as the smog. That includes level 10, where each Kanopy Leaf is a patch of colour in the black and white. The board now grays itself as it draws, so the pockets fade softly at their edges.

## 1.33.0
- The Oracle's orb blazes on her prophecies in the level 10 cutscene: lines marked orb: true light it up with a wide bloom that eases in and out. Her other lines leave it quiet. In battle the orb blooms the same way when she attacks.

## 1.32.1
- Root Note Showdown's second part changes groove every 4 bars, each opened by a record scratch: a music box starts the rematch, then the breakcore rush, a trap-style bounce (triplet hats, sliding 808, kalimba), a four-on-the-floor stomp (organ stabs, music box) and a full-speed anthem for the duet (supersaws, choir, bells). The Muse and Mongo sing with new instruments in part two (flute, organ, bell, brass).

## 1.32.0
- Every Act II level now drains to gray as the smog thickens: the board, cards and side characters are as gray as the live smog % (25% on level 6, 50% on levels 7 and 8, 75% on level 9, full black and white on level 10), and a Smog Belcher pumping out smog grays the level further while it lives. Act II cutscenes now use the same gray as their level's smog.
- The Oracle's face is now a carved, painted clockwork mask in the style of an old chess-playing automaton: glass eyes in brass rims under heavy lids, stern painted brows, a curled moustache and pointed beard, and a hinged jaw. She wears a wrapped turban with a gold crescent moon pinned to the front, and her hovering hands are clockwork too, with brass pins at every knuckle.

## 1.31.1
- The Oracle redrawn: larger and more detailed, with a crowned hood, a shadowed face and two narrow glaring eyes, a layered robe with gold trim, and tarot cards circling her halo. Her caged orb now floats at the centre of her chest, with two long clawed hands hovering either side of it instead of an arm reaching out.

## 1.31.0
- Songs can be any length now, in whole sections of 4 bars (up to 256 bars). In the Song Studio, set the length with − / + or by typing a number, or pick a section and insert 4 bars after it or remove its 4 bars; melodies, motifs, callouts and chords after it move along. The song map shows every bar with its own chord, and every bar picker goes up to the song's length.
- Download MP3 renders long songs 16 bars at a time and joins the pieces, so long songs save quickly.
- In the game a longer song plays fewer times through, so every song lasts about as long before the next one.

## 1.30.0
- New Act I song "Root Note Showdown" (150 bpm, A major): a sing-off where the Muse and Mongo trade sung synth-voice phrases over a punchy beat. Part one has a "three, two, one, go!" count-in, the riff, two rounds and the main theme on brass. Part two (the rematch) adds a breakdown, a new brass riff over breakcore drums and faster and faster trades, until the two sing together in harmony. Open it at ?editor/rootnoteshowdown.
- Songs can now be longer than 16 bars (`bars`, a multiple of 4). Root Note Showdown is 36 bars.

## 1.29.0
- Level 9: hack a server rack. Tap a rack (no card selected) and spend ⚡100 to flash it with Mongo: it becomes a Grove Node that fires green docs down its lane, ignores the smog, and keeps whatever health the rack had left. Racks show a "⚡100 hack" tag once you can afford it. The level 9 demo and cutscene show it.

## 1.28.0
- Level 9's server racks now matter: a Tusker can't walk through a rack, it has to stop and smash it (700 health, with a health bar and sparks) before walking on. A smashed rack leaves the tile clear for planting; a stampede flattens racks outright. The level 9 demo says so.
- Level 10 now plays in grayscale from start to finish (board, cards, side characters), like its cutscenes.

## 1.27.1
- Fan Palm demo fixed: the Tuskers start out of the Palm's reach, so you see it gust as they walk in and again before they arrive, instead of it getting eaten first.

## 1.27.0
- Level 10's final fight gets a scripted event at a new gold ★ flag, three quarters of the way through: a massive herd of Tuskers stampedes onto the board, the Architect steps out of the Grove, powers back up into his golden Muse Overseer form and wipes out every enemy but the Oracle (who takes a big hit). He then stays on the board and fights the Oracle head-on, with his own portrait lines on the left.
- The Oracle is redrawn as a robed seer: cobalt robe with gold trim floating on smog, a turning gold halo, a hooded mask with one violet eye, and a gold-caged orb (an original design, inspired by the owner's reference). Her HP goes up to 6200 since the Architect now helps.
- Level 10 cutscenes reworked around unlikely allies: the Oracle needles the Architect about the time he sold out the Grove, Mongo stands by him, and the ending ties it off.

## 1.26.0
- Developer mode: a toggle under the title screen's mode buttons opens every campaign level (Act II included) for testing. Your real saved progress and stars are left alone while it is on, and come back as they were when you turn it off.

## 1.25.0
- Act II is complete: levels 9 and 10.
- Level 9, The Server Farm: 75% smog, server racks you can't plant on, Heat Vents everywhere, and an announced final wave. New enemy Hot Spare (a Tusker that reboots once at half health). New plant Fan Palm (⚡50, gusts shove its row back, a bit less each time on the same enemy; bosses don't budge).
- Level 10, The Oracle: 100% smog and a fortune-teller boss with four telegraphed moves (Prophecy marks three plants and strikes them, Bad Fortune drains half your Watts, Foretold Stampede, Call the Herd). New plant Kanopy Leaf (grows dew and keeps the 3×3 around it clean for good). Once the Oracle arrives, allied Muses charge in from the left of the lanes every few seconds and fight the Tuskers, and a Muse portrait pops up on the left now and then to say where they're going.
- New cutscenes for both levels (the ending brings the colour back), new demos (racks, Hot Spare, Fan Palm, Kanopy Leaf, the Muses joining), and the Oracle stands beside the board in level 10.
- Tests for both levels (tests/act2-finale.test.mjs).

## 1.24.3
- First Light in the Grove: bars 13-16 reworked. The voice sings the theme, the opening's kalimba, hum and birdsong return over the band, and the last two bars ease back into the dawn so the song flows into its start. Birds call through the band sections too.

## 1.24.2
- First Light in the Grove: now has a theme of its own instead of quoting the Mongo vs Muse leitmotif (owner's ask), plus synth vocals (formant chops, no real voices): a hummed choir at dawn, a sung hook in bars 7-8, an "ah" choir in the bridge, bouncing chops in the finale. New "voice" instrument for written lines.

## 1.24.1
- Magenta: a gardener told to focus a plant now waits for it when it is only short of dew, instead of filling up on Brace Sprouts. The focus test uses a fixed random seed, so it no longer fails now and then (this was blocking deploys).

## 1.24.0
- New Act I track "First Light in the Grove" (120 bpm, D major): a sunrise arc with the "Mongo vs Muse" theme passed from music box to steel pan to brass and bells, a half-time bridge with new marimba, flute and bell lines, and drums and bass cut up fresh every bar. New motif voices: steel pan and flute. Plays in Act I, Quick Battle, Atlas Infinite and Magenta.

## 1.23.0
- Magenta: typed orders understand "focus <plant>" (short names, synonyms, typos, "stop the focus"), and the gardener builds mostly that plant, saving dew while it cools down. New Focus plant buttons.
- Magenta high scores over time: every run is saved with its date; the end screen says if you beat your best, and a 📈 High scores panel shows your best wave and recent runs.

## 1.22.4
- Tutorial: the same big bobbing yellow arrow used on the board now also points at the plant card (or Recall) you need to press.

## 1.22.3
- Soot Lullaby: the main leitmotif is gone; it uses only Act II's Foundry theme (music box alone over a hushed opening, calliope over the full band in bars 9-10 with the hook resting, music box an octave up at the end). It now opens with the half-time breakdown.

## 1.22.2
- Song Studio: Download MP3 now renders the whole song (all 16 bars once, with your edits, whatever is looped) silently in the background, faster than real time, and saves it. Nothing plays and nothing to wait through. Spoken callouts can't be included.
- Magenta mode: game speed is a 1x-5x dropdown (F still steps through it); other modes keep the 2x button.

## 1.22.1
- Fixed: a song you had saved in the Song Studio before we updated it kept overriding the update (for example Ashen Gears still played the old leitmotif). Older saved edits are now set aside so the new version plays; the Song Studio shows a note with "Use my old saved version" or "Forget it".

## 1.22.0
- Song Studio: ⬆ Upload song opens a song saved as JSON as a new track (checked first, with a clear message if the file isn't a song; it never overwrites an existing song). New ⬇ JSON file button saves the current song as a file.
- The version tag now shows in the top right of the Song Studio and the cutscene sounds page too.

## 1.21.0
- Song Studio: ⬇ Download MP3 records the current song (with your edits) once through and saves it as an MP3 named after the song. Encoded in the browser with LAME (lamejs, LGPL), loaded only when you press the button.

## 1.20.3
- Ashen Gears: the main leitmotif is gone; it uses only Act II's Foundry theme (low organ in bars 5-6, music box in bars 13-14). The static on bars 2-3 stays.

## 1.20.2
- Plant cards fit better when a level has lots of them: on desktop they go compact (no blurb line) so the top bar stays at two rows in Act II, and on landscape phones the cards shrink to share one row with the wave bar as a thin strip underneath, so the enemy counter is never cut off.

## 1.20.1
- Piston March: the main leitmotif is gone; Act II's Foundry theme plays in bars 9-10 instead (brass, swapping to the square lead on later passes in the game).
- Song Studio: a motif stamp can set solo: true so the hook rests under it.

## 1.20.0
- New Act II plant, Firewall Gourd (⚡75): a tough wall bought with Watts that singes anything biting it. Counterplay: 25s cooldown, it competes with Orchids for Watts, and a stampede flattens it outright. Unlocked in level 8 with its own demo and cutscene lines.
- Level 8 is harder: tougher waves throughout and a new announced final wave ("Final wave!" banner, its own flag on the progress bar, and a second Rampager stampede).
- New engine tests for level 8: Lock Drones, Migration Vine, Firewall Gourd, the final wave, and a fair-play win check.

## 1.19.0
- New 🔂 Repeat button next to the song picker: stay on the same song the whole time (it is remembered; Last Light then replays instead of handing over to Iron Bloom).

## 1.18.0
- The song name next to the music controls is now a dropdown: pick any song from the current playlist (Act II levels list only the Act II tracks; the home screen also lists its theme).

## 1.17.0
- Act II cutscenes (levels 6 to 8) now have sound effects too: 20 lines get a sting, leaning on Ominous, Tense and Sad for the smog, with a few Comic beats for Monolith's fine print.
- The ?stings review page now lists every campaign cutscene by level on its own, so new levels' lines show up there automatically.

## 1.16.4
- Iron Bloom (Last Light, Part II): a steady 80 bpm the whole way through, the same tempo as part one. The foundry breakcore now comes in at a heavier, slower pace.

## 1.16.3
- Iron Bloom (Last Light, Part II): one steady tempo (160 bpm) the whole way through. The opening plays at half speed on that tempo, and the breakcore no longer speeds up.

## 1.16.2
- Fixed: Day One could get stuck. If your plants finished off the Rollback demo Muse before it reached the Rollback, the tutorial waited forever and the level never ended. Demo steps now move on, a demo Muse can't spend a real Rollback, and leftover tutorial Muses can't block the win.
- Added automated tests for the Day One tutorial (npm test); the deploy runs them first.

## 1.16.1
- Fixed: skipping the Day One tutorial during the Rollback demo left that row's Rollback used up (or let a leftover demo Muse spend it). Every Rollback is back when real play starts.

## 1.16.0
- Act II level 8, "Vendor Lock-In": Monolith's sales drones come to sign the Grove to a lifetime contract. Smog 50%, three Heat Vents, new cutscene (greyer again) and two hands-off demos.
- New enemy, Lock Drone: flies over everything and clamps a padlock on the first plant it reaches. A locked plant does nothing (no dew, no shots, no Watts) until the drone is shot down by a plant behind it.
- New plant, Migration Vine (100 dew): rips a Lock Drone off a locked plant in the 3×3 around it and smashes it. It regrows between grabs (slower in smog) and can't free itself.
- Campaign map: the "coming soon" Act II levels are numbered correctly.

## 1.15.0
- Iron Bloom (Last Light, Part II): the slow foundry groove is gone. After the opening (about 0:12) a factory whistle snaps it into fast foundry breakcore that speeds up (160 to 196 bpm) as the smog spreads. Drums and bass are cut up fresh every bar, so it no longer loops the same two bars, and the old calliope hook is gone.
- New Act II theme "Foundry" (in the Song Studio's motif library): a piston-like hammered root, a climb through the tritone and a grinding fall. Iron Bloom plays it on gear bells, calliope and organ, a different voice on each pass in the game.
- Song Studio: new "smog" section and "gearbell" motif instrument.

- Main Theme: bars 11-16 reworked with new material (a climbing harp counter-line, rising bell arpeggios, then brass and bells together an octave up) instead of repeating the theme lower. The Home Screen arrangement gets the same fix.
- Song Studio: select several parts at once (tap part 3, then part 4) to loop and edit just that stretch; new "harp" motif instrument and "Grove Rise" counter-line.

## 1.13.0
- Cutscene sound effects: 8 emotions (Hopeful, Triumphant, Ominous, Betrayal, Comic, Sad, Tense, Shock), each with a short original synthesized sting, assigned to 24 Act I cutscene lines. A sting plays once as its line appears, a new line cuts off the last one, and the effects volume and mute apply.
- New review page at ?stings ("Cutscene sounds" in the footer and Song Studio): hear every line with its sound, play a whole scene, change or mute any line's sting, and tune each emotion's volume and pitch. Changes are saved in the browser and used by the game there.

## 1.12.0
- Iron Bloom (Last Light, Part II): no leitmotif now; new struck "gear bell" sound around 0:20, then at 0:30 it breaks into double-time breakcore that keeps speeding up (160 to 196 bpm) and gets grittier as the smog worsens.
- Main Theme: the minor verse that went off key (0:14-0:27) is now played on a new in-tune FM bell.
- Song Studio: new "bell" instrument for motifs; songs can speed up as they play (smogcore).
- Music after Last Light no longer stays muffled.

## 1.11.1
- Tuskers redesigned in cobalt and grey: cobalt plating with steel-grey ears, legs and trunk rings, and silver eyes and glow lines (Smog Belchers and Rampagers keep their orange glow).

## 1.11.0
- Magenta mode: fast forward now goes up to 3x, 4x and 5x (other modes stay at 2x; the music never speeds up).
- Act II cutscenes now take place in the daytime, under a smoggy sky that gets worse each level (level 6 hazy blue, level 10 brown-grey murk).

## 1.10.0
- The home screen and level map play "Mongo vs Muse (Home Screen)", a new bass-free arrangement of the main theme.
- New Act II track "Iron Bloom (Last Light, Part II)": picks up where Last Light Over the Grove ends and always plays right after it.
- Song Studio: every song has its own link (?editor/<songname>), the address bar follows the song, and a Copy song link button.
- Removed the "Bass & Breaks" sample song from the Song Studio.
- Tuskers are now cobalt blue with ice-blue glow lines.

## 1.9.0
- Song Studio steam kit: "Radio static on bars" setting.
- Subtle radio static in Ashen Gears (bars 2-3), Piston March and Soot Lullaby.

## 1.8.0
- New Song Studio track "Mongo vs Muse (Main Theme)": the leitmotif as a full piece, passed between instruments (editor only).
- "Last Light Over the Grove": the Act II steam instruments (drone, bellows, anvil, chime, clanks, a factory whistle and the calliope theme) take over in the last bars.
- Song Studio: overall volume slider.

## 1.7.0
- Thermal Moss now puffs out Watt sparks you tap to collect, like dew; untapped sparks fizzle out after 8 seconds.
- Rampagers flatten Thermal Moss and Scrubber Fern outright (the intro, demos and cutscenes warn about it).
- Balance: level 6 starts with 275 dew.

## 1.6.0
- New Act II track "Last Light Over the Grove": no machines, a warm sunny Grove theme that slowly fills with soot as it plays.
- Song Studio: new "meadow" section type, and decay songs (filter closes, detune, minor chords, crackle) via `decay: true`.

## 1.5.0
- New Act II enemy: Rampagers. In every stampede (surge) wave two of them charge down flashing lanes; they can't be hit or stopped and trample each plant for half its max health. New demo in level 6.
- Balance: Storm Orchid toned down (24 damage, fires every 2.8s, 18s cooldown).
- Act II no longer has Replica Set Root: only Mongo Leaf and Brace Sprout carry over from Act I.

## 1.4.3
- Scrubber Fern's cooldown now matches its 60-second lifetime, so only one can be alive at a time; card, demo and cutscene explain it.

## 1.4.2
- Level 7 is now "The Oplog River", turned into a data swamp by Monolith's runoff.
- Smog Belchers raise the smog for good the longer they live (+1% every 2 seconds, up to +25% a level).

## 1.4.1
- Pause button draws a real two-bar pause icon (and a play triangle while paused).
- Home screen: the Tusker replaces the Muse beside the board while Act II is highlighted.

## 1.4.0
- New plant: Coolant Lily (level 7), the only plant that grows on the river; slows Tuskers.
- Act II only carries over Mongo Leaf, Brace Sprout and Replica Set Root from Act I (no bombs).
- Scrubber Fern wilts after 60 seconds, with a ring showing its time left.
- Pause button is now a big pause/play icon.
- The checkpoint surge no longer speeds up the music (it adds drums and a siren instead).
- The win screen no longer shows a "Level map" button.

## 1.3.0
- Level 7 "The Dying River": 50% smog, a polluted river you can't plant in (Tuskers wade through it slowly), Smog Belchers, Scrubber Fern.
- New plant: Storm Orchid (150 Watts), chain lightning across 3 enemies.
- Thermal Moss demo explains that dew and Watts are separate resources.

## 1.2.2
- Balance: Arc Orchid fires a single arc (chain lightning moved to the Storm Orchid).

## 1.2.1
- Balance: Act II smog weakens every plant (dew and firing speed); the meter shows "plants at N% power". Watt plants ignore it.

## 1.2.0
- Act II shows Tuskers everywhere: Tusker side character with its own lines, Tusker names in labels, banners, overlays and demos.
- Root Access is now Magenta-only.

## 1.1.0
- New Act II enemy: Tuskers (tusker, calf, bull), with a new demo and cutscene beats in level 6.

## 1.0.0
- Campaign Act II begins: level 6 "Smoke on the Horizon", smog, Heat Vents, Watts.
