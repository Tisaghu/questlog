// Materials and crafting. Real-life actions gather materials by the stat they train,
// adventures gather the zone's own material. Recipes turn them into consumables, keys, eggs and gear.
import { scaled } from './prices';
import type { StatKey } from './types';
import { ZONES, type MatId } from './world';

export interface MatInfo {
  name: string;
  emoji: string;
  from: string;
  color: string;
}

export const STAT_MAT: Record<StatKey, MatId> = { STR: 'ore', INT: 'ink', VIT: 'herb', WIS: 'crystal' };

export const MATS: Record<MatId, MatInfo> = {
  ore: { name: 'Iron Ore', emoji: '⛏️', from: 'STR actions (exercise, chores…)', color: '#f87171' },
  ink: { name: 'Arcane Ink', emoji: '🖋️', from: 'INT actions (study, reading, work…)', color: '#60a5fa' },
  herb: { name: 'Lifeleaf', emoji: '🌿', from: 'VIT actions (sleep, food, health…)', color: '#4ade80' },
  crystal: { name: 'Wisdom Crystal', emoji: '🔮', from: 'WIS actions (mindfulness, planning…)', color: '#c084fc' },
  moss: { name: 'Glowmoss', emoji: '🍄', from: 'Mossy Hollow monsters', color: '#4ade80' },
  pearl: { name: 'Tide Pearl', emoji: '🦪', from: 'Sunken Ruins monsters', color: '#38bdf8' },
  ember: { name: 'Ember Core', emoji: '🔥', from: 'Ashen Peaks monsters', color: '#f97316' },
  frost: { name: 'Frost Shard', emoji: '❄️', from: 'Frostveil monsters', color: '#93c5fd' },
  cog: { name: 'Brass Cog', emoji: '⚙️', from: 'Clockwork City monsters', color: '#fbbf24' },
  shade: { name: 'Shade Essence', emoji: '🌑', from: 'Shadowmere monsters', color: '#818cf8' },
  feather: { name: 'Storm Feather', emoji: '🪶', from: 'Skyreach monsters', color: '#7dd3fc' },
  void: { name: 'Void Fragment', emoji: '🌀', from: 'Void Gate monsters', color: '#ec4899' },
  prism: { name: 'Prism Crystal', emoji: '🔷', from: 'Crystal Depths monsters', color: '#22d3ee' },
  scale: { name: 'Dragon Scale', emoji: '🐉', from: 'Dragonspine monsters', color: '#ef4444' },
  star: { name: 'Stardust', emoji: '🌟', from: 'Astral Sea monsters', color: '#a78bfa' },
  sigil: { name: 'King’s Sigil', emoji: '🏵️', from: 'Last Citadel monsters', color: '#fde047' },
  shard: { name: 'Promise Shard', emoji: '🐚', from: 'Shattered Coast monsters', color: '#2dd4bf' },
  sandglass: { name: 'Sandglass', emoji: '⏳', from: 'Mirage Dunes monsters', color: '#f59e0b' },
  vine: { name: 'Heartvine', emoji: '🌱', from: 'Tangled Wilds monsters', color: '#84cc16' },
  alloy: { name: 'Gilded Alloy', emoji: '🔩', from: 'Gilded Foundry monsters', color: '#cbd5e1' },
  dream: { name: 'Dreamsilk', emoji: '🧶', from: 'Dreamsea monsters', color: '#c084fc' },
  dawn: { name: 'Dawnlight', emoji: '🌄', from: 'Dawnspire monsters', color: '#fb7185' },
};
export const matName = (id: MatId) => `${MATS[id]?.emoji ?? '❔'} ${MATS[id]?.name ?? id}`;

export type Cost = { gold?: number; shards?: number; mats: Partial<Record<MatId, number>> };

export type RecipeEffect =
  | { t: 'heal'; pct: number }
  | { t: 'buff'; stat: 'xp' | 'gold' | 'crit'; pct: number; mins?: number; charges?: number }
  | { t: 'key' }
  | { t: 'treat'; xp: number }
  | { t: 'egg' }
  | { t: 'reroll' }
  | { t: 'forge' }
  | { t: 'socket' };

export interface Recipe {
  id: string;
  name: string;
  emoji: string;
  desc: string;
  cost: (zone: number, level: number) => Cost;
  effect: RecipeEffect;
  /** stays in your pouch until used (scrolls) instead of applying right away */
  keep?: boolean;
}

const zm = (zone: number) => ZONES[zone].mat;

