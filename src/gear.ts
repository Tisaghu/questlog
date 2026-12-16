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
export type AffixKind = 'xp' | 'gold' | 'crit' | 'boss' | 'armor' | 'bank' | 'loot' | 'mobs' | 'cdr' | 'mats' | 'petxp' | 'dungeon' | 'light';
/** only active at certain times */
export type When = 'morning' | 'night' | 'weekend' | 'weekday';
export const WHEN_TEXT: Record<When, string> = { morning: 'before 10am', night: 'after 9pm', weekend: 'on weekends', weekday: 'on weekdays' };
export function whenActive(w: When | undefined, now = new Date()): boolean {
  if (!w) return true;
  const h = now.getHours();
  const d = now.getDay();
  if (w === 'morning') return h >= 4 && h < 10;
  if (w === 'night') return h >= 21 || h < 4;
  if (w === 'weekend') return d === 0 || d === 6;
  return d >= 1 && d <= 5;
}
export interface Affix {
  k: AffixKind;
  v: number;
  /** for xp affixes: which reward source (undefined = everything) */
  src?: Src;
  when?: When;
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
  /** weapon type (index into the class's WEAPON_KINDS; 0 = the classic weapon) */
  wk?: number;
  /** unique item id (uniques.ts) */
  uq?: string;
  /** boss loot id (bossloot.ts) */
  bd?: string;
  /** how well its bonuses rolled, 0–100 (boss loot) */
  rq?: number;
  /** gem sockets: a gem id, or null when empty */
  gems?: (string | null)[];
}

/** upgrades up to +10 are the normal climb; past that they keep going with smaller steps and rising gold costs */
export const MAX_PLUS = 10;
/** how much an upgrade level counts: full steps to +10, then 40% steps */
export const plusEff = (plus: number) => (plus <= MAX_PLUS ? plus : MAX_PLUS + (plus - MAX_PLUS) * 0.4);

