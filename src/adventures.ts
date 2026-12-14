// Adventures: pick a hunt, slay N monsters by doing good things, collect loot.
import type { Hero } from './types';
import type { Rarity } from './gear';
import { hashId } from './time';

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

export const ADV_ZONES: { name: string; mobs: [string, string][] }[] = [
  { name: 'Mossy Hollow', mobs: [['Slimes', '🟢'], ['Goblins', '👺'], ['Giant Rats', '🐀']] },
  { name: 'Sunken Ruins', mobs: [['Drowned Skeletons', '💀'], ['Snapjaw Crabs', '🦀'], ['Bog Eels', '🐍']] },
  { name: 'Ashen Peaks', mobs: [['Fire Imps', '😈'], ['Lava Beetles', '🪲'], ['Ash Harpies', '🦅']] },
  { name: 'Frostveil', mobs: [['Ice Wolves', '🐺'], ['Snow Sprites', '❄️'], ['Frost Trolls', '🧌']] },
  { name: 'The Clockwork City', mobs: [['Rogue Automatons', '🤖'], ['Gear Spiders', '🕷️'], ['Steam Golems', '⚙️']] },
  { name: 'Shadowmere', mobs: [['Wraiths', '👻'], ['Bog Witches', '🧙'], ['Shadow Cats', '🐈‍⬛']] },
  { name: 'Skyreach', mobs: [['Storm Hawks', '🦅'], ['Cloud Serpents', '🐉'], ['Sky Pirates', '🏴‍☠️']] },
  { name: 'The Void Gate', mobs: [['Void Spawn', '👾'], ['Star Eaters', '🌌'], ['Rift Horrors', '🦑']] },
];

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

/** today's 3 adventures (one of each size), from zones you've reached */
export function makeBoard(h: Hero, seedKey: string): AdventureDef[] {
  const rnd = mulberry(hashId(seedKey));
  const cur = Math.min(ADV_ZONES.length - 1, Math.floor(h.bossIndex / 3));
  return (['patrol', 'hunt', 'crusade'] as AdvSize[]).map((size, i) => {
    const zone = Math.max(0, cur - Math.floor(rnd() * Math.min(3, cur + 1)));
    const z = ADV_ZONES[zone];
    const [mob, emoji] = z.mobs[Math.floor(rnd() * z.mobs.length)];
    const sz = ADV_SIZE[size];
    const count = Math.round(sz.count * (1 + zone * 0.1));
    return {
      id: `${seedKey}-${i}`,
      zone,
      zoneName: z.name,
      mob,
      emoji,
      count,
      size,
      xp: Math.round(count * 4 * (1 + h.level / 25) * (sz.mult / (sz.count / 15))),
      gold: Math.round(count * 2.5 * (1 + h.level / 40) * (sz.mult / (sz.count / 15))),
      floor: sz.floor,
    };
  });
}

/** monsters slain by an action worth `baseXp` */
export const killsFor = (baseXp: number, mobsPct: number) => Math.max(1, Math.round(baseXp / 8)) * (1 + mobsPct / 100);
