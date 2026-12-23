# Questlog — Product Spec / Build Prompt

> Use this document as the prompt for building or extending the app. It describes what the app is,
> how every feature should *feel*, and the technical constraints. Update it as we iterate.

## The pitch
A single Android app (Google Pixel) that merges my productivity tools into one place: activity time
tracking, to‑dos, daily habits, quick notes, and "do one deed" break timers. All of it feeds an
RPG character (Habitica-style) that levels up, earns gold, buys better-looking gear, and fights bosses.
Doing deeds should feel *great*. Doing bad things should *sting*. Everything must be fast:
one or two taps for anything I do daily.

## Platform & tech
- The web view resizes above the on-screen keyboard so text boxes are never covered.
- Android APK for a Pixel phone. React + TypeScript + Vite, wrapped in Capacitor.
- Offline-first, all data on device (localStorage), with JSON export/import for backup.
- Native bits: local notifications (reminders, deadlines, break alarms), haptics, and a small custom
  Android plugin that shows a **persistent notification with a live chronometer** while any timer runs,
  with a **Stop** button. Static launcher shortcuts (long-press the icon) for "Quick note",
  "Break timer" and "Start timer".
- Dark, game-like UI. Big tap targets, a phone-style home screen with a dock, a floating quick-capture button everywhere.

## 1. Activity time tracking (the most important feature)
- Activities are either **Good** (exercise, meditation, reading…) or **Bad** (video games, computer,
  doomscrolling…). Each has a name, emoji, color, linked RPG stat, and optional goal
  (good: daily/weekly/monthly target minutes) or limit (bad: daily max minutes).
  The weekly goal defaults to 7 × daily (with 5-day and 3-day shortcuts). The monthly goal defaults to
  weekly × days-in-month ÷ 7. Either can be overridden with "use auto" to revert. Bonuses:
  daily +25 XP, weekly +75, monthly +250. Stopping a good timer shows week and month progress.
- **One tap** on an activity tile starts it; tap again stops it. Multiple timers may run at once.
- **I must never forget a timer is running:**
  - A glowing banner at the top of every screen lists running timers with live elapsed time and a Stop button.
  - An ongoing Android notification with a live chronometer + Stop action. It is pinned through a
    foreground service so it can't be swiped away, sits in the main (not silent) section, has a
    status-bar icon, and shows on the lock screen. On Android 16+ it's a "Live Update": pinned to the
    very top of the shade and lock screen, with a time chip in the status bar. Settings shows whether
    Live Updates are allowed, with a button to turn them on.
  - A "still going?" reminder notification if a timer exceeds the activity's expected max duration
    (default 2h, configurable per activity).
  - When stopping a long session I can trim it ("I actually stopped 40 minutes ago").
- Timers are stored as start timestamps, so they survive the app being killed or the phone rebooting.
- Manual logging: add a chunk (+5/+15/+30/+60 min or custom) for when I forgot to start one.
- Session history is editable and deletable.
- **Good stop = celebration:** XP/gold burst, haptic, progress ring toward the daily goal filling up,
  "new personal best!" and milestone callouts (1h, 5h, 10h, 25h, 50h, 100h, 250h, 500h, 1000h lifetime).
- **Bad stop = sting:** red damage flash, HP loss, heavier damage over the daily limit, a sober comparison
  ("2h 10m today, 45m over your limit").
- Per-activity stats: today / this week / this month / all time, daily & weekly bests, longest session,
  current goal streak.

## 2. To-do list
- Quick-add bar at the top (type + enter). Optional due date/time, reminder, difficulty
  (trivial/easy/medium/hard → XP), notes.
- Unlimited nested sub-tasks; adding one is a single tap on a task.
- Reminder notifications at the chosen time, plus a deadline notification.
- Completing tasks/sub-tasks gives XP and gold; on-time completion gives a bonus. Overdue tasks are highlighted.
- **Recurring to-dos:** daily, weekdays, weekly, monthly, yearly, every N days/weeks/months/years, or
  specific weekdays. Checking one off creates the next occurrence, with fresh subtasks and its reminder and
  deadline moved along. Unchecking removes that copy. "Skip this one" and "stop repeating" are available.
  Quick-add understands "every mon wed 6pm", "daily", "every 2 weeks", "every weekday" and so on.
- Filters: Today, Upcoming, All, Done.
- **Calendar view** (in the Quests tab): a month grid with dots for deadlines, overdue items, projected
  recurring occurrences and completed tasks. Tapping a day shows its agenda: tasks due (check them off
  there), upcoming repeats, what was finished, that day's habits (can be ticked off), and good/bad time
  tracked. You can add a task straight onto a day.

