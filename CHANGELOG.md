# Changelog

All notable changes to MetaCodex. German version: `CHANGELOG.de.md`.

## [Unreleased]

## [1.1.31] - 2026-12-04

### Fixed

- **The Omnium tome shows the two runes 12.1.7 added.** One sits beside row
  4, the other is a new row 6; neither offers a choice. The tome's layout
  now comes from the game data, so a new node appears without an addon
  change. Who has unlocked them is not measured.

## [1.1.30] - 2026-12-04

### Fixed

- **Ranks above 6/6 only for weapons and trinkets.** Since 12.1.7 Hero and
  Myth have ranks above 6/6, reached with a new upgrade item and only by
  weapons and trinkets. The level picker offered them for
  everything, so a ring stood at "Myth 9 - 344", a level it cannot reach.
  These ranks now say "weapons & trinkets only"; rings and armour stay on
  6/6 of the same track, in the list and in the tooltip. The ranks come in
  the game's order, read from the game data.

## [1.1.29] - 2026-12-02

### Changed

- **Interface 120107 for patch 12.1.7.** 12.1.5 is no longer listed.

### Fixed

- **The source filter on Popular showed nothing for dungeons.** Only the five
  most worn items per slot were kept, before the filter. In M+ those are
  mostly raid trinkets, so for 22 of 40 specs "All dungeons" had no trinket
  at all and the window said nobody wears anything from there. That was
  wrong. Now every filter level gets its own five: all dungeons, all raids,
  a single dungeon or boss, crafted. Under "All platforms" the answer comes
  from the platform that measured the most items there, and the status line
  names it.

## [1.1.28] - 2026-11-10

### Added

- **Search on the drops page.** Type any part of an item's name, in the
  game's language. Matches stay bright and everything else is greyed out,
  so you still see what else drops in the same place; the hint counts the
  matches.

### Changed

- **The drops page has no activity button any more.** It shows every dungeon
  and raid of the season anyway; the button looked as if it narrowed the
  loot. Shares now come from M+ (High Keys) for dungeons and Raid (HC) for
  raids.

### Fixed

- **The drops page showed almost nothing.** The Adventure Guide loads its
  loot from the server and answers the first question with an empty list:
  measured in game, Den of Nalorakk gave 0 drops and 8 a minute later. An
  empty answer counted as final for the whole session, so only the measured
  pieces stood there. An empty or incomplete list is now asked again when the
  journal reports new data, and otherwise every few seconds, for up to half a
  minute.

## [1.1.27] - 2026-11-07

### Changed

- **The majority build.** The most common exact build says little, because
  one different talent makes a new build: the Elemental Shaman's had 790
  players and 1 %, with talents most of them do not take. On top now stands
  the build of a real player whose talents are chosen most often, with the
  string the game wrote. The list and the card say how many players it rests
  on and how many of its talents the majority also takes; percentages on the
  alternatives remain the share playing exactly that build.
- **The largest sample decides.** The first source with a string used to
  provide the build. Now the one with the most players does, as with stat
  targets, and its alternatives come with it.
- **At a dungeon** the list opens on the key bracket with the most players
  for your spec, and says so if that is not high keys.

### Fixed

- **M+ high keys showed builds of a handful of players.** raider.io's run
  list covers the meta specs: 21 of 40 specs had fewer than five players
  there, and Survival showed one player's build as "100 %". Warcraft Logs now
  provides strings too (2300 in the first run, each checked against the
  logged build), and murlok's full top 50 per spec go through the verified
  profiles instead of ten. In the first run every spec rested on at least 38
  players, with a median of 46.
- **Far more builds per dungeon:** 286 of 320 spec and dungeon pairs have one
  of their own, up from 119. The median is five players, so below five the
  list says "only N players measured" rather than calling it a majority.
- **Talent preview:** a talent with several tiers (apex talents) counts as one
  talent: one point short is one red frame, not a green and a red one.

## [1.1.26] - 2026-11-04

### Added

- **Builds for where you stand.** At the entrance of a season dungeon or
  inside it, the Builds button at the talent frame opens the list on that
  dungeon's builds, one click from loading; in a raid, on your difficulty.
  Your selection stays as it is, a manual pick wins until you move on, and
  it can be switched off in the settings.

### Fixed

- **Stat targets from Warcraft Logs counted potions drunk before the
  pull.** Liquid Luster adds 420 Versatility per stack, Potion of
  Recklessness trades the lowest secondary for the highest - and both
  were in the stats at the pull without showing among its auras. In M+
  about four in ten players carried one, which put Versatility about
  100 above murlok.io on average; it is now within about 30. Checked against the armory of 145
  players: without a potion, Versatility matched to the point for every
  player whose gear had not changed. Players with such a potion active
  at the pull are now left out of the targets; which potions count comes
  from the game data, and the potion buff itself tells whether it was
  already running at the pull.

## [1.1.25] - 2026-10-31

### Fixed

- **Stat targets from Warcraft Logs included flask and weapon oil.**
  The logs read stats at the pull, when both are already active, while
  murlok.io reads the armory. In M+ the sum of the four secondaries was
  higher in the logs for all 40 specs, by about 290 on average. The
  collector now takes the flask (165) and Thalassian Phoenix Oil (13 or
  16 on crit and haste, per weapon) out again, player by player, and
  leaves out anyone carrying a rating buff of unknown size at the pull -
  food, mostly: 2 to 6 % in M+, 3 to 11 % in raid. Checked against the
  armory of the same players: the flask is never in it, so the
  correction is right; haste, mastery and crit now agree with murlok to
  within about 25 on average across all specs.
- **murlok.io's stat targets counted as zero players.** They are the
  ratings of its top 50, but without a count they lost to any log
  sample: the Restoration Druid got 1668 haste from 14 players in M+.
  They now count as 50, and the hint says "From the top 50 players on
  murlok.io" rather than calling them a median.

