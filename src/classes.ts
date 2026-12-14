import type { Hero, StatKey } from './types';

export type ClassId = 'warrior' | 'mage' | 'druid' | 'rogue';
/** where a reward came from */
export type Src = 'timer' | 'task' | 'habit' | 'deed' | 'note';

export type Effect =
  // passives
  | { t: 'xp'; src: Src[] | 'all'; pct: number }
  | { t: 'gold'; src: Src[] | 'all'; pct: number }
  | { t: 'crit'; src: Src[] | 'all'; add: number }
  | { t: 'boss'; pct: number }
  | { t: 'armor'; pct: number }
  | { t: 'healOn'; src: Src[]; hp: number }
  // actives
  | { t: 'buff'; stat: 'xp' | 'gold' | 'crit'; src: Src[] | 'all'; pct: number; mins?: number; charges?: number }
  | { t: 'heal'; pct: number }
  | { t: 'goldNow'; amount: number }
  | { t: 'strike'; dmg: number };

export interface Skill {
  id: string;
  cls: ClassId;
  unlock: number;
  kind: 'passive' | 'active';
  /** base, evolved (rank 4), ultimate (rank 8) */
  names: [string, string, string];
  icons: [string, string, string];
  cooldownH?: number;
  effect: (rank: number, level: number) => Effect;
}

export interface ClassInfo {
  id: ClassId;
  name: string;
  icon: string;
  stat: StatKey;
  color: string;
  tagline: string;
  playstyle: string;
}

export const CLASSES: ClassInfo[] = [
  { id: 'warrior', name: 'Warrior', icon: '⚔️', stat: 'STR', color: '#ef4444', tagline: 'Turns focus time into raw power.', playstyle: 'Best if you track lots of good activity time (exercise, deep work, reading). Big boss damage.' },
  { id: 'mage', name: 'Mage', icon: '🔮', stat: 'INT', color: '#8b5cf6', tagline: 'Knowledge is power. Quests are fuel.', playstyle: 'Best if you live in your to-do list. Huge XP from quests and the fastest leveling overall.' },
  { id: 'druid', name: 'Druid', icon: '🌿', stat: 'VIT', color: '#22c55e', tagline: 'Small good things, endlessly renewed.', playstyle: 'Best for habits and good things. Heals itself, shrugs off damage, rarely gets knocked out.' },
  { id: 'rogue', name: 'Rogue', icon: '🗡️', stat: 'WIS', color: '#f59e0b', tagline: 'Strike fast, strike lucky, get rich.', playstyle: 'Best if you love loot. Extra gold everywhere, frequent critical hits and big payouts.' },
];
export const classInfo = (id?: ClassId) => CLASSES.find((c) => c.id === id);

export const MAX_RANK = 10;
export const RANK_EVERY = 10;
export const CLASS_CHANGE_COST = 300;

const s = (
  id: string,
  cls: ClassId,
  unlock: number,
  kind: Skill['kind'],
  names: Skill['names'],
  icons: Skill['icons'],
  effect: Skill['effect'],
  cooldownH?: number,
): Skill => ({ id, cls, unlock, kind, names, icons, effect, cooldownH });

