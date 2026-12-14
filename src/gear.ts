// Gear instances: rarity, random affixes, upgrades (+0..+10) and class sets. Pure data, no store imports.
import type { Slot } from './types';
import type { ClassId, Src } from './classes';

export type Rarity = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary';
export const RARITIES: Rarity[] = ['common', 'uncommon', 'rare', 'epic', 'legendary'];

export const RARITY: Record<Rarity, { name: string; color: string; statMult: number; affixes: number; shards: number; weight: number }> = {
  common: { name: 'Common', color: '#cbd5e1', statMult: 1, affixes: 0, shards: 1, weight: 58 },
  uncommon: { name: 'Uncommon', color: '#4ade80', statMult: 1.15, affixes: 1, shards: 3, weight: 27 },
  rare: { name: 'Rare', color: '#60a5fa', statMult: 1.3, affixes: 2, shards: 8, weight: 11 },
  epic: { name: 'Epic', color: '#c084fc', statMult: 1.5, affixes: 3, shards: 20, weight: 3.5 },
  legendary: { name: 'Legendary', color: '#fbbf24', statMult: 1.8, affixes: 4, shards: 50, weight: 0.5 },
};

/** effect kinds gear affixes / talents / sets can carry */
export type AffixKind = 'xp' | 'gold' | 'crit' | 'boss' | 'armor' | 'bank' | 'loot' | 'mobs' | 'cdr';
export interface Affix {
  k: AffixKind;
  v: number;
  /** for xp affixes: which reward source (undefined = everything) */
  src?: Src;
}

export interface GearInst {
  uid: string;
  slot: Slot;
  tier: number;
  rarity: Rarity;
  plus: number;
  affixes: Affix[];
  /** set id (class sets) */
  set?: string;
  /** boss legendary index */
  leg?: number;
  /** time it was found (for "new" markers) */
  at?: number;
}

export const MAX_PLUS = 10;

/** base affix values at tier 0, common-equivalent */
const AFFIX_BASE: Record<AffixKind, [min: number, max: number]> = {
  xp: [3, 6],
  gold: [4, 8],
  crit: [1, 2],
  boss: [4, 8],
  armor: [1.5, 3],
  bank: [5, 10],
  loot: [5, 10],
  mobs: [6, 12],
  cdr: [3, 6],
};
const AFFIX_POOL: AffixKind[] = ['xp', 'xp', 'xp', 'gold', 'gold', 'crit', 'boss', 'armor', 'bank', 'loot', 'mobs', 'cdr'];
const XP_SRCS: (Src | undefined)[] = ['timer', 'task', 'habit', 'deed', undefined];
const CAP: Partial<Record<AffixKind, number>> = { crit: 8, armor: 10, cdr: 15 };

export function rollAffixes(n: number, tier: number, rarity: Rarity, rnd = Math.random): Affix[] {
  const out: Affix[] = [];
  const scale = (1 + tier * 0.12) * (0.85 + RARITY[rarity].statMult * 0.15);
  let guard = 0;
  while (out.length < n && guard++ < 50) {
    const k = AFFIX_POOL[Math.floor(rnd() * AFFIX_POOL.length)];
    const src = k === 'xp' ? XP_SRCS[Math.floor(rnd() * XP_SRCS.length)] : undefined;
    if (out.some((a) => a.k === k && a.src === src)) continue;
    const [lo, hi] = AFFIX_BASE[k];
    let v = (lo + rnd() * (hi - lo)) * scale * (k === 'xp' && !src ? 0.6 : 1);
    if (CAP[k]) v = Math.min(CAP[k]!, v);
    out.push({ k, v: Math.round(v * 10) / 10, src });
  }
  return out;
}

export function rollRarity(rnd = Math.random, floor: Rarity = 'common', luck = 0): Rarity {
  const start = RARITIES.indexOf(floor);
  const pool = RARITIES.slice(start);
  // luck shifts weight from common toward higher tiers
  const weights = pool.map((r, i) => RARITY[r].weight * (i === 0 ? Math.max(0.3, 1 - luck / 200) : 1 + luck / 100));
  let x = rnd() * weights.reduce((a, b) => a + b, 0);
  for (let i = 0; i < pool.length; i++) {
    x -= weights[i];
    if (x <= 0) return pool[i];
  }
  return pool[pool.length - 1];
}

