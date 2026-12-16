// Homestead: your own little village. Buildings earn things while you're away (garden, mine, vault),
// give permanent bonuses (library, training yard, stable), improve crafting (forge, jeweler) and show off
// trophies. Upgrades cost gold, materials and 🪵 Timber (mostly from Epic Quests). Pure data + helpers.
import { scaled } from './prices';
import type { Hero } from './types';
import type { AffixKind } from './gear';
import type { Src } from './classes';
import { HOUR } from './time';

export type BuildingId = 'house' | 'garden' | 'mine' | 'vault' | 'library' | 'yard' | 'stable' | 'forge' | 'jeweler' | 'trophy';
/** levels 1–5 are the classic climb; 6–10 cost mostly gold (little timber) and add grandeur */
export const MAX_BLEVEL = 10;

export interface Trophy {
  id: string;
  name: string;
  icon: string;
  /** what it was for (the real task, or the boss) */
  what: string;
  at: number;
  kind: 'epic' | 'boss';
}
export interface HomeState {
  lv: Partial<Record<BuildingId, number>>;
  /** last collection time for producing buildings */
  at: Partial<Record<BuildingId, number>>;
  timber: number;
  trophies: Trophy[];
  /** decorations you've hidden */
  hide?: string[];
  /** polish stars per decoration (0–3) */
  dlv?: Record<string, number>;
}
export const newHome = (now = Date.now()): HomeState => ({ lv: { house: 1 }, at: { garden: now, mine: now, vault: now }, timber: 15, trophies: [] });
export const homeOf = (h: Hero): HomeState => h.home ?? newHome();
export const blevel = (h: Hero, id: BuildingId) => homeOf(h).lv[id] ?? 0;

export interface BuildingDef {
  id: BuildingId;
  emoji: string;
  /** name per level (index 0 = not built) */
  names: string[];
  desc: string;
  /** a material it costs besides gold/timber */
  mat: string;
  /** what each level does, for the info sheet */
  effect: (lv: number, h: Hero) => string;
}

/** permanent bonuses from buildings */
export const BONUS: Partial<Record<BuildingId, { k: AffixKind; src?: Src[]; v: number[] }>> = {
  library: { k: 'xp', src: ['task', 'timer'], v: [0, 3, 6, 9, 12, 16, 18, 20, 22, 24, 27] },
  yard: { k: 'boss', v: [0, 4, 8, 12, 17, 22, 25, 28, 31, 34, 38] },
  stable: { k: 'petxp', v: [0, 10, 20, 30, 45, 60, 68, 76, 84, 92, 100] },
};
/** forge level → floor rarity of Forge Gear, extra socket from level 3 */
export const FORGE_FLOOR = ['uncommon', 'uncommon', 'rare', 'rare', 'epic', 'epic', 'epic', 'epic', 'epic', 'epic', 'epic'] as const;
/** jeweler: % off fusing, % chance of a bonus gem when fusing */
export const JEWELER = { off: [0, 15, 25, 35, 45, 55, 58, 61, 64, 67, 70], bonus: [0, 6, 12, 18, 24, 30, 33, 36, 39, 42, 46] };
/** trophies on display (each +0.5% XP) */
export const TROPHY_SLOTS = [0, 4, 8, 12, 18, 25, 30, 35, 40, 45, 50];

/** passive production per hour, and how many hours it can store */
export function production(id: BuildingId, lv: number, heroLevel: number): { per: Record<string, number>; cap: number } | undefined {
  if (!lv) return undefined;
  const cap = 12 + lv * 6;
  if (id === 'garden') return { per: { herb: 0.35 * lv, crystal: 0.12 * lv }, cap };
  if (id === 'mine') return { per: { ore: 0.35 * lv, gem: 0.025 * lv }, cap };
  if (id === 'vault') return { per: { gold: lv * (4 + heroLevel * 0.35) }, cap };
  return undefined;
}
/** what's waiting to be collected */
export function pending(h: Hero, id: BuildingId, now = Date.now()) {
  const home = homeOf(h);
  const p = production(id, home.lv[id] ?? 0, h.level);
  if (!p) return { got: {} as Record<string, number>, full: false, hours: 0 };
  const hours = Math.min(p.cap, Math.max(0, (now - (home.at[id] ?? now)) / HOUR));
  const got: Record<string, number> = {};
  for (const [k, v] of Object.entries(p.per)) {
    const n = Math.floor(v * hours);
    if (n > 0) got[k] = n;
  }
  return { got, full: hours >= p.cap, hours };
}