### Changed

- **Stat targets below five players** are shown instead of left out,
  with a hint that the sample is thin.

## [1.1.24] - 2026-10-28

### Changed

- **German wording**: the interface says "Spezialisierung" instead of
  "Spec" and "Speccs", as the game does, in all seventeen texts. The
  section "Gruppen & Specs" is called "Gruppen & Klassen" - short enough
  for the sidebar.

### Fixed

- **The MetaCodex button stayed on the Reputation and Currency tabs.**
  It hung on the whole character frame, which is narrower on those
  tabs, so it floated beside it. It now belongs to the Character tab
  itself: it shows there only and closes with it. A position you moved
  it to is kept.
- **The talent preview marked talents you have as missing.** Some
  talents carry two numbers - the tree's and the one in the logs (the
  shaman's Ancestral Swiftness is 443454 in the tree, 448861 in the
  measured builds). The preview found the node by name but compared
  "do you have it" by number, so the talent stood green, with a red
  frame beside it. It now compares with the tree's own number. Checked
  against every talent of every spec's builds.

## [1.1.23] - 2026-10-27

### Added

- **Simplified Chinese (zhCN)**, the whole interface, translated by
  Maple Saint (nanjuekaien1). It follows a Chinese client by itself and
  can be chosen on any other: `/mc lang zh`, or 简体中文 under language
  in the settings. The addon list shows its description in Chinese too.

### Changed

- **Rotation: tabs and hero tree.** The tabs are plain text, the open
  one underlined in the class colour. The hero tree is a dropdown at
  the right of the same row - it used to sit as two more buttons right
  against the tabs and, in German, looked like part of the last one.

### Fixed

- **Talents marked green that you already have.** The talents the game
  gives for free - the first node of the hero tree, the starting nodes
  at the top of the class tree - counted as missing, so nearly every
  spec showed "3 green to add" on talents that were long lit. They now
  count as taken, and never as lost.
- **Other classes' builds at the talent frame.** With another spec
  chosen in the window, the list at the talent frame showed its builds
  on your own tree - shaman builds on a rogue, "73 red to drop". The
  talent frame shows your tree, so it now always shows the builds of
  your active spec.
- **Monk: "Invoke" in German.** Six sentences for invoking Xuen, Chi-Ji
  or Niuzao were missing in German and showed in English.

## [1.1.22] - 2026-10-26

### Added

- **Rotation (beta).** A new section under Overview: what to press, in
  plain sentences - "Use Ascendance on cooldown", "Cast Lava Burst when
  Master of the Elements is not active", "before its charges cap",
  "when you have enough Fury", and the filler at the end.
  - **Damage dealers and tanks**: the priority SimulationCraft plays,
    cut to the build the measured top players of your spec run.
    Talents they do not take and spells of a hero tree they do not play
    drop out. One rotation per hero tree (with a switch where enough top
    players play each), per activity and per difficulty - Normal, Heroic
    and Mythic, the high keys and +7 to +21. Where one level has too few
    measured players, the activity's together stand in, and the card
    says so.
  - **Single target and AoE**: the AoE tab says from how many targets it
    applies - the count at which SimulationCraft turns to its AoE list.
    Where it plays a spec the same against one target and many, there
    is one list, "Single & multi target".
  - **Before the pull** (what to keep up, what to precast), **potions &
    trinkets**, what to use **on the move**, and an **example opener**
    measured on raid pulls.
  - Marked as a beta: it is new, and not every line has been checked by
    hand yet.
- **For healers, measured instead of simulated.** SimulationCraft does
  not simulate healing, so the healer card shows what top healers cast
  on Warcraft Logs:
  - **Single-target and group healing** as two lists. Whom a spell heals
    is the game's own text; the order is how often they press it.
  - **Damage that heals** names the talent it heals through - Atonement,
    Way of the Crane, Life-Giver's Flame.
  - **Major cooldowns** by whom they protect: for the group, held for an
    ally in trouble, your own protection, and tools for the moment.
  - Potions and trinkets with their own icon and name.
- **Groups & specs.** A new section under Overview: who plays with whom
  at the top.
  - **M+**: the most common groups of five and the specs per role, from
    the high keys (raider.io) and +7 to +21 (Warcraft Logs), also per
    dungeon - falling back to all dungeons, never to the other bracket.
  - **Raid**: per difficulty, how many kills a spec is in and how many
    of it on average.
  - **PvP**: which specs stand among the top players of each bracket.

### Changed

- **"Guides & Rotation" is now "Guides".** The rotation has its own
  section.
- **The platform button shows only where it changes something.** The
  rotation and the races depend on no platform; there it is gone.
- **No shopping buttons at the bottom of the window.** "Create shopping
  list" and "Search now" stood under every section and are of use only
  at the auction house, where the list beside it has them, as does the
  reminder. "Also buy for" in the spec menu went with them.

### Fixed

- **Monks and Fury warriors**: talent builds are read against the live
  talent tree again, with their hero talents. Windwalker had no hero
  tree, Fury builds were read against a test tree.
- **Omnium Folio**: row 5 was missing for specs with fewer than ten
  measured players at one activity (Marksmanship, Frost). It now comes
  from the nearest activity that has it, and its heading says from
  where. The druid's spec menu no longer shows an empty fifth entry.

## [1.1.21] - 2026-10-19

### Fixed

- **MetaCodex did not open during a Mythic+ key.** Inside a running key
  the game keeps your combat ratings secret for the whole run, between
  pulls too, and v1.1.20 took that for combat. Now only your own combat
  keeps the window closed - it opens while the group pulls without you,
  and still closes when you start a fight yourself.
