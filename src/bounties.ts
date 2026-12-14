// Bounties: 3 daily + 1 weekly goal drawn from your own life. Progress is read straight from your data,
// so nothing has to be "registered". Claiming one gives a chest.
import type { Activity, DeedLog, Habit, Session, Task } from './types';
import type { SleepNight } from './sleep';
import { DAY, MIN, addDays, dayKey, hashId, minutesIn, startOfDay, startOfWeek } from './time';

export type BountyKind = 'deeds' | 'good' | 'act' | 'habits' | 'allHabits' | 'tasks' | 'xp' | 'sleep' | 'sinks' | 'kills' | 'dmg';
export interface Bounty {
  id: string;
  kind: BountyKind;
  target: number;
  actId?: string;
  /** chest tier: 0 wood, 1 silver, 2 gold, 3 epic */
  chest: number;
}
export interface BountyState {
  day: string;
  list: Bounty[];
  claimed: string[];
  /** all 3 dailies claimed bonus given */
  sweep?: boolean;
  rerolls?: number;
  week: string;
  weekly: Bounty;
  weeklyClaimed?: boolean;
}

export type ChestTier = 0 | 1 | 2 | 3;
export const CHESTS: { name: string; emoji: string; color: string }[] = [
  { name: 'Wooden Chest', emoji: '📦', color: '#a16207' },
  { name: 'Silver Chest', emoji: '🧰', color: '#cbd5e1' },
  { name: 'Gold Chest', emoji: '💰', color: '#fbbf24' },
  { name: 'Epic Chest', emoji: '👑', color: '#c084fc' },
];
export const REROLL_BOUNTY = 30;

export interface Snapshot {
  activities: Activity[];
  sessions: Session[];
  habits: Habit[];
  tasks: Task[];
  deedLog: DeedLog[];
  nights?: SleepNight[];
  sleepGoal?: number;
  xpByDay: Record<string, number>;
  counters?: Counters;
  limitBoosts?: Record<string, Record<string, number>>;
}
export interface Counters {
  day: string;
  kills: number;
  dmg: number;
  week: string;
  wkills: number;
  wdmg: number;
}

