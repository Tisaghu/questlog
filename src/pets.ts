// Pets: hatch eggs by earning XP, level them up by doing things, they evolve and give a passive bonus.
import type { StatKey } from './types';
import type { Src } from './classes';

export type EggRarity = 'common' | 'rare' | 'mythic';
export interface Egg {
  uid: string;
  rarity: EggRarity;
  /** XP earned toward hatching */
  prog: number;
  /** a set species (town Exalted eggs) */
  sp?: string;
}
export interface Pet {
  uid: string;
  sp: string;
  name: string;
  level: number;
  xp: number;
  /** when it hatched */
  at: number;
  /** earned by merging duplicates, up to MAX_STARS */
  stars?: number;
}

type FxK = 'xp' | 'gold' | 'crit' | 'boss' | 'armor' | 'loot' | 'mobs' | 'cdr' | 'healOn';
export interface Species {
  id: string;
  name: string;
  /** four forms: baby, grown, legendary, ascended */
  stages: string[];
  stageNames: string[];
  stat: StatKey;
  rarity: EggRarity;
  /** bonus per pet level */
  fx: { k: FxK; per: number; src?: Src[] };
  color: string;
}

export const SPECIES: Species[] = [
  { id: 'wolf', name: 'Wolf', stages: ['🐶', '🐺', '🐺'], stageNames: ['Wolf Pup', 'Wolf', 'Dire Wolf'], stat: 'STR', rarity: 'common', fx: { k: 'boss', per: 0.6 }, color: '#94a3b8' },
  { id: 'fox', name: 'Fox', stages: ['🦊', '🦊', '🦊'], stageNames: ['Kit', 'Fox', 'Nine-Tailed Fox'], stat: 'WIS', rarity: 'common', fx: { k: 'gold', per: 0.6 }, color: '#fb923c' },
  { id: 'turtle', name: 'Turtle', stages: ['🐢', '🐢', '🐢'], stageNames: ['Hatchling', 'Turtle', 'Ancient Tortoise'], stat: 'VIT', rarity: 'common', fx: { k: 'armor', per: 0.25 }, color: '#4ade80' },
  { id: 'cat', name: 'Cat', stages: ['🐱', '🐈', '🐈‍⬛'], stageNames: ['Kitten', 'Cat', 'Shadow Panther'], stat: 'WIS', rarity: 'common', fx: { k: 'crit', per: 0.15 }, color: '#facc15' },
  { id: 'bear', name: 'Bear', stages: ['🐻', '🐻', '🐻‍❄️'], stageNames: ['Cub', 'Bear', 'Frost Bear'], stat: 'STR', rarity: 'common', fx: { k: 'mobs', per: 1 }, color: '#a16207' },
  { id: 'owl', name: 'Owl', stages: ['🐣', '🦉', '🦉'], stageNames: ['Owlet', 'Owl', 'Elder Owl'], stat: 'INT', rarity: 'rare', fx: { k: 'xp', per: 0.3, src: ['task'] }, color: '#c084fc' },
  { id: 'octopus', name: 'Octopus', stages: ['🦑', '🐙', '🐙'], stageNames: ['Squidling', 'Octopus', 'Kraken'], stat: 'INT', rarity: 'rare', fx: { k: 'cdr', per: 0.5 }, color: '#f472b6' },
  { id: 'dragon', name: 'Dragon', stages: ['🦎', '🐲', '🐉'], stageNames: ['Wyrmling', 'Drake', 'Elder Dragon'], stat: 'STR', rarity: 'mythic', fx: { k: 'xp', per: 0.4 }, color: '#ef4444' },
  { id: 'phoenix', name: 'Phoenix', stages: ['🐤', '🐦', '🐦‍🔥'], stageNames: ['Ember Chick', 'Firebird', 'Phoenix'], stat: 'VIT', rarity: 'mythic', fx: { k: 'healOn', per: 0.12, src: ['habit', 'deed'] }, color: '#f97316' },
  { id: 'unicorn', name: 'Unicorn', stages: ['🐴', '🦄', '🦄'], stageNames: ['Foal', 'Unicorn', 'Starlight Unicorn'], stat: 'WIS', rarity: 'mythic', fx: { k: 'loot', per: 1.5 }, color: '#e879f9' },
  { id: 'raven', name: 'Raven', stages: ['🐦‍⬛', '🐦‍⬛', '🐦‍⬛'], stageNames: ['Fledgling', 'Raven', 'Storm Raven'], stat: 'INT', rarity: 'common', fx: { k: 'xp', per: 0.4, src: ['note', 'deed'] }, color: '#6366f1' },
  { id: 'lynx', name: 'Lynx', stages: ['🐱', '🐈', '🐆'], stageNames: ['Lynx Kitten', 'Lynx', 'Ghost Lynx'], stat: 'STR', rarity: 'common', fx: { k: 'mobs', per: 1 }, color: '#d6c3a0' },
  { id: 'moonhound', name: 'Moonhound', stages: ['🐶', '🐕', '🌕'], stageNames: ['Moon Pup', 'Moonhound', 'Hound of the Night Sky'], stat: 'WIS', rarity: 'rare', fx: { k: 'gold', per: 0.9 }, color: '#818cf8' },
  { id: 'koi', name: 'Koi', stages: ['🐟', '🐠', '🐉'], stageNames: ['Fry', 'Koi', 'Dragon Koi'], stat: 'WIS', rarity: 'rare', fx: { k: 'loot', per: 1 }, color: '#fb7185' },
  { id: 'kirin', name: 'Kirin', stages: ['🐴', '🦄', '🦄'], stageNames: ['Kirin Foal', 'Kirin', 'Celestial Kirin'], stat: 'VIT', rarity: 'mythic', fx: { k: 'xp', per: 0.3, src: ['habit', 'task'] }, color: '#fbbf24' },
  { id: 'levcalf', name: 'Leviathan Calf', stages: ['🐟', '🐬', '🐋'], stageNames: ['Deep Fry', 'Leviathan Calf', 'Young Leviathan'], stat: 'STR', rarity: 'mythic', fx: { k: 'boss', per: 0.8 }, color: '#0ea5e9' },
];
// zone pets: only from a town's Exalted reward (never from random eggs)
export const ZONE_PETS: Species[] = [
  { id: 'mossling', name: 'Mossling', stages: ['🍄', '🌿', '🌳'], stageNames: ['Sporeling', 'Mossling', 'Old Mossback'], stat: 'VIT', rarity: 'mythic', fx: { k: 'xp', per: 0.3, src: ['habit'] }, color: '#4ade80' },
  { id: 'tidepup', name: 'Tidepup', stages: ['🦭', '🦭', '🌊'], stageNames: ['Pup', 'Tidepup', 'Tidecaller Seal'], stat: 'INT', rarity: 'mythic', fx: { k: 'xp', per: 0.3, src: ['task'] }, color: '#38bdf8' },
  { id: 'cinderkit', name: 'Cinderkit', stages: ['🐈', '🔥', '🐦‍🔥'], stageNames: ['Ashkit', 'Cinderkit', 'Blaze Lynx'], stat: 'STR', rarity: 'mythic', fx: { k: 'boss', per: 0.9 }, color: '#f97316' },
  { id: 'snowkit', name: 'Snow Fox', stages: ['🦊', '🦊', '❄️'], stageNames: ['Snow Kit', 'Snow Fox', 'Aurora Fox'], stat: 'VIT', rarity: 'mythic', fx: { k: 'xp', per: 0.3, src: ['timer'] }, color: '#bae6fd' },
  { id: 'cogpup', name: 'Cogpup', stages: ['🐕', '🐕‍🦺', '🤖'], stageNames: ['Spring Pup', 'Cogpup', 'Clockwork Hound'], stat: 'INT', rarity: 'mythic', fx: { k: 'cdr', per: 0.6 }, color: '#fbbf24' },
  { id: 'wisp', name: 'Wisp', stages: ['✨', '🕯️', '🏮'], stageNames: ['Spark', 'Wisp', 'Lantern Spirit'], stat: 'WIS', rarity: 'mythic', fx: { k: 'crit', per: 0.2 }, color: '#818cf8' },
  { id: 'skyray', name: 'Sky Ray', stages: ['🐟', '🪁', '🐋'], stageNames: ['Fry', 'Sky Ray', 'Cloud Manta'], stat: 'STR', rarity: 'mythic', fx: { k: 'gold', per: 0.9 }, color: '#7dd3fc' },
  { id: 'voidling', name: 'Voidling', stages: ['👾', '🌀', '🌌'], stageNames: ['Blip', 'Voidling', 'Starless One'], stat: 'WIS', rarity: 'mythic', fx: { k: 'loot', per: 1.8 }, color: '#ec4899' },
  { id: 'geodling', name: 'Geodling', stages: ['🪨', '💎', '🔷'], stageNames: ['Pebble', 'Geodling', 'Crystal Golem'], stat: 'STR', rarity: 'mythic', fx: { k: 'mobs', per: 1.4 }, color: '#22d3ee' },
  { id: 'drakelet', name: 'Drakelet', stages: ['🥚', '🦎', '🐉'], stageNames: ['Egglet', 'Drakelet', 'Ember Drake'], stat: 'VIT', rarity: 'mythic', fx: { k: 'armor', per: 0.3 }, color: '#ef4444' },
  { id: 'starfry', name: 'Starfry', stages: ['🐠', '🐬', '🐋'], stageNames: ['Starfry', 'Star Dolphin', 'Star Whale'], stat: 'INT', rarity: 'mythic', fx: { k: 'xp', per: 0.45 }, color: '#a78bfa' },
  { id: 'gryphling', name: 'Gryphling', stages: ['🐥', '🦅', '🦁'], stageNames: ['Gryphling', 'Gryphon', 'Royal Gryphon'], stat: 'STR', rarity: 'mythic', fx: { k: 'boss', per: 1 }, color: '#fde047' },
  { id: 'shellfin', name: 'Shellfin', stages: ['🐢', '🐢', '🌊'], stageNames: ['Shellet', 'Shellfin', 'Tide Tortoise'], stat: 'WIS', rarity: 'mythic', fx: { k: 'mobs', per: 1.6 }, color: '#2dd4bf' },
  { id: 'dunefox', name: 'Dune Fox', stages: ['🦊', '🦊', '🏜️'], stageNames: ['Dune Kit', 'Fennec', 'Mirage Fox'], stat: 'VIT', rarity: 'mythic', fx: { k: 'gold', per: 1.1 }, color: '#f59e0b' },
  { id: 'thornkit', name: 'Thornkit', stages: ['🐈', '🐆', '🐆'], stageNames: ['Thorn Cub', 'Thorn Panther', 'Verdant Stalker'], stat: 'STR', rarity: 'mythic', fx: { k: 'boss', per: 1.1 }, color: '#84cc16' },
  { id: 'brassowl', name: 'Brass Owl', stages: ['🐣', '🦉', '🦉'], stageNames: ['Cogwlet', 'Brass Owl', 'Clockwork Oracle'], stat: 'INT', rarity: 'mythic', fx: { k: 'xp', per: 0.35, src: ['task'] }, color: '#cbd5e1' },
  { id: 'moonmare', name: 'Moonmare', stages: ['🐴', '🦄', '🦄'], stageNames: ['Dreamfoal', 'Moonmare', 'Starlit Nightmare'], stat: 'WIS', rarity: 'mythic', fx: { k: 'xp', per: 0.35, src: ['timer'] }, color: '#c084fc' },
  { id: 'dawnling', name: 'Dawnling', stages: ['🐤', '🐦', '🐦‍🔥'], stageNames: ['Dawnchick', 'Sunbird', 'Herald of Dawn'], stat: 'VIT', rarity: 'mythic', fx: { k: 'xp', per: 0.55 }, color: '#fb7185' },
];
/** the ascended form every species reaches at level 40 */
const FINAL: Record<string, string> = {
  wolf: 'Fenrir, the Moon-Eater', fox: 'Celestial Kitsune', turtle: 'World Turtle', cat: 'Astral Panther', bear: 'Aurora Ursine', owl: 'Oracle of Ages',
  octopus: 'Abyssal Sovereign', dragon: 'Dragon Emperor', phoenix: 'Eternal Phoenix', unicorn: 'Empyrean Unicorn', raven: 'Allseeing Raven', lynx: 'Phantom King',
  moonhound: 'Warden of the Moon', koi: 'Heavenly Dragon Koi', kirin: 'Kirin of the First Dawn', levcalf: 'Leviathan',
  mossling: 'Heart of the Forest', tidepup: 'Lord of Tides', cinderkit: 'Inferno Lynx', snowkit: 'Spirit of Winter', cogpup: 'Masterwork Hound', wisp: 'Everburning Soul',
  skyray: 'Emperor of the Skies', voidling: 'The Endless Dark', geodling: 'Diamond Colossus', drakelet: 'Volcanic Wyrm', starfry: 'Galaxy Whale', gryphling: 'Gryphon Sovereign',
  shellfin: 'Island Tortoise', dunefox: 'Djinn Fox', thornkit: 'Queen of Thorns', brassowl: 'Clockwork Archon', moonmare: 'Dreamweaver', dawnling: 'Dawn Incarnate',
};
for (const s of [...SPECIES, ...ZONE_PETS]) {
  s.stages = [...s.stages, s.stages[2]];
  s.stageNames = [...s.stageNames, FINAL[s.id]];
}
export const speciesById = (id: string) => SPECIES.find((s) => s.id === id) ?? ZONE_PETS.find((s) => s.id === id) ?? SPECIES[0];