- **Your values in the key.** The stat targets showed no bars of your
  own there. MetaCodex now remembers your ratings whenever the game
  hands them out - on entering a world or instance, before the key
  starts, and on every gear change - and shows them during the run,
  marked "as before the run". They do not change there; the gear is the
  same.

## [1.1.20] - 2026-10-19

### Added

- **Races.** A new section under Overview: which race the measured top
  players of your spec play, and what a race brings in damage.
  - **Played** comes from raider.io - every player of the best 2,000
    M+ runs and the profiles of the top raid and PvP players, each
    player counted once. Where an activity alone has fewer than fifteen
    measured players, its family steps in (all raid difficulties, all
    PvP brackets), and failing that all activities of the spec - race
    is chosen per character, not per activity. The tooltip says when.
  - **Simulated** comes from bloodmallet.com (SimulationCraft): the DPS
    lead over the weakest race, at 1, 3 or 5 targets in M+ and 1 or 3
    in raid. Within 0.2 % of the best counts as level - the sims carry
    about 0.1 % error. Healers, Augmentation, Devastation, Balance and
    Guardian have no race sims there and show only what is played.
  - One list across all factions, sorted by the simulated lead; a
    filter narrows it to Horde or Alliance, with races of both sides
    under each. The tooltip lists the racial abilities as the character
    creation describes them.

### Fixed

- **The window showed the previous section** under a new heading when
  opened in combat. The game keeps combat ratings secret there, and
  building the stat targets broke on them. MetaCodex now does not open
  in combat at all - nor while the game keeps your values secret, as
  when you are dead and your group still fights - and closes when a
  fight starts.

## [1.1.19] - 2026-10-19

### Added

- **"Favourite dropped!"** When a piece you marked as a favourite - in
  any spec of the character - drops for someone else, a small window
  opens after the boss or at the end of the dungeon: the item and who
  got it, as name-realm in their class colour.
- **Whisper with one click**: "Hey, do you need [item]? If not, I'd be
  really happy if you could trade it to me :)" - always in English,
  since it goes to players from any realm, and always to name-realm.
  During a keystone or boss fight the game blocks whispers from
  addons; then the button says "Waiting..." and the whisper goes out
  on its own as soon as that is over.
- It can be switched off under Settings -> Loot.
- **A green tick on drops you already have** in the drop view -
  equipped, or anywhere in bags, bank, reagent or warband bank. The
  tooltip says so too, and the legend explains it.

### Changed

- **Settings**: the on/off switches stand in four groups - Buttons,
  Tooltip, Loot, Reminders - instead of one long list.

### Fixed

- **Rogues saw no weapon oil.** They were treated like shamans, whose
  own weapon buff takes the oil's place. A rogue's poisons are a buff
  on the rogue, not on the weapon - and measured, 95-100 % of top
  rogues in M+ carry an oil. It is back in consumables, reminder and
  shopping list.

## [1.1.18] - 2026-10-17

### Fixed

- **Lua error on the scroll bar.** Hovering or dragging the scroll grip
  raised "Style.lua:382: attempt to call a nil value". The grip was
  coloured with a function meant for text. Reported on CurseForge,
  with the full log - thank you.
- The game version is 12.1.5 only; 12.1.0 is no longer listed.

## [1.1.17] - 2026-10-15

### Changed

- **Drop locations, rebuilt.** Every current dungeon and every raid boss
  now lists all drops for your spec - straight from the game's
  Adventure Guide with its class and spec filter, the same list as its
  Loot tab. Before, only the pieces top players wear were shown,
  compared with what you have equipped. What is measured still carries
  its share of top players. Dungeons and raid always both show,
  whatever activity is picked; raids are split by boss in journal
  order. Crafted, set, PvP and world pieces stand in a card
  "Elsewhere" at the bottom.
- **Favourites.** A click on an item marks it as a favourite - gold
  frame and star - per character and spec. The hint line names where
  most of your favourites drop. The old account-wide stars carry over.
- **Highlight** gains "Most worn (per slot)": the most worn piece in
  each slot, the first two for rings and trinkets. Each marker has its
  own colour - favourite gold, most worn purple, matching stats
  turquoise - and a legend above the list says which is which. The
  frame shows the most important one; a small dot in the corner shows
  a second. "Must have all" now applies to the stats alone.
- Gone from the drop view: the comparison with equipped items and item
  levels, the sort order and "Ignore".

### Fixed

- **"Data/Catalog.lua is missing or empty. Run tools/build-catalog.js."**
  A first-time player saw only this - a message for whoever builds the
  addon. When the game does not load the data folder, MetaCodex now
  says in plain words what to do, and a data folder switched off in
  the AddOns list is switched back on by itself.
- The TOC files list interface 120105, for patch 12.1.5.

## [1.1.16] - 2026-10-14

### Added

- **Diminishing returns at the stat targets.** Past a certain amount
  of rating, every further point of a stat brings less: full value up
  to 30 %, then 90 %, from 39 % on 80 %, and so on. When your own
  rating is past such a threshold, the part of the bar beyond it turns
  red, a tick marks the threshold, and the right column says "past
  threshold". Below the bars, one card explains it in a small table:
  the stat, where the penalty starts, what each point still brings, and
  what 100 more points are worth there.
- The numbers come from the game itself, asked live - nothing is
  hard-coded, so the display stays right if Blizzard moves the
  thresholds. Measured on a Retribution Paladin and an Elemental
  Shaman: the same curve for every class and spec. In points rather
  than percent, because for mastery a percentage would be the value
  before the spec's own factor and not match the character sheet.
- It stays out of sight until it applies. The measured stat targets
  sit almost entirely below the first threshold, so most players will
  never see it - a warning that never applies would soon be ignored.
