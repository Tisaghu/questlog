import type { Difficulty, EquipSlot, Hero, Slot, StatKey } from './types';

import type { Activity } from './types';
import { classInfo, classStatBonus, type ClassId } from './classes';
import { RARITIES, RARITY, plusEff, setById, weaponKind, type GearInst, type Rarity, type Affix } from './gear';
import { EXTRA_BOSSES, ZONES, ZONE_NAMES } from './world';
import { UNIQUE_COLOR, uniqueById } from './uniques';
import { lootById } from './bossloot';
import { styleOf } from './art/kit';
import { parseGem } from './gems';

export const MAX_LEVEL = 200;
/** ascension opens at the old level cap; climbing on to 200 is optional */
export const ASCEND_LEVEL = 150;

export function daysInMonth(t = Date.now()): number {
  const d = new Date(t);
  return new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
}

/** monthly goal: the one you set, or your weekly goal scaled to this month's length */
export function monthlyGoal(a: Activity, t = Date.now()): number | undefined {
  if (a.kind !== 'good') return undefined;
  if (a.monthlyTarget) return a.monthlyTarget;
  const w = weeklyGoal(a);
  return w ? Math.round((w * daysInMonth(t)) / 7) : undefined;
}

/** weekly goal: the one you set, or 7 × your daily goal */
export function weeklyGoal(a: Activity): number | undefined {
  if (a.kind !== 'good') return undefined;
  return a.weeklyTarget ?? (a.dailyTarget ? a.dailyTarget * 7 : undefined);
}
export const xpToNext = (level: number) => 100 + 20 * level;

export const STAT_INFO: Record<StatKey, { name: string; color: string; icon: string; desc: string }> = {
  STR: { name: 'Strength', color: '#f87171', icon: '💪', desc: 'More damage to bosses. Trained by exercise, chores and physical things.' },
  INT: { name: 'Intellect', color: '#60a5fa', icon: '🧠', desc: '+1% XP per point. Trained by studying, reading, work and projects.' },
  VIT: { name: 'Vitality', color: '#4ade80', icon: '❤️', desc: '+5 max HP and less damage taken. Trained by sleep, food, water and health.' },
  WIS: { name: 'Wisdom', color: '#c084fc', icon: '🔮', desc: 'Crit chance and +1% gold per point. Trained by mindfulness, planning, money and people.' },
};

export const TITLES = [
  'Wanderer', 'Novice', 'Apprentice', 'Squire', 'Adventurer', 'Pathfinder', 'Ranger', 'Knight-Errant',
  'Knight', 'Vanguard', 'Champion', 'Warden', 'Paladin', 'Battlemage', 'Spellblade', 'Warlord',
  'Hero', 'Dragonslayer', 'Legend', 'Mythic', 'Titan', 'Ascendant', 'Starwalker', 'Demigod',
  'Celestial', 'Eternal', 'Paragon', 'Worldshaper', 'Timeless', 'The Unbroken', 'Questlord',
];
export const titleFor = (level: number) => TITLES[Math.min(TITLES.length - 1, Math.floor(level / 5))];

export const DIFFICULTY_XP: Record<Difficulty, number> = { trivial: 5, easy: 10, medium: 20, hard: 40 };
export const SUBTASK_XP = 4;
export const HABIT_XP = 12;
/** what a deed is worth by difficulty; plain deeds count as easy */
export const DEED_REWARD: Record<Difficulty, { xp: number; gold: number; train: number }> = {
  trivial: { xp: 4, gold: 3, train: 3 },
  easy: { xp: 8, gold: 5, train: 5 },
  medium: { xp: 14, gold: 8, train: 8 },
  hard: { xp: 22, gold: 13, train: 12 },
};
export const deedReward = (d: { difficulty?: Difficulty }) => DEED_REWARD[d.difficulty ?? 'easy'];
export const NOTE_XP = 1;
export const TRAIN_PER_POINT = 300;
export const POTION = { price: 25, heal: 30 };

// ---------- gear ----------
export interface Tier {
  name: string;
  color: string;
  trim: string;
  level: number;
  price: number;
  glow?: string;
}

export const TIERS: Tier[] = [
  { name: 'Wooden', color: '#9a6b3f', trim: '#6b4423', level: 1, price: 20 },
  { name: 'Copper', color: '#c27a48', trim: '#7a4424', level: 3, price: 40 },
  { name: 'Bronze', color: '#cd8f3a', trim: '#7d5419', level: 6, price: 70 },
  { name: 'Iron', color: '#8d939c', trim: '#545a63', level: 10, price: 110 },
  { name: 'Steel', color: '#bfc9d3', trim: '#6c7884', level: 15, price: 160 },
  { name: 'Silver', color: '#e6edf4', trim: '#9aa8b6', level: 20, price: 230 },
  { name: 'Golden', color: '#f5c542', trim: '#a87b12', level: 26, price: 320 },
  { name: 'Mithril', color: '#86dcec', trim: '#2f8ea3', level: 32, price: 430, glow: '#86dcec' },
  { name: 'Obsidian', color: '#3b2f4a', trim: '#a855f7', level: 39, price: 560, glow: '#a855f7' },
  { name: 'Dragonbone', color: '#ece0c4', trim: '#dc2626', level: 46, price: 720, glow: '#f97316' },
  { name: 'Runic', color: '#4f7cff', trim: '#bfdbfe', level: 54, price: 900, glow: '#60a5fa' },
  { name: 'Starforged', color: '#a78bfa', trim: '#fde68a', level: 63, price: 1120, glow: '#c4b5fd' },
  { name: 'Celestial', color: '#fff3b0', trim: '#38bdf8', level: 73, price: 1380, glow: '#fef08a' },
  { name: 'Void', color: '#1e1040', trim: '#ec4899', level: 85, price: 1700, glow: '#ec4899' },
  { name: 'Eternal', color: '#ffffff', trim: '#f472b6', level: 100, price: 2200, glow: '#ffffff' },
  { name: 'Abyssal', color: '#0f3b3a', trim: '#2dd4bf', level: 112, price: 2800, glow: '#2dd4bf' },
  { name: 'Seraphic', color: '#fde2e4', trim: '#fda4af', level: 124, price: 3500, glow: '#fecdd3' },
  { name: 'Primordial', color: '#3a1d0e', trim: '#f97316', level: 137, price: 4300, glow: '#fb923c' },
  { name: 'Mythic', color: '#065f46', trim: '#fcd34d', level: 151, price: 5200, glow: '#34d399' },
  { name: 'Ascendant', color: '#312e81', trim: '#c7d2fe', level: 166, price: 6300, glow: '#a5b4fc' },
  { name: 'Transcendent', color: '#fff7e6', trim: '#fbbf24', level: 182, price: 7600, glow: '#fef3c7' },
];

