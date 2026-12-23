export type StatKey = 'STR' | 'INT' | 'VIT' | 'WIS';
export type Slot = 'weapon' | 'helmet' | 'armor' | 'shield' | 'boots' | 'cape' | 'gloves' | 'belt' | 'amulet' | 'ring';
/** where gear is worn: item slots, plus a second ring finger */
export type EquipSlot = Slot | 'ring2';
export type Difficulty = 'trivial' | 'easy' | 'medium' | 'hard';

export interface Activity {
  id: string;
  name: string;
  emoji: string;
  color: string;
  kind: 'good' | 'bad';
  stat: StatKey;
  /** good: daily goal minutes; bad: daily limit minutes */
  dailyTarget?: number;
  weeklyTarget?: number;
  monthlyTarget?: number;
  /** apps whose foreground time is logged to this activity automatically */
  autoApps?: { pkg: string; label: string; /** only usage after this time is logged */ since?: number }[];
  /** good timers: stop automatically when an auto-tracked time-sink app is opened */
  stopOnApps?: boolean;
  /** remind "still going?" after this many minutes */
  maxMin: number;
  archived?: boolean;
  order: number;
}

export interface Session {
  id: string;
  activityId: string;
  start: number;
  end: number;
  manual?: boolean;
  /** logged automatically from app usage */
  auto?: boolean;
  /** auto session from the PC helper, not a phone app */
  pc?: boolean;
  /** app label for auto sessions */
  app?: string;
  /** what this session gave/cost, so deleting it can take that back (loot and boss kills are kept) */
  rw?: SessionRewards;
}

/** the linked PC helper (pclink.ts) */
export interface PcLink {
  /** pairing code; left out of feedback reports */
  code: string;
  host: string;
  pc: string;
  /** PC sessions have been read up to this time (the PC's clock) */
  cursor: number;
  lastOk: number;
  /** activities that games / other computer use are logged to */
  gameId?: string;
  computerId?: string;
}

export interface SessionRewards {
  xp?: number;
  gold?: number;
  /** day key the XP was counted on */
  day?: string;
  /** boss damage dealt, and which fight it went to (only kept if the boss survived) */
  dmg?: number;
  boss?: number;
  rf?: boolean;
  kc?: number;
  kills?: number;
  dprog?: number;
  qp?: Record<string, number>;
  bank?: number;
  /** HP lost (time sinks) */
  hp?: number;
}

export interface Running {
  activityId: string;
  start: number;
  /** stopped, but ran long: waiting for the user to keep or trim it before rewards are given */
  stopAt?: number;
}

export interface Repeat {
  unit: 'day' | 'week' | 'month' | 'year';
  every: number;
  /** for weekly: specific weekdays 0=Sun..6=Sat */
  weekdays?: number[];
  /** monthly/yearly: the day of the month it belongs on, so a 31st doesn't drift to the 28th after February */
  dom?: number;
}

export interface Task {
  id: string;
  parentId: string | null;
  title: string;
  notes?: string;
  due?: number;
  remindAt?: number;
  difficulty: Difficulty;
  /** stat this quest trains (auto-guessed from the title when unset) */
  stat?: StatKey;
  done: boolean;
  doneAt?: number;
  createdAt: number;
  collapsed?: boolean;
  repeat?: Repeat;
  /** repeating quests: days before the due date that it appears in the Active list (-1 = always). Default 3 */
  showBefore?: number;
  /** id of the next occurrence spawned when this recurring task was completed */
  nextId?: string;
  /** Epic Quest: this task's subtasks are a boss fight */
  epic?: { name: string; icon: string; at: number; won?: boolean };
}

export interface Habit {
  id: string;
  name: string;
  emoji: string;
  /** weekdays 0=Sun..6=Sat; empty = every day */
  days: number[];
  remindTime?: string; // "HH:MM"
  completions: Record<string, true>;
  createdAt: number;
  bestStreak: number;
  archived?: boolean;
  /** stat this habit trains (auto-guessed from the name when unset) */
  stat?: StatKey;
}

