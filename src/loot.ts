// Random gear drops.
import type { Hero, Slot } from './types';
import { TIERS, itemById, legendaryItem } from './game';
import { RARITIES, RARITY, rollAffixes, rollRarity, setFor, type GearInst, type Rarity } from './gear';
import { uid } from './time';

const SLOT_LIST: Slot[] = ['weapon', 'helmet', 'armor', 'shield', 'boots', 'cape'];
export const INVENTORY_CAP = 60;
export const PITY = 25;

/** highest gear tier your level allows */
export function tierForLevel(level: number) {
  let t = 0;
  for (let i = 0; i < TIERS.length; i++) if (TIERS[i].level <= level) t = i;
  return t;
}

export function rollDrop(h: Hero, opts: { floor?: Rarity; luck?: number; leg?: number; rnd?: () => number } = {}): GearInst {
  const rnd = opts.rnd ?? Math.random;
  const top = tierForLevel(h.level);
  let tier = top - (rnd() < 0.4 ? 1 : 0) - (rnd() < 0.15 ? 1 : 0) + (rnd() < 0.08 ? 1 : 0);
  tier = Math.max(0, Math.min(TIERS.length - 1, tier));
  const rarity: Rarity = opts.leg !== undefined ? 'legendary' : rollRarity(rnd, opts.floor ?? 'common', opts.luck ?? 0);
  const slot = SLOT_LIST[Math.floor(rnd() * SLOT_LIST.length)];
  const set = setFor(h.cls);
  const isSet = !!set && opts.leg === undefined && RARITIES.indexOf(rarity) >= 2 && rnd() < 0.3;
  return {
    uid: uid(),
    slot,
    tier,
    rarity,
    plus: 0,
    affixes: rollAffixes(RARITY[rarity].affixes, tier, rarity, rnd),
    set: isSet ? set!.id : undefined,
    leg: opts.leg,
    at: Date.now(),
  };
}

/** chance an action with this base XP drops gear */
export function dropChance(baseXp: number, lootPct: number) {
  return Math.min(0.35, (0.03 + baseXp * 0.001) * (1 + lootPct / 100));
}

/** convert old-style owned ids ("weapon:3", "leg:2") into gear instances; remaps equipped */
export function migrateGear(h: Hero): Hero {
  if (h.inventory) return h;
  const inv: GearInst[] = [];
  const map: Record<string, string> = {};
  for (const id of h.owned ?? []) {
    const leg = id.startsWith('leg:') ? Number(id.slice(4)) : undefined;
    const base = leg !== undefined ? legendaryItem(leg) : itemById(id);
    if (!base) continue;
    const g: GearInst = { uid: uid(), slot: base.slot, tier: leg !== undefined ? 0 : Number(id.split(':')[1]), rarity: leg !== undefined ? 'legendary' : 'common', plus: 0, affixes: [], leg };
    if (leg !== undefined) g.tier = tierForLevel(base.level);
    inv.push(g);
    map[id] = g.uid;
  }
  const equipped: Hero['equipped'] = {};
  for (const [slot, id] of Object.entries(h.equipped)) if (id && map[id]) equipped[slot as Slot] = map[id];
  return { ...h, inventory: inv, equipped, shards: h.shards ?? 0 };
}
