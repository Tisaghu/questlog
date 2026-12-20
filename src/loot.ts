// Random gear drops.
import type { EquipSlot, Hero, Slot } from './types';
import { BOSSES, TIERS, bossAt, itemById, itemSlotOf, legendaryItem, upgradesFor } from './game';
import { RARITIES, RARITY, WEAPON_KIND_COUNT, rollAffixes, rollFixedAffixes, rollRarity, setFor, zoneSet, type GearInst, type Rarity } from './gear';
import type { BossLoot } from './bossloot';
import { rollSockets } from './gems';
import { ZONES } from './world';
import { uniquesIn } from './uniques';
import { currentZone } from './world';
import { uid } from './time';

const SLOT_LIST: Slot[] = ['weapon', 'helmet', 'armor', 'shield', 'boots', 'cape', 'gloves', 'belt', 'amulet', 'ring'];
export const INVENTORY_CAP = 60;
export const PITY = 25;

/** highest gear tier your level allows */
export function tierForLevel(level: number) {
  let t = 0;
  for (let i = 0; i < TIERS.length; i++) if (TIERS[i].level <= level) t = i;
  return t;
}

/** a unique from the hero's current zone, favouring ones not found yet */
function pickUnique(h: Hero, rnd: () => number, zone = currentZone(h).id) {
  const pool = uniquesIn(zone);
  const found = new Set(h.found ?? []);
  const w = pool.map((u) => (found.has(`uq:${u.id}`) ? 1 : 3));
  let x = rnd() * w.reduce((a, b) => a + b, 0);
  for (let i = 0; i < pool.length; i++) if ((x -= w[i]) <= 0) return pool[i];
  return pool[pool.length - 1];
}

export function rollDrop(h: Hero, opts: { floor?: Rarity; luck?: number; leg?: number; uq?: boolean; exact?: Rarity; noUq?: boolean; rnd?: () => number; zone?: number } = {}): GearInst {
  const rnd = opts.rnd ?? Math.random;
  const top = tierForLevel(h.level);
  let tier = top - (rnd() < 0.4 ? 1 : 0) - (rnd() < 0.15 ? 1 : 0) + (rnd() < 0.08 ? 1 : 0);
  tier = Math.max(0, Math.min(TIERS.length - 1, tier));
  let rarity: Rarity = opts.leg !== undefined ? 'legendary' : (opts.exact ?? rollRarity(rnd, opts.floor ?? 'common', opts.luck ?? 0));
  // uniques: a slice of epic+ drops (or forced), from your current zone
  if (opts.leg === undefined && (opts.uq || (!opts.exact && !opts.noUq && RARITIES.indexOf(rarity) >= 3 && rnd() < 0.2))) {
    const u = pickUnique(h, rnd, opts.zone);
    return { uid: uid(), slot: u.slot, tier: top, rarity: 'legendary', plus: 0, affixes: [], uq: u.id, at: Date.now(), gems: sockets(4, rnd) };
  }
  // a boss legendary is always its own kind of gear
  const slot = opts.leg !== undefined ? bossAt(opts.leg).drop.slot : SLOT_LIST[Math.floor(rnd() * SLOT_LIST.length)];
  // sets: rare+ drops can belong to your class set or your current zone's set
  let set: string | undefined;
  if (opts.leg === undefined && RARITIES.indexOf(rarity) >= 2) {
    const r = rnd();
    if (r < 0.18 && setFor(h.cls)) set = setFor(h.cls)!.id;
    else if (r < 0.45) set = zoneSet(currentZone(h).id)?.id;
  }
  const jewel = slot === 'amulet' || slot === 'ring';
  return {
    uid: uid(),
    slot,
    tier,
    rarity,
    plus: 0,
    affixes: rollAffixes(RARITY[rarity].affixes + (jewel ? 1 : 0), tier, rarity, rnd),
    set,
    leg: opts.leg,
    at: Date.now(),
    wk: slot === 'weapon' && opts.leg === undefined ? Math.floor(rnd() * WEAPON_KIND_COUNT) : undefined,
    gems: sockets(RARITIES.indexOf(rarity), rnd),
  };
}

const sockets = (ri: number, rnd: () => number) => {
  const n = rollSockets(ri, rnd);
  return n ? Array<string | null>(n).fill(null) : undefined;
};

/** gear tier of a story boss's loot (bosses past #36 drop top-tier gear) */
export function storyLootTier(bossIdx: number) {
  if (bossIdx >= BOSSES.length) return TIERS.length - 1;
  const z = ZONES[Math.min(ZONES.length - 1, Math.floor(bossIdx / 3))];
  return tierForLevel(z.level + 4 + (bossIdx % 3) * 3);
}
export const dungeonLootTier = (zone: number) => tierForLevel(ZONES[zone].level + 8);
export const repLootTier = (zone: number) => tierForLevel(ZONES[zone].level + 6);

/** a piece from a boss loot table: epic (rare pieces are legendary), fixed bonuses with rolled strength */
export function makeBossLoot(def: BossLoot, tier: number, rnd = Math.random): GearInst {
  const rarity: Rarity = def.rare ? 'legendary' : 'epic';
  // chase pieces are rarer than before, so they hit harder: two tiers above the table
  if (def.rare) tier += 2;
  const { affixes, rq } = rollFixedAffixes(def.fx, tier, rarity, rnd);
  return {
    uid: uid(),
    slot: def.slot,
    tier,
    rarity,
    plus: 0,
    affixes,
    bd: def.id,
    rq,
    at: Date.now(),
    wk: def.slot === 'weapon' ? Math.floor(rnd() * WEAPON_KIND_COUNT) : undefined,
    gems: sockets(RARITIES.indexOf(rarity), rnd),
  };
}

/** chance an action with this base XP drops gear */
export function dropChance(baseXp: number, lootPct: number) {
  return Math.min(0.35, (0.03 + baseXp * 0.001) * (1 + lootPct / 100));
}

/**
 * Boss legendaries used to drop into a random slot (a shield worn as a helmet). Give each its real slot, take it off
 * where it doesn't belong, then fill the slots this touched with the strongest pieces in the bag.
 */
export function fixLegendarySlots(h: Hero, locks: string[] = []): Hero {
  const wrong = new Map((h.inventory ?? []).filter((g) => g.leg !== undefined && g.slot !== bossAt(g.leg).drop.slot).map((g) => [g.uid, bossAt(g.leg!).drop.slot]));
  if (!wrong.size) return h;
  const fits = (eq: Hero['equipped']) => Object.fromEntries(Object.entries(eq).filter(([s, u]) => !u || !wrong.has(u) || wrong.get(u) === itemSlotOf(s as EquipSlot))) as Hero['equipped'];
  const touched = new Set<Slot>(wrong.values());
  for (const [s, u] of Object.entries(h.equipped)) if (u && wrong.has(u)) touched.add(itemSlotOf(s as EquipSlot));
  const out: Hero = {
    ...h,
    inventory: h.inventory!.map((g) => (wrong.has(g.uid) ? { ...g, slot: wrong.get(g.uid)!, wk: undefined } : g)),
    equipped: fits(h.equipped),
    loadouts: h.loadouts?.map((l) => ({ ...l, eq: fits(l.eq) })),
  };
  for (const { at, next } of upgradesFor(out, locks)) if (touched.has(itemSlotOf(at))) out.equipped[at] = next.uid;
  return out;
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
