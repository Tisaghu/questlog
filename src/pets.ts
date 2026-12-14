// Pets: hatch eggs by earning XP, level them up by doing things, they evolve and give a passive bonus.
import type { StatKey } from './types';
import type { Src } from './classes';

export type EggRarity = 'common' | 'rare' | 'mythic';
export interface Egg {
  uid: string;
  rarity: EggRarity;
  /** XP earned toward hatching */
  prog: number;
}
export interface Pet {
  uid: string;
  sp: string;
  name: string;
  level: number;
  xp: number;
  /** when it hatched */
  at: number;
}

type FxK = 'xp' | 'gold' | 'crit' | 'boss' | 'armor' | 'loot' | 'mobs' | 'cdr' | 'healOn';
export interface Species {
  id: string;
  name: string;
  stages: [string, string, string];
  stageNames: [string, string, string];
  stat: StatKey;
  rarity: EggRarity;
  /** bonus per pet level */
  fx: { k: FxK; per: number; src?: Src[] };
  color: string;
}

export const SPECIES: Species[] = [
  { id: 'wolf', name: 'Wolf', stages: ['🐶', '🐺', '🐺'], stageNames: ['Wolf Pup', 'Wolf', 'Dire Wolf'], stat: 'STR', rarity: 'common', fx: { k: 'boss', per: 0.6 }, color: '#94a3b8' },
  { id: 'fox', name: 'Fox', stages: ['🦊', '🦊', '🦊'], stageNames: ['Kit', 'Fox', 'Nine-Tailed Fox'], stat: 'WIS', rarity: 'common', fx: { k: 'gold', per: 0.6 }, color: '#fb923c' },
  { id: 'turtle', name: 'Turtle', stages: ['🐢', '🐢', '🐢'], stageNames: ['Hatchling', 'Turtle', 'Ancient Tortoise'], stat: 'VIT', rarity: 'common', fx: { k: 'armor', per: 0.25 }, color: '#4ade80' },
  { id: 'cat', name: 'Cat', stages: ['🐱', '🐈', '🐈‍⬛'], stageNames: ['Kitten', 'Cat', 'Shadow Panther'], stat: 'WIS', rarity: 'common', fx: { k: 'crit', per: 0.15 }, color: '#facc15' },
  { id: 'bear', name: 'Bear', stages: ['🐻', '🐻', '🐻‍❄️'], stageNames: ['Cub', 'Bear', 'Frost Bear'], stat: 'STR', rarity: 'common', fx: { k: 'mobs', per: 1 }, color: '#a16207' },
  { id: 'owl', name: 'Owl', stages: ['🐣', '🦉', '🦉'], stageNames: ['Owlet', 'Owl', 'Elder Owl'], stat: 'INT', rarity: 'rare', fx: { k: 'xp', per: 0.3, src: ['task'] }, color: '#c084fc' },
  { id: 'octopus', name: 'Octopus', stages: ['🦑', '🐙', '🐙'], stageNames: ['Squidling', 'Octopus', 'Kraken'], stat: 'INT', rarity: 'rare', fx: { k: 'cdr', per: 0.5 }, color: '#f472b6' },
  { id: 'dragon', name: 'Dragon', stages: ['🦎', '🐲', '🐉'], stageNames: ['Wyrmling', 'Drake', 'Elder Dragon'], stat: 'STR', rarity: 'mythic', fx: { k: 'xp', per: 0.4 }, color: '#ef4444' },
  { id: 'phoenix', name: 'Phoenix', stages: ['🐤', '🐦', '🐦‍🔥'], stageNames: ['Ember Chick', 'Firebird', 'Phoenix'], stat: 'VIT', rarity: 'mythic', fx: { k: 'healOn', per: 0.12, src: ['habit', 'deed'] }, color: '#f97316' },
  { id: 'unicorn', name: 'Unicorn', stages: ['🐴', '🦄', '🦄'], stageNames: ['Foal', 'Unicorn', 'Starlight Unicorn'], stat: 'WIS', rarity: 'mythic', fx: { k: 'loot', per: 1.5 }, color: '#e879f9' },
];
export const speciesById = (id: string) => SPECIES.find((s) => s.id === id) ?? SPECIES[0];

export const EGG: Record<EggRarity, { name: string; emoji: string; hatch: number; color: string; odds: Record<EggRarity, number> }> = {
  common: { name: 'Pet Egg', emoji: '🥚', hatch: 300, color: '#e5e7eb', odds: { common: 85, rare: 13, mythic: 2 } },
  rare: { name: 'Glowing Egg', emoji: '🪺', hatch: 800, color: '#60a5fa', odds: { common: 30, rare: 55, mythic: 15 } },
  mythic: { name: 'Mythic Egg', emoji: '🌟', hatch: 1600, color: '#fbbf24', odds: { common: 0, rare: 40, mythic: 60 } },
};

export const PET_MAX = 30;
export const petXpToNext = (level: number) => 60 + level * 25;
export const petStage = (level: number) => (level >= 20 ? 2 : level >= 10 ? 1 : 0);
export const petEmoji = (p: Pet) => speciesById(p.sp).stages[petStage(p.level)];
export const petForm = (p: Pet) => speciesById(p.sp).stageNames[petStage(p.level)];

/** the pet's bonus at its level (evolved forms get +25% / +50%) */
export function petBonus(p: Pet) {
  const sp = speciesById(p.sp);
  const mult = [1, 1.25, 1.5][petStage(p.level)];
  return { k: sp.fx.k, v: Math.round(sp.fx.per * p.level * mult * 10) / 10, src: sp.fx.src };
}

const FX_TEXT: Record<FxK, (v: number) => string> = {
  xp: (v) => `+${v}% XP`,
  gold: (v) => `+${v}% gold`,
  crit: (v) => `+${v}% crit chance`,
  boss: (v) => `+${v}% boss damage`,
  armor: (v) => `${v}% less damage taken`,
  loot: (v) => `+${v}% loot find`,
  mobs: (v) => `+${v}% adventure progress`,
  cdr: (v) => `${v}% faster skill cooldowns`,
  healOn: (v) => `heal ${v} HP per habit/deed`,
};
export function petBonusText(p: Pet) {
  const b = petBonus(p);
  const src = b.src ? ` from ${b.src.map((x) => (x === 'task' ? 'quests' : x + 's')).join(' & ')}` : '';
  return FX_TEXT[b.k](b.v) + (b.k === 'xp' ? src : '');
}

export function hatchSpecies(r: EggRarity, rnd = Math.random): Species {
  const odds = EGG[r].odds;
  let x = rnd() * 100;
  let pick: EggRarity = 'common';
  for (const k of ['mythic', 'rare', 'common'] as EggRarity[]) {
    x -= odds[k];
    if (x <= 0) {
      pick = k;
      break;
    }
  }
  const pool = SPECIES.filter((s) => s.rarity === pick);
  return pool[Math.floor(rnd() * pool.length)];
}