export interface SlotInfo {
  slot: Slot;
  name: string;
  icon: string;
  mult: number;
  stats: Partial<Record<StatKey, number>>;
}

export const SLOTS: SlotInfo[] = [
  { slot: 'weapon', name: 'Sword', icon: '🗡️', mult: 1.2, stats: { STR: 2 } },
  { slot: 'helmet', name: 'Helm', icon: '⛑️', mult: 0.9, stats: { INT: 1.5 } },
  { slot: 'armor', name: 'Armor', icon: '🛡️', mult: 1.3, stats: { VIT: 2 } },
  { slot: 'shield', name: 'Shield', icon: '🔰', mult: 1.0, stats: { VIT: 1, STR: 1 } },
  { slot: 'boots', name: 'Boots', icon: '🥾', mult: 0.7, stats: { WIS: 1, INT: 0.5 } },
  { slot: 'cape', name: 'Cape', icon: '🧣', mult: 0.8, stats: { WIS: 1.5 } },
  { slot: 'gloves', name: 'Gloves', icon: '🧤', mult: 0.6, stats: { STR: 1 } },
  { slot: 'belt', name: 'Belt', icon: '🎗️', mult: 0.6, stats: { VIT: 1 } },
  { slot: 'amulet', name: 'Amulet', icon: '📿', mult: 0.5, stats: { WIS: 1 } },
  { slot: 'ring', name: 'Ring', icon: '💍', mult: 0.4, stats: { INT: 0.5 } },
];
/** jewelry is never sold, only found; it's light on stats and heavy on bonuses */
export const JEWELRY: Slot[] = ['amulet', 'ring'];
/** worn slots (a ring can go on either hand) */
export const EQUIP_SLOTS: EquipSlot[] = ['weapon', 'helmet', 'armor', 'shield', 'boots', 'cape', 'gloves', 'belt', 'amulet', 'ring', 'ring2'];
export const itemSlotOf = (s: EquipSlot): Slot => (s === 'ring2' ? 'ring' : s);
export const equipSlotsOf = (s: Slot): EquipSlot[] => (s === 'ring' ? ['ring', 'ring2'] : [s]);

type ClassSlot = [name: string, icon: string, stats: Partial<Record<StatKey, number>>];
/** each class's take on the 6 slots: names, icons and which stats the gear gives */
const CLASS_GEAR: Record<ClassId, Record<Slot, ClassSlot>> = {
  warrior: {
    weapon: ['Greatsword', '🗡️', { STR: 2 }],
    helmet: ['Warhelm', '⛑️', { STR: 0.5, VIT: 1 }],
    armor: ['Plate', '🛡️', { VIT: 2 }],
    shield: ['Shield', '🔰', { VIT: 1, STR: 1 }],
    boots: ['Greaves', '🥾', { STR: 1, WIS: 0.5 }],
    cape: ['Warcloak', '🧣', { STR: 1, WIS: 0.5 }],
    gloves: ['Gauntlets', '🧤', { STR: 1 }],
    belt: ['Warbelt', '🎗️', { VIT: 1 }],
    amulet: ['Amulet', '📿', { STR: 0.5, WIS: 0.5 }],
    ring: ['Ring', '💍', { STR: 0.5 }],
  },
  mage: {
    weapon: ['Staff', '🪄', { INT: 2 }],
    helmet: ['Wizard Hat', '🎩', { INT: 1.5 }],
    armor: ['Robes', '👘', { INT: 1, VIT: 1 }],
    shield: ['Spellbook', '📖', { INT: 1, WIS: 1 }],
    boots: ['Slippers', '🥿', { INT: 0.5, WIS: 0.5 }],
    cape: ['Mantle', '🧣', { WIS: 1, INT: 0.5 }],
    gloves: ['Gloves', '🧤', { INT: 1 }],
    belt: ['Sash', '🎗️', { INT: 0.5, VIT: 0.5 }],
    amulet: ['Amulet', '📿', { INT: 0.5, WIS: 0.5 }],
    ring: ['Ring', '💍', { INT: 0.5 }],
  },
  druid: {
    weapon: ['Living Staff', '🌿', { VIT: 1, WIS: 1 }],
    helmet: ['Antler Crown', '🦌', { VIT: 1, WIS: 0.5 }],
    armor: ['Hide Armor', '🦺', { VIT: 2 }],
    shield: ['Nature Orb', '🔮', { VIT: 1, WIS: 1 }],
    boots: ['Rootwalkers', '🥾', { VIT: 1 }],
    cape: ['Leaf Cloak', '🍃', { WIS: 1.5 }],
    gloves: ['Wraps', '🧤', { VIT: 0.5, WIS: 0.5 }],
    belt: ['Vine Belt', '🎗️', { VIT: 1 }],
    amulet: ['Talisman', '📿', { WIS: 1 }],
    ring: ['Ring', '💍', { WIS: 0.5 }],
  },
  rogue: {
    weapon: ['Dagger', '🔪', { STR: 1, WIS: 1 }],
    helmet: ['Hood', '🥷', { WIS: 1.5 }],
    armor: ['Leathers', '🦺', { VIT: 1, WIS: 1 }],
    shield: ['Off-hand Dagger', '🗡️', { STR: 1, WIS: 0.5 }],
    boots: ['Soft Boots', '👢', { WIS: 1, INT: 0.5 }],
    cape: ['Shadow Cloak', '🌑', { WIS: 1.5 }],
    gloves: ['Gloves', '🧤', { STR: 0.5, WIS: 0.5 }],
    belt: ['Belt', '🎗️', { STR: 0.5, VIT: 0.5 }],
    amulet: ['Pendant', '📿', { WIS: 0.5, STR: 0.5 }],
    ring: ['Ring', '💍', { STR: 0.5 }],
  },
};

/** slot names/icons/stats for a class (generic adventurer gear when no class) */
export function slotsFor(cls?: ClassId): SlotInfo[] {
  if (!cls) return SLOTS;
  return SLOTS.map((s) => {
    const [name, icon, stats] = CLASS_GEAR[cls][s.slot];
    return { ...s, name, icon, stats };
  });
}
export const slotInfo = (slot: Slot, cls?: ClassId) => slotsFor(cls).find((s) => s.slot === slot)!;

export interface Item {
  id: string;
  slot: Slot;
  name: string;
  tier: number; // visual tier
  price: number;
  level: number;
  stats: Partial<Record<StatKey, number>>;
  legendary?: boolean;
  color: string;
  trim: string;
  glow?: string;
  // instance info (loot system)
  uid?: string;
  rarity?: Rarity;
  plus?: number;
  affixes?: Affix[];
  set?: string;
  /** weapon type index */
  wk?: number;
  /** unique item id */
  uq?: string;
  /** named gear: a color the metal is tinted toward, so it looks unlike plain shop gear */
  tint?: string;
  /** a kept look's shape style, when it can't be worked out from the item itself */
  look?: number;
}