// ---------- weapon types ----------
export interface WeaponKind {
  name: string;
  icon: string;
  /** built-in bonus every weapon of this type has (scales with tier and upgrades) */
  implicit: Affix;
  /** which avatar art to draw */
  art: string;
}
type WK = [name: string, icon: string, art: string, implicit: Affix];
const wk = (list: WK[]): WeaponKind[] => list.map(([name, icon, art, implicit]) => ({ name, icon, art, implicit }));
export const WEAPON_KINDS: Record<'none' | ClassId, WeaponKind[]> = {
  none: wk([
    ['Sword', '🗡️', 'greatsword', { k: 'xp', v: 3, src: 'timer' }],
    ['Axe', '🪓', 'axe', { k: 'crit', v: 1.5 }],
    ['Hammer', '🔨', 'hammer', { k: 'boss', v: 6 }],
    ['Spear', '🔱', 'spear', { k: 'mobs', v: 8 }],
    ['Flail', '⛓️', 'flail', { k: 'loot', v: 6 }],
    ['Falchion', '🗡️', 'falchion', { k: 'dungeon', v: 8 }],
    ['Mace', '🔨', 'mace', { k: 'bank', v: 8 }],
  ]),
  warrior: wk([
    ['Greatsword', '🗡️', 'greatsword', { k: 'xp', v: 3, src: 'timer' }],
    ['Battleaxe', '🪓', 'axe', { k: 'crit', v: 1.5 }],
    ['Warhammer', '🔨', 'hammer', { k: 'boss', v: 6 }],
    ['Halberd', '🔱', 'spear', { k: 'mobs', v: 8 }],
    ['Flail', '⛓️', 'flail', { k: 'loot', v: 6 }],
    ['Falchion', '🗡️', 'falchion', { k: 'dungeon', v: 8 }],
    ['Mace', '🔨', 'mace', { k: 'bank', v: 8 }],
  ]),
  mage: wk([
    ['Staff', '🪄', 'staff', { k: 'xp', v: 3, src: 'task' }],
    ['Wand', '🪄', 'wand', { k: 'cdr', v: 4 }],
    ['Scepter', '⚜️', 'scepter', { k: 'gold', v: 5 }],
    ['Crystal Staff', '🔮', 'crystalstaff', { k: 'xp', v: 2 }],
    ['Orb', '🔵', 'orb', { k: 'mobs', v: 8 }],
    ['Runeblade', '🗡️', 'runeblade', { k: 'dungeon', v: 8 }],
    ['Lantern Staff', '🏮', 'lanternstaff', { k: 'petxp', v: 12 }],
  ]),
  druid: wk([
    ['Living Staff', '🌿', 'livingstaff', { k: 'xp', v: 3, src: 'habit' }],
    ['Sickle', '🌙', 'sickle', { k: 'loot', v: 6 }],
    ['Totem', '🗿', 'totem', { k: 'armor', v: 2 }],
    ['Longbow', '🏹', 'bow', { k: 'mobs', v: 8 }],
    ['Scythe', '🌾', 'scythe', { k: 'boss', v: 6 }],
    ['Thorn Whip', '🌿', 'thornwhip', { k: 'mats', v: 8 }],
    ['Fang Club', '🦴', 'fangclub', { k: 'bank', v: 8 }],
  ]),
  rogue: wk([
    ['Dagger', '🔪', 'dagger', { k: 'gold', v: 5 }],
    ['Shortsword', '🗡️', 'shortsword', { k: 'boss', v: 6 }],
    ['Claws', '🐾', 'claws', { k: 'crit', v: 1.5 }],
    ['Crossbow', '🎯', 'crossbow', { k: 'loot', v: 6 }],
    ['Chakram', '💿', 'chakram', { k: 'mobs', v: 8 }],
    ['Rapier', '🤺', 'rapier', { k: 'light', v: 8 }],
    ['Tomahawk', '🪓', 'tomahawk', { k: 'petxp', v: 12 }],
  ]),
};
export const weaponKind = (cls: ClassId | undefined, i = 0) => {
  const l = WEAPON_KINDS[cls ?? 'none'];
  return l[Math.max(0, Math.min(l.length - 1, i))];
};
/** how many weapon types a class has (all classes have the same number) */
export const WEAPON_KIND_COUNT = WEAPON_KINDS.none.length;
/** a weapon's built-in bonus at its tier/rarity (upgrades apply on top via affixValue) */
export function implicitOf(g: GearInst, cls?: ClassId): Affix | undefined {
  if (g.slot !== 'weapon') return undefined;
  const a = weaponKind(cls, g.wk).implicit;
  const v = a.v * (1 + g.tier * 0.1) * RARITY[g.rarity].statMult;
  return { ...a, v: Math.round(Math.min(a.k === 'crit' ? 8 : a.k === 'armor' ? 8 : 999, v) * 10) / 10 };
}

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
  mats: [6, 12],
  petxp: [8, 16],
  dungeon: [6, 12],
  light: [6, 12],
};
/** a middle-of-the-road value for a bonus kind (set bonuses) */
export const affixMid = (k: AffixKind) => (AFFIX_BASE[k][0] + AFFIX_BASE[k][1]) / 2;
const AFFIX_POOL: AffixKind[] = ['xp', 'xp', 'xp', 'gold', 'gold', 'crit', 'boss', 'armor', 'bank', 'loot', 'mobs', 'cdr', 'mats', 'petxp', 'dungeon', 'light'];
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