## 3. RPG character progression
- Level, XP, gold, HP. XP to next level = `100 + 20 × level` (≈111k XP to level 100: about a year of
  solid days, so there's plenty of runway). Levels go to 150 with titles every 5 levels.
- Stats: **STR** (physical activities: bonus boss damage), **INT** (tasks: bonus XP), **VIT**
  (habits: max HP, less damage taken), **WIS** (mindful activities: crit chance & bonus gold).
  You get 1 stat point per level, and linked activities also grow stats a little.
- Gear: 6 slots (weapon, helmet, armor, shield, boots, accessory) × 15 material tiers
  (Wood → Eternal), unlocked by level, bought with gold. Each tier visibly changes the character art
  (colors, glow, crests). Boss drops are unique legendary pieces.
- What stats are *for*: **Boss quests**. A chain of zones and bosses. Every good action hits the
  current boss (damage scales with STR and crits from WIS); bad activity time and missed habits let the
  boss hit me back. Beating a boss gives big XP, gold and a legendary drop, and unlocks the next one.
- HP at 0 = "knocked out": lose some gold, HP restores. Never lose levels.
- Achievements/badges for streaks, totals, levels, bosses.

## 4. Quick notes / ideas
- Floating button on every screen → a text box opens with the keyboard already up. Enter saves it.
  Also reachable from a launcher shortcut.
- Notes list with search, pin, delete, and "convert to task".

## 5. "Do one deed" break timer
- Pick a duration (5/10/15/20/30/45/60 or custom). Optionally start a bad-activity timer at the
  same time (e.g. "Computer").
- When it fires: a real alarm on its own channel (alarm sound, long vibration pattern, heads-up, shown on
  the lock screen). It stays in the shade until a deed is logged, and nags again at +2 and +5 minutes.
  Notification syncing is diff-based and never cancels a notification that is firing right now. In-app prompt "Time's up, do one deed" with a random
  suggestion from my list (10 push-ups, drink water, eat something, stretch, step outside…).
- Logging the good deed gives XP and counts toward stats. "Snooze" and "repeat again" buttons.
- My good-deeds list is editable from the break card, the Time's up screen, the Log-a-deed sheet, and
  Settings. The editor opens as a plain list; tapping a deed opens a form (name, count, timer, icon) and nothing
  changes until Save. Closing with unsaved changes asks first. The suggested deed on the Time's up screen
  has a stepper for doing a different amount this one time. Default list uses 10 push-ups / 10 squats.
- **Pictures:** deeds, habits and activities choose from every emoji (about 1,900), grouped and searchable by
  everyday words ("floss", "chess"); newer ones a phone can't draw are hidden. An emoji typed into the search
  box works too (skin tones).
- Deleting a deed, subtask, note or logged night always asks first. Logged deeds stay when the deed is removed.
- The level-up screen names a title only on the level where it changes (every 5 levels).
- **Rep tracking:** a deed that starts with a number ("10 push-ups", "15 squats") counts reps; others count
  times done. "push-ups" and "pushups" count as the same thing. Today's tallies show on the break card, the
  reward pop-up shows today and all-time totals, lifetime rep milestones (100, 250, 500, 1000…) give
  bonus XP, and the Stats tab has a Good deeds table (today / week / all time / best day).
- **Deeds** tab (✨, second in the nav). It has a one-tap grid, a last-7-days bar chart, and today's log, where ✕ removes an entry and refunds its XP. Each button in the grid: one button per deed in the list. One tap logs it once
  (any number of times a day), with a today badge on each button ("10", "×3"), a haptic bump, and a
  small XP toast with **Undo**. There's no pop-up unless a lifetime milestone is hit. It shares its
  list with the break timer, and "Add your own" / "Edit" open the deed editor.

## 6. Habits
- Daily habits or habits on specific weekdays, with an optional reminder time (notification).
- One-tap check-off with a satisfying animation. Streaks, best streak, and a streak XP multiplier
  (up to ×2 at 50 days).
- Missed scheduled days (worked out the next time the app opens) cost HP and reset the streak.
- 12-week completion heatmap per habit.

## 7. "Better than usual" comparisons
- "Usual" = average of the last 14 days (or 4 weeks / 3 months), counted only from when tracking began.
  It starts after 3 days of history. A change counts when it's at least 10 min and 15%.
  Good activities win by going up; time sinks win by going down.
- Stopping a timer: "👍 50m less Computer than you usually have by now", plus this week vs recent weeks.
- Track tab: live "Today vs your usual by now" card (tap to expand).
- Daily report (first open of the day): yesterday vs your usual day for every activity plus good/bad
  totals; +10 XP per win (up to 50), +20 for a great day.
- Weekly report (first open of the week): last week vs your usual week; +25 XP per win (up to 100).
- Stats tab: "Compared to usual" card for Today / Yesterday / This week / This month.

## 8. Stats dashboard
- Today summary: good time, bad time, tasks done, habits done, XP earned.
- 7-day and 30-day charts of good vs bad minutes; per-activity breakdown.
- Lifetime totals, personal bests, level history, achievements wall.

## Later ideas (not in v1)
- Home-screen widget with start/stop buttons; Quick Settings tile.
- Cloud sync / backup to Google Drive.
- Pets/mounts, more bosses, seasonal events.
- Wear OS tile.


## App auto-tracking & screen-time nudges (Android)
- Any activity can link phone apps (activity editor → "📱 Auto-track apps"). Bad activities show common
  time sinks (TikTok, Reddit, Instagram, YouTube…) first in the picker.
- Needs Android "Usage access" (Settings → Usage access → Questlog). The app shows a button to open it.
- When the app is opened or resumed, it reads foreground sessions since the last sync, merges re-opens
  less than 90 s apart, drops anything under 30 s, and skips time already covered by a manual or
  running timer for that activity. Each session is logged as an auto session tagged "📱 App".
  Bad apps deal damage with the normal limit rules. Good apps earn XP. One summary pop-up appears if
  the total is at least 5 minutes, otherwise a toast.
- Background nudges (native UsageWatcher: a non-wakeup alarm about once a minute while the screen is on):
  - check-ins after every N minutes of continuous use of a time-sink activity's apps
    (10/15/20/30/off, default 15). The wording escalates and each suggests a good deed.
  - daily-limit warnings at 50%, 75% and 100%, then every 15 min over
  - silent, short vibration, high importance, tapping opens the app
- Settings → "App auto-tracking & nudges": on/off, session interval, limit warnings.
- Each linked app stores `since` (start of the day it was linked). Usage before that is never logged.
- "🔍 Check auto-tracking" sheet: usage-access status, last sync, and per app today "phone says → logged",
  with a Sync now button. A one-time cleanup removes auto sessions from before `since` and restores HP.
  These came from an old bug where timestamps reached the native side as Long and were ignored.


## Computer & game tracking (pc-helper/, pclink.ts, components/PcLink.tsx, PcLinkPlugin.java, PcNet.java, PcWatchService.java)
- **PC helper:** `QuestlogPC.exe`, a Windows tray program. Build with `pc-helper/build.ps1` (runs its tests first; `-Install` also installs and starts it). Data is in `%LOCALAPPDATA%\QuestlogPC`, kept 30 days.
- **Games** are programs in a game store's folder or on the list Windows keeps of games it has recognised (GameConfigStore). The tray menu can correct the last program used. Everything else counts as computer time, and which program it was is never stored.
- **Only real use counts:** a session ends at the last input after 5 idle minutes (10 in a game, where controllers count as input), and right away on lock or sleep. A playing video counts as use for up to an hour without input. Alt-tabs under 2 minutes don't split a session, so a switch is recorded after 2 minutes (30 seconds from the desktop into a game, at once when the game was closed), backdated; a game shows as current right away.
- **Tray icon:** the app's sword by the clock (Sword.cs): grey = not counting, purple = computer, green = game. Pointing at it says what is being counted. Windows 11 hides new icons, so it brings itself out once (`IsPromoted`); hiding it later is respected. A small silent pop-up (Popup.cs, can be turned off in the menu) says when it starts, switches or stops; it never takes focus, and works during borderless full-screen games. The code window closes with a message once a phone links.
- **Link:** the phone finds the PC by broadcast on port 48653 and proves it knows the 12-letter code (HMAC over random numbers from both sides). Replies are AES encrypted. Not HTTP, so web pages can't reach it.
- **Live line:** the Timers page shows what the PC is being used for now and for how long, refreshed every 20 s while that page is open.
- **Break timer reminders (Reminders.cs, PcWatchService.java):** while the phone is on home Wi-Fi, a foreground service with a silent, minimum-importance "Linked to your PC" notification listens on port 48654. The PC learns the phone's address from its verified requests (`phone=` in config.txt) and asks it (`Link.Ask`: the phone sends a random value, the PC sends "<random> <command> <mac>", the phone answers encrypted) for `status` or `break:N`. If no break timer is running, a pop-up with buttons (usual length, 30 or 60 min, Not now) appears when a game starts, after 10 min on the PC, then every 30; 10 min after a running timer rings; 5 min away starts it over. It takes clicks without taking focus. The tray menu can start one too and turn reminders off. The phone arms the same alarms as the app (same nids) and a countdown, and the app adopts the break (`takePcBreaks`) at once if it is running, or when it next opens or a break notification is tapped. Off Wi-Fi, or on a Wi-Fi whose router differs from the one the PC was found on, the service stops and a PendingIntent network callback starts it again (through an exact alarm if Android refuses a start from the background); it also starts on boot and after updates.
- **Logging:** on open and resume the phone fetches finished sessions since `pcLink.cursor` and logs them through `addAutoSessions` with `pc: true`. Time covered by any timer or manual entry is skipped. Good timers set to stop at time sinks also stop when a PC session starts. Settings chooses which activities games and computer time go to.

## Time-sink allowance
- A bad activity's daily limit is a free allowance. Time under it does no damage, and the pop-up shows
  "✅ Within your allowance: X left today". Only minutes past the limit hurt, at 0.5 × boss attack per
  minute. With no limit set, every minute hurts at 0.2 per minute, and the pop-up suggests setting one.
- Limit warnings, for both running timers (scheduled notifications) and linked apps (background watcher):
  - 50% (for limits of 30 min or more)
  - 75% (when that leaves more than 7 min)
  - "5 minutes left" (for limits of 20 min or more)
  - limit reached
  - then every 15 minutes over (timers: up to 4 h)
  These follow the "limit warnings" setting.


## Android back button
Back closes, in order: a celebration pop-up, the Time's up prompt, quick note, then the newest open sheet
(every Sheet registers itself on a back stack). Then it switches to the Track tab, and finally minimizes the app.


## Break alarm delivery (native)
Break alerts no longer go through @capacitor/local-notifications. JS calls TimerNotification.setBreakAlarms
and cancelBreakAlarms. BreakAlarm.java arms each alert with AlarmManager.setAlarmClock, which is exempt
from Doze, survives process death, and is re-armed after a reboot. Each alert posts on the break_alarm channel:
- alarm sound, PRIORITY_MAX, CATEGORY_ALARM, public on the lock screen
- the main alert repeats its sound (FLAG_INSISTENT) until it's opened, dismissed or the break is handled
- not ongoing, so Phone Link can mirror it to the PC
- nags at +2 and +5 min
Handling or snoozing a break cancels its alarms and notifications.


## Classes & skills (src/classes.ts)
- There are 4 classes. Each has a main stat that gets a class bonus: +1, plus 1 more every 10 levels.
  - ⚔️ Warrior (STR): tracked time and boss damage
  - 🔮 Mage (INT): quests and XP
  - 🌿 Druid (VIT): habits and deeds, healing and armor
  - 🗡️ Rogue (WIS): gold and crits
- Choosing a class is free the first time (the Hero tab shows a card for it). Changing class costs 300 gold
  and resets buffs and cooldowns.
- Each class has 6 skills, unlocking at levels 1, 5, 15, 30, 50 and 80: 3 passives and 3 actives.
- A skill's rank is 1 + floor((level − unlock) / 10), up to 10. Its name and icon evolve at ranks 4 and 8.
- Level-up pop-ups list new skills, rank-ups and evolutions.
- Rewards carry a source (timer/task/habit/deed/note) so skills can target them.
- Passive effects:
  - xp% or gold% by source
  - crit chance by source
  - boss damage %
  - armor (total damage reduction capped at 75%)
  - heal on habit or deed
- Active effects: timed or charge-based buffs (xp/gold/crit), instant heal, instant gold, boss strike.
  Each has a cooldown of 12–72 h.


## Deed difficulty
- Each deed is Trivial / Easy / Medium / Hard (Deed.difficulty): 4 / 8 / 14 / 22 base XP, with gold and stat training to match (DEED_REWARD in game.ts). Not set = Easy.

## Timed deeds
- Each deed has an optional countdown timer (Deed.timer, seconds, 5 s to 3 h), set in the New deed
  sheet or in a deed's edit form: Off, 30s/1m/2m/5m/10m/15m, or custom min + sec.
  Timed deeds get a ⏱ badge. Writing a time in the name ("stretch for 2 min"; parseDuration in
  deeds.ts) only pre-fills the timer when adding; existing deeds were converted once (store v6).
  Durations in the name are not counted as reps.
- Tapping one (in the Good tab or the Time's up prompt) opens a full-screen countdown:
  - a ring and clock, with the screen kept awake (wake lock)
  - Cancel / Done early buttons; back = cancel
  - at zero: a chime plus a buzz, then it's logged with the full reward. From a break prompt, it completes
    the break, and the break alarm is held (snoozed) while the countdown runs.
  - a "Time!" notification at the end, in case you leave the app
- Break alarm: the notification has a 🔕 Silence action. It re-posts the alert silently and cancels the
  pending nags. Opening the Time's up prompt in the app silences it too.


## Break countdown notification
While a break timer counts down, a silent ongoing notification shows it, using the running-timers channel:
- a countdown chronometer that auto-dismisses at zero
- "✕ Cancel" and "+5 min" actions, which open the app and run cancelBreak / extendBreak
The break card's ✕ Cancel button is always visible, even after the timer has gone off.

## Stat training (rebalanced)
TRAIN_PER_POINT is 300.
| Source | Training |
|---|---|
| Tracked good time | 1 per minute |
| Quests | trivial 3 / easy 5 / medium 8 / hard 12 |
| Subtasks | 2 |
| Habits | 8 |
| Deeds | 5 |
| Notes | 1 (INT) |
Quests, habits and deeds each train their own stat:
- Quests and habits have a "Trains stat" picker. Auto is the default.
- Auto guesses the stat from keywords in the text (guessStat in game.ts):
  - STR: exercise, chores
  - INT: study, read, work
  - VIT: sleep, food, water, health
  - WIS: mindfulness, planning, money, people
- Fallbacks when nothing matches: quests INT, habits and deeds VIT.


## Class gear & avatar
- Item ids (`slot:tier`, `leg:N`) are class-agnostic. slotsFor(cls), gearItem(slot, tier, cls) and itemById(id, cls) give each
  class its own name, icon and stat profile per slot:
  - Warrior: Greatsword / Warhelm / Plate / Shield / Greaves / Warcloak
  - Mage: Staff / Wizard Hat / Robes / Spellbook / Slippers / Mantle
  - Druid: Living Staff / Antler Crown / Hide Armor / Nature Orb / Rootwalkers / Leaf Cloak
  - Rogue: Dagger / Hood / Leathers / Off-hand Dagger / Soft Boots / Shadow Cloak
  Gear carries over when you change class.
- The avatar (Avatar.tsx) is redrawn per class:
  - chibi head with shiny eyes and blush, plus a class-colored backdrop
  - a class silhouette (plate + sword + shield / wizard hat + robe + staff + floating tome / antlers + leaf tunic + living staff + nature orb / hood + mask + twin daggers)
  - tier materials; glow at tier 7+, sparkles at 7+ (more at 11+), pulsing orbs and auras
  - a rogue's eyes glow at tier 9+

## Neglect bonus (deeds)
neglectBonus in deeds.ts:
- Nothing for the first 3 days, then +2% XP per extra day since a deed was last done, capped at +25% (about 2 weeks). Never done = +5%.
- Shown as a "+X% XP" badge on the Good grid (hidden once done today), and in the reward line or toast.

## Time bank
- Good tracked time banks 1 minute for every 2 (BANK_RATE), capped at 10 h (BANK_CAP). This covers timers, manual logs and auto-tracked good apps.
- Spend it on the Track tab (🏦 card → +15m / +30m / +1h per time sink). That raises today's allowance (limitBoosts[today][id]).
- todayLimit() is used for damage, limit notifications, the app watcher config and tile displays.
- When at least 15 minutes are banked, limit notifications mention the balance.

## Quick-add difficulty
Typing a quest shows a 4-chip difficulty row (Trivial / Easy / Medium / Hard, with XP). The last pick sticks, and "!hard" in the text still overrides it.

## Deep progression (v1.3)
- **Talents** (talents.ts): a point every 3 levels (+3 per ascension). Each class has 3 specializations:
  - Warrior: Berserker / Guardian / Champion
  - Mage: Arcanist / Chronomancer / Elementalist
  - Druid: Grove Keeper / Wildheart / Stormcaller
  - Rogue: Thief / Assassin / Shadow
  Each spec has 4 talents with 5 ranks (unlock at 0/3/6/9 points in that spec) and a capstone at 15 points. Reset costs 250 gold.
- **Effects** (effects.ts): one aggregator for skill passives, talents, gear affixes, set bonuses, ascension and buffs. Kinds are xp, gold, crit, boss, armor, bank, loot, mobs, cdr and healOn.
- **Loot** (gear.ts, loot.ts): gear is now instances: slot, tier, rarity, +0..+10 upgrade, affixes, set.
  - Rarities run Common → Legendary. Rarity multiplies stats ×1–1.8 and adds 0–4 random affixes.
  - Drops roll on quests, habits, deeds and tracked good time: about 3% + 0.1% per base XP, boosted by loot find. A pity drop comes every 25 actions.
  - Monster kills and loot fire once per task and once per habit-day. A deed undo takes them back.
  - Bosses drop their legendary as a gear instance, always in its own slot (store v7 moved older misplaced ones). The Armory sells Common gear only.
  - The bag holds 60; past that, drops auto-salvage.
  - **Upgrade notice**: when a spare piece has more stats than the one worn, the Gear page shows a green banner and the
    Gear icon a number. Compare shows old and new side by side, with Equip, Equip all, and Keep mine (locks the worn
    piece, so that slot is no longer suggested).
  - **Clean up** (in the bag) lists spares no stronger than what's worn, ticked for salvage. Set pieces (including boss
    sets) and uniques start unticked; worn, locked and loadout pieces are never listed.
- **Upgrades**: each + costs gold and shards (💎 from salvaging) and gives +10% stats and +8% affix strength. Items can be locked against salvage.
- **Class sets**: rare+ drops have a 30% chance to be set pieces, with 2/4/6-piece bonuses:
  - Warlord's Regalia
  - Archmage's Vestments
  - Grovewarden's Mantle
  - Nightblade's Garb
- **Adventures** (adventures.ts): one at a time. There are 3 daily offers (Patrol / Hunt / Crusade), drawn from zones you've reached (one zone per 3 bosses); re-roll costs 40 gold.
  - Every action slays max(1, baseXp/8) × (1 + mobs%) monsters.
  - Completing one pays XP, gold and guaranteed loot: Uncommon+, Rare+ or Epic+.
- **Ascension**: at level 150, go back to level 1 and reset talents. Each ascension gives a permanent +10% XP, +5% gold and +3 talent points; you keep gear and gold.
- Migration v3 converts old owned item ids into Common instances (boss legendaries become Legendary).

## Avatar & gear looks (v1.3)
- The avatar has heroic proportions: a stern face, a V-shaped muscular build, shaded and outlined armor, and a dark backdrop with a class-color rim. It's taller (viewBox 120x176).
- Gear tier names and colors are per class (lookFor in game.ts):
  - warrior: metals; capes use cloth ranks (Woolen, Knight's, Royal...)
  - mage: Apprentice's to Arcane to Celestial
  - druid: Sapling, Oaken, Moonlit, Elderwood...
  - rogue: Shadowed, Nightshade, Wraith...; blades use Iron, Serrated, Mithril...
  The names are computed, so owned gear renames automatically.


## Body reflects earned stats
- bodyStage(h, k) uses only stats + trained (never gear or class bonus). Steps 0/3/7/13/21/32 give stages 0-5.
  - STR: upper body scales from 0.82 to 1.16 wide and legs from 0.9 to 1.1; weapons follow the hands; muscle definition appears on bare skin.
  - INT: glowing runes float on both sides (1, 2, 3, 5, 7).
  - VIT: a warm life aura, then a ground ring and rising sparks.
  - WIS: a small owl on a branch, then a flying owl, then a glowing spirit owl with a halo.
- A toast fires when any stage goes up. Dev view: #avatars&bodies.


## Sleep (v1.4)
- Track tab card: tap 🛏️ Bed when lying down; "☀️ I'm up" (or just open the app in the morning) opens the morning check.
- Detection uses screen on/off events from usage access: glances under 3 min are ignored, a 45m+ screen-off stretch is sleep, night wakes up to 90 min join the same night (subtracted as awake time). Sleep can't start before the Bed tap. A short pick-up in the morning that isn't followed by more sleep counts as waking up.
- With no phone use after lying down (TV, reading), the learned wind-down is added: the median of the last 7 corrections to "fell asleep".
- No Bed tap: the morning check (4am–2pm, once a day) still estimates last night from 6pm onward.
- Rewards (once per night): goal met (within 15 min) = 40 XP, 20 gold, VIT training, +25% HP. Within 90 min = 20 XP. Short nights are only logged, with no penalty.
- Goal 6–9h (default 8h); history with edit/delete.
- Bedtime reminder (v1.15.3, off until set; clock opens at 10 PM): a notification at bedtime and a nudge 30 min later, each with a "🛏️ Going to bed" button; skipped once Bed is tapped that evening. The Bed button turns primary from an hour before bedtime.
- On-time bonus: tapping Bed anywhere from 4h before bedtime to 30 min after = 25 XP, 12 gold, VIT training, once per evening (paid on the tap).

## Habits clean sweep
- Completed habits leave today's list (short fade) and return the next day; "✓ Done today (N)" expands them.
- All habits due that day done (2+ habits): bonus 15 + 10×count XP, once per day.
- The floating 💡 quick-note button was removed; notes are added from the Notes tab.

## The World update (v1.5)
Hero tab has 3 sub-tabs: 🛡️ Hero · 🗺️ World · 🎒 Items. The nav badge counts stat points + claimable bounties + unopened chests.
- **Zones (world.ts):** 12 zones unlocked by level (1, 6, 12, 20, 28, 37, 47, 58, 70, 84, 100, 120). Each has 3 monsters, a material and a dungeon; there are 3 story bosses per zone (36 total, then endless). You travel freely between unlocked zones. Power = 3×level + total stats; recommended = 6×zone level. Adventure kill speed = power/recommended, clamped 0.5–1.25 (the first zone never goes below 1). Adventures happen in your current zone, and rewards scale +15% per zone.
- **Weapon types (gear.ts WEAPON_KINDS):** 4 per class, each with its own avatar art and a built-in bonus (scales with tier/rarity/upgrades). Drops roll a random type; Forge lets you pick.
- **Materials & crafting (crafting.ts):**
  - Actions gather their trained stat's material (⛏️🖋️🌿🔮, ~1 per 14 base XP, +5% per mastery level).
  - Monsters drop their zone's material (~30% per kill, plus a bonus when an adventure completes).
  - Recipes: healing, XP/gold/crit brews, Dungeon Key, Pet Treat, Scroll of Reforging (re-rolls an item's affixes), Mystery Egg, Forge (choose slot and weapon type, Uncommon+, at your best tier).
- **Bounties & chests (bounties.ts):**
  - 3 daily bounties fitted to what you use, plus 1 weekly. Progress is read live from data; kills and boss damage come from hero.counters.
  - Claiming gives a chest (wood/silver/gold/epic). Finishing all 3 dailies gives a bonus gold chest. Re-rolling a bounty costs 30🪙 × n.
  - Chests contain gold, shards, materials, gear (better floors on better chests), and a chance of an egg or a key.
- **Pets (pets.ts):**
  - Eggs come from 7/30/100-day habit streaks, chests, dungeons and crafting. Every hero starts with an egg, a silver chest and a key.
  - The first egg incubates from all XP earned (300/800/1600). 10 species across common, rare and mythic.
  - The active pet earns 30% of XP (double for its favourite stat), levels up to 50, evolves at 10, 20 and 40 (bonus ×1.25 / ×1.5 / ×1.75; levels past 30 count half), and shows next to the avatar. Only the active pet helps.
  - Each evolution unlocks one of the species' three abilities: strike, dig (gold), forage (materials), first (XP on the day's first action), guard (day's first hit), mend, gem, echo (+50% XP), treasure (daily chest). They fire in `grant` / `hurt`, only on real actions and never twice for the same quest or habit-day; daily ones are tracked in `hero.petDay`.
  - Merging a duplicate gives a star (max 5, +10% bonus each) and moves all its XP over.
  - Pets have their own page (components/Pets.tsx): companion, the four forms, abilities, other pets, eggs, and feeding a treat.
- **Dungeons (dungeons.ts):**
  - A key opens your current zone's dungeon for 7 days: 4 challenge floors (deeds/habits/quests/timer XP/any XP), then a boss with a mechanic: enrage (+30% HP if over a time-sink limit), weak to a stat (2× damage), shield (quests and habits do 1.5×, other actions 0.5×), or regen (+15% HP per idle day).
  - Rewards: Epic+ gear (20% chance of a named legendary), lots of zone material, a gold chest, a 30% chance of an egg.
  - Bonus grants (habit sweep, sleep) don't count toward floors. Undoing a deed reverses its materials and floor progress.
- **The Shadow (shadow.ts):**
  - Light (XP this week) vs darkness (base + time-sink minutes × (2 + 0.4×level)). It settles each Monday.
  - A win gives a gold chest (epic every 3rd win or from Shadow Lv 5) + 40🪙 × level. A loss makes the Shadow level up; there's no gold penalty.
- **Mastery (mastery.ts):** every good activity, custom ones included. Level from lifetime minutes (30·L^1.6, max 50). Each level gives +1% XP and +5% materials from that activity. Rank titles: Novice / Apprentice / Adept / Expert / Master / Grandmaster / Legend.
- **Titles:** tap the title under your name to pick one. Sources: level titles, class, mastery ranks, Shadowbane, Conqueror of {zone}, Dungeon Delver/Master, Beastmaster, Tamer of Legends, Ascended.
- **Repeating quests stay out of the way (v1.5):** each repeating quest has a "Show in Active list" setting: on the day / 1 day / 3 days (default) / 1 week before / always. Until then it shows only in Upcoming and on the calendar, and Active shows a "N tucked away" hint. Monthly and yearly rules remember their day of the month (a 31st goes Feb 28 → Mar 31, with no drift).

## Gear depth (v1.5)
- **11 worn slots:** weapon, helmet, armor, off-hand, boots, cape, plus **gloves, belt, amulet and 2 rings** (one item type; either finger). Jewelry is never sold, has light stats and one extra bonus. The avatar draws gloves (hand color), the belt and the amulet.
- **Auto-equip:** a drop is equipped automatically when it is a clear upgrade over what's in its slot: more total stats, no lower rarity, no fewer bonuses, and it doesn't replace a set piece or legendary with a non-set/non-legendary item. 🔒 locked worn gear is never swapped. For rings it compares against the weaker ring, or fills an empty finger. Undoing a deed reverses an auto-equip. ▲ on a slot means something stronger (by stats) is in the bag.
- **Full bag (60):** the weakest unworn, unlocked item (scored by stats + rarity + bonuses + set/legendary/unique) is salvaged to make room, unless the new drop is weaker than everything, in which case the drop is salvaged.
- **Armory:** shows what you're wearing, ▲/▼ vs worn, "✓ Equipped", and "Owned · Equip" for armory pieces already in the bag.
- **Zone sets (gear.ts ZONE_SETS):** one per zone, 2/4/6-piece bonuses using new bonus kinds: materials, pet XP, dungeon progress (non-count floors), light vs Shadow, and time-conditioned XP (before 10am, after 9pm, weekends, weekdays). Rare+ drops: 18% class set, 27% current zone's set. Multiple sets stack.
- **Uniques (uniques.ts):** 40 named items, 3–4 per zone, with fixed powers. 20% of epic+ drops become a unique from your current zone (unfound ones weighted 3×). Dungeon bosses give one 30% of the time; epic chests 15%. Shown in orange with ★ powers and a flavor line.
- **Collection book (codex.ts):** hero.found records set pieces (set:id:slot), uniques, boss legendaries and looks. Rewards to claim: each set with 6 different pieces, each zone's uniques, every 6 legendaries, and 10/25/50/100/150 entries (gold/epic chests + gold). Claimable count shows on the Hero badges.
- **Loadouts:** up to 6 saved setups. Wearing one restores the pieces still in the bag and keeps current gear where pieces are missing.
- **Looks (transmog):** per slot, show any found look (armory tier + weapon type, legendaries, uniques, and the exact look of every set, boss and rare+ piece: `lk:` keys in hero.found, store v8). Salvaging never loses a look. It applies only where something is worn. Stats are unaffected.
- **Deeds → STR:** push ups / pull ups / sit-ups / crunches / lunges / burpees / jumping jacks / dips / curls etc. train STR (spaces allowed, e.g. "push ups").
- **Bag:** split into ✓ Equipped (slot order, tagged with where it's worn) and In your bag (▲▼ vs worn). Duplicates (same slot/material/weapon type/set/unique/legendary) get ×N tags and sit together; "Salvage extras" keeps the best copy of each (by stats, rarity, bonuses) and never touches worn or locked items.

## Boss loot, re-fights & gems (v1.6)
- **Loot tables (bossloot.ts):** every story boss has 3 named pieces (2 Epic at 47% each, 1 rare Legendary at 7%); every dungeon boss has 6 (5 Epic, 1 rare Legendary at ~7%). Each kill gives 1 table roll (20% chance of a 2nd). Pieces have fixed bonus types whose strength rolls each drop; "roll %" shows how close to perfect (gearScore counts it). Reforging boss loot keeps the bonus types and re-rolls strength. Story-boss loot tier follows the boss's zone (+3 levels per boss); dungeon loot is the zone level + 8.
- **Re-fights:** pick any beaten story boss to fight again (30% of its HP). While re-fighting, all damage goes to it instead of the story boss; it respawns after each kill. Each boss's progress is saved when you switch. The signature legendary drops on the first kill for sure, then 8% of re-fights. Every boss kill also gives a gem.
- **Gear-gated damage:** boss damage (story, re-fight and dungeon boss floor) × your power ÷ the boss's power, clamped 0.4–1.25 (the first 3 bosses / first zone never go below 1). Story boss power = its zone's power × (1 + 0.1 per boss within the zone); bosses past #36 start at 1.2× the last zone, +3% each. Dungeon boss = zone power × 1.2.
- **Dungeon rewards:** a table piece (sometimes 2), 2 gems, a 10% boss legendary or 25% unique, materials, gold chest, 30% egg.
- **Gems (gems.ts):** Ruby/Sapphire/Emerald/Amethyst (+STR/INT/VIT/WIS) and Topaz/Diamond/Onyx (+gold/XP/boss damage %), qualities Chipped → Radiant. Sources: actions that train a stat (1.5% + 0.12% per base XP, max 12%), chests, every boss kill, dungeons. Fuse 3 of a kind into the next quality for gold. Sockets roll on drops (rare 35%: 1; epic: 1–2; legendary/unique: 1–2); a Socket Drill (craft) adds one (max 3, common/uncommon max 1). Removing a gem is free; swapping gear moves gems into the new piece's empty sockets (extras go to the pouch); salvaging or undoing returns gems.
- **Collection:** a Boss loot tab (per zone: 3 story bosses + dungeon), with an epic chest + 200×(zone+1) gold for each zone's complete loot.

## Towns, reputation & bestiary (v1.6)
- **Town card (World tab, town.ts):** each zone has a town with 2 townsfolk and a quartermaster. Markers: gold ! = next story step, purple ! = contracts on offer, green ? = ready to turn in. Quests (story + contracts) only progress after you accept them, and turn-ins happen from the quest log anywhere. Deed undo takes quest progress back.
- **Story:** 6 steps per town, alternating between the two townsfolk, with short dialogue. Goals: actions by source/stat/time of day, XP, kills in that zone, boss damage, boss kills. Each step gives 2.5× contract rewards + 250 rep; the last also gives an Epic Chest.
- **Contracts:** optional and picked up like MMO quests. 3 offers per town per day (seeded by day+zone, no repeated goal type), sized by zone. Up to 4 active, no expiry, dropping is free. Each gives XP, gold, 100 rep and a 30% chance of a gem.
- **Reputation:** Neutral 0 / Friendly 300 / Honored 900 / Revered 2000 / Exalted 4000. Sources: story 250, contracts 100, adventure kills in that zone 1 each, story boss kills 60 (re-fights 25), dungeon clear 150, bestiary milestones. Each town has a permanent perk that grows by rank; all towns stack.
- **Quartermaster:** Friendly sells the Socket Drill and the Gem Satchel (3 gems); Honored sells a Dungeon Key and an Epic piece; Revered another Epic; Exalted a Legendary. The gear is fixed-bonus with rolled strength (like boss loot) at zone level + 6. Exalted reward (once): a Mythic Egg of the town's own pet species (12 zone pets, never from random eggs), a title, and 1000×(zone+1) gold.
- **Bestiary (bestiary.ts):** kills per monster type from adventures. Milestones at 25 (lore + gold + rep), 100 and 500 (mastered: +1% adventure progress forever). Titles: Monster Hunter (10 monsters at 100), Loremaster (all 36 at 25).

## Homestead & Epic Quests (v1.7)
- Supply Stall (Shop page, v1.15.3): always buy 5 🪵 Timber (base 500g) or 10 of a basic building material (herb/ore/ink/crystal, base 350g), level-scaled; each bundle costs ×1.15 the last one bought that day, reset at midnight. The merchant's 25-timber bundle (base 2000g) stays the better deal. Building sheets link to the stall when timber or materials are short.
- **Home sub-tab (homestead.ts, components/Home.tsx):** a drawn SVG village. The sky follows the time of day (night windows glow), plots show signs until built, and the active pet wanders. Bubbles show stored production, bobbing when full. Below it: building chips and an Epic Quests card. The tab badge counts full stores.
- **Buildings (levels 0–5; the house starts at 1 and caps the others):**
  - Producers (stored up to 12+6×lv hours, Collect / Collect all): Garden (herbs + crystals), Mine (ore + a gem every ~40/lv h), Vault (gold, grows with your level)
  - Bonuses: Library (+3/6/9/12/16% XP from quests & tracked time), Training Yard (+4…22% boss damage), Stable (+10…60% pet XP)
  - Crafting: Forge (Forge Gear floor uncommon→rare at 2→epic at 4; an extra socket from 3), Jeweler (fusing 15–55% cheaper, 6–30% chance of a bonus gem)
  - Trophy Hall (4/8/12/18/25 trophies on display, +0.5% XP each)
  - Costs: gold (150×L^1.8; the house ×1.6), 🪵 Timber, the building's material, plus shards for the forge and jeweler.
- **Timber:** new players start with 15; Epic Quests give the most; gold/epic chests give some; each finished town story gives 15.
- **Decorations:** 10, earned automatically (flower beds, fountain, windmill, campfire, hero statue, dragon skull, banners, lanterns, pet house, shadow totem). They can be hidden or shown from the house's sheet.
- **Epic Quests:** any non-repeating root task with 3+ subtasks can be made Epic from its details ("The <Title> <Hydra/Behemoth/…>"). Each subtask finished is a hit (shown on the task row). Completing the root defeats it, once only:
  - a guaranteed Epic item, or a jackpot (unique or legendary) at min(30%, (6% + 1.2% per subtask) × difficulty)
  - XP and gold
  - Timber (6 + 3 per subtask) × difficulty
  - a trophy
  - Difficulty multipliers: trivial 0.7, easy 0.85, medium 1, hard 1.3.

## Focus: boss or adventure (v1.7.1)
- Your actions go to **either** the boss **or** your adventure, never both (`hero.focus`). The default is the boss. Starting an adventure asks whether to focus on it. Switching is free and keeps all progress.
- Not affected: dungeon floors, bounties, town quests, bestiary, materials, gems, drops and reputation keep counting from every action. Rewards with no source (e.g. clean-sweep bonuses) always hit the boss.
- Boss and adventure cards show 🎯 Focus / ⏸️ Waiting, with a one-tap switch.

## The grind: luck, marks, sets, pinned goal, fanfare (v1.8)
- **Pace:** boss HP is ×1.3 (325·(i+1)^1.45). Rare chase pieces have weight 1 (story) / 2.5 (dungeon), down from 1.5 / 4, but roll 2 tiers above their table.
- **Luck (bad-luck protection, `hero.luck[tableKey]`):** the first piece of every kill is the rare one with probability base + 0.8% per dry kill, and it's guaranteed on kill 15 (RARE_PITY). The 20% bonus piece is always a regular one. That averages about one rare per 9–10 kills. Shown on the boss card and in the loot table.
- **Marks (`hero.marks[zone]`):** a story first kill gives +5, a re-fight +2, a dungeon clear +6. In a loot table, buy any piece for 10 (or 30 for the rare) once you've beaten that boss.
- **Boss sets (bosssets.ts):** each loot table is a set (slots are distinct). Story tables give bonuses at 2 and 3 pieces; dungeon tables at 2, 4 and 6. Bonuses come from the rare piece's affixes plus XP, scaled by zone. They're shown in the loot table and on the item sheet.
- **Pinned goal (`hero.pin`):** a loot piece, a building upgrade or a town's next rep rank. It shows on Track with progress, "Almost there!" at 80% or more, and a one-tap Buy/Upgrade when it's affordable. You can pin from loot tables, building sheets and the reputation sheet.
- **Fanfare:** every legendary/unique you obtain gets a full-screen card-flip reveal (rarity glow, rays, confetti, a heavy then a success vibration). It plays after the action's other pop-ups and is logged in `hero.best` (last 30), shown as "Best drops" on the Hero tab.

## Organization & quality of life (v1.9)
- **Navigation (components/Launcher.tsx):** a phone-style home screen (tab `launcher`, where the app opens and where Android back returns). Widgets on top: hero card (level, gold, XP → Hero), a timer widget (running timer or break countdown → Timers), Rewards waiting (opens the rewards sheet), quests due today (→ Quests). Below: a 4-column grid of all 12 pages as app icons with red badges (stat points, collection rewards, town/world, full buildings, overdue quests) and a pulsing dot for pages not opened yet (`settings.seen`; pages from before v1.9 count as seen). Hold an icon to enter arrange mode (icons wiggle), drag to reorder, Done saves `settings.appOrder`. Inside a page, a dock at the bottom holds All apps (back home) plus the first 4 home-screen icons; swiping left/right steps through pages in home-screen order (ignored in inputs, sheets and sideways scrollers). Sub-tab rows are gone: every page is its own icon.
- **Top strip:** 🎁 rewards waiting (stat points, chests, bounties, town rewards, full buildings, collection rewards, each jumping to its page), 🔍 search (quests, habits, notes, deeds, timers; opening a quest/habit/note via `openItem`), ⚙️ settings.
- **Today card (Track):** today's good/wasted/XP plus: start your last good timer again, the next quest due today, habits left today, rewards waiting. Timer tiles come right after it; vs-usual, sleep and time bank sit below the tiles.
- **Forgotten timers:** stopping a timer that ran past `reviewMin` (about 2× your usual session for that activity, min 20 min, max `maxMin`) holds it (`running.stopAt`) and asks: keep all, log N minutes, keep running, or don't log. An early "Still doing X?" notification fires at the same point. Sessions record their rewards (`session.rw`); deleting a session takes back XP, gold, adventure/dungeon/quest progress and banked time, heals the boss by its damage if it's the same fight, and restores HP lost to time sinks. Loot and kills are kept.
- **Streak flames:** good timer tiles show 🔥N for days in a row meeting the daily goal (or 5+ min); dimmed while today isn't done yet.
- **Weekly recap:** the Monday report adds an XP-per-day bar chart (best day gold) and chips for good time, quests, habit checks, deeds, boss damage and monsters slain (`hero.prevWeek` keeps last week's counters).
- **Date/time pickers:** every date/time choice uses a month calendar and a clock face with a draggable hand (hour, then minutes, AM/PM) (components/Pickers.tsx).
- **Decluttering:** long explanations fold behind "ⓘ How it works"; empty cards show an illustrated empty state with a start button; the dungeon shrinks to one line without a key; far-off locked skills collapse behind a toggle.

## Art: lit silhouette (v1.10)
- **Style:** hand-coded SVG, dark and moody, lit from the upper right. The whole figure fades into shadow on the left (a black copy under a gradient mask), and a thin rim light in the best worn rarity's color (else the class color) traces the lit edge. Gear materials show in the light: brushed steel, hammered copper/bronze, wood grain, leather grain and stitching, chain mail, cloth weave, bone, crystal scales, stars and void. Glowing bits (visors, gems, runes, eyes) are drawn again above the shadow. Code: `src/art/` (kit.tsx materials and helpers, pose.ts, hero.tsx body/armor/heads, weapons.tsx, Avatar.tsx, creatures.tsx).
- **Tiers = material + shape:** each of the 15 tiers has its own material (`TIER_MAT`), and pieces grow more ornate: rivets and extra lames, then fluting, engraving, trim, gems, then glowing gems, spikes and horns, runes, crests, crowns, wings and void cracks. Class cloth (robes, hides, leathers, capes) uses the item's look color, with very pale colors shaded down to keep the mood.
- **Poses:** one heroic pose per class. Warrior/classless: hands on a planted greatsword/axe/hammer, shield leaning at the side (halberd held upright, shield on the arm). Mage: spell hand raised with a floating spellbook (or a flame), staff in the other. Druid: living staff, nature orb floating by the open hand, antler crown. Rogue: low stance, blade held out, off-hand dagger reversed (crossbow held across the body). All 16 weapon kinds are drawn.
- **Idle motion:** the figure breathes (a composited CSS scale on the static SVG), and a separate light overlay SVG animates flames, the spellbook glow, the nature orb, staff rings, INT runes, VIT motes, the WIS owl and sparkles, so animation never repaints the filtered figure. Respects reduced motion.
- **Stats:** STR widens shoulders and arms; INT floating runes; VIT warm aura and rising motes; WIS an owl on the shoulder, flying at stage 3, a glowing spirit at stage 4+.
- **Monsters:** every story boss, dungeon boss and zone mob has a portrait (`<Creature name>`), built from archetypes (slime, goblin/imp, bat, toad, robed, kraken, jelly, golem, bird, wraith, wisp, brute, dragon, wyrm, eye, serpent, whale, shark, beast, crab, beetle, spider, skeleton) tuned by colors and features. Knights, kings and pirates are drawn with the hero renderer at a set tier. Shown on the boss card, dungeon boss floor, adventure card, re-fight list and legendary collection.
- **Dev:** `/artlab.html#tiers`, `#every-<class>`, `#weapons`, `#stats`, `#slots`, `#big-<class>-<tier>-<wk>`, `#creatures-0` / `#creatures-1` (dev server only; not in the build).

## Act II, art everywhere (v1.11)
- **Act II: beyond the Citadel.** Six new zones after the Last Citadel: The Shattered Coast (lv 132), The Mirage Dunes (143), The Tangled Wilds (155), The Gilded Foundry (167), The Dreamsea (179) and The Dawnspire (190). Each has 3 monsters (with bestiary lore), a material, a dungeon with its own boss and loot table, a town (2 townsfolk with a 6-step story, a quartermaster with 3 rep rewards, a perk, an Exalted pet and title), a zone gear set and 3 uniques. 18 new story bosses (each with a named legendary and a 3-piece loot table) end with Your Old Self atop the Dawnspire; endless bosses start after #54.
- **Level cap 200** (was 150), with new achievements at level 150/200 and bosses 42/48/54.
- **Six new gear tiers** after Eternal: Abyssal (112), Seraphic (124), Primordial (137), Mythic (151), Ascendant (166), Transcendent (182), each with its own material art and per-class names. Legendaries from the first 36 bosses keep their tiers; Act II legendaries step through the new ones.
- **Gear art:** every item is drawn by the hero renderer (weapons and off-hands on their own, turned diagonally when long; other pieces on a dark mannequin cropped to the slot), with the rarity color as rim light. Rendered once to an image and cached (src/art/ItemArt.tsx). Shown in the equipment grid, bag, armory, looks, item page and drop popups.
- **Pets** are drawn for every species at four life stages (src/art/pets.tsx; the ascended form adds a halo, light and extra features). Their shadow side is lifted so they read at small sizes. **Gems** are cut stones whose cut improves with quality. **Townsfolk** get generated bust portraits from their name, job and stat (src/art/Portrait.tsx). The bestiary and boss lists use cached monster portraits.
- **Navigation:** Notes is its own bottom tab again; the bar spreads its tabs across the full width.

## Deeper world (v1.12)
- **Named gear looks different:** boss loot, set pieces and uniques tint their metal toward a theme color from their name (ember → orange, frost → ice blue, void → magenta…), and get a shape style from their name: shield emblems (chevron, sun, tree, star, crescent, flame, eye, wings), helm ornaments (wings, horns, fins, spikes, plumes), greatsword blades (wavy, broad, leaf, toothed, slim) and staff heads (crescent, prongs, ring, wings, cage, flame, star). Plain shop gear keeps the default look.
- **36 more uniques** (two per zone) for the slots that had few: weapons, armor, shields, capes and boots.
- **Level gifts:** every 5 levels a chest (Wooden → Epic as you climb); every 10 an epic item; every 25 a legendary item. The hero page shows the next gift.
- **Town stories, chapter 2:** every town has 6 more story steps; each chapter ends with an Epic Chest and timber, and chapter 2 adds a unique item from that zone.
- **Rare elites:** a finished adventure sometimes ends with a named elite (15% patrol, 30% hunt, 55% crusade) for +50% XP and gold, extra materials and a drop one rarity better. New achievements for adventures and elites.
- **A fourth monster in every zone** (18 new, with lore and art).
- **The Chronicle** (World → Town): a book with one chapter per zone. A zone's history opens when you reach it; each story boss's tale opens when you beat it.
- **Art:** treasure chests; a landscape vista for each zone (zone card, world map, Chronicle); dungeon bosses and adventure monsters drawn; top-tier (15+) heroes get a rune halo, a light pillar and orbiting shards.
- **Ascension** still opens at level 150; going on to 200 is optional.
- **Named shapes for every class:** mage hats (crown band, straight, zig-zag, drooping, curled, feather, moon), druid crowns (ram horns, flower crown, leaf fan), rogue hoods (ears, metal mask, long tail, feather) and rogue blades (kris, cleaver, leaf, serrated, stiletto, curved, hooked); named tomes raise their sigil above the pages.
- **New land discovered:** reaching a zone's level shows its vista, blurb and monsters, with a button to travel there.
- **Weekly invasion:** each week one unlocked land (not the first) is invaded: double materials there and +20% rare-elite chance. Shown on the zone card and the adventure board.
- **Act finales:** beating the Excuse King (end of Act I) and Your Old Self (end of Act II) shows an epilogue and gives an Epic Chest.
- **Six new hatchable pets** (raven, lynx, moonhound, koi, kirin, leviathan calf), all drawn.
- **New titles:** Grand Loremaster, Elite Hunter, Bane of Champions, Chronicler, Keeper of the Chronicle, Beloved of the Realm, Reborn. Loremaster stays earned as monsters are added (it asks for 36 kinds).
- **Collection book:** each land's original uniques page keeps its size; the new uniques get their own "Arms of …" page; collection milestones go up to 400.
- **Homestead decor** for Act II: wreck anchor, giant hourglass, heart-tree sapling, storyteller's lectern, elite trophy and sunstone.
- **Epic Quest bosses and trophies** are drawn creatures (behemoth, hydra, colossus, leviathan, wyrm, golem, titan, chimera, kraken).
- **Heroic dungeons:** after clearing a dungeon once, a key can open it on Heroic: every floor asks 50% more; the clear gives 1.5× XP and gold, an Epic Chest instead of a Gold one, 4 gems, double materials, and better odds of a legendary (25%) or unique (50%). Achievements and titles for Heroic clears.
- **Your Journey** (Hero → Trophies): progress bars for lands, story bosses, Chronicle pages, town quests, uniques, boss loot, pet species, bestiary and achievements.
- **Town contracts** speak in more voices, naming the land's own monsters and the town.
- **Named axes and maces:** bearded, double, spiked and notched axes; flanged and spiked maces.

## More shapes, a playtest and fixes (v1.13)
- **Named shapes for every weapon type:** spears (trident, glaive, winged, flame, leaf), bows (recurve, feathered, spiked, deep), crystal staves, living staves, totems, wands, scepters, sickles and claws all have named variants, like swords, axes and maces already did.
- **Two new weapon types for each class:** Flail and Falchion (warrior), Orb and Runeblade (mage), Scythe and Thorn Whip (druid), Chakram and Rapier (rogue).
- **Named accessories:** amulets get pendant shapes (crescent, teardrop, star, eye, heart, fang, locket, rune disc), rings get settings (twin stones, serpent, signet, thorns, crown, heart, halo, knot), and belts get buckles (round, twin, emblem plate, winged, skull, sunburst, diamond, chained).
- **More named headgear:** slouch and kinked wizard hats, mushroom and thorn crowns, a face scarf and a wide-brimmed rogue hat; druid off-hand charms come as a crescent, blossom, acorn, caged geode, lantern or feather fetish.
- **New creature bodies:** the clockwork foes are now spindly clock-faced automatons, and the Comfort foes are a sleepy heap of blankets.
- **Named armor:** body armor gets a device on the chest and a feature for its kind (sashes, stoles, high collars, scale mail, fur mantles, bone necklaces, bandoliers…); half of named armors are also scale, quilted, bark-plated or wrapped. Capes (swallowtail, feathered, flame-cut, fur-mantled, starry, tattered, tasselled, banded), boots (wings, spikes, fur cuffs, buckles, chains) and gloves get named shapes too.
- **Sets look like sets:** every piece of a set shares one look; upgrading an item (+N) no longer changes its shape.
- **Every good drop has its own shape:** Rare, Epic and Legendary drops get a named shape picked from the item itself (it never changes, even when upgraded). Common and Uncommon gear stays plain, so better gear also looks better. Class sets (Warlord, Archmage, Grovewarden, Nightblade) now wear their class color and a shared named look.
- **Named shoulders and tabards:** named armor gets its own shoulder pieces (stacked lames, spikes, a tall guard, wings, a beast skull, a dome, crystals or a draped mantle), and half of named plate hangs a tabard with its device between the legs.
- **A seventh weapon type per class:** Mace for warriors (+time banked), Lantern Staff for mages (+pet XP), Fang Club for druids (+time banked), Tomahawk for rogues (+pet XP). The Forge shows each weapon type as a drawing.
- **Named shields, off-hands, helms and gloves:** warrior shields get their own outline (tower, heater, spiked round, pavise, crescent-top, hex, winged, scalloped); mage off-hands can be a scroll, a clasped tome, a rune slab, a chained tome, loose pages or a skull grimoire; great helms get a T-slit, round eyeholes or a barred grille; gloves get a named cuff (bell, spikes, fur, rune band, fin, wraps, a bracer blade, bangles).
- **More named weapon heads:** axes (dane sweep, wing, moon blade, executioner), hammers (barrel, anvil, pick, hex, stepped, flared), scythes (hook, crescent, bone, flame), bows (antler tips, moon grip with a glowing string, bone bands, feathered tips). Rogue hoods add a beaked mask and a tricorn. Pole weapon icons frame the head so it reads at small sizes.
- **Named robes, coats and tunics:** mage robes get scalloped, tiered, flame-cut or rune-banded hems; rogue coats get long split tails, ragged strips, a half-skirt or a skirt of straps; druid tunics get a leaf skirt, a fur hem, hanging charms or a long tattered hem.
- **More named weapons:** flails (skull, lantern, star, twin heads), chakrams (hooks, sunburst, inner ring, spokes), crossbows (recurve, double prod, beast head, magazine, bladed), orbs (cage, crescent cradle, twin moons, faceted gem, eye, double ring, talons, galaxy), and three more wands and scepters each.
- **More drawings in place of emoji:** crafting materials, recipes, pet eggs, chests in reward lines, homestead buildings in the build grid, achievement medals, your hero facing its Shadow, bounty icons, stat icons, monsters in each land's list, faded outlines in empty gear slots, homestead decorations, and the class picker (which shows your own hero as each class).
- **Playtest fixes** (from simulating months of steady play):
  - Story steps and contracts that need habits, tracked time or the morning switch to a fair equivalent for players who don't use those features. A stuck step used to block a town's whole story.
  - Dungeons only ask for tracked time from players who track time (the run used to get stranded and the key lost).
  - Kill quests count kills in their land or any later land.
  - Being stronger than a boss or land needs keeps helping (diminishing returns up to 2×) instead of stopping at 1.25×, so gear upgrades always matter.
  - The first three story bosses are lighter, so a new hero can win on day one.
  - **Long fights wear the boss down:** from the 4th day on the same story boss, you deal +15% more damage each day, up to double. Light players no longer stall on one boss for 10+ days; quick players never see it.
  - The Shadow card says how much light you still need instead of "It's winning".

## More to spend gold on (after v1.13)
- **Quests list newest first:** a quest you just added is always at the top (done quests stay newest-finished first).
- **Prices grow gently with level** (`prices.ts`, ×(1 + level/100), about ×3 at level 200): crafting gold, Quartermaster, bounty and adventure rerolls, talent reset, gem fusing, building upgrades and potions. Gold income grows faster than this (chests, bosses and town quests scale with level). Potions also heal more by the same factor. Armory gear already scales by tier and is unchanged.
- **Endless upgrades:** gear keeps upgrading past +10. Each step past +10 counts 40% of a normal step (`plusEff`) and costs about 30% more gold than the last, with only a few shards.
- **Homestead levels 6–10:** every building goes to level 10 with new names and bigger bonuses. Past 5 the cost is mostly gold (timber stays at the level-5 amount). Buildings keep their size and gain a golden ring, lanterns, banners, a stone path and sparkles.
- **Polished decorations:** each earned decoration can be polished up to 3 stars with gold (1,500 × 3^stars, scaled). Each star gives +0.25% XP; polished pieces grow, get a gold ring and shine.
- **Traveling merchant** (Town): 4 offers a day from chests, rare/mythic eggs, gem satchels, timber, dungeon keys, reforging scrolls and socket drills, plus a unique item on about 40% of days. Each once a day.
- **Style shop** (Town): purely visual. Dyes recolor the cloth of everything you wear, auras add a glow and drifting sparks around your hero, titles show under your name, and homestead themes (autumn, winter, blossom, twilight) restyle the scene with weather. The homestead's trees are now drawn instead of emoji.
- Dev: `#smoke7` checks every gold sink; `#home&homemax` shows a maxed homestead; `#styled&theme=<id>` shows the style shop items in use.

## Feedback reports (feedback.ts, components/Feedback.tsx)
- Settings → "Report a bug or send an idea" closes Settings first, so the screenshot shows the page behind it. The 🐞 button on Settings does the same but also captures Settings, and the form lets you pick which one to send.
- Every sheet has a 🐞 button just above its top right corner, and full-screen popups (celebrations, Time's up, deed timer) have one in the top right of the screen. These leave the menu open, so the screenshot shows it and nothing typed is lost. The report names the menu.

## In-app updates (update.ts, components/Updates.tsx, AppUpdaterPlugin.java)
- On open and on resume (at most every 3 h) the app reads the latest GitHub release of Tisaghu/questlog. If its tag is newer than `__APP_VERSION__`, the home screen shows an "Update available" card; Settings has the version plus a manual "Check for updates".
- The update sheet shows the release notes (simple markdown) and "Download and install": the native plugin downloads the release's .apk into the cache with progress, then opens Android's installer through the FileProvider. The first time, Android needs "Install unknown apps" allowed for Questlog; the sheet links to that switch and re-checks when you come back.
- Releases must keep the APK attached and be signed with this PC's debug key, or the update won't install over the old app.
