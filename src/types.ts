export type StatKey = 'STR' | 'INT' | 'VIT' | 'WIS';
export type Slot = 'weapon' | 'helmet' | 'armor' | 'shield' | 'boots' | 'cape';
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
  /** app label for auto sessions */
  app?: string;
}

export interface Running {
  activityId: string;
  start: number;
}

export interface Repeat {
  unit: 'day' | 'week' | 'month' | 'year';
  every: number;
  /** for weekly: specific weekdays 0=Sun..6=Sat */
  weekdays?: number[];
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
  /** id of the next occurrence spawned when this recurring task was completed */
  nextId?: string;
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
  equipped: Partial<Record<Slot, string>>;
  bossIndex: number;
  bossDmg: number;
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
  /** current adventure (mob hunt) */
  adventure?: import('./adventures').ActiveAdventure;
  adventuresDone?: number;
  /** actions since last loot drop (pity timer) */
  lootPity?: number;
  /** recent once-only reward keys (so un-check / re-check can't farm loot) */
  extrasSeen?: string[];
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
  | { kind: 'boss'; name: string; icon: string; xp: number; gold: number; drop?: string }
  | { kind: 'knockout'; goldLost: number }
  | { kind: 'loot'; name: string; rarity: import('./gear').Rarity; icon: string; color: string; lines: string[] }
  | { kind: 'adventure'; title: string; emoji: string; xp: number; gold: number; loot?: string; lootColor?: string }
  | { kind: 'ascend'; n: number }
  | {
      kind: 'report';
      title: string;
      subtitle: string;
      rows: { emoji: string; name: string; tone: 'win' | 'slip' | 'even'; text: string; icon: string }[];
      wins: number;
      slips: number;
      xp: number;
      gold: number;
    };

export interface Toast {
  id: number;
  text: string;
  tone: 'good' | 'bad' | 'info';
  /** optional undo button for a quick-logged good thing */
  undoDeedId?: string;
}