/** per-class tier names + colors, so a druid gets an "Oaken Leaf Cloak", not a "Copper" one */
type Look = { names: string[]; colors?: string[] };
const METAL: Look = { names: TIERS.map((t) => t.name) };
const LOOKS: Record<string, Look> = {
  jewel: {
    names: ['Copper', 'Bronze', 'Silver', 'Jade', 'Amber', 'Golden', 'Sapphire', 'Ruby', 'Emerald', 'Moonstone', 'Runic', 'Starmetal', 'Celestial', 'Voidglass', 'Eternal', 'Abyssal', 'Seraphic', 'Primordial', 'Mythic', 'Ascendant', 'Transcendent'],
    colors: ['#c27a48', '#cd8f3a', '#e6edf4', '#34d399', '#f59e0b', '#f5c542', '#3b82f6', '#e11d48', '#10b981', '#c7d2fe', '#4f7cff', '#a78bfa', '#fff3b0', '#1e1040', '#ffffff', '#14b8a6', '#fda4af', '#ea580c', '#10b981', '#818cf8', '#fde68a'],
  },
  warriorCloth: {
    names: ['Ragged', 'Woolen', "Soldier's", "Sergeant's", "Knight's", 'Crimson', 'Royal', "Champion's", 'Bloodsworn', 'Dragonhide', 'Runic', 'Starwoven', 'Celestial', 'Void', 'Eternal', 'Abyssal', 'Seraphic', 'Primordial', 'Mythic', 'Ascendant', 'Transcendent'],
    colors: ['#5b4636', '#6b5a48', '#7f1d1d', '#8b1d1d', '#1e3a8a', '#991b1b', '#581c87', '#7c2d12', '#4c0519', '#b45309', '#1e40af', '#4c1d95', '#f5f0d0', '#1e1040', '#ffffff', '#115e59', '#9f1239', '#7c2d12', '#065f46', '#3730a3', '#fef3c7'],
  },
  mage: {
    names: ["Apprentice's", 'Novice', "Acolyte's", "Adept's", "Scholar's", 'Enchanted', 'Mystic', 'Arcane', 'Shadowwoven', 'Phoenix', 'Runic', 'Starwoven', 'Celestial', 'Void-touched', 'Eternal', 'Tidesworn', 'Seraphic', 'Primordial', 'Mythweaver', 'Ascendant', 'Transcendent'],
    colors: ['#5b5470', '#4b5563', '#3730a3', '#312e81', '#1e3a8a', '#6d28d9', '#7e22ce', '#0e7490', '#3b2f4a', '#9f1239', '#1d4ed8', '#5b21b6', '#fff3b0', '#1e1040', '#ffffff', '#0f766e', '#be185d', '#9a3412', '#047857', '#4338ca', '#fef3c7'],
  },
  druid: {
    names: ['Sapling', 'Mossy', 'Barkwoven', 'Thornwood', 'Oaken', 'Wildgrowth', 'Sunblessed', 'Moonlit', 'Elderwood', 'Primal', 'Ancient', 'Starbloom', 'Celestial', 'Worldroot', 'Eternal', 'Coralgrown', 'Blossomsworn', 'Primordial', 'Mythwood', 'Ascendant', 'Transcendent'],
    colors: ['#6b5638', '#4d6b2e', '#5b4632', '#3f6212', '#7c5a3c', '#4d7c0f', '#a16207', '#334155', '#3f3122', '#166534', '#365314', '#0f766e', '#fef9c3', '#1e1040', '#ffffff', '#0f766e', '#be123c', '#78350f', '#14532d', '#4c1d95', '#fef3c7'],
  },
  rogue: {
    names: ['Worn', 'Patched', 'Cutpurse', 'Shadowed', 'Silent', 'Blackened', 'Venomous', 'Nightshade', 'Phantom', 'Wraith', 'Umbral', 'Starless', 'Eclipse', 'Void', 'Eternal', 'Riptide', 'Rosethorn', 'Primordial', 'Mythshade', 'Ascendant', 'Transcendent'],
    colors: ['#4b4b4b', '#3f3f46', '#3a3530', '#27272a', '#1f2937', '#18181b', '#14532d', '#3b0764', '#312e81', '#1e1b2e', '#0f172a', '#1e1b4b', '#e2e8f0', '#1e1040', '#ffffff', '#134e4a', '#881337', '#431407', '#052e16', '#1e1b4b', '#fef3c7'],
  },
  rogueBlade: {
    names: ['Rusty', 'Chipped', 'Sharpened', 'Iron', 'Steel', 'Serrated', 'Venomous', 'Mithril', 'Obsidian', 'Wraith', 'Runic', 'Starless', 'Eclipse', 'Void', 'Eternal', 'Abyssal', 'Seraphic', 'Primordial', 'Mythic', 'Ascendant', 'Transcendent'],
  },
};
function lookFor(cls: ClassId | undefined, slot: Slot): Look {
  if (slot === 'amulet' || slot === 'ring') return LOOKS.jewel;
  if (slot === 'gloves' || slot === 'belt') return lookFor(cls, 'armor');
  if (cls === 'warrior') return slot === 'cape' ? LOOKS.warriorCloth : METAL;
  if (cls === 'mage') return LOOKS.mage;
  if (cls === 'druid') return LOOKS.druid;
  if (cls === 'rogue') return slot === 'weapon' || slot === 'shield' ? LOOKS.rogueBlade : LOOKS.rogue;
  return METAL;
}

export function gearItem(slot: Slot, tier: number, cls?: ClassId, wk?: number): Item {
  const s0 = slotInfo(slot, cls);
  const s = slot === 'weapon' && wk ? { ...s0, name: weaponKind(cls, wk).name } : s0;
  const look = lookFor(cls, slot);
  const t = { ...TIERS[tier], name: look.names[tier], color: look.colors?.[tier] ?? TIERS[tier].color };
  const stats: Partial<Record<StatKey, number>> = {};
  for (const [k, v] of Object.entries(s.stats)) stats[k as StatKey] = Math.round(v! * (tier + 1));
  return {
    id: `${slot}:${tier}`,
    slot,
    name: `${t.name} ${s.name}`,
    tier,
    price: Math.round(t.price * s.mult),
    level: t.level,
    stats,
    color: t.color,
    trim: t.trim,
    glow: t.glow,
    wk: slot === 'weapon' ? (wk ?? 0) : undefined,
  };
}