function mulberry(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const isDue = (h: Habit, t: number) => !h.archived && (h.days.length === 0 || h.days.includes(new Date(t).getDay()));

/** pick today's 3 bounties (different kinds), fitted to what you actually use */
export function makeDaily(s: Snapshot, level: number, seedKey: string): Bounty[] {
  const rnd = mulberry(hashId(seedKey));
  const t0 = startOfDay();
  const good = s.activities.filter((a) => !a.archived && a.kind === 'good');
  const due = s.habits.filter((h) => isDue(h, t0)).length;
  const usesSleep = (s.nights?.length ?? 0) >= 2;
  const usesTasks = s.tasks.some((t) => t.doneAt && t.doneAt > t0 - 14 * DAY);
  const sinks = s.activities.some((a) => !a.archived && a.kind === 'bad' && a.dailyTarget);
  const r = (lo: number, hi: number) => lo + Math.floor(rnd() * (hi - lo + 1));
  const pool: Omit<Bounty, 'id'>[] = [
    { kind: 'deeds', target: r(3, 6), chest: 1 },
    { kind: 'good', target: [30, 45, 60, 90][r(0, 3)], chest: 1 },
    { kind: 'xp', target: Math.round((80 + level * 4) / 10) * 10, chest: 1 },
    { kind: 'kills', target: r(8, 20), chest: 0 },
    { kind: 'dmg', target: Math.round((60 + level * 5) / 10) * 10, chest: 0 },
  ];
  if (good.length) {
    const a = good[r(0, good.length - 1)];
    pool.push({ kind: 'act', actId: a.id, target: Math.max(15, Math.min(60, a.dailyTarget ?? 20)), chest: 1 });
  }
  if (due >= 2) pool.push({ kind: 'habits', target: Math.min(due, r(2, 3)), chest: 1 }, { kind: 'allHabits', target: due, chest: 2 });
  if (usesTasks) pool.push({ kind: 'tasks', target: r(1, 3), chest: 1 });
  if (usesSleep) pool.push({ kind: 'sleep', target: 1, chest: 1 });
  if (sinks) pool.push({ kind: 'sinks', target: 1, chest: 2 });
  const out: Bounty[] = [];
  while (out.length < 3 && pool.length) {
    const b = pool.splice(Math.floor(rnd() * pool.length), 1)[0];
    if (out.some((x) => x.kind === b.kind || (x.kind === 'habits' && b.kind === 'allHabits') || (x.kind === 'allHabits' && b.kind === 'habits'))) continue;
    out.push({ ...b, id: `${seedKey}-${out.length}-${b.kind}` });
  }
  return out;
}

export function makeWeekly(s: Snapshot, level: number, seedKey: string): Bounty {
  const rnd = mulberry(hashId(seedKey));
  const pool: Omit<Bounty, 'id'>[] = [
    { kind: 'good', target: [240, 300, 420][Math.floor(rnd() * 3)], chest: 3 },
    { kind: 'deeds', target: 25 + Math.floor(rnd() * 15), chest: 3 },
    { kind: 'xp', target: Math.round((700 + level * 30) / 50) * 50, chest: 3 },
    { kind: 'kills', target: 80 + Math.floor(rnd() * 40), chest: 3 },
  ];
  if ((s.nights?.length ?? 0) >= 2) pool.push({ kind: 'sleep', target: 4, chest: 3 });
  const b = pool[Math.floor(rnd() * pool.length)];
  return { ...b, id: `${seedKey}-w-${b.kind}` };
}

/** progress toward a bounty over a day (or the week for weekly ones) */
export function progress(b: Bounty, s: Snapshot, weekly = false, now = Date.now()): number {
  const from = weekly ? startOfWeek(now) : startOfDay(now);
  const to = weekly ? from + 7 * DAY : from + DAY;
  const days: string[] = [];
  for (let t = from; t < to && t <= now; t = addDays(t, 1)) days.push(dayKey(t));
  switch (b.kind) {
    case 'deeds':
      return s.deedLog.filter((d) => d.at >= from && d.at < to).length;
    case 'good': {
      const ids = new Set(s.activities.filter((a) => a.kind === 'good').map((a) => a.id));
      return Math.floor(minutesIn(s.sessions.filter((x) => ids.has(x.activityId)), from, to));
    }
    case 'act':
      return Math.floor(minutesIn(s.sessions, from, to, b.actId));
    case 'habits':
      return s.habits.filter((h) => !h.archived && h.completions[dayKey(from)]).length;
    case 'allHabits': {
      const due = s.habits.filter((h) => isDue(h, from));
      return due.filter((h) => h.completions[dayKey(from)]).length;
    }
    case 'tasks':
      return s.tasks.filter((t) => t.done && t.doneAt && t.doneAt >= from && t.doneAt < to).length;
    case 'xp':
      return days.reduce((m, k) => m + (s.xpByDay[k] ?? 0), 0);
    case 'sleep': {
      const goal = s.sleepGoal ?? 480;
      return (s.nights ?? []).filter((n) => days.includes(n.day) && (n.end - n.start) / MIN - n.awakeMin >= goal - 15).length;
    }
    case 'sinks': {
      // only counts once the day is nearly over: every time sink with a limit stayed under it
      if (new Date(now).getHours() < 20 && !weekly) return 0;
      const sinks = s.activities.filter((a) => !a.archived && a.kind === 'bad' && a.dailyTarget);
      const k = dayKey(from);
      const ok = sinks.every((a) => minutesIn(s.sessions, from, to, a.id) <= (a.dailyTarget ?? 0) + (s.limitBoosts?.[k]?.[a.id] ?? 0));
      return ok ? 1 : 0;
    }
    case 'kills': {
      const c = s.counters;
      if (!c) return 0;
      return weekly ? (c.week === dayKey(from) ? c.wkills : 0) : c.day === dayKey(from) ? c.kills : 0;
    }
    case 'dmg': {
      const c = s.counters;
      if (!c) return 0;
      return weekly ? (c.week === dayKey(from) ? c.wdmg : 0) : c.day === dayKey(from) ? c.dmg : 0;
    }
  }
}

export function bountyText(b: Bounty, s: Snapshot, weekly = false): { emoji: string; text: string } {
  const per = weekly ? 'this week' : 'today';
  switch (b.kind) {
    case 'deeds':
      return { emoji: '✨', text: `Log ${b.target} deeds ${per}` };
    case 'good':
      return { emoji: '⚔️', text: `Track ${fmt(b.target)} of good activities ${per}` };
    case 'act': {
      const a = s.activities.find((x) => x.id === b.actId);
      return { emoji: a?.emoji ?? '⏱️', text: `Spend ${fmt(b.target)} on ${a?.name ?? 'an activity'}` };
    }
    case 'habits':
      return { emoji: '🔁', text: `Check off ${b.target} habits` };
    case 'allHabits':
      return { emoji: '🌟', text: `Complete every habit today (${b.target})` };
    case 'tasks':
      return { emoji: '📜', text: `Finish ${b.target} quest${b.target === 1 ? '' : 's'}` };
    case 'xp':
      return { emoji: '⭐', text: `Earn ${b.target} XP ${per}` };
    case 'sleep':
      return { emoji: '😴', text: weekly ? `Hit your sleep goal ${b.target} nights this week` : 'Hit your sleep goal last night' };
    case 'sinks':
      return { emoji: '🛡️', text: 'Stay under every time-sink limit today (checks after 8pm)' };
    case 'kills':
      return { emoji: '⚔️', text: `Slay ${b.target} monsters ${per}` };
    case 'dmg':
      return { emoji: '💥', text: `Deal ${b.target} damage to the boss ${per}` };
  }
}
const fmt = (m: number) => (m >= 60 ? `${Math.floor(m / 60)}h${m % 60 ? ` ${m % 60}m` : ''}` : `${m}m`);
