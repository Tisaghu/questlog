// Pets: hatch eggs by earning XP, level them up by doing things, they evolve and give a passive bonus.
import type { StatKey } from './types';
import type { Src } from './classes';

export type EggRarity = 'common' | 'rare' | 'mythic';
export interface Egg {
  uid: string;
  rarity: EggRarity;
  /** XP earned toward hatching */
  prog: number;
  /** a set species (town Exalted eggs) */
  sp?: string;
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
  { id: 'raven', name: 'Raven', stages: ['🐦‍⬛', '🐦‍⬛', '🐦‍⬛'], stageNames: ['Fledgling', 'Raven', 'Storm Raven'], stat: 'INT', rarity: 'common', fx: { k: 'xp', per: 0.4, src: ['note', 'deed'] }, color: '#6366f1' },
  { id: 'lynx', name: 'Lynx', stages: ['🐱', '🐈', '🐆'], stageNames: ['Lynx Kitten', 'Lynx', 'Ghost Lynx'], stat: 'STR', rarity: 'common', fx: { k: 'mobs', per: 1 }, color: '#d6c3a0' },
  { id: 'moonhound', name: 'Moonhound', stages: ['🐶', '🐕', '🌕'], stageNames: ['Moon Pup', 'Moonhound', 'Hound of the Night Sky'], stat: 'WIS', rarity: 'rare', fx: { k: 'gold', per: 0.9 }, color: '#818cf8' },
  { id: 'koi', name: 'Koi', stages: ['🐟', '🐠', '🐉'], stageNames: ['Fry', 'Koi', 'Dragon Koi'], stat: 'WIS', rarity: 'rare', fx: { k: 'loot', per: 1 }, color: '#fb7185' },
  { id: 'kirin', name: 'Kirin', stages: ['🐴', '🦄', '🦄'], stageNames: ['Kirin Foal', 'Kirin', 'Celestial Kirin'], stat: 'VIT', rarity: 'mythic', fx: { k: 'xp', per: 0.3, src: ['habit', 'task'] }, color: '#fbbf24' },
  { id: 'levcalf', name: 'Leviathan Calf', stages: ['🐟', '🐬', '🐋'], stageNames: ['Deep Fry', 'Leviathan Calf', 'Young Leviathan'], stat: 'STR', rarity: 'mythic', fx: { k: 'boss', per: 0.8 }, color: '#0ea5e9' },
];
// zone pets: only from a town's Exalted reward (never from random eggs)
export const ZONE_PETS: Species[] = [
  { id: 'mossling', name: 'Mossling', stages: ['🍄', '🌿', '🌳'], stageNames: ['Sporeling', 'Mossling', 'Old Mossback'], stat: 'VIT', rarity: 'mythic', fx: { k: 'xp', per: 0.3, src: ['habit'] }, color: '#4ade80' },
  { id: 'tidepup', name: 'Tidepup', stages: ['🦭', '🦭', '🌊'], stageNames: ['Pup', 'Tidepup', 'Tidecaller Seal'], stat: 'INT', rarity: 'mythic', fx: { k: 'xp', per: 0.3, src: ['task'] }, color: '#38bdf8' },
  { id: 'cinderkit', name: 'Cinderkit', stages: ['🐈', '🔥', '🐦‍🔥'], stageNames: ['Ashkit', 'Cinderkit', 'Blaze Lynx'], stat: 'STR', rarity: 'mythic', fx: { k: 'boss', per: 0.9 }, color: '#f97316' },
  { id: 'snowkit', name: 'Snow Fox', stages: ['🦊', '🦊', '❄️'], stageNames: ['Snow Kit', 'Snow Fox', 'Aurora Fox'], stat: 'VIT', rarity: 'mythic', fx: { k: 'xp', per: 0.3, src: ['timer'] }, color: '#bae6fd' },
  { id: 'cogpup', name: 'Cogpup', stages: ['🐕', '🐕‍🦺', '🤖'], stageNames: ['Spring Pup', 'Cogpup', 'Clockwork Hound'], stat: 'INT', rarity: 'mythic', fx: { k: 'cdr', per: 0.6 }, color: '#fbbf24' },
  { id: 'wisp', name: 'Wisp', stages: ['✨', '🕯️', '🏮'], stageNames: ['Spark', 'Wisp', 'Lantern Spirit'], stat: 'WIS', rarity: 'mythic', fx: { k: 'crit', per: 0.2 }, color: '#818cf8' },
  { id: 'skyray', name: 'Sky Ray', stages: ['🐟', '🪁', '🐋'], stageNames: ['Fry', 'Sky Ray', 'Cloud Manta'], stat: 'STR', rarity: 'mythic', fx: { k: 'gold', per: 0.9 }, color: '#7dd3fc' },
  { id: 'voidling', name: 'Voidling', stages: ['👾', '🌀', '🌌'], stageNames: ['Blip', 'Voidling', 'Starless One'], stat: 'WIS', rarity: 'mythic', fx: { k: 'loot', per: 1.8 }, color: '#ec4899' },
  { id: 'geodling', name: 'Geodling', stages: ['🪨', '💎', '🔷'], stageNames: ['Pebble', 'Geodling', 'Crystal Golem'], stat: 'STR', rarity: 'mythic', fx: { k: 'mobs', per: 1.4 }, color: '#22d3ee' },
  { id: 'drakelet', name: 'Drakelet', stages: ['🥚', '🦎', '🐉'], stageNames: ['Egglet', 'Drakelet', 'Ember Drake'], stat: 'VIT', rarity: 'mythic', fx: { k: 'armor', per: 0.3 }, color: '#ef4444' },
  { id: 'starfry', name: 'Starfry', stages: ['🐠', '🐬', '🐋'], stageNames: ['Starfry', 'Star Dolphin', 'Star Whale'], stat: 'INT', rarity: 'mythic', fx: { k: 'xp', per: 0.45 }, color: '#a78bfa' },
  { id: 'gryphling', name: 'Gryphling', stages: ['🐥', '🦅', '🦁'], stageNames: ['Gryphling', 'Gryphon', 'Royal Gryphon'], stat: 'STR', rarity: 'mythic', fx: { k: 'boss', per: 1 }, color: '#fde047' },
  { id: 'shellfin', name: 'Shellfin', stages: ['🐢', '🐢', '🌊'], stageNames: ['Shellet', 'Shellfin', 'Tide Tortoise'], stat: 'WIS', rarity: 'mythic', fx: { k: 'mobs', per: 1.6 }, color: '#2dd4bf' },
  { id: 'dunefox', name: 'Dune Fox', stages: ['🦊', '🦊', '🏜️'], stageNames: ['Dune Kit', 'Fennec', 'Mirage Fox'], stat: 'VIT', rarity: 'mythic', fx: { k: 'gold', per: 1.1 }, color: '#f59e0b' },
  { id: 'thornkit', name: 'Thornkit', stages: ['🐈', '🐆', '🐆'], stageNames: ['Thorn Cub', 'Thorn Panther', 'Verdant Stalker'], stat: 'STR', rarity: 'mythic', fx: { k: 'boss', per: 1.1 }, color: '#84cc16' },
  { id: 'brassowl', name: 'Brass Owl', stages: ['🐣', '🦉', '🦉'], stageNames: ['Cogwlet', 'Brass Owl', 'Clockwork Oracle'], stat: 'INT', rarity: 'mythic', fx: { k: 'xp', per: 0.35, src: ['task'] }, color: '#cbd5e1' },
  { id: 'moonmare', name: 'Moonmare', stages: ['🐴', '🦄', '🦄'], stageNames: ['Dreamfoal', 'Moonmare', 'Starlit Nightmare'], stat: 'WIS', rarity: 'mythic', fx: { k: 'xp', per: 0.35, src: ['timer'] }, color: '#c084fc' },
  { id: 'dawnling', name: 'Dawnling', stages: ['🐤', '🐦', '🐦‍🔥'], stageNames: ['Dawnchick', 'Sunbird', 'Herald of Dawn'], stat: 'VIT', rarity: 'mythic', fx: { k: 'xp', per: 0.55 }, color: '#fb7185' },
];
export const speciesById = (id: string) => SPECIES.find((s) => s.id === id) ?? ZONE_PETS.find((s) => s.id === id) ?? SPECIES[0];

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