export interface Note {
  id: string;
  text: string;
  createdAt: number;
  pinned?: boolean;
}

export interface BreakTimer {
  id: string;
  startedAt: number;
  endsAt: number;
  durationMin: number;
  linkedActivityId?: string;
  repeat?: boolean;
  fired?: boolean;
}

export interface Deed {
  id: string;
  text: string;
  emoji: string;
  /** countdown length in seconds; tapping the deed starts a timer when set */
  timer?: number;
  /** how much it's worth; easy when not set */
  difficulty?: Difficulty;
}

export interface DeedLog {
  id: string;
  text: string;
  emoji: string;
  at: number;
  /** rewards given, so an undo can take them back */
  xp?: number;
  gold?: number;
  /** adventure kills / loot from this log, so undo can take them back too */
  kills?: number;
  loot?: string;
  /** materials and dungeon progress from this log (undo takes them back) */
  mats?: Record<string, number>;
  dprog?: number;
  /** quest progress gained (undo takes it back) */
  qp?: Record<string, number>;
  swaps?: { slot: EquipSlot; prev?: string }[];
}

export interface Hero {
  name: string;
  level: number;
  xp: number; // progress within current level
  totalXp: number;
  gold: number;
  hp: number;
  statPoints: number;
  stats: Record<StatKey, number>; // allocated points
  training: Record<StatKey, number>; // progress toward trained points
  trained: Record<StatKey, number>; // points earned via training
  owned: string[];
  equipped: Partial<Record<EquipSlot, string>>;
  bossIndex: number;
  bossDmg: number;
  /** when the current story boss fight began (long fights wear the boss down) */
  bossSince?: number;
  bossesDefeated: number;
  knockouts: number;
  skin: string;
  hair: string;
  /** chosen class (undefined until picked) */
  cls?: import('./classes').ClassId;
  /** active skill buffs */
  buffs?: import('./classes').Buff[];
  /** skill id -> time it's ready again */
  cooldowns?: Record<string, number>;
  /** class changes so far (first pick is free) */
  classChanges?: number;
  /** gear instances (equipped holds their uids) */
  inventory?: import('./gear').GearInst[];
  /** salvage shards for upgrading gear */
  shards?: number;
  /** talent id -> rank */
  talents?: Record<string, number>;
  /** times ascended at max level */
  ascensions?: number;
  /** where your actions go: the boss (default) or your adventure. Not both. */
  focus?: 'boss' | 'adventure';
  /** bad-luck protection: kills without the rare piece, per loot table ("s4", "d2") */
  luck?: Record<string, number>;
  /** boss marks per zone (spent on loot-table pieces) */
  marks?: Record<number, number>;
  /** the one thing you're chasing (shown on Track) */
  pin?: { k: 'loot' | 'bld' | 'rep'; id: string };
  /** best drops ever (legendary / unique), newest last */
  best?: { name: string; rarity: import('./gear').Rarity; at: number; from?: string; uq?: boolean }[];
  /** current adventure (mob hunt) */
  adventure?: import('./adventures').ActiveAdventure;
  adventuresDone?: number;
  /** rare elites slain at the end of adventures */
  elites?: number;
  /** actions since last loot drop (pity timer) */
  lootPity?: number;
  /** recent once-only reward keys (so un-check / re-check can't farm loot) */
  extrasSeen?: string[];
  // ---- world (v1.5) ----
  /** zone you're adventuring in */
  zone?: number;
  /** crafting materials */
  mats?: Record<string, number>;
  /** unopened chests by tier [wood, silver, gold, epic] */
  chests?: number[];
  /** dungeon keys */
  keys?: number;
  /** crafted items kept for later (e.g. reforging scrolls) */
  pouch?: Record<string, number>;
  /** style shop: owned cosmetic ids, and the dye / aura / home theme in use */
  cosmetics?: string[];
  dye?: string;
  aura?: string;
  homeTheme?: string;
  /** the traveling merchant: what you bought on which day */
  merchant?: { day: string; bought: string[] };
  /** supply stall: bundles bought today, per item (prices climb with each one) */
  stall?: { day: string; n: Record<string, number> };
  pets?: import('./pets').Pet[];
  eggs?: import('./pets').Egg[];
  /** active pet uid */
  pet?: string;
  /** once-a-day pet abilities already used today */
  petDay?: { day: string; used: string[] };
  dungeon?: import('./dungeons').ActiveDungeon;
  /** zones whose dungeon you've cleared (repeats count) */
  dungeonClears?: Record<number, number>;
  /** heroic dungeon clears */
  heroicClears?: number;
  shadow?: import('./shadow').ShadowState;
  /** today's / this week's kills and boss damage (for bounties) */
  counters?: import('./bounties').Counters;
  /** last week's kills and boss damage, kept for the weekly recap when the counters roll over */
  prevWeek?: { week: string; wdmg: number; wkills: number };
  /** chosen title shown under your name */
  title?: string;
  /** collection book: everything ever found ("set:<id>:<slot>", "uq:<id>", "leg:<i>") */
  found?: string[];
  /** collection rewards already claimed */
  codexClaimed?: string[];
  /** saved gear setups */
  loadouts?: { name: string; eq: Partial<Record<EquipSlot, string>> }[];
  /** transmog: the look shown per slot (a look key, see looks.ts) */
  mog?: Partial<Record<Slot, string>>;
  // ---- boss loot & gems (v1.6) ----
  /** re-fighting a beaten story boss for its loot (damage goes here instead of the story boss) */
  refight?: { i: number; dmg: number };
  /** damage left on re-fight bosses you switched away from */
  refightProg?: Record<number, number>;
  /** kills per story boss index (first kills + re-fights) */
  bossKills?: Record<number, number>;
  /** gem pouch: gem id -> count */
  gems?: Record<string, number>;
  // ---- towns (v1.6) ----
  /** reputation per zone */
  rep?: Record<number, number>;
  /** story steps turned in per zone */
  story?: Record<number, number>;
  /** accepted quests (story steps + contracts) */
  quests?: import('./town').ActiveQuest[];
  /** contract ids already picked up (so they leave the board) */
  taken?: string[];
  /** zones whose Exalted reward was claimed */
  exalted?: number[];
  /** monsters slain per type */
  bestiary?: Record<string, number>;
  // ---- homestead (v1.7) ----
  home?: import('./homestead').HomeState;
}