// ---------- bosses ----------
export interface Boss {
  name: string;
  icon: string;
  zone: string;
  hp: number;
  attack: number; // multiplier on damage taken while fighting
  color: string;
  drop: { slot: Slot; name: string };
}

const BOSS_DEFS: [string, string, string, Slot, string][] = [
  ['Slime of Sloth', '🟢', '#4ade80', 'boots', 'Slimewalkers'],
  ['Goblin Procrastinator', '👺', '#84cc16', 'weapon', 'Deadline Dagger'],
  ['The Snooze Bat', '🦇', '#a78bfa', 'cape', 'Nightwing Cloak'],
  ['Murk Toad', '🐸', '#22c55e', 'shield', 'Lilypad Aegis'],
  ['Drowned Scrollkeeper', '📜', '#38bdf8', 'helmet', 'Crown of Lists'],
  ['Kraken of Clutter', '🐙', '#0ea5e9', 'armor', 'Tidewoven Mail'],
  ['Cinder Imp', '😈', '#f97316', 'weapon', 'Emberfang'],
  ['Magma Golem', '🗿', '#ef4444', 'shield', 'Molten Bulwark'],
  ['Phoenix of Burnout', '🐦‍🔥', '#fb923c', 'cape', 'Rebirth Plume'],
  ['Frost Wraith', '👻', '#93c5fd', 'helmet', 'Rimefrost Circlet'],
  ['Yeti of Inertia', '🦍', '#e0f2fe', 'boots', 'Avalanche Treads'],
  ['Glacier Wyrm', '🐉', '#67e8f9', 'armor', 'Wyrmscale Plate'],
  ['Clockwork Distraction', '⚙️', '#fbbf24', 'weapon', 'Gearbreaker'],
  ['The Infinite Feed', '📱', '#f472b6', 'helmet', 'Focus Visor'],
  ['Automaton Prime', '🤖', '#94a3b8', 'shield', 'Cog Aegis'],
  ['Shade of Doubt', '🌑', '#6366f1', 'cape', 'Mantle of Resolve'],
  ['Mire Hag', '🧙', '#a3e635', 'boots', 'Bogstrider Boots'],
  ['Lich of Excuses', '💀', '#c4b5fd', 'armor', 'Phylactery Plate'],
  ['Storm Roc', '🦅', '#60a5fa', 'weapon', 'Thunderbrand'],
  ['Sky Leviathan', '🐋', '#7dd3fc', 'helmet', 'Stormcaller Helm'],
  ['Cloud Titan', '⛈️', '#e2e8f0', 'shield', 'Thunderhead Shield'],
  ['Void Watcher', '👁️', '#ec4899', 'cape', 'Starless Shroud'],
  ['Entropy Serpent', '🐍', '#d946ef', 'boots', 'Riftwalkers'],
  ['The Unmade King', '👑', '#fde047', 'armor', 'Regalia of Discipline'],
  ...EXTRA_BOSSES,
];

export const BOSSES: Boss[] = BOSS_DEFS.map(([name, icon, color, slot, dropName], i) => ({
  name,
  icon,
  color,
  zone: ZONE_NAMES[Math.floor(i / 3)],
  // the first bosses are lighter so a new hero can win their first fight on day one
  hp: Math.round(325 * Math.pow(i + 1, 1.45) * ([0.4, 0.65, 0.85][i] ?? 1)),
  attack: 1 + i * 0.05,
  drop: { slot, name: dropName },
}));

/** endless scaling bosses after the chain */
export function bossAt(i: number): Boss {
  if (i < BOSSES.length) return BOSSES[i];
  const base = BOSSES[i % BOSSES.length];
  const cycle = Math.floor(i / BOSSES.length);
  return {
    ...base,
    name: `${base.name} ${['', 'II', 'III', 'IV', 'V', 'VI'][Math.min(5, cycle)] || '∞'}`.trim(),
    zone: `Echoes of ${base.zone}`,
    hp: Math.round(325 * Math.pow(i + 1, 1.45)),
    attack: base.attack + cycle * 0.3,
  };
}

export function legendaryItem(bossIdx: number, cls?: ClassId): Item {
  const b = bossAt(bossIdx);
  // the first 36 keep their original tiers; Act II bosses step through the new tiers
  const tier = bossIdx < 36 ? Math.min(14, Math.floor(bossIdx * 0.6) + 1) : Math.min(TIERS.length - 1, 15 + Math.floor((bossIdx - 36) / 3));
  const s = slotInfo(b.drop.slot, cls);
  const stats: Partial<Record<StatKey, number>> = {};
  for (const [k, v] of Object.entries(s.stats)) stats[k as StatKey] = Math.round(v! * (tier + 1) + 3 + bossIdx * 0.3);
  return {
    id: `leg:${bossIdx}`,
    slot: b.drop.slot,
    name: bossIdx >= BOSSES.length ? `${b.drop.name} +${Math.floor(bossIdx / BOSSES.length)}` : b.drop.name,
    tier,
    price: 0,
    level: 1,
    stats,
    legendary: true,
    color: b.color,
    trim: '#fde68a',
    glow: b.color,
    tint: b.color,
  };
}

/** a gear instance as a displayable item: rarity scales stats, +N upgrades add 10% each */
// named gear styles: a color theme from words in the item's name
const STYLE_WORDS: [RegExp, string][] = [
  [/ember|cinder|fire|flame|scorch|magma|lava|ash|forge|burn|blaze|sun|dawn/i, '#e2622b'],
  [/frost|rime|ice|snow|glacier|winter|cold|thaw|shiver/i, '#7cc4e8'],
  [/tide|sea|wave|salt|coral|pearl|barnacle|drift|anchor|harbor|whale|leviathan|riptide|siren/i, '#2bb5a8'],
  [/void|rift|null|entropy|starless|abyss|hunger/i, '#c03ab0'],
  [/star|comet|astral|nebula|night|moon|cosmic|galaxy|orbit|dream|sleep|wake/i, '#8b6ff0'],
  [/thorn|moss|vine|root|leaf|bloom|petal|rose|briar|wild|grove|seed|growth|mycel/i, '#5fae3a'],
  [/gold|king|crown|royal|sovereign|signet|regal|gilded|throne|sigil|admiral/i, '#e0b13a'],
  [/shadow|shade|dusk|doubt|witch|hag|hex|lich|phylactery|veil|fog|mire/i, '#5b5bd6'],
  [/storm|thunder|gale|sky|cloud|wind|feather|roc|talon/i, '#5aa8e8'],
  [/dragon|wyrm|wyvern|drake|scale|fang|ashfang|brood/i, '#c43a3a'],
  [/crystal|prism|geode|facet|mirror|refract|gem|diamond/i, '#3fd3e0'],
  [/gear|cog|clock|spring|piston|brass|engine|ratchet|tinker|alloy|chassis/i, '#c8a050'],
  [/sand|dune|hour|mirage|sphinx|scarab|pharaoh|desert/i, '#d9a441'],
  [/slime|goblin|bog|toad|lily|swamp|murk/i, '#7aa83a'],
  [/ink|quill|scroll|tome|archiv|page|footnote|draft|book|index|catalog/i, '#4a6fd0'],
];
export function styleColor(name: string): string | undefined {
  for (const [re, c] of STYLE_WORDS) if (re.test(name)) return c;
  return undefined;
}
const hueOf = (s: string) => {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  const hue = h % 360;
  // a muted color from a hue
  const f = (n: number) => {
    const k = (n + hue / 30) % 12;
    const v = 0.55 - 0.32 * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    return Math.round(v * 255).toString(16).padStart(2, '0');
  };
  return `#${f(0)}${f(8)}${f(4)}`;
};