export const EGG: Record<EggRarity, { name: string; emoji: string; hatch: number; color: string; odds: Record<EggRarity, number> }> = {
  common: { name: 'Pet Egg', emoji: '🥚', hatch: 300, color: '#e5e7eb', odds: { common: 85, rare: 13, mythic: 2 } },
  rare: { name: 'Glowing Egg', emoji: '🪺', hatch: 800, color: '#60a5fa', odds: { common: 30, rare: 55, mythic: 15 } },
  mythic: { name: 'Mythic Egg', emoji: '🌟', hatch: 1600, color: '#fbbf24', odds: { common: 0, rare: 40, mythic: 60 } },
};

export const PET_MAX = 50;
/** levels where a pet evolves */
export const EVOLVE_AT = [10, 20, 40];
export const MAX_STARS = 5;
/** each star makes the passive bonus this much stronger */
export const STAR_PCT = 10;
export const petXpToNext = (level: number) => 60 + level * 25;
export const petStage = (level: number) => EVOLVE_AT.filter((l) => level >= l).length;
/** every bit of XP the pet has ever earned */
export const petTotalXp = (p: Pet) => {
  let t = p.xp;
  for (let l = 1; l < p.level; l++) t += petXpToNext(l);
  return t;
};
export const petEmoji = (p: Pet) => speciesById(p.sp).stages[petStage(p.level)];
export const petForm = (p: Pet) => speciesById(p.sp).stageNames[petStage(p.level)];