- **"Also worn by" can be switched off on its own**, without losing the
  rank numbers next to the stats. Asked for on CurseForge.
- **Settings → Features**: every on/off switch in one place - minimap
  button, character-frame button, tooltip, other specs in the tooltip,
  reminder, reminder on entering, shopping list at the auction house,
  talent button. Before, they were spread over two tabs, and you had to
  know where each one lived. What a feature fine-tunes (amounts,
  thresholds) stays next to it.

### Changed

- `/mc probe` measures every diminishing-returns threshold of the
  character it runs on.

## [1.1.15] - 2026-10-14

### Added

- **"Also worn by" under an item.** Which other specs wear this piece,
  with their share and the activity it was measured in - the question
  behind every warbound drop: is this good for one of my other
  characters? Two lines by default, everything while Shift is held, and
  Shift works at once, not only on the next hover. The activity stands
  once as a heading instead of in every line, and one grey line says
  what the numbers are: the share of that spec's measured players.
- Only what was measured, and only where the measurement says how many
  players it rests on. Behind "50 %" at 2v2 there were two players -
  one of them wore the piece - so sources without a known sample of at
  least fifteen contribute nothing, and under twenty percent it is not
  "worn by". PvP is not in, for exactly that reason. raider.io and
  Battle.net now report their sample; before, only Warcraft Logs did.
- **"Stats fit"** for pieces no measurement covers - a drop from a
  delve, a world drop. It names the specs whose two highest measured
  secondary stats are exactly the ones on the piece. Armour type and
  main stat decide who could wear it at all; weapon types come from
  the measurement (whoever carries a mace in the data can wield one).
  It stays silent where the answer would be a guess: trinkets are their
  effect, not their stats, and nobody here measures effects.
- It appears only where the piece can still reach another character:
  warbound, bind on equip, unbound - and loot from M+ and raids during
  its two-hour trade window. The measured block above stays regardless;
  it says whether you yourself are right.
- **/mc fit** - with the mouse over an item, it prints step by step
  why something does or does not stand under it.

### Fixed

- **The talent preview counted nodes, not ranks.** A full tree showed
  "5 green added, 0 red removed": the five new talents were paid for
  with second ranks the build does not take, and those were invisible.
  A rank that falls away is now a loss like any other.
- **Upgradeable warbound pieces carry several main stats** - strength
  AND intellect until equipped - and the game reports only the one
  that fits the character standing in front of it. The greyed-out one
  in the tooltip counts now, so a breastplate is no longer taken for
  spellware.
- **Cloaks** carry the subclass "cloth" and would have gone to three
  caster classes. Everybody wears a cloak.
- **The data run lost two more nights.** wago.tools answered HTTP 503
  for a minute; the catalog had its own patience of exactly one
  minute instead of the shared four and a half, raider.io died on the
  file the catalog could no longer write, and the publish step stopped
  at that missing side file. Then patch 12.1.5 opened a new ranking
  partition at Warcraft Logs, which is empty until people log fights
  in it - raid rankings now fall back to the previous partition until
  the new one fills.

## [1.1.14] - 2026-10-11

### Fixed

- **The rotation link led nowhere, for all forty specs.** Wowhead's
  page was called /rotation-cooldowns-abilities and is gone. Since
  Midnight the address ends in the role:
  /rotation-cooldowns-pve-dps, -healer, -tank. Measured, not assumed -
  all forty specs were asked with all three roles, and every one has
  exactly one page that answers: 27 dps, 7 healer, 6 tank, none
  ambiguous, none missing. The other three links (best in slot, Method,
  murlok.io) answer for all forty as well.
- The role comes from your **client**, which knows it for every spec,
  also for one you are not playing. The game's own tables carry it as a
  second source, and both agree on all forty. Where neither answers,
  /overview stays as the fallback instead of a dead link.
- **Four nights in a row the data run published nothing.** Twice a check
  measured the weather instead of a rule - it demanded that a filter
  show fewer rows, while the honest answer was "all of them". Once ten
  minutes of finished measurement were thrown away because the lookup
  for a refinement could not reach its server. The run now writes its
  harvest even when the refinement falls away, and waits minutes rather
  than seconds for a service that is briefly down.
- **A single 504 from wago.tools killed a whole activity of the nightly
  run.** On 8 October it died after 143 minutes with two hours of raid
  data already written; raid-normal fell away because one catalog fetch
  timed out at the other end. A gateway timeout says nothing about our
  request - asking again is the answer to it. Five attempts now, with
  growing pauses that add up to more than four minutes, and only for
  5xx and network errors: repeating a 404 or a 403 would be asking the
  same wrong question louder.
- **The build job ran three of the four rule tests.** They were listed
  by name, a fourth was added, and it would never have run. A test
  nobody knows is not running is worse than none.

## [1.1.13] - 2026-10-07

### Added

- **Tier set bonuses for the spec you are looking at**, not the one you
  are playing. Blizzard draws a tier piece's bonuses for your active
  spec; look up restoration as elemental and you read the wrong bonuses
  on the right piece, with nothing saying so. The bonuses of the shown
  spec now stand under the tooltip, named. Only when the two differ -
  where they agree, Blizzard already has it right.
  Measured first: the same trousers return different spells per spec
  (262 gives 1296625/1296626, 263 gives 1296627/1296628, 264 gives
  1296629/1296630), so the call really does respect the spec. No class
  or spec is written down anywhere - we ask the client with the chosen
  number, which is why it holds for every class and every spec.
  Blizzard's own lines stay: tooltips are built from data and anything
  written into them is gone on the next pass - tried and dropped again.
  So the block above is explained instead, in one line, naming the spec
  it belongs to. Unlabelled it reads as the answer to the question you
  just asked; one sentence turns that around.
  Each line says how many pieces it takes - "Set (2):" and "Set (4):".
  The number comes out of the spell's own name ("... Class Set 2pc"),
  not out of the order they arrive in; only where the name carries none
  does the position decide, and then only for exactly two bonuses,
  which is how a class set is built.