const n = (x: number) => Math.round(x * 10) / 10;
export const BUILDINGS: BuildingDef[] = [
  {
    id: 'house', emoji: '🏠', names: ['', 'Cottage', 'House', 'Lodge', 'Hall', 'Manor', 'Grand Manor', 'Estate', 'Keep', 'Castle', 'Palace'], mat: 'herb',
    desc: 'Your home. Other buildings can’t be upgraded past your house’s level.',
    effect: (lv) => `Other buildings up to level ${lv}`,
  },
  {
    id: 'garden', emoji: '🌱', names: ['Empty plot', 'Herb Patch', 'Garden', 'Greenhouse', 'Orchard', 'Hanging Gardens', 'Royal Gardens', 'Glasshouse Grove', 'Moon Garden', 'Evergarden', 'Garden of Ages'], mat: 'herb',
    desc: 'Grows 🌿 Lifeleaf and 🔮 Wisdom Crystals while you’re away.',
    effect: (lv) => (lv ? `${n(0.35 * lv * 24)} 🌿 + ${n(0.12 * lv * 24)} 🔮 a day · holds ${12 + lv * 6}h` : 'Not built'),
  },
  {
    id: 'mine', emoji: '⛏️', names: ['Empty plot', 'Dig Site', 'Mine', 'Deep Mine', 'Gem Mine', 'Mountain Hall', 'Dwarven Delve', 'Crystal Halls', 'Heartstone Mine', 'Starfall Pit', 'Mine of Wonders'], mat: 'ore',
    desc: 'Digs up ⛏️ Iron Ore and, now and then, a gem.',
    effect: (lv) => (lv ? `${n(0.35 * lv * 24)} ⛏️ a day · a gem every ~${Math.round(40 / lv)}h · holds ${12 + lv * 6}h` : 'Not built'),
  },
  {
    id: 'vault', emoji: '🏦', names: ['Empty plot', 'Strongbox', 'Counting House', 'Vault', 'Treasury', 'Golden Vault', 'Royal Mint', 'Dragon Hoard', 'Bank of Ages', 'Sunlit Treasury', 'Vault Eternal'], mat: 'crystal',
    desc: 'Your gold earns more gold.',
    effect: (lv, h) => (lv ? `${Math.round(lv * (4 + h.level * 0.35) * 24)} 🪙 a day (grows with your level) · holds ${12 + lv * 6}h` : 'Not built'),
  },
  {
    id: 'library', emoji: '📚', names: ['Empty plot', 'Bookshelf', 'Study', 'Library', 'Archive', 'Grand Library', 'Scriptorium', 'Athenaeum', 'Hall of Lore', 'Star Archive', 'Library Infinite'], mat: 'ink',
    desc: 'More XP from quests and tracked time.',
    effect: (lv) => `+${BONUS.library!.v[lv]}% XP from quests & tracked time`,
  },
  {
    id: 'yard', emoji: '🎯', names: ['Empty plot', 'Practice Dummy', 'Training Yard', 'Barracks', 'War Camp', 'Arena', 'Colosseum', 'Champion’s Ground', 'War Academy', 'Hall of Valor', 'Arena of Legends'], mat: 'ore',
    desc: 'Train to hit bosses harder.',
    effect: (lv) => `+${BONUS.yard!.v[lv]}% boss damage`,
  },
  {
    id: 'stable', emoji: '🐴', names: ['Empty plot', 'Pet Bed', 'Kennel', 'Stable', 'Menagerie', 'Beast Sanctuary', 'Wild Haven', 'Griffin Roost', 'Dragon Aerie', 'Beastlord’s Keep', 'Ark of Ages'], mat: 'herb',
    desc: 'Your pets grow faster.',
    effect: (lv) => `+${BONUS.stable!.v[lv]}% pet XP`,
  },
  {
    id: 'forge', emoji: '⚒️', names: ['Empty plot', 'Anvil', 'Smithy', 'Forge', 'Great Forge', 'Masterforge', 'Runeforge', 'Starforge', 'Titan’s Anvil', 'Heartforge', 'Forge of Legends'], mat: 'ore',
    desc: 'Better results from the Forge Gear recipe.',
    effect: (lv) => (lv ? `Forged gear is ${FORGE_FLOOR[lv]} or better${lv >= 3 ? ' and gets an extra socket' : ''}` : 'Forged gear is uncommon or better'),
  },
  {
    id: 'jeweler', emoji: '💎', names: ['Empty plot', 'Gem Bench', 'Lapidary', 'Jeweler', 'Gemcrafter', 'Crown Jeweler', 'Gem Atelier', 'Prism House', 'Royal Lapidary', 'Starcutter', 'Jewel of Ages'], mat: 'crystal',
    desc: 'Cheaper gem fusing, with a chance of a bonus gem.',
    effect: (lv) => (lv ? `Fusing ${JEWELER.off[lv]}% cheaper · ${JEWELER.bonus[lv]}% chance of a bonus gem` : 'Not built'),
  },
  {
    id: 'trophy', emoji: '🏆', names: ['Empty plot', 'Trophy Shelf', 'Trophy Room', 'Trophy Hall', 'Hall of Legends', 'Hall of Heroes', 'Gallery of Deeds', 'Hall of Triumph', 'Pantheon', 'Hall of Ages', 'Hall Eternal'], mat: 'crystal',
    desc: 'Shows off your beaten Epic Quests. Each trophy on display gives +0.5% XP.',
    effect: (lv) => `${TROPHY_SLOTS[lv]} trophies on display (+${TROPHY_SLOTS[lv] * 0.5}% XP when full)`,
  },
];
export const buildingById = (id: BuildingId) => BUILDINGS.find((b) => b.id === id)!;

