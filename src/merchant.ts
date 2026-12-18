// The traveling merchant: a few rare offers that change every day, each bought once, for gold.
// Prices grow gently with level (like the rest of the shop). Pure data + helpers.
import { scaled } from './prices';

export type MerchantKind = 'chest' | 'egg' | 'gems' | 'timber' | 'key' | 'scroll' | 'drill' | 'unique';
export interface MerchantOffer {
  id: string;
  kind: MerchantKind;
  /** chest tier 1–3, or egg rarity (1 rare, 2 mythic), or how many */
  n: number;
  name: string;
  desc: string;
  gold: number;
}

type PoolItem = Omit<MerchantOffer, 'id' | 'gold'> & { base: number };
const POOL: PoolItem[] = [
  { kind: 'chest', n: 1, name: 'Silver Chest', desc: 'Sealed, rattling', base: 900 },
  { kind: 'chest', n: 2, name: 'Gold Chest', desc: 'Heavy and promising', base: 2200 },
  { kind: 'chest', n: 3, name: 'Epic Chest', desc: 'Hums when you touch it', base: 6000 },
  { kind: 'egg', n: 1, name: 'Rare Pet Egg', desc: 'Warm, and it wiggles', base: 4000 },
  { kind: 'egg', n: 2, name: 'Mythic Pet Egg', desc: 'Glows faintly at night', base: 12000 },
  { kind: 'gems', n: 4, name: 'Jeweler’s Satchel', desc: '4 polished gems', base: 2600 },
  { kind: 'timber', n: 25, name: 'Bundle of Timber', desc: '25 🪵 for your homestead (cheaper than the stall)', base: 2000 },
  { kind: 'key', n: 2, name: 'Pair of Dungeon Keys', desc: 'Opens two dungeons', base: 1800 },
  { kind: 'scroll', n: 2, name: 'Reforging Scrolls', desc: '2 scrolls: re-roll an item’s bonuses', base: 1600 },
  { kind: 'drill', n: 1, name: 'Socket Drill', desc: 'Add a gem socket to an item', base: 2000 },
];

/** a small seeded random from a string */
function rng(seed: string) {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

/** today's stock: 4 offers, and on some days a unique item from your current land */
export function merchantStock(day: string, level: number): MerchantOffer[] {
  const r = rng('merchant:' + day);
  const pool = [...POOL];
  const out: MerchantOffer[] = [];
  for (let i = 0; i < 4 && pool.length; i++) {
    const [o] = pool.splice(Math.floor(r() * pool.length), 1);
    const { base, ...rest } = o;
    out.push({ ...rest, id: `${day}:${o.kind}:${o.n}`, gold: scaled(base, level) });
  }
  if (r() < 0.4) out.push({ id: `${day}:unique`, kind: 'unique', n: 1, name: 'A Unique Treasure', desc: 'A one-of-a-kind item from your current land', gold: scaled(15000, level) });
  return out;
}
