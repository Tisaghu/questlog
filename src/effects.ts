// One place that totals every bonus: class skill passives, buffs, talents, gear affixes, set bonuses and ascension.
import type { Hero } from './types';
import { classSkills, liveBuffs, skillRank, type Src } from './classes';
import { affixValue, implicitOf, setById, whenActive, type AffixKind } from './gear';
import { uniqueById } from './uniques';
import { parseGem } from './gems';
import { TOWNS, perkValue, repRank } from './town';
import { masteredCount } from './bestiary';
import { BONUS, DECOR_STAR_XP, TROPHY_SLOTS, homeOf } from './homestead';
import { damageReduction, equippedGear } from './game';
import { specsFor, type Fx } from './talents';
import { petBonus } from './pets';
import { bossSetFx } from './bosssets';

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
  for (const g of gear) {
    const imp = implicitOf(g, h.cls);
    const u = uniqueById(g.uq);
    const list = [...(imp ? [imp] : []), ...g.affixes, ...(u?.fx ?? [])];
    for (const a of list) out.push({ k: a.k, v: affixValue(a, g.plus), src: a.src ? [a.src] : 'all', when: a.when });
    for (const gid of g.gems ?? []) {
      const gem = gid ? parseGem(gid) : undefined;
      if (gem?.info.k) out.push({ k: gem.info.k, v: gem.info.values[gem.q], src: 'all' } as Fx);
    }
  }
  // sets (class set + zone sets)
  const counts = new Map<string, number>();
  for (const g of gear) if (g.set) counts.set(g.set, (counts.get(g.set) ?? 0) + 1);
  for (const [id, n] of counts) {
    const set = setById(id);
    if (set) for (const b of set.bonuses) if (n >= b.pieces) out.push(...b.fx.map((f) => ({ ...f, src: f.src ?? 'all' }) as Fx));
  }
  // boss sets (pieces from one boss's loot table)
  out.push(...bossSetFx(h).map((f) => ({ ...f, src: f.src ?? 'all' }) as Fx));
  // active pet
  const pet = h.pets?.find((p) => p.uid === h.pet);
  if (pet) {
    const b = petBonus(pet);
    out.push({ k: b.k, v: b.v, src: b.src ?? 'all' } as Fx);
  }
  // town reputation perks
  for (const t of TOWNS) {
    const v = perkValue(t, repRank(h.rep?.[t.zone] ?? 0));
    if (v) out.push({ k: t.perk.k, v, src: t.perk.src ? [t.perk.src] : 'all' } as Fx);
  }
  // bestiary: mastered monsters
  const m = masteredCount(h.bestiary);
  if (m) out.push({ k: 'mobs', v: m, src: 'all' } as Fx);
  // homestead buildings + trophies on display
  const home = homeOf(h);
  for (const [id, b] of Object.entries(BONUS)) {
    const v = b!.v[home.lv[id as keyof typeof home.lv] ?? 0];
    if (v) out.push({ k: b!.k, v, src: b!.src ?? 'all' } as Fx);
  }
  const shown = Math.min(home.trophies.length, TROPHY_SLOTS[home.lv.trophy ?? 0]);
  if (shown) out.push({ k: 'xp', v: shown * 0.5, src: 'all' });
  const stars = Object.values(home.dlv ?? {}).reduce((a, b) => a + b, 0);
  if (stars) out.push({ k: 'xp', v: Math.round(stars * DECOR_STAR_XP * 100) / 100, src: 'all' });
  // ascension
  const asc = h.ascensions ?? 0;
  if (asc) out.push({ k: 'xp', v: 10 * asc, src: 'all' }, { k: 'gold', v: 5 * asc, src: 'all' });
  const now = new Date();
  return out.filter((f) => whenActive(f.when, now));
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

const CAPS: Partial<Record<AffixKind, number>> = { cdr: 60, loot: 300, bank: 200, mats: 300, petxp: 300, dungeon: 200, light: 200 };
/** total of a source-independent bonus, in % */
export function stat(h: Hero, k: Exclude<AffixKind, 'xp' | 'gold' | 'crit'>): number {
  let v = 0;
  for (const f of allFx(h)) if (f.k === k) v += f.v;
  return Math.min(CAPS[k] ?? Infinity, Math.round(v * 10) / 10);
}

/** total damage reduction (VIT + armor bonuses), capped at 75% */
export const armorTotal = (h: Hero) => Math.min(0.75, damageReduction(h) + stat(h, 'armor') / 100);