/** the pet's bonus at its level (evolved forms get +25% / +50% / +75%; stars add more; levels past 30 count half) */
export function petBonus(p: Pet) {
  const sp = speciesById(p.sp);
  const mult = [1, 1.25, 1.5, 1.75][petStage(p.level)] * (1 + ((p.stars ?? 0) * STAR_PCT) / 100);
  const level = Math.min(p.level, 30) + Math.max(0, p.level - 30) / 2;
  return { k: sp.fx.k, v: Math.round(sp.fx.per * level * mult * 10) / 10, src: sp.fx.src };
}

const FX_TEXT: Record<FxK, (v: number) => string> = {
  xp: (v) => `+${v}% XP`,
  gold: (v) => `+${v}% gold`,
  crit: (v) => `+${v}% crit chance`,
  boss: (v) => `+${v}% boss damage`,
  armor: (v) => `${v}% less damage taken`,
  loot: (v) => `+${v}% loot find`,
  mobs: (v) => `+${v}% adventure progress`,
  cdr: (v) => `${v}% faster skill cooldowns`,
  healOn: (v) => `heal ${v} HP per habit/deed`,
};
export function petBonusText(p: Pet) {
  const b = petBonus(p);
  const src = b.src ? ` from ${b.src.map((x) => (x === 'task' ? 'quests' : x + 's')).join(' & ')}` : '';
  return FX_TEXT[b.k](b.v) + (b.k === 'xp' ? src : '');
}