## [1.1.12] - 2026-10-03

### Fixed

- **The button on the character frame could be dragged behind the stat
  panel and then not be dragged back.** It sat twenty frame levels above
  the window, and Blizzard's panels sit higher - whatever draws on top
  also takes the mouse, so the button was stuck there. Twenty was a
  guess; it now measures how high the frames in that window actually lie
  and sits five above them. Shift-right-click still resets it, but
  nobody reaches for that while stuck.

## [1.1.11] - 2026-10-02

### Added

- **The preview in the talent tree.** Hovering a build draws it on the
  tree itself: green around what you would gain, red around what you
  would lose. Two names in a row do not say where to click.
- **Against your own tree**, not against the most common build. The data
  carry the complete talent list per build - 76 nodes on average - and
  the client says which nodes you have purchased; the difference between
  those two sets is the answer.
- **A pin on each row holds the preview**, so you can take the mouse off
  the list and go read what a marked talent does. At every talent in the
  tree stands Blizzard's own tooltip, complete, with ranks.
- **What gets no frame is named, with the reason.** Three reasons that
  mean different things - and the most common is the most valuable thing
  the preview can say: this build plays a different hero tree than you.
  That cannot be seen in the tree, because the other one is not drawn.
- In the window, a build's row says in its tooltip **which talent goes in
  for which**, with icons and with what each one does.
- A switch for the builds button at the talent frame, beside the other
  ways in. It sits in Blizzard's window at the corner where others keep
  Raider.IO - the setting existed, only the row to reach it was missing.
- The builds list hangs off the button, always, and moves with it. Only
  one thing is draggable, because two that move independently drift
  apart - and then the button is up in the tree and its list down at the
  bottom.

### Changed

- The list opens beside its button instead of above it, and the tooltip
  is pinned to the list rather than to the hovered row: button, list,
  tooltip in a row, always in the same place.
- `/mc talents` writes its report into the copy window instead of the
  chat, like the probe report. Thirty lines of measurements in the chat
  are read by nobody and cannot be copied out of it at all.
- **In a PvP bracket the PvP talents get a window of their own**, beside
  the builds. Blizzard's loadout string does not contain them - they sit
  in three slots that no import string touches - so no build ever loads
  them and the preview cannot frame them. They are measured all the
  same, and whoever stands there in a bracket still has three picks to
  make. Icon, share, and the game's own spell tooltip on hover.
- **They were missing from some brackets entirely.** The collector keeps
  only talents between 15 and 85 per cent - what 98 per cent take stands
  in the build anyway. But no build carries a PvP talent, so throwing
  away the unanimous ones deleted the answer completely: zero of eleven
  for elemental shaman in 3v3, while 2v2 had four. Unanimity is exactly
  the answer there. Takes effect with the next nightly run.

### Fixed

- **The builds button at the talent frame sat on Blizzard's own loadout
  dropdown** for anyone who had never dragged it. The default was a
  fixed 12/12 from the bottom left corner; measured in the client, two
  fields stand there on the same line - the loadout dropdown at x+48,
  y+26, 200x30, and the search box at x+268. A 30 pixel button at y+12
  clips both. It now looks instead of counting: one line above that strip,
  then left to right past anything already lying there - no matter
  whose. Another addon's button in that line is stepped around, not
  covered; frames are found as frames, so one we have never heard of
  counts too. Move the bar in a patch and the button moves with it; find
  nothing and it falls back to the old corner.
- **Sources cut its instance names although the row was half empty.**
  The name column was fixed at 150 points, measured for the raid row and
  its fourteen boxes; a dungeon has three. It now takes a third of the
  width, between 150 and 300.
- **Talents had no sentence under its title**, only the gap where one
  belongs. Every other page says there what its percentages mean.
- **A consumable at 14 of 20 said "enough" and "need 6" in one row.**
  "Enough" meant the reminder stays quiet, not that the stock meets the
  target - the threshold is a setting of its own. The word says that now.
- **The builds list at the talent frame truncated every line** and showed
  the full text nowhere. It is wider, and it answers on hover.
- The special socket, of which there is one, reported "1 sockets".
- The shopping list beside the auction house ended mid-sentence.
- **Green and red boxes stood in empty space.** They were real nodes
  sitting behind the builds list: the frames were drawn above everything
  including that list, while the icon they belong to stayed hidden
  underneath. The frames now sit just above their own button.
- **The frames were two hairlines and vanished.** On a talent icon that
  already wears a golden frame, one pixel is invisible. Three pixels and
  a light wash of the same colour answer from two metres away.
- **Descriptions were dropped once a swap passed six talents**, so that
  one line named an effect and the next did not, with nothing saying
  why. Every talent carries its text now; past six it is cut at a word
  boundary, with an ellipsis, so the cut is visible rather than guessed.
- **A talent the tree holds under a second spell id got no frame.**
  Measured in the game: the tree carries 443454 "Ancestral Swiftness",
  our data carry 448861 - same name, different number, and
  GetOverrideSpell links neither to the other. By number alone the
  preview could never have found that talent, in any class. The name is
  the bridge, and both sides take it from your own client: our data
  store only ids, the name always comes from the game. That makes it
  right on any language client and needs no list anybody maintains. The
  id still goes first; the name only answers where the id found nothing,
  and only where it is unique - two nodes sharing one make it choose
  neither, because a frame around the wrong node looks like an answer.
  On the client it was built against, one talent of seventy-seven needed
  it, and `/mc talents` counts that so it stays a measured number.

## [1.1.10] - 2026-10-01

