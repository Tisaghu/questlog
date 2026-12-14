// Talent trees: 3 specializations per class, 4 ranked talents + 1 capstone each.
import type { ClassId, Src } from './classes';
import type { AffixKind, When } from './gear';

export interface Fx {
  k: AffixKind | 'healOn';
  v: number;
  src?: Src[] | 'all';
  when?: When;
}

export interface Talent {
  id: string;
  name: string;
  icon: string;
  max: number;
  /** points needed in this spec before it unlocks */
  req: number;
  per: Fx[]; // effect per rank
}
export interface Spec {
  id: string;
  cls: ClassId;
  name: string;
  icon: string;
  blurb: string;
  talents: Talent[];
}

export const TALENT_EVERY = 3; // levels per talent point
export const RESPEC_COST = 250;
const REQS = [0, 3, 6, 9];
const CAP_REQ = 15;

const t = (id: string, name: string, icon: string, per: Fx[], i: number): Talent => ({ id, name, icon, max: 5, req: REQS[i], per });
const cap = (id: string, name: string, icon: string, per: Fx[]): Talent => ({ id, name, icon, max: 1, req: CAP_REQ, per });

export const SPECS: Spec[] = [
  // ---------- Warrior ----------
  {
    id: 'berserker', cls: 'warrior', name: 'Berserker', icon: '🪓', blurb: 'Raw fury: more XP from tracked time, crits and boss damage.',
    talents: [
      t('w-bloodrage', 'Bloodrage', '😤', [{ k: 'xp', v: 3, src: ['timer'] }], 0),
      t('w-reckless', 'Reckless Swings', '💥', [{ k: 'crit', v: 1 }], 1),
      t('w-cleave', 'Cleave', '🪓', [{ k: 'boss', v: 4 }], 2),
      t('w-frenzy', 'Frenzy', '🌪️', [{ k: 'mobs', v: 5 }], 3),
      cap('w-unstoppable', 'Unstoppable', '🔥', [{ k: 'xp', v: 15, src: 'all' }]),
    ],
  },
  {
    id: 'guardian', cls: 'warrior', name: 'Guardian', icon: '🛡️', blurb: 'An immovable wall: take less damage and heal as you work.',
    talents: [
      t('w-ironwill', 'Iron Will', '🧱', [{ k: 'armor', v: 2 }], 0),
      t('w-secondwind', 'Second Wind', '💨', [{ k: 'healOn', v: 1, src: 'all' }], 1),
      t('w-fortify', 'Fortify', '🏰', [{ k: 'bank', v: 6 }], 2),
      t('w-shieldwall', 'Shield Wall', '🛡️', [{ k: 'armor', v: 2 }], 3),
      cap('w-immortal', 'Immortal', '👼', [{ k: 'armor', v: 10 }]),
    ],
  },
  {
    id: 'champion', cls: 'warrior', name: 'Champion', icon: '👑', blurb: 'Glory and plunder: more gold, loot and faster skills.',
    talents: [
      t('w-spoils', 'Spoils of War', '💰', [{ k: 'gold', v: 4 }], 0),
      t('w-treasure', 'Treasure Hunter', '🗝️', [{ k: 'loot', v: 6 }], 1),
      t('w-quartermaster', 'Quartermaster', '⚙️', [{ k: 'cdr', v: 4 }], 2),
      t('w-conqueror', 'Conqueror', '⚔️', [{ k: 'boss', v: 5 }], 3),
      cap('w-legend', 'Living Legend', '🏆', [{ k: 'loot', v: 25 }, { k: 'gold', v: 10 }]),
    ],
  },
  // ---------- Mage ----------
  {
    id: 'arcanist', cls: 'mage', name: 'Arcanist', icon: '📘', blurb: 'Master of lists: huge XP and crits from quests.',
    talents: [
      t('m-focus', 'Arcane Focus', '🎯', [{ k: 'xp', v: 4, src: ['task'] }], 0),
      t('m-precision', 'Precision', '✴️', [{ k: 'crit', v: 1.5, src: ['task'] }], 1),
      t('m-insight', 'Insight', '💡', [{ k: 'xp', v: 1.5, src: 'all' }], 2),
      t('m-barrage', 'Arcane Barrage', '🌠', [{ k: 'mobs', v: 5 }], 3),
      cap('m-mastery', 'Spell Mastery', '📖', [{ k: 'xp', v: 20, src: ['task'] }]),
    ],
  },
  {
    id: 'chronomancer', cls: 'mage', name: 'Chronomancer', icon: '⏳', blurb: 'Bend time: faster cooldowns, bigger time bank.',
    talents: [
      t('m-haste', 'Haste', '⚡', [{ k: 'cdr', v: 4 }], 0),
      t('m-hoard', 'Time Hoard', '🏦', [{ k: 'bank', v: 8 }], 1),
      t('m-dilation', 'Dilation', '🌀', [{ k: 'xp', v: 3, src: ['timer'] }], 2),
      t('m-loop', 'Time Loop', '🔁', [{ k: 'gold', v: 3 }], 3),
      cap('m-paradox', 'Paradox', '♾️', [{ k: 'cdr', v: 15 }]),
    ],
  },
  {
    id: 'elementalist', cls: 'mage', name: 'Elementalist', icon: '🔥', blurb: 'Pure destruction: boss damage and monster slaying.',
    talents: [
      t('m-ignite', 'Ignite', '🔥', [{ k: 'boss', v: 5 }], 0),
      t('m-shock', 'Static Shock', '⚡', [{ k: 'crit', v: 1 }], 1),
      t('m-chain', 'Chain Lightning', '🌩️', [{ k: 'mobs', v: 6 }], 2),
      t('m-combust', 'Combustion', '☄️', [{ k: 'xp', v: 4, src: ['deed'] }], 3),
      cap('m-cataclysm', 'Cataclysm', '🌋', [{ k: 'boss', v: 25 }]),
    ],
  },
  // ---------- Druid ----------
  {
    id: 'grovekeeper', cls: 'druid', name: 'Grove Keeper', icon: '🌱', blurb: 'Tend the garden: habits and deeds grow stronger.',
    talents: [
      t('d-nurture', 'Nurture', '🌱', [{ k: 'xp', v: 4, src: ['habit', 'deed'] }], 0),
      t('d-mend', 'Mending', '💚', [{ k: 'healOn', v: 1, src: ['habit', 'deed'] }], 1),
      t('d-seeds', 'Seed Vault', '🌰', [{ k: 'bank', v: 6 }], 2),
      t('d-harmony', 'Harmony', '☯️', [{ k: 'xp', v: 1.5, src: 'all' }], 3),
      cap('d-bloom', 'Eternal Bloom', '🌸', [{ k: 'xp', v: 20, src: ['habit', 'deed'] }]),
    ],
  },
  {
    id: 'wildheart', cls: 'druid', name: 'Wildheart', icon: '🐻', blurb: 'Bear form: tough as an oak and wild on the hunt.',
    talents: [
      t('d-thickhide', 'Thick Hide', '🐻', [{ k: 'armor', v: 2 }], 0),
      t('d-regrowth', 'Regrowth', '🌿', [{ k: 'healOn', v: 1, src: 'all' }], 1),
      t('d-pack', 'Pack Hunter', '🐺', [{ k: 'mobs', v: 6 }], 2),
      t('d-maul', 'Maul', '🐾', [{ k: 'boss', v: 4 }], 3),
      cap('d-ancient', 'Ancient Guardian', '🌳', [{ k: 'armor', v: 10 }, { k: 'healOn', v: 2, src: 'all' }]),
    ],
  },
  {
    id: 'stormcaller', cls: 'druid', name: 'Stormcaller', icon: '⛈️', blurb: 'Call the storm: crits, boss damage and lucky finds.',
    talents: [
      t('d-thunder', 'Thunderclap', '🌩️', [{ k: 'boss', v: 5 }], 0),
      t('d-static', 'Static Charge', '⚡', [{ k: 'crit', v: 1 }], 1),
      t('d-gale', 'Gale Force', '🌬️', [{ k: 'xp', v: 3, src: ['timer'] }], 2),
      t('d-eye', 'Eye of the Storm', '🌀', [{ k: 'loot', v: 5 }], 3),
      cap('d-tempest', 'Tempest', '🌪️', [{ k: 'crit', v: 6 }, { k: 'boss', v: 15 }]),
    ],
  },
  // ---------- Rogue ----------
  {
    id: 'thief', cls: 'rogue', name: 'Thief', icon: '💰', blurb: 'Everything not nailed down: gold and loot galore.',
    talents: [
      t('r-greed', 'Greed', '🤑', [{ k: 'gold', v: 5 }], 0),
      t('r-loot', 'Light Fingers', '🗝️', [{ k: 'loot', v: 6 }], 1),
      t('r-stash', 'Hidden Stash', '🏦', [{ k: 'bank', v: 6 }], 2),
      t('r-fence', 'Fence', '⚖️', [{ k: 'gold', v: 3 }], 3),
      cap('r-kingpin', 'Kingpin', '🎩', [{ k: 'loot', v: 30 }]),
    ],
  },
  {
    id: 'assassin', cls: 'rogue', name: 'Assassin', icon: '🗡️', blurb: 'Strike from the shadows: crits and boss kills.',
    talents: [
      t('r-precise', 'Precise Strikes', '🎯', [{ k: 'crit', v: 1.5 }], 0),
      t('r-poison', 'Poison Blades', '🧪', [{ k: 'boss', v: 5 }], 1),
      t('r-contract', 'Contracts', '📜', [{ k: 'xp', v: 3, src: ['task'] }], 2),
      t('r-hunter', 'Manhunter', '🏹', [{ k: 'mobs', v: 6 }], 3),
      cap('r-deathmark', 'Death Mark', '💀', [{ k: 'crit', v: 8 }, { k: 'boss', v: 15 }]),
    ],
  },
  {
    id: 'shadow', cls: 'rogue', name: 'Shadow', icon: '🌑', blurb: 'Untouchable: dodge damage and act again sooner.',
    talents: [
      t('r-evade', 'Evasion', '💨', [{ k: 'armor', v: 2 }], 0),
      t('r-quick', 'Quickness', '⏱️', [{ k: 'cdr', v: 4 }], 1),
      t('r-calm', 'Calm Mind', '🧘', [{ k: 'xp', v: 4, src: ['deed'] }], 2),
      t('r-umbral', 'Umbral Focus', '🌘', [{ k: 'xp', v: 1.5, src: 'all' }], 3),
      cap('r-vanish', 'Vanish', '👻', [{ k: 'cdr', v: 15 }, { k: 'armor', v: 8 }]),
    ],
  },
];