export function instItem(g: GearInst, cls?: ClassId): Item {
  const base = g.leg !== undefined ? legendaryItem(g.leg, cls) : gearItem(g.slot, g.tier, cls, g.wk);
  const mult = RARITY[g.rarity].statMult * (1 + plusEff(g.plus) * 0.1);
  const stats: Partial<Record<StatKey, number>> = {};
  for (const [k, v] of Object.entries(base.stats)) stats[k as StatKey] = Math.max(1, Math.round(v! * mult));
  const set = setById(g.set);
  const u = uniqueById(g.uq);
  const bd = lootById(g.bd);
  const name = u ? u.name : bd ? bd.name : g.leg !== undefined ? base.name : set ? `${set.prefix} ${base.name}` : base.name;
  return {
    ...base,
    ...(u ? { color: u.color, trim: '#fde68a', glow: u.color, uq: u.id, tint: u.color } : bd ? { color: styleColor(bd.name) ?? hueOf(bd.name), tint: styleColor(bd.name) ?? hueOf(bd.name) } : set ? (() => {
          // zone sets wear their land's color; class sets their class's
          const c = set.zone !== undefined ? ZONES[set.zone].color : classInfo(set.cls)?.color;
          return { color: c ?? base.color, tint: c };
        })() : {}),
    id: g.uid,
    uid: g.uid,
    name: g.plus ? `${name} +${g.plus}` : name,
    stats,
    rarity: g.rarity,
    plus: g.plus,
    affixes: g.affixes,
    set: g.set,
    legendary: g.rarity === 'legendary' || base.legendary,
    glow: u ? u.color : (base.glow ?? (g.rarity === 'epic' || g.rarity === 'legendary' ? RARITY[g.rarity].color : undefined)),
  };
}

/** resolve an equipped/preview ref: a gear-instance uid, or a base id like "weapon:3" / "leg:2" */
export function resolveItem(h: Hero, ref: string | undefined, cls = h.cls): Item | undefined {
  if (!ref) return undefined;
  const g = h.inventory?.find((x) => x.uid === ref);
  if (g) return instItem(g, cls);
  return /^(\w+:\d+|leg:\d+)$/.test(ref) ? itemById(ref, cls) : undefined;
}
export const equippedGear = (h: Hero): GearInst[] =>
  Object.values(h.equipped)
    .map((u) => h.inventory?.find((x) => x.uid === u))
    .filter((x): x is GearInst => !!x);

/** an owned item, shaped by the hero's class (same ids, so gear carries over when changing class) */
export function itemById(id: string | undefined, cls?: ClassId): Item | undefined {
  if (!id) return undefined;
  if (id.startsWith('leg:')) return legendaryItem(Number(id.slice(4)), cls);
  const [slot, tier] = id.split(':');
  return gearItem(slot as Slot, Number(tier), cls);
}

export function totalStats(h: Hero): Record<StatKey, number> {
  const out: Record<StatKey, number> = { STR: 0, INT: 0, VIT: 0, WIS: 0 };
  for (const k of Object.keys(out) as StatKey[]) out[k] = h.stats[k] + h.trained[k];
  for (const [k, v] of Object.entries(classStatBonus(h))) out[k as StatKey] += v!;
  for (const id of Object.values(h.equipped)) {
    const it = resolveItem(h, id);
    if (!it) continue;
    for (const [k, v] of Object.entries(it.stats)) out[k as StatKey] += v!;
  }
  for (const g of equippedGear(h))
    for (const gid of g.gems ?? []) {
      const gem = gid ? parseGem(gid) : undefined;
      if (gem?.info.stat) out[gem.info.stat] += gem.info.values[gem.q];
    }
  return out;
}

/** how built-up the hero's body looks for a stat: only earned points (level-ups + training) count, not gear */
export const BODY_STEPS = [0, 3, 7, 13, 21, 32];
export const BODY_MAX = BODY_STEPS.length - 1;
export function bodyStage(h: Hero, k: StatKey) {
  const v = h.stats[k] + h.trained[k];
  let s = 0;
  BODY_STEPS.forEach((t, i) => v >= t && (s = i));
  return s;
}
export const BODY_MSG: Record<StatKey, string> = {
  STR: '💪 Your hero is getting more muscular!',
  INT: '🔮 More arcane runes circle your hero!',
  VIT: '❤️ Your hero’s life aura grows stronger!',
  WIS: '🦉 Your owl companion grows wiser!',
};

/** overall power rating: compared against each zone's recommended power */
export function heroPower(h: Hero) {
  const st = totalStats(h);
  return Math.round(h.level * 3 + st.STR + st.INT + st.VIT + st.WIS);
}

export const maxHp = (h: Hero) => 50 + h.level * 2 + totalStats(h).VIT * 5;
export const critChance = (h: Hero) => Math.min(0.3, 0.03 + totalStats(h).WIS * 0.004);
/** VIT part of damage reduction (talents/gear/skills add on top: see effects.armorTotal) */
export const damageReduction = (h: Hero) => Math.min(0.6, totalStats(h).VIT * 0.008);

// ---------- achievements ----------
export interface AchCtx {
  level: number;
  goodMinutes: number;
  badFreeDays: number;
  tasksDone: number;
  habitBestStreak: number;
  habitChecks: number;
  notes: number;
  deeds: number;
  bosses: number;
  gold: number;
  ownedCount: number;
  longestSession: number;
  elites?: number;
  adventures?: number;
  heroics?: number;
}

