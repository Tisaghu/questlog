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
  ['citadel-crown', 'Crown of the Last Citadel', 'helmet', 11, '👑', '#fbbf24', 'Worn by the hero who finished the first story.', [{ k: 'xp', v: 20 }, { k: 'petxp', v: 30 }]],
  // 12 The Shattered Coast
  ['promise-pearl', 'The Promise Pearl', 'amulet', 12, '🫧', '#5eead4', 'It only shines while you keep your word.', [{ k: 'xp', v: 20, src: 'habit' }, { k: 'light', v: 20 }]],
  ['wreckers-hook', 'Wrecker’s Hook', 'weapon', 12, '🪝', '#0d9488', 'Pulls good things out of bad days.', [{ k: 'loot', v: 35 }, { k: 'boss', v: 20 }]],
  ['seafoam-sash', 'Seafoam Sash', 'belt', 12, '🌊', '#99f6e4', 'Light, quick, always moving.', [{ k: 'mobs', v: 35 }, { k: 'cdr', v: 10 }]],
  // 13 The Mirage Dunes
  ['own-path', 'Compass of Your Own Path', 'amulet', 13, '🧭', '#fbbf24', 'It never points at anyone else.', [{ k: 'xp', v: 18 }, { k: 'light', v: 20 }]],
  ['sand-clock', 'Ring of the Patient Hourglass', 'ring', 13, '⏳', '#d97706', 'Time poured, not spilled.', [{ k: 'bank', v: 45 }, { k: 'xp', v: 12, src: 'timer' }]],
  ['dune-boots', 'Boots of the Endless Dune', 'boots', 13, '🥾', '#f59e0b', 'Every step lands.', [{ k: 'mobs', v: 40 }, { k: 'gold', v: 15 }]],
  // 14 The Tangled Wilds
  ['one-thing', 'Crown of One Thing', 'helmet', 14, '🌱', '#84cc16', 'Do one thing. Then the next.', [{ k: 'xp', v: 25, src: 'task' }, { k: 'cdr', v: 10 }]],
  ['hydra-fang', 'Hydra Fang', 'weapon', 14, '🦷', '#65a30d', 'Bites seven times as hard.', [{ k: 'boss', v: 40 }, { k: 'crit', v: 4 }]],
  ['briar-gloves', 'Briar-Handled Gloves', 'gloves', 14, '🧤', '#3f6212', 'Grab the thorny jobs first.', [{ k: 'mats', v: 40 }, { k: 'xp', v: 12, src: 'deed' }]],
  // 15 The Gilded Foundry
  ['good-enough', 'The Good-Enough Gauntlets', 'gloves', 15, '👌', '#e2e8f0', 'Done is a kind of beautiful.', [{ k: 'xp', v: 28, src: 'task' }]],
  ['brass-heart', 'Brass Heart', 'amulet', 15, '⚙️', '#cbd5e1', 'Ticks on, flawed and faithful.', [{ k: 'cdr', v: 18 }, { k: 'armor', v: 10 }]],
  ['proofmark', 'Proofmark Signet', 'ring', 15, '💍', '#94a3b8', 'Stamped: shipped.', [{ k: 'xp', v: 15 }, { k: 'gold', v: 18 }]],
  // 16 The Dreamsea
  ['waking-star', 'Mantle of the Waking Star', 'cape', 16, '🌟', '#c084fc', 'For people who get up and go.', [{ k: 'xp', v: 35, when: 'morning' }]],
  ['moon-anchor', 'Moon Anchor', 'shield', 16, '⚓', '#a855f7', 'Holds you here, now, awake.', [{ k: 'armor', v: 15 }, { k: 'light', v: 35 }]],
  ['dreamsilk-sash', 'Dreamsilk Sash', 'belt', 16, '🧶', '#e9d5ff', 'Soft as a good night’s sleep.', [{ k: 'xp', v: 18, src: 'timer' }, { k: 'petxp', v: 40 }]],
  // 17 The Dawnspire
  ['first-light', 'Ring of First Light', 'ring', 17, '🌅', '#fb7185', 'Every morning is a new start.', [{ k: 'xp', v: 25 }, { k: 'crit', v: 3 }]],
  ['new-self', 'Helm of the New Self', 'helmet', 17, '😌', '#fda4af', 'You don’t recognize your reflection. In a good way.', [{ k: 'xp', v: 20 }, { k: 'boss', v: 25 }, { k: 'light', v: 25 }]],
  ['dawnblade', 'Dawnblade', 'weapon', 17, '🗡️', '#fecdd3', 'It burns brightest at the start of things.', [{ k: 'boss', v: 45 }, { k: 'xp', v: 20, when: 'morning' }]],
  // ---- more uniques: weapons, armor, shields, capes, boots ----
  ['sproutblade', 'Sproutblade', 'weapon', 0, '🌱', '#4ade80', 'It was a stick once. You kept showing up.', [{ k: 'xp', v: 12 }, { k: 'boss', v: 10 }]],
  ['hollow-mail', 'Hollowbark Mail', 'armor', 0, '🌳', '#65a30d', 'Grown, not forged. Like a habit.', [{ k: 'armor', v: 6 }, { k: 'xp', v: 12, src: 'habit' }]],
  ['barnacle-buckler', 'The Barnacled Buckler', 'shield', 1, '🐚', '#0891b2', 'Things stick to it. Good things, mostly.', [{ k: 'armor', v: 6 }, { k: 'loot', v: 12 }]],
  ['tidewalkers', 'Tidewalkers', 'boots', 1, '🌊', '#38bdf8', 'Walk out with the tide. Come back with treasure.', [{ k: 'dungeon', v: 15 }, { k: 'gold', v: 10 }]],
  ['emberbrand', 'Emberbrand', 'weapon', 2, '🔥', '#f97316', 'A small fire, kept fed every day.', [{ k: 'boss', v: 18 }, { k: 'crit', v: 2 }]],
  ['cinder-mantle', 'Cinderweave Mantle', 'cape', 2, '🧣', '#ea580c', 'Warm enough to work through any evening.', [{ k: 'xp', v: 18, when: 'night' }, { k: 'armor', v: 3 }]],
  ['glacier-plate', 'Glacierheart Plate', 'armor', 3, '🧊', '#7dd3fc', 'Slow. Unstoppable. Like a streak.', [{ k: 'armor', v: 8 }, { k: 'xp', v: 12, src: 'habit' }]],
  ['thaw-boots', 'Boots of the First Thaw', 'boots', 3, '💧', '#bae6fd', 'The hardest part is the first step. These help.', [{ k: 'xp', v: 18, when: 'morning' }]],
  ['cog-shield', 'The Ticking Bulwark', 'shield', 4, '⚙️', '#d97706', 'It counts every second you stay on task.', [{ k: 'xp', v: 15, src: 'timer' }, { k: 'armor', v: 5 }]],
  ['spring-cape', 'Coilspring Cloak', 'cape', 4, '🌀', '#fbbf24', 'Bounces you back after a bad day.', [{ k: 'cdr', v: 8 }, { k: 'light', v: 12 }]],
  ['doubt-cleaver', 'Doubtcleaver', 'weapon', 5, '🪓', '#6366f1', 'It does not ask “what if”. It just swings.', [{ k: 'boss', v: 22 }, { k: 'light', v: 15 }]],
  ['mire-robe', 'Robe of the Clear Mire', 'armor', 5, '🧥', '#4d7c0f', 'The swamp cannot cling to it.', [{ k: 'armor', v: 7 }, { k: 'xp', v: 15, src: 'note' }]],
  ['stormspear', 'Stormcaller Spear', 'weapon', 6, '⚡', '#60a5fa', 'Point it at the sky. Point it at your goal.', [{ k: 'crit', v: 4 }, { k: 'boss', v: 18 }]],
  ['featherfall', 'Featherfall Boots', 'boots', 6, '🪶', '#93c5fd', 'Light steps carry you further.', [{ k: 'xp', v: 15, src: 'deed' }, { k: 'mobs', v: 12 }]],
  ['null-aegis', 'The Null Aegis', 'shield', 7, '🕳️', '#c026d3', 'Distractions fall in and never come out.', [{ k: 'armor', v: 8 }, { k: 'xp', v: 15, src: 'timer' }]],
  ['riftcloak', 'Riftwalker Cloak', 'cape', 7, '🌌', '#a21caf', 'Step between hours. Find time you didn’t know you had.', [{ k: 'cdr', v: 10 }, { k: 'xp', v: 12 }]],
  ['prism-plate', 'Prismatic Carapace', 'armor', 8, '💎', '#22d3ee', 'Every task you finish adds a new facet.', [{ k: 'armor', v: 9 }, { k: 'xp', v: 15, src: 'task' }]],
  ['geode-maul', 'Geode Maul', 'weapon', 8, '🔨', '#06b6d4', 'Crack it open. Treasure inside.', [{ k: 'boss', v: 20 }, { k: 'loot', v: 15 }]],
  ['wyrmscale', 'Wyrmscale Hauberk', 'armor', 9, '🐉', '#dc2626', 'Shed by a dragon who finally finished something.', [{ k: 'armor', v: 10 }, { k: 'boss', v: 15 }]],
  ['broodwing', 'Broodwing Cape', 'cape', 9, '🦇', '#991b1b', 'Wide wings for big projects.', [{ k: 'xp', v: 15, src: 'task' }, { k: 'gold', v: 15 }]],
  ['starfall-stride', 'Starfall Striders', 'boots', 10, '🌠', '#a78bfa', 'Each step leaves a little light behind.', [{ k: 'light', v: 20 }, { k: 'xp', v: 15, when: 'night' }]],
  ['comet-shield', 'Comet-Tail Shield', 'shield', 10, '☄️', '#8b5cf6', 'Fast, bright and always on its way somewhere.', [{ k: 'armor', v: 9 }, { k: 'cdr', v: 8 }]],
  ['citadel-blade', 'Oathkeeper', 'weapon', 11, '⚔️', '#fde047', 'Forged from every promise you kept to yourself.', [{ k: 'boss', v: 30 }, { k: 'xp', v: 15 }]],
  ['kingsguard', 'Kingsguard Plate', 'armor', 11, '🛡️', '#facc15', 'The armor of someone who stopped making excuses.', [{ k: 'armor', v: 12 }, { k: 'light', v: 20 }]],
  ['wreck-anchor', 'The Wreck Anchor', 'weapon', 12, '⚓', '#14b8a6', 'Heavy enough to hold you to one thing at a time.', [{ k: 'boss', v: 30 }, { k: 'xp', v: 18, src: 'timer' }]],
  ['saltcoat', 'Saltcrust Greatcoat', 'cape', 12, '🧥', '#0d9488', 'Weathered by every storm of “someday”.', [{ k: 'armor', v: 8 }, { k: 'dungeon', v: 20 }]],
  ['sunplate', 'Sunbaked Plate', 'armor', 13, '☀️', '#f59e0b', 'Only the real stays solid in this heat.', [{ k: 'armor', v: 13 }, { k: 'xp', v: 18, src: 'deed' }]],
  ['dune-runners', 'Dune Runners', 'boots', 13, '🏜️', '#fbbf24', 'Comparison is a mirage. Keep walking your own road.', [{ k: 'mobs', v: 20 }, { k: 'gold', v: 15 }]],
  ['thornwall', 'Thornwall', 'shield', 14, '🌹', '#be123c', 'Overwhelm cannot get through. Neither can anything else.', [{ k: 'armor', v: 12 }, { k: 'light', v: 20 }]],
  ['wildheart-cloak', 'Wildheart Cloak', 'cape', 14, '🍃', '#65a30d', 'It grows back, every time. So do you.', [{ k: 'petxp', v: 30 }, { k: 'xp', v: 15, src: 'habit' }]],
  ['shipping-hammer', 'The Shipping Hammer', 'weapon', 15, '🔨', '#d4a24a', 'Good enough? Then hit send.', [{ k: 'boss', v: 35 }, { k: 'xp', v: 18, src: 'task' }]],
  ['gilded-greaves', 'Imperfect Greaves', 'boots', 15, '🥾', '#ca8a04', 'One is scuffed. They work perfectly anyway.', [{ k: 'cdr', v: 12 }, { k: 'xp', v: 15 }]],
  ['dreamweave-robe', 'Lucid Robe', 'armor', 16, '🌙', '#7c3aed', 'Awake inside the dream. Awake inside your day.', [{ k: 'armor', v: 13 }, { k: 'xp', v: 20, src: 'note' }]],
  ['lantern-shield', 'The Lantern Shield', 'shield', 16, '🏮', '#c4b5fd', 'It keeps one small light on while you sleep.', [{ k: 'armor', v: 12 }, { k: 'bank', v: 20 }]],
  ['ouroboros-cloak', 'Cloak of the Unbroken Circle', 'cape', 17, '♾️', '#f43f5e', 'Do it again tomorrow. And the day after.', [{ k: 'xp', v: 20, src: 'habit' }, { k: 'light', v: 25 }]],
  ['dawnplate', 'Dawnforged Aegis-Plate', 'armor', 17, '🌄', '#fda4af', 'Armor for the person you decided to become.', [{ k: 'armor', v: 15 }, { k: 'boss', v: 25 }, { k: 'xp', v: 15 }]],
];

export const UNIQUES: Unique[] = L.map(([id, name, slot, zone, icon, color, flavor, fx]) => ({ id, name, slot, zone, icon, color, flavor, fx }));
/** uniques that existed before the v1.12 batch: their collection pages keep their old size */
export const UNIQUE_ORIGINAL = 58;
export const uniqueById = (id?: string) => (id ? UNIQUES.find((u) => u.id === id) : undefined);
export const uniquesIn = (zone: number) => UNIQUES.filter((u) => u.zone === zone);