/** effective affix value after upgrades */
export const affixValue = (a: Affix, plus: number) => Math.round(a.v * (1 + plus * 0.08) * 10) / 10;

const SRC_NAME: Record<Src, string> = { timer: 'tracked time', task: 'quests', habit: 'habits', deed: 'good things', note: 'notes' };
export function affixText(a: Affix, plus = 0): string {
  const v = affixValue(a, plus);
  switch (a.k) {
    case 'xp':
      return `+${v}% XP from ${a.src ? SRC_NAME[a.src] : 'everything'}`;
    case 'gold':
      return `+${v}% gold`;
    case 'crit':
      return `+${v}% crit chance`;
    case 'boss':
      return `+${v}% boss damage`;
    case 'armor':
      return `${v}% less damage taken`;
    case 'bank':
      return `+${v}% time banked`;
    case 'loot':
      return `+${v}% loot find`;
    case 'mobs':
      return `+${v}% adventure progress`;
    case 'cdr':
      return `${v}% faster skill cooldowns`;
  }
}

/** upgrade cost to go from +plus to +plus+1 */
export function upgradeCost(g: GearInst) {
  const r = RARITIES.indexOf(g.rarity);
  return {
    gold: Math.round(15 * (g.tier + 1) * (g.plus + 1) * (1 + r * 0.3)),
    shards: (g.plus + 1) * (1 + r),
  };
}
export const salvageValue = (g: GearInst) => Math.round(RARITY[g.rarity].shards * (1 + g.tier / 5) + g.plus * 2);

// ---------- class sets ----------
export interface SetBonus {
  k: AffixKind | 'healOn';
  v: number;
  src?: Src[] | 'all';
}
export interface GearSet {
  id: string;
  cls: ClassId;
  name: string;
  /** name prefix used on items */
  prefix: string;
  bonuses: { pieces: number; text: string; fx: SetBonus[] }[];
}

export const SETS: GearSet[] = [
  {
    id: 'warlord',
    cls: 'warrior',
    name: "Warlord's Regalia",
    prefix: "Warlord's",
    bonuses: [
      { pieces: 2, text: '+10% XP from tracked time', fx: [{ k: 'xp', v: 10, src: ['timer'] }] },
      { pieces: 4, text: '+15% boss damage', fx: [{ k: 'boss', v: 15 }] },
      { pieces: 6, text: '+10% XP from everything and +5% crit', fx: [{ k: 'xp', v: 10, src: 'all' }, { k: 'crit', v: 5 }] },
    ],
  },
  {
    id: 'archmage',
    cls: 'mage',
    name: "Archmage's Vestments",
    prefix: "Archmage's",
    bonuses: [
      { pieces: 2, text: '+12% XP from quests', fx: [{ k: 'xp', v: 12, src: ['task'] }] },
      { pieces: 4, text: '+15% faster skill cooldowns', fx: [{ k: 'cdr', v: 15 }] },
      { pieces: 6, text: '+15% XP from everything', fx: [{ k: 'xp', v: 15, src: 'all' }] },
    ],
  },
  {
    id: 'grovewarden',
    cls: 'druid',
    name: "Grovewarden's Mantle",
    prefix: "Grovewarden's",
    bonuses: [
      { pieces: 2, text: '+12% XP from habits & good things', fx: [{ k: 'xp', v: 12, src: ['habit', 'deed'] }] },
      { pieces: 4, text: '10% less damage taken', fx: [{ k: 'armor', v: 10 }] },
      { pieces: 6, text: 'Heal 3 HP per habit/good thing and +8% XP from everything', fx: [{ k: 'healOn', v: 3, src: ['habit', 'deed'] }, { k: 'xp', v: 8, src: 'all' }] },
    ],
  },
  {
    id: 'nightblade',
    cls: 'rogue',
    name: "Nightblade's Garb",
    prefix: "Nightblade's",
    bonuses: [
      { pieces: 2, text: '+15% gold', fx: [{ k: 'gold', v: 15 }] },
      { pieces: 4, text: '+6% crit chance', fx: [{ k: 'crit', v: 6 }] },
      { pieces: 6, text: '+25% loot find and +15% boss damage', fx: [{ k: 'loot', v: 25 }, { k: 'boss', v: 15 }] },
    ],
  },
];
export const setById = (id?: string) => SETS.find((s) => s.id === id);
export const setFor = (cls?: ClassId) => SETS.find((s) => s.cls === cls);