/** cost to go from lv to lv+1 */
export function upgradeCostB(id: BuildingId, lv: number, heroLevel = 1) {
  const L = lv + 1;
  const big = id === 'house' ? 1.6 : 1;
  // past level 5 the climb is mostly gold: timber stays at the level-5 amount
  return {
    gold: scaled(150 * Math.pow(L, 1.8) * big * (L > 5 ? Math.pow(1.6, L - 5) : 1), heroLevel),
    timber: Math.round((4 + Math.min(L, 5) * 5) * big),
    mats: { [buildingById(id).mat]: Math.round(6 * L * big) } as Record<string, number>,
    shards: id === 'forge' || id === 'jeweler' ? 10 * L : 0,
  };
}

// ---------- decorations (earned, shown in the scene) ----------
/** decorations can be polished with gold: up to 3 stars, each +0.25% XP, and they grow and shine */
export const DECOR_MAX = 3;
export const DECOR_STAR_XP = 0.25;
export const polishCost = (stars: number, heroLevel: number) => scaled(1500 * Math.pow(3, stars), heroLevel);
export const decorStars = (h: Hero, id: string) => homeOf(h).dlv?.[id] ?? 0;
export interface Decor {
  id: string;
  name: string;
  emoji: string;
  how: string;
  has: (h: Hero) => boolean;
}
export const DECOR: Decor[] = [
  { id: 'flowers', name: 'Flower beds', emoji: '🌷', how: 'Garden level 2', has: (h) => blevel(h, 'garden') >= 2 },
  { id: 'fountain', name: 'Fountain', emoji: '⛲', how: 'House level 3', has: (h) => blevel(h, 'house') >= 3 },
  { id: 'windmill', name: 'Windmill', emoji: '🌬️', how: 'House level 5', has: (h) => blevel(h, 'house') >= 5 },
  { id: 'campfire', name: 'Campfire', emoji: '🔥', how: 'Beat your first Epic Quest', has: (h) => homeOf(h).trophies.some((t) => t.kind === 'epic') },
  { id: 'statue', name: 'Hero statue', emoji: '🗽', how: 'Defeat 12 story bosses', has: (h) => h.bossIndex >= 12 },
  { id: 'dragon', name: 'Dragon skull', emoji: '🐲', how: 'Defeat Ashfang the Elder', has: (h) => h.bossIndex >= 30 },
  { id: 'banners', name: 'Town banners', emoji: '🚩', how: 'Friendly with 3 towns', has: (h) => Object.values(h.rep ?? {}).filter((r) => r >= 300).length >= 3 },
  { id: 'lanterns', name: 'Lanterns', emoji: '🏮', how: 'Finish Lanternfen’s story', has: (h) => (h.story?.[5] ?? 0) >= 6 },
  { id: 'pethouse', name: 'Pet house', emoji: '🛖', how: 'Own 3 pets', has: (h) => (h.pets?.length ?? 0) >= 3 },
  { id: 'totem', name: 'Shadow totem', emoji: '🪬', how: 'Beat your Shadow', has: (h) => (h.shadow?.wins ?? 0) >= 1 },
  { id: 'anchor', name: 'Wreck anchor', emoji: '⚓', how: 'Defeat Admiral Overcommit', has: (h) => h.bossIndex >= 39 },
  { id: 'hourglass', name: 'Giant hourglass', emoji: '⏳', how: 'Defeat the Hourglass Tyrant', has: (h) => h.bossIndex >= 42 },
  { id: 'bigtree', name: 'Heart-tree sapling', emoji: '🌳', how: 'Finish Canopy Rest’s first chapter', has: (h) => (h.story?.[14] ?? 0) >= 6 },
  { id: 'lectern', name: 'Storyteller’s lectern', emoji: '📖', how: 'Finish any town’s second chapter', has: (h) => Object.values(h.story ?? {}).some((n) => n >= 12) },
  { id: 'elitehead', name: 'Elite trophy', emoji: '💀', how: 'Defeat 10 rare elites', has: (h) => (h.elites ?? 0) >= 10 },
  { id: 'sunstone', name: 'Sunstone', emoji: '🌅', how: 'Defeat Your Old Self', has: (h) => h.bossIndex >= 54 },
];