export const ACHIEVEMENTS: { id: string; name: string; desc: string; icon: string; test: (c: AchCtx) => boolean }[] = [
  { id: 'first-session', name: 'First Steps', desc: 'Log your first good activity', icon: '👣', test: (c) => c.goodMinutes > 0 },
  { id: 'good-10h', name: 'Ten Hours In', desc: '10 hours of good activities', icon: '⏳', test: (c) => c.goodMinutes >= 600 },
  { id: 'good-50h', name: 'Dedicated', desc: '50 hours of good activities', icon: '🔥', test: (c) => c.goodMinutes >= 3000 },
  { id: 'good-100h', name: 'Centurion', desc: '100 hours of good activities', icon: '🏛️', test: (c) => c.goodMinutes >= 6000 },
  { id: 'good-500h', name: 'Mastery Path', desc: '500 hours of good activities', icon: '🗻', test: (c) => c.goodMinutes >= 30000 },
  { id: 'good-1000h', name: 'Thousand Hours', desc: '1000 hours of good activities', icon: '🌌', test: (c) => c.goodMinutes >= 60000 },
  { id: 'long-session', name: 'Deep Work', desc: 'A single good session of 2+ hours', icon: '🧘', test: (c) => c.longestSession >= 120 },
  { id: 'task-1', name: 'Checked Off', desc: 'Complete a task', icon: '✅', test: (c) => c.tasksDone >= 1 },
  { id: 'task-25', name: 'Getting Things Done', desc: 'Complete 25 tasks', icon: '📋', test: (c) => c.tasksDone >= 25 },
  { id: 'task-100', name: 'Taskmaster', desc: 'Complete 100 tasks', icon: '🏆', test: (c) => c.tasksDone >= 100 },
  { id: 'task-500', name: 'Unstoppable', desc: 'Complete 500 tasks', icon: '🚀', test: (c) => c.tasksDone >= 500 },
  { id: 'streak-3', name: 'Warming Up', desc: '3-day habit streak', icon: '🌱', test: (c) => c.habitBestStreak >= 3 },
  { id: 'streak-7', name: 'One Week Strong', desc: '7-day habit streak', icon: '🌿', test: (c) => c.habitBestStreak >= 7 },
  { id: 'streak-30', name: 'Monthly Ritual', desc: '30-day habit streak', icon: '🌳', test: (c) => c.habitBestStreak >= 30 },
  { id: 'streak-100', name: 'Iron Discipline', desc: '100-day habit streak', icon: '⛓️', test: (c) => c.habitBestStreak >= 100 },
  { id: 'streak-365', name: 'Year of Will', desc: '365-day habit streak', icon: '👑', test: (c) => c.habitBestStreak >= 365 },
  { id: 'habit-100', name: 'Creature of Habit', desc: '100 habit check-ins', icon: '📅', test: (c) => c.habitChecks >= 100 },
  { id: 'note-10', name: 'Idea Machine', desc: 'Jot down 10 notes', icon: '💡', test: (c) => c.notes >= 10 },
  { id: 'note-100', name: 'Archivist', desc: 'Jot down 100 notes', icon: '🗃️', test: (c) => c.notes >= 100 },
  { id: 'deed-1', name: 'Good Interrupt', desc: 'Do a deed on a break timer', icon: '⏰', test: (c) => c.deeds >= 1 },
  { id: 'deed-50', name: 'Habitual Hero', desc: '50 deeds on breaks', icon: '🦸', test: (c) => c.deeds >= 50 },
  { id: 'deed-250', name: 'Kindness Engine', desc: '250 deeds on breaks', icon: '♾️', test: (c) => c.deeds >= 250 },
  { id: 'lvl-5', name: 'Level 5', desc: 'Reach level 5', icon: '⭐', test: (c) => c.level >= 5 },
  { id: 'lvl-10', name: 'Level 10', desc: 'Reach level 10', icon: '🌟', test: (c) => c.level >= 10 },
  { id: 'lvl-25', name: 'Level 25', desc: 'Reach level 25', icon: '💫', test: (c) => c.level >= 25 },
  { id: 'lvl-50', name: 'Level 50', desc: 'Reach level 50', icon: '✨', test: (c) => c.level >= 50 },
  { id: 'lvl-100', name: 'Level 100', desc: 'Reach level 100', icon: '🌠', test: (c) => c.level >= 100 },
  { id: 'lvl-150', name: 'Level 150', desc: 'Reach level 150', icon: '☄️', test: (c) => c.level >= 150 },
  { id: 'lvl-200', name: 'Level 200', desc: 'Reach the level cap', icon: '🌅', test: (c) => c.level >= 200 },
  { id: 'adv-10', name: 'Adventurer', desc: 'Finish 10 adventures', icon: '🗺️', test: (c) => (c.adventures ?? 0) >= 10 },
  { id: 'adv-50', name: 'Seasoned Adventurer', desc: 'Finish 50 adventures', icon: '🧭', test: (c) => (c.adventures ?? 0) >= 50 },
  { id: 'elite-1', name: 'Elite Slayer', desc: 'Defeat a rare elite at the end of an adventure', icon: '⚠️', test: (c) => (c.elites ?? 0) >= 1 },
  { id: 'elite-10', name: 'Elite Hunter', desc: 'Defeat 10 rare elites', icon: '🎯', test: (c) => (c.elites ?? 0) >= 10 },
  { id: 'heroic-1', name: 'Heroic', desc: 'Clear a dungeon on Heroic', icon: '🔥', test: (c) => (c.heroics ?? 0) >= 1 },
  { id: 'heroic-10', name: 'Unbreakable', desc: 'Clear 10 Heroic dungeons', icon: '🌋', test: (c) => (c.heroics ?? 0) >= 10 },
  { id: 'elite-50', name: 'Bane of Champions', desc: 'Defeat 50 rare elites', icon: '💀', test: (c) => (c.elites ?? 0) >= 50 },
  { id: 'boss-1', name: 'Boss Slayer', desc: 'Defeat your first boss', icon: '⚔️', test: (c) => c.bosses >= 1 },
  { id: 'boss-6', name: 'Zone Clearer', desc: 'Defeat 6 bosses', icon: '🗺️', test: (c) => c.bosses >= 6 },
  { id: 'boss-24', name: 'Saga Complete', desc: 'Defeat The Unmade King', icon: '🐲', test: (c) => c.bosses >= 24 },
  { id: 'boss-36', name: 'End of the World', desc: 'Defeat The Excuse King in the Last Citadel', icon: '🏰', test: (c) => c.bosses >= 36 },
  { id: 'boss-42', name: 'Beyond the Map', desc: 'Defeat The Hourglass Tyrant in the Mirage Dunes', icon: '🏜️', test: (c) => c.bosses >= 42 },
  { id: 'boss-48', name: 'Good Enough', desc: 'Defeat The Endless Revision in the Gilded Foundry', icon: '⚖️', test: (c) => c.bosses >= 48 },
  { id: 'boss-54', name: 'Who You Became', desc: 'Defeat Your Old Self atop the Dawnspire', icon: '🌄', test: (c) => c.bosses >= 54 },
  { id: 'gold-1000', name: 'Treasure Hoard', desc: 'Hold 1000 gold', icon: '💰', test: (c) => c.gold >= 1000 },
  { id: 'gear-6', name: 'Fully Kitted', desc: 'Own 6 pieces of gear', icon: '🎽', test: (c) => c.ownedCount >= 6 },
  { id: 'gear-30', name: 'Collector', desc: 'Own 30 pieces of gear', icon: '🧳', test: (c) => c.ownedCount >= 30 },
  { id: 'clean-7', name: 'Clean Week', desc: '7 days with no bad-activity time', icon: '🕊️', test: (c) => c.badFreeDays >= 7 },
];