export const SKILLS: Skill[] = [
  // ---------- Warrior ----------
  s('w1', 'warrior', 1, 'passive', ['Iron Focus', 'Steel Focus', 'Adamant Focus'], ['🛡️', '⚙️', '💠'], (r) => ({ t: 'xp', src: ['timer'], pct: 4 * r })),
  s('w2', 'warrior', 5, 'active', ['Battle Cry', 'War Cry', 'Thunder Roar'], ['📣', '🗯️', '⛈️'], (r) => ({ t: 'buff', stat: 'xp', src: ['timer'], pct: 30 + 10 * r, mins: 90 }), 20),
  s('w3', 'warrior', 15, 'passive', ['Thick Skin', 'Iron Hide', 'Unbreakable'], ['🪨', '🧱', '🏔️'], (r) => ({ t: 'armor', pct: 3 * r })),
  s('w4', 'warrior', 30, 'active', ['Power Strike', 'Titan Strike', 'Worldbreaker'], ['🗡️', '🔨', '☄️'], (r, l) => ({ t: 'strike', dmg: Math.round(l * 4 * (1 + r * 0.5)) }), 20),
  s('w5', 'warrior', 50, 'passive', ['Bloodlust', 'Battle Fury', 'Godslayer'], ['🩸', '🔥', '👑'], (r) => ({ t: 'boss', pct: 5 * r })),
  s('w6', 'warrior', 80, 'active', ['Berserk', 'Rampage', 'Avatar of War'], ['😤', '🌋', '⚡'], (r) => ({ t: 'buff', stat: 'xp', src: 'all', pct: 40 + 10 * r, mins: 180 }), 72),
  // ---------- Mage ----------
  s('m1', 'mage', 1, 'passive', ['Arcane Mind', 'Runic Mind', 'Astral Mind'], ['📘', '📜', '🌌'], (r) => ({ t: 'xp', src: ['task'], pct: 5 * r })),
  s('m2', 'mage', 5, 'active', ['Arcane Surge', 'Spell Storm', 'Mana Tempest'], ['✨', '🌀', '🌪️'], (r) => ({ t: 'buff', stat: 'xp', src: ['task'], pct: 50 + 15 * r, charges: 3 }), 20),
  s('m3', 'mage', 15, 'passive', ['Spell Echo', 'Twin Cast', 'Infinite Echo'], ['🔁', '♊', '♾️'], (r) => ({ t: 'crit', src: ['task'], add: 2 * r })),
  s('m4', 'mage', 30, 'active', ['Fireball', 'Inferno', 'Meteor'], ['🔥', '🌋', '☄️'], (r, l) => ({ t: 'strike', dmg: Math.round(l * 4 * (1 + r * 0.5)) }), 20),
  s('m5', 'mage', 50, 'passive', ['Scholar', 'Archmage', 'Omniscience'], ['🎓', '🧙', '👁️'], (r) => ({ t: 'xp', src: 'all', pct: 2 * r })),
  s('m6', 'mage', 80, 'active', ['Time Warp', 'Chrono Shift', 'Eternity'], ['⏳', '🕰️', '🌠'], (r) => ({ t: 'buff', stat: 'xp', src: 'all', pct: 35 + 10 * r, mins: 240 }), 72),
  // ---------- Druid ----------
  s('d1', 'druid', 1, 'passive', ['Rooted', 'Deep Roots', 'Heartwood'], ['🌱', '🌳', '🌲'], (r) => ({ t: 'xp', src: ['habit', 'deed'], pct: 5 * r })),
  s('d2', 'druid', 5, 'active', ['Rejuvenate', 'Bloom', 'World Tree'], ['💚', '🌸', '🌍'], (r) => ({ t: 'heal', pct: 25 + 7 * r }), 12),
  s('d3', 'druid', 15, 'passive', ['Barkskin', 'Ironbark', 'Living Fortress'], ['🪵', '🛡️', '🏰'], (r) => ({ t: 'armor', pct: 4 * r })),
  s('d4', 'druid', 30, 'active', ['Wild Growth', 'Overgrowth', 'Verdant Storm'], ['🍃', '🌿', '🌪️'], (r) => ({ t: 'buff', stat: 'xp', src: ['habit', 'deed'], pct: 60 + 15 * r, charges: 6 }), 20),
  s('d5', 'druid', 50, 'passive', ['Lifebloom', 'Renewal', 'Eternal Spring'], ['🌼', '🌺', '🌈'], (r) => ({ t: 'healOn', src: ['habit', 'deed'], hp: 1 + Math.floor(r / 2) })),
  s('d6', 'druid', 80, 'active', ["Nature's Wrath", 'Thornstorm', 'Wrath of Gaia'], ['🌵', '🌩️', '🌋'], (r, l) => ({ t: 'strike', dmg: Math.round(l * 8 * (1 + r * 0.5)) }), 48),
  // ---------- Rogue ----------
  s('r1', 'rogue', 1, 'passive', ['Sticky Fingers', 'Silver Tongue', 'Midas Touch'], ['🤏', '💬', '👑'], (r) => ({ t: 'gold', src: 'all', pct: 5 * r })),
  s('r2', 'rogue', 5, 'active', ['Pickpocket', 'Heist', 'Grand Heist'], ['👛', '💰', '🏦'], (r, l) => ({ t: 'goldNow', amount: Math.round(20 + l * (2 + r)) }), 20),
  s('r3', 'rogue', 15, 'passive', ['Keen Eye', 'Eagle Eye', 'Third Eye'], ['👀', '🦅', '🔮'], (r) => ({ t: 'crit', src: 'all', add: 1.5 * r })),
  s('r4', 'rogue', 30, 'active', ['Backstab', 'Assassinate', 'Shadow Execution'], ['🔪', '🗡️', '🌑'], (r, l) => ({ t: 'strike', dmg: Math.round(l * 5 * (1 + r * 0.5)) }), 20),
  s('r5', 'rogue', 50, 'passive', ['Evasion', 'Smoke Bomb', 'Phantom'], ['💨', '🌫️', '👻'], (r) => ({ t: 'armor', pct: 3 * r })),
  s('r6', 'rogue', 80, 'active', ['Shadow Dance', 'Blade Flurry', 'Death Lotus'], ['🌒', '🌪️', '🪷'], (r) => ({ t: 'buff', stat: 'crit', src: 'all', pct: 35 + 5 * r, mins: 180 }), 72),
];

export const classSkills = (cls?: ClassId) => SKILLS.filter((x) => x.cls === cls);
export const skillById = (id: string) => SKILLS.find((x) => x.id === id);

