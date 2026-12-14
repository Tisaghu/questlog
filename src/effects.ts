// One place that totals every bonus: class skill passives, buffs, talents, gear affixes, set bonuses and ascension.
import type { Hero } from './types';
import { classSkills, liveBuffs, skillRank, type Src } from './classes';
import { affixValue, setFor, type AffixKind } from './gear';
import { damageReduction, equippedGear } from './game';
import { specsFor, type Fx } from './talents';

const matches = (src: Src[] | 'all' | undefined, x?: Src) => !src || src === 'all' || (!!x && src.includes(x));

export function allFx(h: Hero): Fx[] {
  const out: Fx[] = [];
  // class skill passives
  for (const sk of classSkills(h.cls)) {
    const r = skillRank(sk, h.level);
    if (sk.kind !== 'passive' || !r) continue;
    const e = sk.effect(r, h.level);
    if (e.t === 'xp') out.push({ k: 'xp', v: e.pct, src: e.src });
    else if (e.t === 'gold') out.push({ k: 'gold', v: e.pct, src: e.src });
    else if (e.t === 'crit') out.push({ k: 'crit', v: e.add, src: e.src });
    else if (e.t === 'boss') out.push({ k: 'boss', v: e.pct });
    else if (e.t === 'armor') out.push({ k: 'armor', v: e.pct });
    else if (e.t === 'healOn') out.push({ k: 'healOn', v: e.hp, src: e.src });
  }
  // talents
  for (const spec of specsFor(h.cls))
    for (const t of spec.talents) {
      const r = h.talents?.[t.id] ?? 0;
      if (r) for (const f of t.per) out.push({ ...f, v: f.v * r });
    }
  // gear affixes
  const gear = equippedGear(h);
  for (const g of gear) for (const a of g.affixes) out.push({ k: a.k, v: affixValue(a, g.plus), src: a.src ? [a.src] : 'all' });
  // class set
  const set = setFor(h.cls);
  if (set) {
    const n = gear.filter((g) => g.set === set.id).length;
    for (const b of set.bonuses) if (n >= b.pieces) out.push(...b.fx.map((f) => ({ ...f, src: f.src ?? 'all' }) as Fx));
  }
  // ascension
  const asc = h.ascensions ?? 0;
  if (asc) out.push({ k: 'xp', v: 10 * asc, src: 'all' }, { k: 'gold', v: 5 * asc, src: 'all' });
  return out;
}

/** xp/gold/crit/heal bonuses for a reward from `src` (includes active skill buffs) */
export function bonusesFor(h: Hero, src?: Src) {
  const out = { xp: 0, gold: 0, crit: 0, heal: 0 };
  for (const f of allFx(h)) {
    if (!matches(f.src, src)) continue;
    if (f.k === 'xp') out.xp += f.v;
    else if (f.k === 'gold') out.gold += f.v;
    else if (f.k === 'crit') out.crit += f.v;
    else if (f.k === 'healOn' && src) out.heal += f.v;
  }
  for (const b of liveBuffs(h)) if (matches(b.src, src)) out[b.stat] += b.pct;
  return out;
}

const CAPS: Partial<Record<AffixKind, number>> = { cdr: 60, loot: 300, bank: 200 };
/** total of a source-independent bonus, in % */
export function stat(h: Hero, k: Exclude<AffixKind, 'xp' | 'gold' | 'crit'>): number {
  let v = 0;
  for (const f of allFx(h)) if (f.k === k) v += f.v;
  return Math.min(CAPS[k] ?? Infinity, Math.round(v * 10) / 10);
}

/** total damage reduction (VIT + armor bonuses), capped at 75% */
export const armorTotal = (h: Hero) => Math.min(0.75, damageReduction(h) + stat(h, 'armor') / 100);
