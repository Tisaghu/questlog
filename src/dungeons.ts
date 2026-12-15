// Dungeons: a 5-floor run in your current zone. Each floor asks for a kind of real-life effort; the last floor is a boss with a twist.
import type { StatKey } from './types';
import type { Src } from './classes';
import { ZONES, type Mechanic } from './world';
import { hashId } from './time';

export type FloorKind = 'deed' | 'habit' | 'task' | 'timer' | 'xp' | 'boss';
export interface Floor {
  kind: FloorKind;
  need: number;
}
export interface ActiveDungeon {
  zone: number;
  floors: Floor[];
  /** index of the current floor */
  at: number;
  prog: number;
  startedAt: number;
  expires: number;
  /** boss floor: extra HP from enrage / regen */
  bonusHp?: number;
  /** last time the boss was hit (for regen) */
  lastHit?: number;
  enraged?: boolean;
  /** heroic run: harder floors, better rewards (after a normal clear) */
  heroic?: boolean;
}

export const DUNGEON_DAYS = 7;

export const FLOOR_TEXT: Record<FloorKind, { icon: string; text: (n: number) => string; unit: string }> = {
  deed: { icon: '✨', text: (n) => `Log ${n} deeds`, unit: 'deeds' },
  habit: { icon: '🔁', text: (n) => `Check off ${n} habits`, unit: 'habits' },
  task: { icon: '📜', text: (n) => `Finish ${n} quest${n === 1 ? '' : 's'}`, unit: 'quests' },
  timer: { icon: '⏱️', text: (n) => `Earn ${n} XP from tracked activities`, unit: 'XP' },
  xp: { icon: '⭐', text: (n) => `Earn ${n} XP from anything`, unit: 'XP' },
  boss: { icon: '💀', text: (n) => `Defeat the boss (${n} HP)`, unit: 'damage' },
};

function mulberry(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** floors for a run (4 challenge floors + the boss), sized for the zone */
export function makeFloors(zone: number, seedKey: string, has: { habits: boolean; timers?: boolean }): Floor[] {
  const rnd = mulberry(hashId(seedKey));
  const z = zone;
  const pool: Floor[] = [
    { kind: 'deed', need: 4 + Math.floor(z / 3) },
    { kind: 'task', need: 1 + Math.floor(z / 4) },
    { kind: 'timer', need: 50 + z * 12 },
    { kind: 'xp', need: 90 + z * 25 },
    { kind: 'deed', need: 6 + Math.floor(z / 2) },
    { kind: 'xp', need: 140 + z * 30 },
  ];
  // only ask for tracked time from players who track time
  if (has.timers === false) pool.splice(pool.findIndex((f) => f.kind === 'timer'), 1);
  if (has.habits) pool.push({ kind: 'habit', need: 3 + Math.floor(z / 4) }, { kind: 'habit', need: 5 + Math.floor(z / 3) });
  const floors: Floor[] = [];
  while (floors.length < 4) {
    const f = pool.splice(Math.floor(rnd() * pool.length), 1)[0];
    if (!floors.some((x) => x.kind === f.kind)) floors.push(f);
    if (!pool.length) break;
  }
  floors.sort((a, b) => order(a) - order(b));
  floors.push({ kind: 'boss', need: 350 + z * 220 });
  return floors;
}
const order = (f: Floor) => ({ deed: 0, habit: 1, task: 2, timer: 3, xp: 4, boss: 9 })[f.kind];

export const dungeonOf = (zone: number) => ZONES[zone].dungeon;

/** progress an action makes on the current floor */
export function floorProgress(f: Floor, src: Src | undefined, xp: number, dmg: number, trainStat: StatKey | undefined, mech: Mechanic): number {
  switch (f.kind) {
    case 'deed':
      return src === 'deed' ? 1 : 0;
    case 'habit':
      return src === 'habit' ? 1 : 0;
    case 'task':
      return src === 'task' ? 1 : 0;
    case 'timer':
      return src === 'timer' ? xp : 0;
    case 'xp':
      return src && src !== 'note' ? xp : 0;
    case 'boss': {
      if (!src || src === 'note') return 0;
      let v = Math.max(dmg, xp);
      if (mech.t === 'weak' && trainStat === mech.stat) v *= 2;
      if (mech.t === 'shield') v *= src === 'task' || src === 'habit' ? 1.5 : 0.5;
      return Math.round(v);
    }
  }
}

/** the boss floor's total HP including enrage / regen */
export const bossHp = (d: ActiveDungeon) => d.floors[d.floors.length - 1].need + (d.bonusHp ?? 0);
export const floorNeed = (d: ActiveDungeon) => (d.at === d.floors.length - 1 ? bossHp(d) : d.floors[d.at].need);
