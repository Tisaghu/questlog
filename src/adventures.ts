// Adventures: pick a hunt, slay N monsters by doing good things, collect loot.
import type { Hero } from './types';
import type { Rarity } from './gear';
import { hashId } from './time';
import { ZONES, currentZone } from './world';

export type AdvSize = 'patrol' | 'hunt' | 'crusade';
export interface AdventureDef {
  id: string;
  zone: number;
  zoneName: string;
  mob: string;
  emoji: string;
  count: number;
  size: AdvSize;
  xp: number;
  gold: number;
  floor: Rarity;
}
export interface ActiveAdventure {
  def: AdventureDef;
  kills: number;
  startedAt: number;
}

export const ADV_ZONES = ZONES;

export const ADV_SIZE: Record<AdvSize, { label: string; count: number; mult: number; floor: Rarity; blurb: string }> = {
  patrol: { label: 'Patrol', count: 15, mult: 1, floor: 'uncommon', blurb: 'About a day' },
  hunt: { label: 'Hunt', count: 40, mult: 2.8, floor: 'rare', blurb: 'A few days' },
  crusade: { label: 'Crusade', count: 100, mult: 7.5, floor: 'epic', blurb: 'About a week' },
};

export const REROLL_COST = 40;

function mulberry(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** today's 3 adventures (one of each size) in the zone you're in */
export function makeBoard(h: Hero, seedKey: string): AdventureDef[] {
  const z = currentZone(h);
  const rnd = mulberry(hashId(`${seedKey}-${z.id}`));
  const zm = 1 + z.id * 0.15;
  return (['patrol', 'hunt', 'crusade'] as AdvSize[]).map((size, i) => {
    const [mob, emoji] = z.mobs[Math.floor(rnd() * z.mobs.length)];
    const sz = ADV_SIZE[size];
    const count = Math.round(sz.count * (1 + z.id * 0.08));
    const per = sz.mult / (sz.count / 15);
    return {
      id: `${seedKey}-${z.id}-${i}`,
      zone: z.id,
      zoneName: z.name,
      mob,
      emoji,
      count,
      size,
      xp: Math.round(count * 4 * (1 + h.level / 25) * per * zm),
      gold: Math.round(count * 2.5 * (1 + h.level / 40) * per * zm),
      floor: sz.floor,
    };
  });
}

// ---------- rare elites ----------
const ELITE_NAMES = ['Grimtooth', 'Old Gnash', 'Mother Murk', 'Skarr', 'Vexmaw', 'Hollowgut', 'the Unfinished', 'Bramblehide', 'Saltjaw', 'Ninefang', 'Duskmane', 'Ironbelly', 'Whisperclaw', 'Big Tuesday', 'Lady Later', 'the Snooze', 'Rotfang', 'Gloomhorn', 'Cinderback', 'Mirewail', 'Shardfist', 'Glimmerjaw', 'Thornmother', 'the Last Excuse'];
const ELITE_TITLES = ['Alpha', 'Elder', 'Warlord', 'Matriarch', 'Tyrant', 'Champion'];
/** chance a finished adventure ends with a rare elite */
export const ELITE_CHANCE: Record<AdvSize, number> = { patrol: 0.15, hunt: 0.3, crusade: 0.55 };
export function eliteName(mob: string, rnd = Math.random): string {
  const one = mob.replace(/ies$/, 'y').replace(/(ch|sh|x)es$/, '$1').replace(/s$/, '');
  return `${ELITE_NAMES[Math.floor(rnd() * ELITE_NAMES.length)]}, ${one} ${ELITE_TITLES[Math.floor(rnd() * ELITE_TITLES.length)]}`;
}

/** monsters slain by an action worth `baseXp` */
export const killsFor = (baseXp: number, mobsPct: number) => Math.max(1, Math.round(baseXp / 8)) * (1 + mobsPct / 100);