### Added

- **One layout for every section**: title, the sentence that answers the
  question, the pickers starting at the left, then the list. They used
  to sit beside the title and move with their number - one far right,
  three further left, five into a second row.

- **The builds at the talent frame.** Opening it is the moment of
  choosing a build; until now the way there was open the addon, find the
  build, copy the string, go back, Import, paste. A button at the frame
  opens the list, a click loads the build - through the same method
  Blizzard's own Import dialog uses. In combat it says so, and when it
  fails the string lands in the copy box.
- The button is draggable and remembers where: we cannot know which
  corner of the talent frame is free on someone else's screen.
- The activity picker there is grouped like the window - M+, Raid, PvP,
  then the samples, then dungeons or bosses.
- **"All levels"** in the keystone picker: a state of its own, not the
  absence of a choice. It turns the comparison off, so nothing is dimmed.

### Changed

- **The menu is grouped by the question a section answers**, not by the
  kind of its data: Overview, Talents, Gear, Before you go in, Settings.
  Enchants, consumables and the reminder sat under Gear because they
  involve items - they all answer "am I ready?".
- **"Gear" is now called "Popular"** - that is what it measures: how
  many of the best wear a piece. And "Sources" says where it drops.
- Embellishments moved onto the crafted page. An embellishment is not an
  item of its own but an addition to a crafted one; two menu entries
  meant making the same decision in two places.

### Fixed

- **The window could be dragged smaller than its own menu.** The sidebar
  is neither clipped nor scrollable - half of it stood over the game
  world. The minimum height is computed from what the menu needs, so it
  holds for the next section too.
- **The drops grid ran its second line through the icons.** It keeps its
  text column narrow because the boxes sit to the right; the renderer
  widened it again on every resize.
- **The button at the talent frame appeared on every tab** - including
  the spellbook - and could be dragged out of the window entirely.
- **Every second row looked greyed out.** Rows were 46.8 pixels high -
  a fraction - so every other edge landed on half a screen pixel and the
  client spread the fill across two. It was never a colour, it was an
  edge. Rows now sit on whole screen pixels, at any UI scale.
- **"Enchants" had lost half its name.** Cleaning up duplicate language
  keys on 28 September kept the wrong half of two - it reads "Enchants &
  Gems" again, and two tests now know the text.
- **The stat rows looked like an icon was missing.** The 26 pixels were
  for the rank that used to sit there and has long moved right. There
  are no icons for secondary stats - all 19,643 atlas elements were
  searched.

## [1.1.9] - 2026-10-01

### Added

- Upgrades now compares against what you wear. A piece worn by 43 % of
  the best is worth nothing when twenty item levels more hang in that
  slot already, so it steps back and stops counting - and the row says
  "1 you already beat". It stays visible: a set piece or a piece with an
  equip effect can be worth having a rank lower, and that trade-off is
  the player's.
- Item levels in the keystone picker carry the colour of what they mean
  this season: from Champion, from Hero, from Mythic, and above the
  highest rank a boss still drops, where only upgrading gets you. The
  boundaries are read off the season's own tracks, not written down.

### Fixed

- **The keystone picker put every level on the wrong key** - "311 (+6)"
  where "311 (+10)" is right. The client only answers with the vault
  level this season; the game data agrees, EndOfRunRewardLevel is 0 in
  all thirty rows of the season. Both mappings are now kept here, and
  they map a key to TRACK AND RANK rather than to a number: the same
  level exists in two tracks, and labelling by the number put "+10" in
  two places. The level itself still comes from the client, computed
  from that rank's bonus id.
- **"The way the best play" showed the base item level** - 28 under a
  ring the best wear at 311. The entry is gone; without a choice, what a
  +10 drops applies. The gear list had the same gap: its row said "level
  311" while its tooltip said 28.

## [1.1.8] - 2026-09-30

### Added

- **Upgrades**, a new entry under Gear: one row per instance, one box
  per piece the best of your spec wear, sorted by what is still open for
  you. The gear list answers "what goes on the head"; this one answers
  "where do I go for it".
- Dungeons first, raids below. The raid drops more than all eight
  dungeons together, and a list it always leads is not an answer.
- What drops in no instance gets its own rows - crafted, set pieces,
  PvP, auction house, no known source. A count alone ("8 crafted") is
  true and useless: it does not say which eight.
- Five pickers: slot, highlight, source, order and item level. The order
  is a question, not a verdict - "most still open" and "best single
  piece" are both sensible, so it is the player who picks.
- Highlighting by secondary stats, with a combination mode: crit AND
  mastery. An item the client does not know yet is neither highlighted
  nor dimmed - guessing there is expensive, because the stats are the
  reason for looking.
- Right-click a box to watch it (gold border and a star) or ignore it.
  Ignored stays visible, crossed out, and stops counting; the star never
  changes the order, because a preference must not move a measured
  number.

### Fixed

- **This expansion's crafted gear stood under "no known source".** It
  has no journal entry, no recipe spell and murlok only sometimes marks
  it - but the game data flags it, and 350 pieces carry that flag while
  not one of them appears in the adventure journal.
- **A helmet with an "Equip:" effect showed the effect nowhere.** The
  effect hangs on a bonus list, not on the item, and the link we build
  for the chosen item level dropped it. Nine items have an unambiguous
  effect list and carry it now; where it would need guessing, nothing is
  claimed.
- Rows are reused in this window, and the new view left three things on
  them: its boxes, the tooltip name of its instance, and a narrow text
  column. All three turned up in the gear list afterwards. They are
  cleared in the one place every row passes through.

### Changed

- UI.Refresh went from 54 to 40 upvalues. WoW allows 60, and beyond that
  the file stops loading without an error - the addon is simply gone.

## [1.1.7] - 2026-09-30