export function skillRank(sk: Skill, level: number) {
  if (level < sk.unlock) return 0;
  return Math.min(MAX_RANK, 1 + Math.floor((level - sk.unlock) / RANK_EVERY));
}
/** level at which the next rank arrives (undefined when maxed) */
export function nextRankAt(sk: Skill, level: number) {
  const r = skillRank(sk, level);
  if (r >= MAX_RANK) return undefined;
  return r === 0 ? sk.unlock : sk.unlock + r * RANK_EVERY;
}
export const formIndex = (rank: number) => (rank >= 8 ? 2 : rank >= 4 ? 1 : 0);
export const skillName = (sk: Skill, rank: number) => sk.names[formIndex(Math.max(1, rank))];
export const skillIcon = (sk: Skill, rank: number) => sk.icons[formIndex(Math.max(1, rank))];
export const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];

const SRC_LABEL: Record<Src, string> = { timer: 'tracked activities', task: 'quests', habit: 'habits', deed: 'good things', note: 'notes' };
const srcText = (src: Src[] | 'all') => (src === 'all' ? 'everything' : src.map((x) => SRC_LABEL[x]).join(' & '));

export function describe(e: Effect): string {
  switch (e.t) {
    case 'xp':
      return `+${e.pct}% XP from ${srcText(e.src)}`;
    case 'gold':
      return `+${e.pct}% gold from ${srcText(e.src)}`;
    case 'crit':
      return `+${+e.add.toFixed(1)}% crit chance on ${srcText(e.src)}`;
    case 'boss':
      return `+${e.pct}% damage to bosses`;
    case 'armor':
      return `Take ${e.pct}% less damage`;
    case 'healOn':
      return `Heal ${e.hp} HP for each of your ${srcText(e.src)}`;
    case 'buff': {
      const what = e.stat === 'crit' ? `+${e.pct}% crit chance on` : `+${e.pct}% ${e.stat.toUpperCase()} from`;
      const len = e.mins ? `for ${e.mins >= 60 ? `${e.mins / 60}h` : `${e.mins}m`}` : `for your next ${e.charges}`;
      return `${what} ${srcText(e.src)} ${len}`;
    }
    case 'heal':
      return `Instantly heal ${e.pct}% of your max HP`;
    case 'goldNow':
      return `Instantly steal ${e.amount} gold`;
    case 'strike':
      return `Instantly deal ${e.dmg} damage to the boss`;
  }
}

/** active buffs from skills */
export interface Buff {
  skill: string;
  stat: 'xp' | 'gold' | 'crit';
  src: Src[] | 'all';
  pct: number;
  until?: number;
  charges?: number;
}

const matches = (src: Src[] | 'all', x?: Src) => src === 'all' || (!!x && src.includes(x));

export function liveBuffs(h: Hero, now = Date.now()): Buff[] {
  return (h.buffs ?? []).filter((b) => (b.until === undefined || b.until > now) && (b.charges === undefined || b.charges > 0));
}

/** passive + buff bonuses that apply to a reward from `src` */
export function bonusesFor(h: Hero, src?: Src) {
  const out = { xp: 0, gold: 0, crit: 0, heal: 0 };
  for (const sk of classSkills(h.cls)) {
    if (sk.kind !== 'passive') continue;
    const r = skillRank(sk, h.level);
    if (!r) continue;
    const e = sk.effect(r, h.level);
    if (e.t === 'xp' && matches(e.src, src)) out.xp += e.pct;
    if (e.t === 'gold' && matches(e.src, src)) out.gold += e.pct;
    if (e.t === 'crit' && matches(e.src, src)) out.crit += e.add;
    if (e.t === 'healOn' && matches(e.src, src)) out.heal += e.hp;
  }
  for (const b of liveBuffs(h)) if (matches(b.src, src)) out[b.stat] += b.pct;
  return out;
}

/** use up one charge of charge-based buffs that matched this reward */
export function consumeCharges(h: Hero, src?: Src) {
  if (!h.buffs) return;
  h.buffs = liveBuffs(h)
    .map((b) => (b.charges !== undefined && matches(b.src, src) ? { ...b, charges: b.charges - 1 } : b))
    .filter((b) => b.charges === undefined || b.charges > 0);
}

export function passive(h: Hero, t: 'boss' | 'armor') {
  let v = 0;
  for (const sk of classSkills(h.cls)) {
    const r = skillRank(sk, h.level);
    if (sk.kind !== 'passive' || !r) continue;
    const e = sk.effect(r, h.level);
    if (e.t === t) v += e.pct;
  }
  return v;
}

/** class stat bonus: +1 at level 1, +1 more every 10 levels */
export function classStatBonus(h: Hero): Partial<Record<StatKey, number>> {
  const c = classInfo(h.cls);
  return c ? { [c.stat]: 1 + Math.floor(h.level / 10) } : {};
}
