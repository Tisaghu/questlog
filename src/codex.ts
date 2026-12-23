// Collection book: pages of set pieces, uniques and boss legendaries, with rewards for completing them.
import type { Hero } from './types';
import { SETS, type GearSet } from './gear';
import { UNIQUES, UNIQUE_ORIGINAL, uniquesIn } from './uniques';
import { BOSSES } from './game';
import { ZONES } from './world';
import type { ChestTier } from './bounties';
import { ALL_LOOT, DUNGEON_LOOT, STORY_LOOT } from './bossloot';

export interface CodexGoal {
  key: string;
  label: string;
  have: number;
  need: number;
  chest: ChestTier;
  gold: number;
}

/** the sets that matter to this hero: their class set plus every zone set */
export const codexSets = (h: Hero): GearSet[] => SETS.filter((s) => (s.cls ? s.cls === h.cls : true));
export const SET_PAGE_NEED = 6;

export function setPiecesFound(h: Hero, setId: string): Set<string> {
  const out = new Set<string>();
  for (const k of h.found ?? []) if (k.startsWith(`set:${setId}:`)) out.add(k.split(':')[2]);
  return out;
}
export const legsFound = (h: Hero) => (h.found ?? []).filter((k) => k.startsWith('leg:')).length;
export const uniquesFound = (h: Hero) => (h.found ?? []).filter((k) => k.startsWith('uq:')).length;
export const lootFound = (h: Hero) => (h.found ?? []).filter((k) => k.startsWith('bd:')).length;
export const LOOT_COUNT = ALL_LOOT.length;
/** every boss-loot piece of a zone: its 3 story bosses + its dungeon */
export const zoneLoot = (zone: number) => [...STORY_LOOT.slice(zone * 3, zone * 3 + 3).flat(), ...DUNGEON_LOOT[zone]];

/** collection items found, for the overall counter (looks don't count) */
export const codexTotal = (h: Hero) => (h.found ?? []).filter((k) => !k.startsWith('look:') && !k.startsWith('lk:')).length;

export function codexGoals(h: Hero): CodexGoal[] {
  const found = new Set(h.found ?? []);
  const out: CodexGoal[] = [];
  for (const s of codexSets(h)) {
    const z = s.zone ?? 0;
    out.push({ key: `set:${s.id}`, label: `${s.emoji ?? '🛡️'} ${s.name}: find ${SET_PAGE_NEED} different pieces`, have: setPiecesFound(h, s.id).size, need: SET_PAGE_NEED, chest: 3, gold: 100 * (z + 1) });
  }
  for (const z of ZONES) {
    const all = uniquesIn(z.id);
    const list = all.filter((u) => UNIQUES.indexOf(u) < UNIQUE_ORIGINAL);
    const more = all.filter((u) => UNIQUES.indexOf(u) >= UNIQUE_ORIGINAL);
    if (list.length) out.push({ key: `uqz:${z.id}`, label: `${z.emoji} Uniques of ${z.name}`, have: list.filter((u) => found.has(`uq:${u.id}`)).length, need: list.length, chest: 3, gold: 150 * (z.id + 1) });
    if (more.length) out.push({ key: `uqz2:${z.id}`, label: `${z.emoji} Arms of ${z.name}`, have: more.filter((u) => found.has(`uq:${u.id}`)).length, need: more.length, chest: 3, gold: 150 * (z.id + 1) });
  }
  for (const z of ZONES) {
    const list = zoneLoot(z.id);
    out.push({ key: `bdz:${z.id}`, label: `${z.emoji} Boss loot of ${z.name}`, have: list.filter((x) => found.has(`bd:${x.id}`)).length, need: list.length, chest: 3, gold: 200 * (z.id + 1) });
  }
  const legs = legsFound(h);
  for (let n = 6; n <= BOSSES.length; n += 6) out.push({ key: `leg:${n}`, label: `👑 ${n} boss legendaries`, have: Math.min(n, legs), need: n, chest: 3, gold: 50 * n });
  const tot = codexTotal(h);
  for (const [n, chest] of [[10, 2], [25, 2], [50, 3], [100, 3], [150, 3], [200, 3], [300, 3], [400, 3]] as [number, ChestTier][])
    out.push({ key: `tot:${n}`, label: `📖 ${n} collection entries`, have: Math.min(n, tot), need: n, chest, gold: 10 * n });
  return out;
}

export const codexClaimable = (h: Hero) => {
  const done = new Set(h.codexClaimed ?? []);
  return codexGoals(h).filter((g) => g.have >= g.need && !done.has(g.key));
};

export const UNIQUE_COUNT = UNIQUES.length;
