// Uniques: named items with fixed special powers. Each one drops only in its home zone (rare: epic-or-better drops, dungeon bosses, epic chests).
import type { Slot } from './types';
import type { Affix } from './gear';

export interface Unique {
  id: string;
  name: string;
  slot: Slot;
  zone: number;
  icon: string;
  color: string;
  flavor: string;
  /** fixed powers (upgrades raise them like normal bonuses) */
  fx: Affix[];
}

export const UNIQUE_COLOR = '#fb923c';

type U = [id: string, name: string, slot: Slot, zone: number, icon: string, color: string, flavor: string, fx: Affix[]];
const L: U[] = [
  // 0 Mossy Hollow
  ['early-riser', 'Ring of the Early Riser', 'ring', 0, '🌅', '#fbbf24', 'The sun is up. So are you.', [{ k: 'xp', v: 30, when: 'morning' }]],
  ['acorn', 'Acorn Amulet', 'amulet', 0, '🌰', '#a16207', 'Small things grow.', [{ k: 'mats', v: 20 }, { k: 'petxp', v: 25 }]],
  ['moss-treads', 'Barefoot Moss Treads', 'boots', 0, '🍃', '#4ade80', 'Quiet steps, every single day.', [{ k: 'xp', v: 12, src: 'habit' }, { k: 'armor', v: 4 }]],
  ['clover', 'Four-Leaf Charm', 'amulet', 0, '🍀', '#22c55e', 'Luck favors the busy.', [{ k: 'loot', v: 20 }, { k: 'gold', v: 10 }]],
  // 1 Sunken Ruins
  ['tide-belt', 'Belt of Rising Tides', 'belt', 1, '🌊', '#38bdf8', 'Every coin lifts all boats.', [{ k: 'gold', v: 20 }, { k: 'loot', v: 10 }]],
  ['scribe-gloves', "Scribe's Inkstained Gloves", 'gloves', 1, '🖋️', '#1e3a8a', 'Write it down. Cross it off.', [{ k: 'xp', v: 15, src: 'task' }, { k: 'xp', v: 10, src: 'note' }]],
  ['drowned-crown', 'The Drowned Crown', 'helmet', 1, '👑', '#0ea5e9', 'Once worn by a king of lists.', [{ k: 'dungeon', v: 20 }, { k: 'boss', v: 10 }]],
  ['angler-ring', 'Ring of the Patient Angler', 'ring', 1, '🎣', '#7dd3fc', 'Little catches add up.', [{ k: 'xp', v: 15, src: 'deed' }]],
  // 2 Ashen Peaks
  ['ember-heart', 'Ember Heart', 'amulet', 2, '❤️‍🔥', '#f97316', 'It beats faster in a fight.', [{ k: 'crit', v: 4 }, { k: 'boss', v: 15 }]],
  ['procrastinators-bane', "Procrastinator's Bane", 'weapon', 2, '⚔️', '#ef4444', 'Forged to cut "later" in half.', [{ k: 'xp', v: 20, src: 'task' }, { k: 'gold', v: 15 }]],
  ['cinder-cloak', 'Cloak of Cinders', 'cape', 2, '🧥', '#7c2d12', 'Banked embers never go out.', [{ k: 'bank', v: 25 }, { k: 'armor', v: 4 }]],
  ['smith-gauntlets', "Smith's Gauntlets", 'gloves', 2, '🔨', '#9a3412', 'Every action leaves something useful behind.', [{ k: 'mats', v: 30 }]],
  // 3 Frostveil
  ['cold-focus', 'Band of Cold Focus', 'ring', 3, '🧊', '#93c5fd', 'Still mind, steady timer.', [{ k: 'xp', v: 12, src: 'timer' }, { k: 'cdr', v: 8 }]],
  ['yeti-girdle', 'Yeti-hide Girdle', 'belt', 3, '🦍', '#e0f2fe', 'Warm, heavy, impossible to knock over.', [{ k: 'armor', v: 8 }, { k: 'xp', v: 8, src: 'habit' }]],
  ['workday-helm', 'Helm of the Long Week', 'helmet', 3, '⛑️', '#bae6fd', 'Monday to Friday, no excuses.', [{ k: 'xp', v: 15, when: 'weekday' }]],
  // 4 Clockwork City
  ['pocketwatch', 'Gilded Pocketwatch', 'amulet', 4, '⌚', '#fbbf24', 'Time is on your side now.', [{ k: 'cdr', v: 15 }, { k: 'bank', v: 20 }]],
  ['perpetual-ring', 'Ring of Perpetual Motion', 'ring', 4, '⚙️', '#94a3b8', 'It never stops turning.', [{ k: 'mobs', v: 25 }, { k: 'xp', v: 6 }]],
  ['tinker-grips', "Tinker's Grips", 'gloves', 4, '🔧', '#64748b', 'Pick any lock, open any door.', [{ k: 'dungeon', v: 25 }]],
  // 5 Shadowmere
  ['night-owl', 'Night Owl Pendant', 'amulet', 5, '🦉', '#6366f1', 'Some of us do our best work late.', [{ k: 'xp', v: 30, when: 'night' }]],
  ['shadowsilk', 'Shadowsilk Wraps', 'gloves', 5, '🧤', '#312e81', 'Woven from your Shadow’s own cloak.', [{ k: 'light', v: 25 }]],
  ['duskblade', 'Duskblade', 'weapon', 5, '🗡️', '#4c1d95', 'Cuts deepest when it matters.', [{ k: 'boss', v: 20 }, { k: 'crit', v: 3 }]],
  // 6 Skyreach
  ['featherfall', 'Featherfall Boots', 'boots', 6, '🪶', '#e0f2fe', 'Cover ground like the wind.', [{ k: 'mobs', v: 30 }, { k: 'loot', v: 10 }]],
  ['open-skies', 'Signet of Open Skies', 'ring', 6, '☁️', '#7dd3fc', 'Weekends were made for adventures.', [{ k: 'xp', v: 20, when: 'weekend' }]],
  ['storm-sash', "Stormcaller's Sash", 'belt', 6, '⚡', '#60a5fa', 'Lightning strikes twice.', [{ k: 'crit', v: 5 }]],
  // 7 The Void Gate
  ['void-heart', 'Heart of the Void', 'amulet', 7, '🖤', '#ec4899', 'An emptiness that fills you up.', [{ k: 'xp', v: 12 }]],
  ['riftstep', 'Riftstep Sandals', 'boots', 7, '🌀', '#d946ef', 'One step, three floors down.', [{ k: 'dungeon', v: 30 }, { k: 'mobs', v: 15 }]],
  ['null-ward', 'The Null Ward', 'shield', 7, '🛡️', '#a21caf', 'Nothing gets through. Not even doubt.', [{ k: 'armor', v: 12 }, { k: 'light', v: 15 }]],
  // 8 Crystal Depths
  ['living-geode', 'Living Geode', 'ring', 8, '🪨', '#a78bfa', 'It grows crystals while you work.', [{ k: 'mats', v: 40 }]],
  ['prismweave', 'Prismweave Gloves', 'gloves', 8, '🌈', '#f0abfc', 'Everything you touch glitters.', [{ k: 'loot', v: 30 }, { k: 'gold', v: 10 }]],
  ['clarity-crown', 'Crown of Clarity', 'helmet', 8, '💠', '#67e8f9', 'See the next step clearly.', [{ k: 'xp', v: 18, src: 'task' }, { k: 'xp', v: 18, src: 'habit' }]],
  // 9 Dragonspine
  ['dragonheart', 'Dragonheart Amulet', 'amulet', 9, '🐲', '#dc2626', 'Still warm.', [{ k: 'boss', v: 30 }, { k: 'xp', v: 8 }]],
  ['wyrm-belt', 'Wyrmscale Belt', 'belt', 9, '🐉', '#b91c1c', 'A dragon’s hoard, worn at the hip.', [{ k: 'armor', v: 12 }, { k: 'gold', v: 15 }]],
  ['beastmaster', "Beastmaster's Gloves", 'gloves', 9, '🐾', '#ca8a04', 'Every creature wants to follow you.', [{ k: 'petxp', v: 60 }]],
  // 10 The Astral Sea
  ['astrolabe', 'Astral Astrolabe', 'amulet', 10, '🔭', '#c4b5fd', 'Charts a course through any week.', [{ k: 'xp', v: 18, when: 'weekend' }, { k: 'cdr', v: 10 }]],
  ['time-tides', 'Ring of the Tides of Time', 'ring', 10, '🌙', '#a5b4fc', 'Saved time flows back to you.', [{ k: 'bank', v: 40 }]],
  ['falling-stars', 'Mantle of Falling Stars', 'cape', 10, '🌠', '#fef08a', 'Make a wish. Then make it happen.', [{ k: 'crit', v: 5 }, { k: 'loot', v: 20 }]],
  // 11 The Last Citadel
  ['kings-signet', "The Disciplined King's Signet", 'ring', 11, '💍', '#fde047', 'Rule yourself, rule anything.', [{ k: 'xp', v: 15 }, { k: 'gold', v: 15 }]],
  ['oathkeeper', 'Oathkeeper', 'weapon', 11, '⚔️', '#fde68a', 'Every promise kept makes it sharper.', [{ k: 'xp', v: 15, src: 'timer' }, { k: 'boss', v: 25 }]],
  ['iron-will', 'Girdle of Iron Will', 'belt', 11, '⛓️', '#a8a29e', 'The Shadow can’t move you.', [{ k: 'armor', v: 15 }, { k: 'light', v: 30 }]],
  ['citadel-crown', 'Crown of the Last Citadel', 'helmet', 11, '👑', '#fbbf24', 'Worn by the hero who finished the story.', [{ k: 'xp', v: 20 }, { k: 'petxp', v: 30 }]],
];

export const UNIQUES: Unique[] = L.map(([id, name, slot, zone, icon, color, flavor, fx]) => ({ id, name, slot, zone, icon, color, flavor, fx }));
export const uniqueById = (id?: string) => (id ? UNIQUES.find((u) => u.id === id) : undefined);
export const uniquesIn = (zone: number) => UNIQUES.filter((u) => u.zone === zone);