export type CelebrationEvent =
  | {
      kind: 'reward';
      tone: 'good' | 'bad';
      title: string;
      subtitle?: string;
      xp?: number;
      gold?: number;
      hp?: number;
      lines?: string[];
      progress?: { label: string; value: number; max: number; color: string };
    }
  | { kind: 'levelup'; level: number; title: string; skills?: string[] }
  | { kind: 'achievement'; name: string; desc: string; icon: string }
  | { kind: 'boss'; name: string; icon: string; xp: number; gold: number; drop?: string; lines?: string[]; refight?: boolean }
  | { kind: 'knockout'; goldLost: number }
  | { kind: 'loot'; name: string; rarity: import('./gear').Rarity; icon: string; color: string; lines: string[]; big?: boolean; from?: string; uq?: boolean; uid?: string }
  | { kind: 'adventure'; title: string; emoji: string; xp: number; gold: number; loot?: string; lootColor?: string; elite?: string; eliteLoot?: string; eliteColor?: string; mob?: string }
  | { kind: 'ascend'; n: number }
  | { kind: 'zone'; zone: number }
  | {
      kind: 'report';
      title: string;
      subtitle: string;
      rows: { emoji: string; name: string; tone: 'win' | 'slip' | 'even'; text: string; icon: string }[];
      wins: number;
      slips: number;
      xp: number;
      gold: number;
      /** weekly recap: XP per day (Mon..Sun) and highlights */
      recap?: { bars: number[]; best: number; lines: string[] };
    };

export interface Toast {
  id: number;
  text: string;
  tone: 'good' | 'bad' | 'info';
  /** optional undo button for a quick-logged good thing */
  undoDeedId?: string;
}