### Added

- A shopping list beside the auction house. It opens with the auction
  house and closes with it, lists what is still missing with icon, bar
  and "14 of 20", and a click on a row searches for that item.
  Shift-click puts its link in the chat.
- The list is docked to the outer right edge of the auction house, not
  placed inside it: that edge survives ElvUI and anything else that
  rebuilds the window.
- A switch for the list under Reminder. It hangs off the reminders: who
  turns those off wants quiet, and a window that opens anyway would be
  the opposite.

### Changed

- The chat line at the auction house is gone. It said in one sentence
  what the list beside the window now shows item by item.
- The buttons for Auctionator only appear when Auctionator is installed.
  Greyed out means "not right now" - without Auctionator it is "never",
  and a grey button then looks like a broken one.
- "Search" says in a tooltip why it is grey, and "Create list" is greyed
  out as well while the auction house is closed.
- Creating a list switches to Auctionator's shopping tab first and fills
  it afterwards. Auctionator's own event only reaches a tab that has
  been opened once, so the first click used to look like it did nothing.
- The list follows what you change: ignoring an item, a new target
  quantity or a purchase is visible at once, without walking away from
  the auction house and back.

### Fixed

- Ignored items stayed on the shopping list and were handed to
  Auctionator, although the window had stopped showing them. The rule
  now lives in one place instead of three.
- The list beside the auction house knew only half of what was missing.
  Consumables are counted in one place, enchants and gems in another; it
  asked only the second and could stand empty while the window listed
  five things.
- A death knight was told a rune was already on his weapon when a
  different one was on it. Any rune counted as done; now the recommended
  one does, and any rune only where nothing is recommended.
- A crafting item was shown in the wrong quality tier. Where a name
  appeared twice, the tier read last won instead of the most used one -
  in the current data 3 items against 109.
- A long item name wrapped onto the progress bar below it. Names are cut
  with an ellipsis now and shown in full on hover.
- The tooltip of a greyed-out button stayed invisible in the game though
  it was there in the test: a disabled button receives no mouse events
  at all unless it is told to.

## [1.1.6] - 2026-09-29

### Added

- The Omnium Folio, as a sub-entry under Talents: five rows, thirteen
  runes, per spec, per activity and per dungeon.
- Each row says how many players it was measured on. A rune is found by
  what it does in the fight, so the sample behind a row is smaller than
  the spec's, and hiding that would invite the wrong comparison.
- Row three holds a single rune and stands there without a percentage:
  there is nothing to choose.
- Residual Energy cannot be seen at all, so its number is what the other
  two in row five leave over. The row says "worked out, not seen" and
  never takes the accent colour - the smallest of the three carries the
  uncertainty rather than the largest.
- The weapon buff a class puts on itself is measured and shown, so a
  shaman's Flametongue and a rogue's poison appear where an oil would.
- Anything under "Other" in the reminder carries its own amount. Drums, a
  repair hammer and a Vantus rune are not one decision, and one quantity
  for all three was the wrong shape.
- Items nobody measured can be added to the reminder by ID, with a live
  preview and the game's own tooltip on hover.
- An ignore list: a row you do not want to hear about again goes away
  through a menu, and comes back the same way.
- A daily run can be started as a sample - one page per ranking, two
  encounters. Fifteen minutes instead of five and a half hours, for
  checking a change to the collector. Such a run publishes nothing: its
  numbers rest on dozens of players, not thousands.

### Changed

- The daily run starts at 00:05 UTC instead of 04:30, so the fresh tables
  are on CurseForge before breakfast rather than after lunch. The old time
  waited for a daily leaderboard reset that nothing here depends on.
- Missing enchants and gems are named, not counted. "Two gems missing"
  does not say which two.
- A socket holding a gem is no longer called empty. Wearing haste and
  versatility on purpose is a decision, not an omission.

### Fixed

- A shaman was told to buy oil. The line meant to suppress it could never
  work: in Lua `cond and nil or x` always yields `x`, so the branch that
  looked right did nothing.
- The share next to a talent build said whose fifty percent it is.
- Percentages that divide one sample add up to a hundred. In each folio
  row every player picks exactly one rune, so the numbers share a sample;
  rounded one at a time they came to 99 or 101. Across 790 rows of live
  data every one now lands on exactly 100.
- The stat rows no longer overlap the bar: a text without a width runs as
  far as its text is long, and the bar sits vertically straight across it.
- The stat rows say which percentage they mean - this stat's rating
  against the sum of the four secondary ratings, which is not the effect
  the character sheet shows.
- The raid difficulties got their boss picker back, and the raid's ninth
  boss with it.

### Changed (interface)

- The scrollbar belongs to this window: a slim rail in the class accent,
  draggable, and a click on the track jumps there. It appears only when
  there is something to scroll - Blizzard's arrows used to sit on short
  pages looking like there was more to find.
- The folio rows no longer repeat their own percentage in words, and a
  row without a second line centres its name.

## [1.1.5] - 2026-09-28

### Added

- The crafting tier is drawn at the icon - the mark the bags draw, in the
  same corner: on consumables, on crafted gear and on the embellishment
  reagents. It is read from the game's own quality tables, not guessed
  from how many tiers of the same ware exist.
- Stat targets say what they are: the median of the measured players, one
  stat at a time, with the middle half of the measured field behind each
  number. Explicitly not a BiS list.
- Rings and trinkets show two rows, because two are worn, and the heading
  says how many slots it stands for.

### Fixed

- Two of the same embellishment were counted as one. They are a choice of
  their own, and for many specs the most common one. The row names it once
  with "x2" and carries both tooltips.
- An embellishment was named after the lowest crafting tier of its
  reagent: the reagent was looked up by name, and the first hit won.