// ---------- epic quests ----------
const NOUNS: [string, string][] = [
  ['Behemoth', '🦣'], ['Hydra', '🐉'], ['Colossus', '🗿'], ['Leviathan', '🐋'], ['Wyrm', '🐲'], ['Golem', '🪨'], ['Titan', '⛰️'], ['Chimera', '🦁'], ['Kraken', '🐙'],
];
/** a project-boss name from a task title, e.g. "Move apartments" → "The Move Apartments Hydra" */
export function epicName(title: string, seed: number): { name: string; icon: string } {
  const [noun, icon] = NOUNS[Math.abs(seed) % NOUNS.length];
  const t = title
    .replace(/[^\p{L}\p{N}' -]/gu, '')
    .trim()
    .split(/\s+/)
    .slice(0, 4)
    .map((w) => w[0].toUpperCase() + w.slice(1))
    .join(' ');
  return { name: `The ${t.length > 26 ? `${t.slice(0, 25)}…` : t} ${noun}`, icon };
}
export const EPIC_MIN_SUBTASKS = 3;
const DIFF_MULT = { trivial: 0.7, easy: 0.85, medium: 1, hard: 1.3 } as const;
/** rewards for beating an epic quest with `size` subtasks */
export function epicReward(size: number, diff: keyof typeof DIFF_MULT, level: number) {
  const m = DIFF_MULT[diff];
  return {
    xp: Math.round(25 * size * m * (1 + level / 30)),
    gold: Math.round(18 * size * m * (1 + level / 30)),
    timber: Math.round((6 + size * 3) * m),
    /** chance the item is a unique or legendary instead of an epic */
    jackpot: Math.min(0.3, (0.06 + 0.012 * size) * m),
  };
}