export function hatchSpecies(r: EggRarity, rnd = Math.random): Species {
  const odds = EGG[r].odds;
  let x = rnd() * 100;
  let pick: EggRarity = 'common';
  for (const k of ['mythic', 'rare', 'common'] as EggRarity[]) {
    x -= odds[k];
    if (x <= 0) {
      pick = k;
      break;
    }
  }
  const pool = SPECIES.filter((s) => s.rarity === pick);
  return pool[Math.floor(rnd() * pool.length)];
}

// ---------- abilities: one unlocks at each evolution ----------
export type AbilityKind = 'strike' | 'dig' | 'forage' | 'first' | 'guard' | 'mend' | 'gem' | 'echo' | 'treasure';
export interface Ability {
  name: string;
  k: AbilityKind;
  /** strength, set by which evolution unlocks it (see AB_V) */
  v: number;
  /** pet level that unlocks it */
  at: number;
}
/** strength per ability when unlocked at the 1st / 2nd / 3rd evolution */
const AB_V: Record<AbilityKind, [number, number, number]> = {
  strike: [20, 30, 45],
  dig: [12, 16, 22],
  forage: [15, 20, 30],
  first: [50, 100, 150],
  guard: [50, 75, 100],
  mend: [2, 4, 6],
  gem: [3, 5, 8],
  echo: [10, 15, 20],
  treasure: [0, 0, 1],
};
export const AB_ICON: Record<AbilityKind, string> = { strike: '⚔️', dig: '🪙', forage: '🧺', first: '🌅', guard: '🛡️', mend: '💚', gem: '💎', echo: '✨', treasure: '🎁' };
export function abilityText(a: Ability): string {
  switch (a.k) {
    case 'strike':
      return `${a.v}% chance to hit your boss or monsters again for half damage`;
    case 'dig':
      return `${a.v}% chance to dig up extra gold whenever you finish something`;
    case 'forage':
      return `${a.v}% chance to bring back 2 materials from your zone`;
    case 'first':
      return `+${a.v}% XP on the first thing you finish each day`;
    case 'guard':
      return a.v >= 100 ? 'Blocks the first hit you take each day' : `The first hit you take each day hurts ${a.v}% less`;
    case 'mend':
      return `Heals ${a.v}% of your max HP whenever you finish something`;
    case 'gem':
      return `${a.v}% chance to find a gem whenever you finish something`;
    case 'echo':
      return `${a.v}% chance for +50% XP whenever you finish something`;
    case 'treasure':
      return 'Brings you a chest once a day, when you finish your first quest or habit';
  }
}
const ABILITY_ROWS: Record<string, string> = {
  wolf: 'Bite:strike|Pack Howl:first|Alpha’s Hunt:treasure',
  fox: 'Den Digger:dig|Trickster’s Luck:echo|Nine Treasures:treasure',
  turtle: 'Shell Guard:guard|Old Growth:forage|Patient Heart:mend',
  cat: 'Pounce:strike|Nine Lives:guard|Midnight Prowl:gem',
  bear: 'Forager:forage|Maul:strike|Winter Rest:mend',
  owl: 'Early Lesson:first|Bright Idea:echo|Hidden Archive:treasure',
  octopus: 'Many Arms:forage|Pearl Diver:gem|Kraken’s Grip:strike',
  dragon: 'Fire Breath:strike|Dragon Hoard:dig|Ancient Power:echo',
  phoenix: 'Warm Embers:mend|Sunrise:first|Rebirth:guard',
  unicorn: 'Healing Horn:mend|Starfall:gem|Pure Fortune:treasure',
  raven: 'Shiny Things:dig|Second Thought:echo|All-Seeing Eye:gem',
  lynx: 'Ambush:strike|Snow Scout:forage|Ghost Step:guard',
  moonhound: 'Fetch:dig|Moonrise:first|Lunar Chase:strike',
  koi: 'Lucky Scales:dig|Pearl Bubble:gem|Dragon Gate:echo',
  kirin: 'Blessed Steps:first|Gentle Light:mend|Heaven’s Gift:treasure',
  levcalf: 'Tail Slam:strike|Deep Dive:gem|Tidal Wall:guard',
  mossling: 'Spore Search:forage|Soft Moss:mend|Ancient Grove:treasure',
  tidepup: 'Beachcomber:forage|Splash of Focus:echo|Pearl Tide:gem',
  cinderkit: 'Scorch:strike|Kindle:first|Wildfire:echo',
  snowkit: 'Frost Veil:guard|Clear Morning:first|Northern Lights:echo',
  cogpup: 'Scrap Finder:forage|Wind-Up Start:first|Overclock:echo',
  wisp: 'Will-o’-Flash:strike|Guiding Light:first|Soul Lantern:mend',
  skyray: 'Sky Coins:dig|Cloud Cover:guard|Jetstream:treasure',
  voidling: 'Void Pocket:gem|Null Field:guard|Double Vision:echo',
  geodling: 'Crack Open:gem|Stone Skin:guard|Motherlode:dig',
  drakelet: 'Hard Scales:guard|Ember Spit:strike|Lava Forge:gem',
  starfry: 'Stardust:gem|Shooting Star:echo|Gravity:strike',
  gryphling: 'Talon Dive:strike|Nest Egg:dig|Royal Guard:guard',
  shellfin: 'Reef Finds:forage|Shell Wall:guard|Sunken Chest:treasure',
  dunefox: 'Sand Digger:dig|Mirage:guard|Three Wishes:treasure',
  thornkit: 'Thorn Swipe:strike|Overgrowth:forage|Crown of Briars:first',
  brassowl: 'Precise Start:first|Calculation:echo|Vault Key:treasure',
  moonmare: 'Restful Dream:mend|Dream Gem:gem|Lucid Dawn:first',
  dawnling: 'First Song:first|Sun’s Warmth:mend|Radiance:echo',
};
/** all three abilities of a species, locked ones included */
export const speciesAbilities = (sp: string): Ability[] =>
  (ABILITY_ROWS[sp] ?? '').split('|').filter(Boolean).map((row, i) => {
    const [name, k] = row.split(':') as [string, AbilityKind];
    return { name, k, v: AB_V[k][i], at: EVOLVE_AT[i] };
  });
export const petAbilities = (p: Pet) => speciesAbilities(p.sp).slice(0, petStage(p.level));

/** other pets of the same species that could be merged into this one */
export const petDuplicates = (pets: Pet[], p: Pet) => pets.filter((x) => x.sp === p.sp && x.uid !== p.uid);
/** what `main` becomes after absorbing `dup`: a star, the duplicate's own stars, and (added by the caller) its XP */
export const mergedStars = (main: Pet, dup: Pet) => Math.min(MAX_STARS, (main.stars ?? 0) + 1 + (dup.stars ?? 0));