export const MILESTONES_H = [1, 5, 10, 25, 50, 100, 250, 500, 1000, 2500, 5000];

export const DEFAULT_DEEDS = [
  ['💪', '10 push-ups'],
  ['💧', 'Drink a glass of water'],
  ['🍎', 'Eat something healthy'],
  ['🧘', 'Stretch for 2 minutes'],
  ['🌬️', '10 deep breaths'],
  ['🚶', 'Walk around / step outside'],
  ['🧹', 'Tidy one thing'],
  ['🦵', '10 squats'],
  ['👀', 'Look away from screens for 1 min'],
];

export const ACTIVITY_COLORS = ['#22c55e', '#06b6d4', '#8b5cf6', '#f59e0b', '#ec4899', '#3b82f6', '#14b8a6', '#ef4444', '#f97316', '#a3a3a3'];

/** stat-training points per action (TRAIN_PER_POINT per stat point). Tracked time trains 1 per minute. */
export const TRAIN = {
  task: { trivial: 3, easy: 5, medium: 8, hard: 12 } as Record<Difficulty, number>,
  subtask: 2,
  habit: 8,
  note: 1,
};

const STAT_WORDS: [StatKey, RegExp][] = [
  ['STR', /\b(gym|work ?out|exercise|run|running|jog|lift|weights?|push[- ]?ups?|squats?|plank|pull[- ]?ups?|sit[- ]?ups?|crunch|lunges?|burpees?|jumping jacks?|dips?|curls?|deadlift|bench|kettlebell|walk|hike|bike|cycl|swim|sport|yard|mow|move|lift|carry|chores?|clean|tidy|vacuum|laundry|dishes|stairs|steps)/i],
  ['INT', /\b(study|homework|learn|read|book|code|coding|program|write|essay|research|course|class|lecture|practice|duolingo|language|exam|test|project|report)/i],
  ['VIT', /\b(sleep|bed|water|drink|eat|meal|cook|veg|fruit|vitamin|meds?|medicine|doctor|dentist|health|shower|teeth|floss|skin|stretch|nap|rest)/i],
  ['WIS', /\b(meditat|journal|reflect|pray|gratitude|budget|bills?|pay|bank|plan|schedule|call|email|text|mom|dad|family|friend|breathe|breath|look away|screen|declutter|organi[sz]e)/i],
];
/** best-guess stat for a task/habit/good thing from its text */
export function guessStat(text: string, fallback: StatKey): StatKey {
  for (const [k, re] of STAT_WORDS) if (re.test(text)) return k;
  return fallback;
}

/** total stat points an item gives */
export const itemPower = (it?: Item) => (it ? Object.values(it.stats).reduce((a, b) => a + (b ?? 0), 0) : 0);

/** how much a piece of gear is worth keeping: stats, plus a nudge for rarity, bonuses and set membership */
export function gearScore(g: GearInst, cls?: ClassId) {
  return itemPower(instItem(g, cls)) + RARITIES.indexOf(g.rarity) * 4 + g.affixes.length * 3 + (g.set ? 6 : 0) + (g.leg !== undefined ? 10 : 0) + (g.bd ? 8 + (g.rq ?? 0) / 20 : 0) + (g.gems?.length ?? 0) * 3;
}

/** a no-brainer swap: more stats, no rarer, keeps set/legendary status (so bonuses aren't thrown away) */
export function isClearUpgrade(g: GearInst, cur: GearInst | undefined, cls?: ClassId) {
  if (!cur) return true;
  if (RARITIES.indexOf(g.rarity) < RARITIES.indexOf(cur.rarity)) return false;
  if (cur.set && g.set !== cur.set) return false;
  if (cur.leg !== undefined && g.leg === undefined) return false;
  if (cur.bd && g.bd !== cur.bd) return false;
  if (cur.uq && g.uq !== cur.uq) return false;
  if (g.affixes.length < cur.affixes.length) return false;
  if ((g.gems?.length ?? 0) < (cur.gems?.length ?? 0)) return false;
  if (cur.bd && g.bd === cur.bd && (g.rq ?? 0) < (cur.rq ?? 0)) return false;
  return itemPower(instItem(g, cls)) > itemPower(instItem(cur, cls));
}

/** display color for an item's name: uniques are orange, everything else by rarity */
export const gearColor = (g: GearInst) => (g.uq ? UNIQUE_COLOR : RARITY[g.rarity].color);

/** what's worn in a gear piece's slot, for comparisons (for rings: the weaker ring, or nothing if a finger is free) */
export function wornFor(h: Hero, slot: Slot, cls = h.cls): GearInst | undefined {
  const inv = h.inventory ?? [];
  const worn = equipSlotsOf(slot).map((s) => inv.find((x) => x.uid === h.equipped[s]));
  if (worn.some((w) => !w)) return undefined;
  return worn.sort((a, b) => itemPower(instItem(a!, cls)) - itemPower(instItem(b!, cls)))[0];
}
export interface GearSwap { at: EquipSlot; cur?: GearInst; next: GearInst }
/** stronger pieces waiting in the bag, best one per slot. Slots where the worn piece is locked are left alone. */
export function upgradesFor(h: Hero, locks: string[] = []): GearSwap[] {
  const inv = h.inventory ?? [];
  const worn = new Set(Object.values(h.equipped));
  const power = (g?: GearInst) => (g ? itemPower(instItem(g, h.cls)) : 0);
  const out: GearSwap[] = [];
  for (const slot of new Set(inv.map((g) => g.slot))) {
    const spare = inv.filter((g) => g.slot === slot && !worn.has(g.uid)).sort((a, b) => power(b) - power(a) || gearScore(b, h.cls) - gearScore(a, h.cls));
    // rings: the best spare goes against the weaker finger first
    const places = equipSlotsOf(slot)
      .map((at) => ({ at, cur: inv.find((g) => g.uid === h.equipped[at]) }))
      .filter((x) => !x.cur || !locks.includes(x.cur.uid))
      .sort((a, b) => power(a.cur) - power(b.cur));
    places.forEach((x, i) => {
      if (spare[i] && power(spare[i]) > power(x.cur)) out.push({ ...x, next: spare[i] });
    });
  }
  return out.sort((a, b) => EQUIP_SLOTS.indexOf(a.at) - EQUIP_SLOTS.indexOf(b.at));
}
/** spare gear no stronger than what's worn in its slot; locked pieces and ones saved in a loadout are left out */
export function outgrownGear(h: Hero, locks: string[] = []): GearInst[] {
  const keep = new Set([...locks, ...Object.values(h.equipped), ...(h.loadouts ?? []).flatMap((l) => Object.values(l.eq))]);
  return (h.inventory ?? [])
    .filter((g) => {
      if (keep.has(g.uid)) return false;
      const cur = wornFor(h, g.slot);
      return !!cur && itemPower(instItem(g, h.cls)) <= itemPower(instItem(cur, h.cls));
    })
    .sort((a, b) => gearScore(a, h.cls) - gearScore(b, h.cls));
}
/** where a piece would go when equipped: its slot, or for rings the free/weaker finger */
export function placeFor(h: Hero, g: GearInst): EquipSlot {
  if (g.slot !== 'ring') return g.slot;
  if (!h.equipped.ring) return 'ring';
  if (!h.equipped.ring2) return 'ring2';
  const w = wornFor(h, 'ring');
  return w && h.equipped.ring2 === w.uid ? 'ring2' : 'ring';
}