export const RECIPES: Recipe[] = [
  {
    id: 'potion', name: 'Healing Draught', emoji: '🧪', desc: 'Restore 40% of your HP', effect: { t: 'heal', pct: 40 },
    cost: () => ({ mats: { herb: 3 } }),
  },
  {
    id: 'elixir', name: 'Elixir of Insight', emoji: '⚗️', desc: '+50% XP from everything for 1 hour', effect: { t: 'buff', stat: 'xp', pct: 50, mins: 60 },
    cost: (z) => ({ gold: 40 + z * 10, mats: { ink: 4, crystal: 2 } }),
  },
  {
    id: 'tonic', name: 'Fortune Tonic', emoji: '🍀', desc: '+60% gold for 1 hour', effect: { t: 'buff', stat: 'gold', pct: 60, mins: 60 },
    cost: () => ({ mats: { crystal: 3, herb: 2 } }),
  },
  {
    id: 'battle', name: 'Battle Brew', emoji: '🍺', desc: '+15% crit chance on your next 10 rewards', effect: { t: 'buff', stat: 'crit', pct: 15, charges: 10 },
    cost: (z) => ({ mats: { ore: 4, [zm(z)]: 1 } }),
  },
  {
    id: 'key', name: 'Dungeon Key', emoji: '🗝️', desc: 'Opens a dungeon in your current zone', effect: { t: 'key' },
    cost: (z) => ({ gold: 60 + z * 40, mats: { ore: 3, [zm(z)]: 5 } }),
  },
  {
    id: 'treat', name: 'Pet Treat', emoji: '🍖', desc: '+150 XP for your active pet', effect: { t: 'treat', xp: 150 },
    cost: () => ({ mats: { herb: 2, ore: 2 } }),
  },
  {
    id: 'reroll', name: 'Scroll of Reforging', emoji: '📜', desc: 'Re-roll the bonus effects on one item (use it from the item)', effect: { t: 'reroll' }, keep: true,
    cost: (z) => ({ gold: 50, mats: { ink: 3, [zm(z)]: 2 } }),
  },
  {
    id: 'egg', name: 'Mystery Egg', emoji: '🥚', desc: 'A pet egg to hatch', effect: { t: 'egg' },
    cost: (z) => ({ gold: 250, mats: { crystal: 5, herb: 5, [zm(z)]: 8 } }),
  },
  {
    id: 'drill', name: 'Socket Drill', emoji: '🪛', desc: 'Add a gem socket to one item (up to 3; use it from the item)', effect: { t: 'socket' }, keep: true,
    cost: (z) => ({ gold: 100 + z * 50, shards: 15, mats: { crystal: 4, [zm(z)]: 6 } }),
  },
  {
    id: 'forge', name: 'Forge Gear', emoji: '⚒️', desc: 'Smith a piece of gear of your choice (Uncommon or better) at your best tier', effect: { t: 'forge' },
    cost: (z, lvl) => ({ gold: 80 + lvl * 6, shards: 10 + z * 2, mats: { ore: 6, [zm(z)]: 4 } }),
  },
];
export const recipeById = (id: string) => RECIPES.find((r) => r.id === id);

export function canAfford(c: Cost, have: { gold: number; shards?: number; mats?: Record<string, number> }) {
  if ((c.gold ?? 0) > have.gold) return false;
  if ((c.shards ?? 0) > (have.shards ?? 0)) return false;
  return Object.entries(c.mats).every(([k, n]) => (have.mats?.[k] ?? 0) >= (n ?? 0));
}

export function costText(c: Cost) {
  const parts: string[] = [];
  for (const [k, n] of Object.entries(c.mats)) parts.push(`${n} ${MATS[k]?.emoji ?? k}`);
  if (c.shards) parts.push(`${c.shards} 💎`);
  if (c.gold) parts.push(`${c.gold} 🪙`);
  return parts.join(' · ');
}

/** materials gathered by an action worth `baseXp` that trains `stat` (bonus % from mastery etc.) */
export function gatherFor(baseXp: number, bonusPct = 0, rnd = Math.random): number {
  const raw = (baseXp / 14) * (1 + bonusPct / 100);
  return Math.floor(raw) + (rnd() < raw - Math.floor(raw) ? 1 : 0);
}

/** a recipe's cost at your zone and level (its gold grows gently with level) */
export function recipeCost(rc: Recipe, zone: number, level: number): Cost {
  const c = rc.cost(zone, level);
  return c.gold ? { ...c, gold: scaled(c.gold, level) } : c;
}