/** fixed bonus kinds with rolled strength (boss loot): returns the affixes and how well they rolled (0–100) */
export function rollFixedAffixes(list: { k: AffixKind; src?: Src; when?: When }[], tier: number, rarity: Rarity, rnd = Math.random): { affixes: Affix[]; rq: number } {
  const scale = (1 + tier * 0.12) * (0.85 + RARITY[rarity].statMult * 0.15) * 1.15;
  let q = 0;
  const affixes = list.map(({ k, src, when }) => {
    const [lo, hi] = AFFIX_BASE[k];
    const r = rnd();
    q += r;
    let v = (lo + r * (hi - lo)) * scale * (k === 'xp' && !src ? 0.6 : 1) * (when ? 1.6 : 1);
    if (CAP[k]) v = Math.min(CAP[k]!, v);
    return { k, v: Math.round(v * 10) / 10, src, when };
  });
  return { affixes, rq: list.length ? Math.round((q / list.length) * 100) : 0 };
}
/** the range a fixed bonus can roll in (for loot tables) */
export function affixRange(k: AffixKind, src: Src | undefined, when: When | undefined, tier: number, rarity: Rarity): [number, number] {
  const scale = (1 + tier * 0.12) * (0.85 + RARITY[rarity].statMult * 0.15) * 1.15 * (k === 'xp' && !src ? 0.6 : 1) * (when ? 1.6 : 1);
  const [lo, hi] = AFFIX_BASE[k];
  const c = (v: number) => Math.round((CAP[k] ? Math.min(CAP[k]!, v) : v) * 10) / 10;
  return [c(lo * scale), c(hi * scale)];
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
export const affixValue = (a: Affix, plus: number) => Math.round(a.v * (1 + plusEff(plus) * 0.08) * 10) / 10;

const SRC_NAME: Record<Src, string> = { timer: 'tracked time', task: 'quests', habit: 'habits', deed: 'deeds', note: 'notes' };
export function affixText(a: Affix, plus = 0): string {
  const t = affixBase(a, plus);
  return a.when ? `${t} ${WHEN_TEXT[a.when]}` : t;
}
function affixBase(a: Affix, plus: number): string {
  const v = affixValue(a, plus);
  switch (a.k) {
    case 'mats':
      return `+${v}% materials gathered`;
    case 'petxp':
      return `+${v}% pet XP`;
    case 'dungeon':
      return `+${v}% dungeon progress`;
    case 'light':
      return `+${v}% light against your Shadow`;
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
  if (g.plus >= MAX_PLUS) {
    // beyond +10: mostly gold, each step ~30% dearer than the last
    const at10 = 15 * (g.tier + 1) * (MAX_PLUS + 1) * (1 + r * 0.3);
    return { gold: Math.round(at10 * 1.5 * Math.pow(1.3, g.plus - MAX_PLUS)), shards: 5 * (1 + r) };
  }
  return {
    gold: Math.round(15 * (g.tier + 1) * (g.plus + 1) * (1 + r * 0.3)),
    shards: (g.plus + 1) * (1 + r),
  };
}
export const salvageValue = (g: GearInst) => Math.round(RARITY[g.rarity].shards * (1 + g.tier / 5) * (g.bd ? 1.5 : 1) + g.plus * 2);

// ---------- class sets ----------
export interface SetBonus {
  k: AffixKind | 'healOn';
  v: number;
  src?: Src[] | 'all';
  when?: When;
}
export interface GearSet {
  id: string;
  /** class sets drop for that class; zone sets drop in their zone for everyone */
  cls?: ClassId;
  zone?: number;
  emoji?: string;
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
      { pieces: 2, text: '+12% XP from habits & deeds', fx: [{ k: 'xp', v: 12, src: ['habit', 'deed'] }] },
      { pieces: 4, text: '10% less damage taken', fx: [{ k: 'armor', v: 10 }] },
      { pieces: 6, text: 'Heal 3 HP per habit/deed and +8% XP from everything', fx: [{ k: 'healOn', v: 3, src: ['habit', 'deed'] }, { k: 'xp', v: 8, src: 'all' }] },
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
type ZS = [id: string, emoji: string, name: string, prefix: string, b2: [string, SetBonus[]], b4: [string, SetBonus[]], b6: [string, SetBonus[]]];
const ZONE_SETS: ZS[] = [
  ['mossweave', '🌿', 'Mossweave Garb', 'Mossweave', ['+15% materials gathered', [{ k: 'mats', v: 15 }]], ['+10% XP from habits', [{ k: 'xp', v: 10, src: ['habit'] }]], ['+40% pet XP and +5% XP from everything', [{ k: 'petxp', v: 40 }, { k: 'xp', v: 5, src: 'all' }]]],
  ['tidecaller', '🌊', "Tidecaller's Raiment", "Tidecaller's", ['+10% XP from quests', [{ k: 'xp', v: 10, src: ['task'] }]], ['+20% gold', [{ k: 'gold', v: 20 }]], ['+25% dungeon progress and +10% XP from quests', [{ k: 'dungeon', v: 25 }, { k: 'xp', v: 10, src: ['task'] }]]],
  ['emberforged', '🔥', 'Emberforged Armor', 'Emberforged', ['+15% boss damage', [{ k: 'boss', v: 15 }]], ['+4% crit chance', [{ k: 'crit', v: 4 }]], ['+30% boss damage and +10% XP from tracked time', [{ k: 'boss', v: 30 }, { k: 'xp', v: 10, src: ['timer'] }]]],
  ['rimeguard', '❄️', 'Rimeguard Plate', 'Rimeguard', ['8% less damage taken', [{ k: 'armor', v: 8 }]], ['+12% XP from everything on weekdays', [{ k: 'xp', v: 12, src: 'all', when: 'weekday' }]], ['15% less damage taken and heal 3 HP per quest', [{ k: 'armor', v: 15 }, { k: 'healOn', v: 3, src: ['task'] }]]],
  ['cogwright', '⚙️', "Cogwright's Rig", "Cogwright's", ['10% faster skill cooldowns', [{ k: 'cdr', v: 10 }]], ['+20% time banked', [{ k: 'bank', v: 20 }]], ['+20% XP from tracked time', [{ k: 'xp', v: 20, src: ['timer'] }]]],
  ['duskborn', '🌑', 'Duskborn Shroud', 'Duskborn', ['+15% light against your Shadow', [{ k: 'light', v: 15 }]], ['+15% XP from everything after 9pm', [{ k: 'xp', v: 15, src: 'all', when: 'night' }]], ['+30% light and +10% XP from everything', [{ k: 'light', v: 30 }, { k: 'xp', v: 10, src: 'all' }]]],
  ['galewing', '🪶', 'Galewing Leathers', 'Galewing', ['+20% adventure progress', [{ k: 'mobs', v: 20 }]], ['+20% loot find', [{ k: 'loot', v: 20 }]], ['+40% adventure progress and +12% XP from deeds', [{ k: 'mobs', v: 40 }, { k: 'xp', v: 12, src: ['deed'] }]]],
  ['riftwalker', '🌀', "Riftwalker's Vestments", "Riftwalker's", ['+25% dungeon progress', [{ k: 'dungeon', v: 25 }]], ['+6% crit chance', [{ k: 'crit', v: 6 }]], ['+40% dungeon progress and +25% boss damage', [{ k: 'dungeon', v: 40 }, { k: 'boss', v: 25 }]]],
  ['prismatic', '💎', 'Prismatic Regalia', 'Prismatic', ['+25% materials gathered', [{ k: 'mats', v: 25 }]], ['+30% loot find', [{ k: 'loot', v: 30 }]], ['+15% XP from everything', [{ k: 'xp', v: 15, src: 'all' }]]],
  ['wyrmscale', '🐉', 'Wyrmscale Panoply', 'Wyrmscale', ['+25% boss damage', [{ k: 'boss', v: 25 }]], ['15% less damage taken', [{ k: 'armor', v: 15 }]], ['+15% XP from everything and +25% gold', [{ k: 'xp', v: 15, src: 'all' }, { k: 'gold', v: 25 }]]],
  ['starweaver', '✨', "Starweaver's Robes", "Starweaver's", ['+20% XP from everything on weekends', [{ k: 'xp', v: 20, src: 'all', when: 'weekend' }]], ['+15% XP from habits and deeds', [{ k: 'xp', v: 15, src: ['habit', 'deed'] }]], ['+20% XP from everything', [{ k: 'xp', v: 20, src: 'all' }]]],
  ['sovereign', '👑', "Sovereign's Regalia", "Sovereign's", ['+20% gold', [{ k: 'gold', v: 20 }]], ['+6% crit chance and +30% boss damage', [{ k: 'crit', v: 6 }, { k: 'boss', v: 30 }]], ['+25% XP from everything and +50% pet XP', [{ k: 'xp', v: 25, src: 'all' }, { k: 'petxp', v: 50 }]]],
  ['tidewrought', '🐚', 'Tidewrought Harness', 'Tidewrought', ['+15% XP from habits', [{ k: 'xp', v: 15, src: ['habit'] }]], ['+30% adventure progress', [{ k: 'mobs', v: 30 }]], ['+25% XP from habits and deeds and +20% loot find', [{ k: 'xp', v: 25, src: ['habit', 'deed'] }, { k: 'loot', v: 20 }]]],
  ['sunscorched', '⏳', 'Sunscorched Wraps', 'Sunscorched', ['+30% time banked', [{ k: 'bank', v: 30 }]], ['+20% XP from tracked time', [{ k: 'xp', v: 20, src: ['timer'] }]], ['+30% gold and +15% XP from everything', [{ k: 'gold', v: 30 }, { k: 'xp', v: 15, src: 'all' }]]],
  ['thornbound', '🌿', 'Thornbound Carapace', 'Thornbound', ['+30% materials gathered', [{ k: 'mats', v: 30 }]], ['+35% boss damage', [{ k: 'boss', v: 35 }]], ['+20% XP from quests and 18% less damage taken', [{ k: 'xp', v: 20, src: ['task'] }, { k: 'armor', v: 18 }]]],
  ['gilded', '⚖️', 'Gilded Proof-Plate', 'Gilded', ['+18% XP from quests', [{ k: 'xp', v: 18, src: ['task'] }]], ['15% faster skill cooldowns', [{ k: 'cdr', v: 15 }]], ['+8% crit chance and +40% boss damage', [{ k: 'crit', v: 8 }, { k: 'boss', v: 40 }]]],
  ['dreamweave', '🌙', 'Dreamweave Vestments', 'Dreamweave', ['+20% XP from everything before 10am', [{ k: 'xp', v: 20, src: 'all', when: 'morning' }]], ['+35% light against your Shadow', [{ k: 'light', v: 35 }]], ['+25% XP from tracked time and +40% pet XP', [{ k: 'xp', v: 25, src: ['timer'] }, { k: 'petxp', v: 40 }]]],
  ['dawnforged', '🌄', 'Dawnforged Panoply', 'Dawnforged', ['+15% XP from everything', [{ k: 'xp', v: 15, src: 'all' }]], ['+8% crit chance and +40% gold', [{ k: 'crit', v: 8 }, { k: 'gold', v: 40 }]], ['+30% XP from everything and +40% boss damage', [{ k: 'xp', v: 30, src: 'all' }, { k: 'boss', v: 40 }]]],
];
for (const [i, [id, emoji, name, prefix, b2, b4, b6]] of ZONE_SETS.entries())
  SETS.push({ id, zone: i, emoji, name, prefix, bonuses: [b2, b4, b6].map(([text, fx], j) => ({ pieces: [2, 4, 6][j], text, fx })) });

export const setById = (id?: string) => SETS.find((s) => s.id === id);
export const zoneSet = (zone: number) => SETS.find((s) => s.zone === zone);
export const setFor = (cls?: ClassId) => SETS.find((s) => s.cls === cls);