/** collection keys a piece unlocks: its set piece / unique / boss legendary, and its look (for transmog) */
export function foundKeys(g: GearInst): string[] {
  const out: string[] = [];
  if (g.set) out.push(`set:${g.set}:${g.slot}`);
  // named and rare pieces have their own shape and colors, so their exact look is kept too
  if (g.leg === undefined) {
    const ref = g.uq ? `u.${g.uq}` : g.bd ? `b.${g.bd}` : g.set ? `s.${g.set}` : RARITIES.indexOf(g.rarity) >= 2 ? `r.${styleOf(g.uid)}` : undefined;
    if (ref) out.push(`lk:${g.slot}:${g.tier}:${g.slot === 'weapon' ? (g.wk ?? 0) : 0}:${ref}${g.rarity === 'legendary' ? ':L' : ''}`);
  }
  if (g.uq) out.push(`uq:${g.uq}`);
  else if (g.leg !== undefined) out.push(`leg:${g.leg}`);
  else {
    if (g.bd) out.push(`bd:${g.bd}`);
    out.push(`look:${g.slot}:${g.tier}:${g.slot === 'weapon' ? (g.wk ?? 0) : 0}`);
  }
  return out;
}
/** looks you can transmog a slot to */
export function looksFor(h: Hero, slot: Slot): string[] {
  const found = h.found ?? [];
  // set and boss pieces found before exact looks were kept: shown at a middle tier
  const exact = new Set(found.filter((k) => k.startsWith(`lk:${slot}:`)).map((k) => k.split(':')[4]));
  return found.filter((k) => {
    if (k.startsWith('lk:')) return k.split(':')[1] === slot;
    if (k.startsWith('set:')) return k.split(':')[2] === slot && !exact.has(`s.${k.split(':')[1]}`);
    if (k.startsWith('bd:')) return lootById(k.slice(3))?.slot === slot && !exact.has(`b.${k.slice(3)}`);
    if (k.startsWith('look:')) return k.split(':')[1] === slot;
    if (k.startsWith('uq:')) return uniqueById(k.slice(3))?.slot === slot && !exact.has(`u.${k.slice(3)}`);
    if (k.startsWith('leg:')) return bossAt(Number(k.slice(4))).drop.slot === slot;
    return false;
  });
}
/** a base item dressed as a unique (u.<id>), a set piece (s.<id>), a boss's loot (b.<id>) or a rare piece's shape (r.<style>) */
function namedLook(base: Item, ref: string): Item {
  const [t, id] = [ref[0], ref.slice(2)];
  if (t === 'u') {
    const u = uniqueById(id);
    return u ? { ...base, name: u.name, color: u.color, trim: '#fde68a', glow: u.color, uq: u.id, tint: u.color } : base;
  }
  if (t === 'b') {
    const l = lootById(id);
    if (!l) return base;
    const c = styleColor(l.name) ?? hueOf(l.name);
    return { ...base, name: l.name, color: c, tint: c, legendary: l.rare || undefined };
  }
  if (t === 's') {
    const set = setById(id);
    if (!set) return base;
    const c = set.zone !== undefined ? ZONES[set.zone].color : classInfo(set.cls)?.color;
    return { ...base, name: `${set.prefix} ${base.name}`, color: c ?? base.color, tint: c, set: id };
  }
  return { ...base, look: Number(id) };
}
/** a look key as a displayable item (colors/weapon type only matter) */
export function lookItem(key: string | undefined, cls?: ClassId): Item | undefined {
  if (!key) return undefined;
  const [kind, a, b, c, ref, leg] = key.split(':');
  if (kind === 'lk') {
    const it = namedLook(gearItem(a as Slot, Number(b), cls, Number(c) || undefined), ref);
    return leg ? { ...it, legendary: true } : it;
  }
  if (kind === 'set') return namedLook(gearItem(b as Slot, 8, cls), `s.${a}`);
  if (kind === 'bd') {
    const l = lootById(a);
    return l && namedLook(gearItem(l.slot, 8, cls), `b.${a}`);
  }
  if (kind === 'look') return gearItem(a as Slot, Number(b), cls, Number(c) || undefined);
  if (kind === 'leg') return legendaryItem(Number(a), cls);
  if (kind === 'uq') {
    const u = uniqueById(a);
    if (!u) return undefined;
    return { ...gearItem(u.slot, 8, cls), name: u.name, color: u.color, trim: '#fde68a', glow: u.color, uq: u.id, tint: u.color };
  }
  return undefined;
}

/** the next level-up gift, for "something to aim for" hints */
export function nextLevelGift(level: number): { at: number; text: string } | undefined {
  if (level >= MAX_LEVEL) return undefined;
  const at = Math.min(MAX_LEVEL, (Math.floor(level / 5) + 1) * 5);
  const ct = at >= 100 ? 3 : at >= 50 ? 2 : at >= 20 ? 1 : 0;
  const tier = at % 25 === 0 ? Math.min(3, ct + 1) : ct;
  const chest = ['Wooden', 'Silver', 'Gold', 'Epic'][tier] + ' Chest';
  return { at, text: at % 25 === 0 ? `${chest} + a legendary item` : at % 10 === 0 ? `${chest} + an epic item` : chest };
}