- Shares no longer round into a claim. A hundred percent appears only when
  it really is all of them, zero only when it really is none - the rings
  read 100, 1 and 0 percent, which is 101 and cannot be.
- The top pick is highlighted by rank, not from fifty percent up. A
  trinket worn by 48 percent is the most worn one just as much as one worn
  by 51.
- "Already on it" for gems is answered by the gems in the gear you are
  wearing, and follows when you swap a piece.
- "Pick from my bags" offers what is in the bags instead of what is in the
  catalog: an older rune was missing from the list although it lay right
  there. GetItemInfoInstant returns seven values, and the fifth is the
  icon, not the class.
- German headings kept a lowercase umlaut in the middle of capitals -
  string.upper knows only a to z - and the slot count read "1 slot(s)".

## [1.1.4] - 2026-09-28

### Fixed

- The minimap button sits on the rim of the minimap again, whatever size
  and shape it has - it was following a hardcoded radius.
- Korean and Chinese names are drawn with a font that can draw them, and
  the font is given back when a line or heading is reused.
- Tier set lists only this season's class set: not last season's, not the
  PvP armour, not a ring from a jewellery set.

## [1.1.3] - 2026-09-27

### Fixed

- v1.1.2 was packed with the catalog of the night instead of its own:
  the build died on a missing directory and the step swallowed the error.

## [1.1.2] - 2026-09-27

### Added

- The origin picker shows **every boss** of a raid, not only the ones
  something in the current list came from. Picking one nobody wears
  anything from says so in one line instead of showing an empty window.

### Fixed

- The chosen gear slot was deleted by the generic category check, which
  kept its pick under the same key. Picking Trinkets showed the
  trinkets once; the next click showed everything again.
- Old content stays out of Dungeons and Raids: Firelands ran as
  Timewalking last week and someone still wears a piece from it, so the
  source is real - but it belongs under Other, not under Raids.

## [1.1.1] - 2026-09-26

### Fixed

- A raid that nobody has uploaded a report from was sorted into "Other":
  the kind of an instance came from the measurements. It comes from the
  catalog now, for all 213 instances, read off the map behind them.
- A group with a single entry lost its heading, so the one current raid
  stood bare between "Dungeons" and "Other".

### Added

- A raid opens into its bosses in the origin picker - only those
  something in the list actually came from.

## [1.1.0] - 2026-09-26

### Added

- **Tier set**, **Crafted** and **Embellishments** as sections of their
  own, counted from the profiles already fetched: which set pieces are
  worn and how many, which crafted pieces with the stat pair their wearers
  chose, and which two embellishments are worn together.
- Item level and stat pickers for crafted gear, both built from the levels
  and choices actually measured - a crafted piece is not upgraded with a
  keystone, so the dungeon reward table says nothing about it.
- Stat rankings on every item, everywhere, including crafted pieces and
  the comparison tooltip.

### Changed

- The gear list folds to one line per slot; a click opens the
  alternatives. Ninety lines were a sausage, not a list.
- The source picker is grouped into dungeons, raids and other, and a whole
  group can be chosen at once.
- One place decides text size and colour (`Style.role`), so titles no
  longer differ between sections.

### Fixed

- Crafted items showed "random stat 1 / 2" instead of their stats: the
  link is now built from the full measured bonus list, per item level.
- A row with two embellishments shows both tooltips.
- The player view closes when the activity or the spec changes.
- Verified raid talent strings were overwritten by M+ ones, because eight
  per-boss files all claimed the mode "raid".

## [1.0.0] - 2026-09-24

### Added

- **Talents** for every activity: the most common build with a ready-made
  import string, up to six alternatives shown as *which talent instead of
  which*, the contested talents, PvP talents in their own group. Per
  dungeon in M+, per boss in raids. Every string comes from a real player's
  client; raid and PvP strings are verified against the logged fight or the
  murlok heatmap before they count as a build.
- **Gear** per slot with share, item level, highest key, set/crafted marks
  and drop source (boss and instance, PvP vendor, or "not an instance
  drop"). Keystone picker by upgrade track (Champion / Hero / Great Vault)
  like KeystoneLoot; tooltips show the item on the chosen track.
- **Stat targets** as measured medians from real fights, with your own
  values as a second bar.
- **Top players** per spec and activity, clickable: profile with talent
  string, address and full gear in a third load-on-demand addon.
- **Consumables**, grouped by kind — flask, food, combat potion, healing
  potion, weapon buffs, runes — with share, highest key, stock and target.
- **Reminder** tab: stand per consumable kind, open enchants and gems, the
  settings (on entering, at the auction house, threshold). The chat line on
  entering now also counts open enchants.
- **Ten activities, three platforms:** M+ high keys and +7–21, raid on three
  difficulties, 2v2, 3v3, Solo Shuffle, RBG, Blitz; raider.io, murlok.io,
  Warcraft Logs, individually or combined.
- **One rule for the window:** nothing is shown that does not exist —
  sections, activities and platforms without data are hidden.
- **Shift-click** links an item into chat or the auction house search;
  Ctrl-click opens the dressing room.
- Window is resizable and scalable (`/mc scale`); position and size are
  remembered.
- Shopping lists per section (enchants, consumables, reminder), with
  quantities, handed to Auctionator. Only lists prefixed `MetaCodex:` are
  ever touched.
- Catalog from the client's DB2 tables via wago.tools: enchants, gems,
  consumable kinds, upgrade tracks, drop sources, PvP vendor origins,
  talent names.
- Daily data run as a GitHub Action; the finished package is attached to
  the release `nightly`. Locally `tools/schedule.ps1` registers the same
  run as a Windows task.
- Interface in English and German, switchable via `/mc lang`; correct on
  any client language because only IDs are stored.
- `/mc probe` self-test with a copyable report.