export const specsFor = (cls?: ClassId) => SPECS.filter((s) => s.cls === cls);
export const talentById = (id: string) => {
  for (const s of SPECS) for (const t of s.talents) if (t.id === id) return { spec: s, talent: t };
  return undefined;
};

export function talentPoints(level: number, ascensions = 0) {
  return Math.floor(level / TALENT_EVERY) + ascensions * 3;
}
export const spentIn = (talents: Record<string, number> | undefined, spec: Spec) => spec.talents.reduce((a, t) => a + (talents?.[t.id] ?? 0), 0);
export const spentTotal = (talents: Record<string, number> | undefined) => Object.values(talents ?? {}).reduce((a, b) => a + b, 0);

const SRC_NAME: Record<Src, string> = { timer: 'tracked time', task: 'quests', habit: 'habits', deed: 'deeds', note: 'notes' };
export function fxText(f: Fx, mult = 1): string {
  const v = Math.round(f.v * mult * 10) / 10;
  const src = f.src === 'all' || !f.src ? 'everything' : f.src.map((x) => SRC_NAME[x]).join(' & ');
  switch (f.k) {
    case 'xp':
      return `+${v}% XP from ${src}`;
    case 'gold':
      return `+${v}% gold`;
    case 'crit':
      return `+${v}% crit chance${f.src && f.src !== 'all' ? ` on ${src}` : ''}`;
    case 'boss':
      return `+${v}% boss damage`;
    case 'armor':
      return `${v}% less damage taken`;
    case 'bank':
      return `+${v}% time banked`;
    case 'loot':
      return `+${v}% loot find`;
    case 'mobs':
      return `+${v}% adventure progress`;
    case 'cdr':
      return `${v}% faster skill cooldowns`;
    case 'mats':
      return `+${v}% materials gathered`;
    case 'petxp':
      return `+${v}% pet XP`;
    case 'dungeon':
      return `+${v}% dungeon progress`;
    case 'light':
      return `+${v}% light against your Shadow`;
    case 'healOn':
      return `Heal ${v} HP per ${f.src === 'all' ? 'good action' : src.replace(/s\b/g, '')}`;
  }
}
