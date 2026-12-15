// Boss sets: the pieces from one boss's loot table form a set. Wear 2+ for bonuses
// (story bosses: 2 and 3 pieces; dungeon bosses: 2, 4 and 6 pieces). Gives a reason to farm one boss.
import type { Hero } from './types';
import { affixMid, type AffixKind } from './gear';
import { bossAt, equippedGear } from './game';
import { ZONES } from './world';
import { STORY_LOOT, DUNGEON_LOOT, keyOfLoot, lootById, markZone, type BossLoot } from './bossloot';
import type { Fx } from './talents';

export interface SetStep {
  pieces: number;
  fx: Fx[];
}

const tableOf = (key: string): BossLoot[] | undefined => {
  const n = Number(key.slice(1));
  return key[0] === 's' ? STORY_LOOT[n] : key[0] === 'd' ? DUNGEON_LOOT[n] : undefined;
};

export function bossSetName(key: string) {
  const n = Number(key.slice(1));
  return key[0] === 's' ? `${bossAt(n).name} Set` : `${ZONES[n].dungeon.boss} Set`;
}

const cache = new Map<string, SetStep[]>();
/** the bonuses for wearing pieces of this table's set */
export function bossSetSteps(key: string): SetStep[] {
  const hit = cache.get(key);
  if (hit) return hit;
  const table = tableOf(key);
  if (!table) return [];
  const rare = table.find((x) => x.rare)!;
  const z = markZone(rare.from.kind, rare.from.i);
  const scale = 1 + 0.2 * z;
  const one = (k: AffixKind, src: Fx['src'], mult = 0.8): Fx => ({ k, v: Math.round(affixMid(k) * scale * mult * 10) / 10, src });
  const fromRare = (list: BossLoot['fx']) => list.map((a) => one(a.k, a.src ? [a.src] : 'all'));
  const xp = (base: number): Fx => ({ k: 'xp', v: Math.round((base + z * 0.5) * 10) / 10, src: 'all' });
  const steps: SetStep[] =
    key[0] === 's'
      ? [
          { pieces: 2, fx: fromRare(rare.fx.slice(0, 1)) },
          { pieces: 3, fx: [...fromRare(rare.fx.slice(1)), xp(3)] },
        ]
      : [
          { pieces: 2, fx: fromRare(rare.fx.slice(0, 1)) },
          { pieces: 4, fx: fromRare(rare.fx.slice(1)) },
          { pieces: 6, fx: [xp(5), one('dungeon', 'all', 1)] },
        ];
  cache.set(key, steps);
  return steps;
}

/** how many pieces of each boss set you're wearing */
export function wornSets(h: Hero): Map<string, number> {
  const out = new Map<string, number>();
  const seen = new Set<string>();
  for (const g of equippedGear(h)) {
    const l = lootById(g.bd);
    if (!l || l.from.kind === 'rep' || seen.has(l.id)) continue;
    seen.add(l.id);
    const k = keyOfLoot(l.id);
    out.set(k, (out.get(k) ?? 0) + 1);
  }
  return out;
}

/** active set bonus effects (for allFx) */
export function bossSetFx(h: Hero): Fx[] {
  const out: Fx[] = [];
  for (const [k, n] of wornSets(h)) for (const s of bossSetSteps(k)) if (n >= s.pieces) out.push(...s.fx);
  return out;
}
