// The world: zones you unlock by level. Each has its own monsters, material, dungeon and 3 story bosses.
// Pure data + small helpers (no store / game imports, so anything can use it).

export type MatId = string;

export interface DungeonDef {
  name: string;
  emoji: string;
  boss: string;
  bossEmoji: string;
  mech: Mechanic;
}
export type Mechanic = { t: 'enrage' } | { t: 'weak'; stat: 'STR' | 'INT' | 'VIT' | 'WIS' } | { t: 'shield' } | { t: 'regen' };

export interface Zone {
  id: number;
  name: string;
  emoji: string;
  level: number;
  color: string;
  blurb: string;
  mobs: [name: string, emoji: string][];
  mat: MatId;
  dungeon: DungeonDef;
}

export const ZONES: Zone[] = [
  {
    id: 0, name: 'Mossy Hollow', emoji: '🌳', level: 1, color: '#4ade80', mat: 'moss',
    blurb: 'Soft hills, lazy slimes and goblins who never finish anything.',
    mobs: [['Slimes', '🟢'], ['Goblins', '👺'], ['Giant Rats', '🐀'], ['Couch Beetles', '🪲']],
    dungeon: { name: 'The Rotting Burrow', emoji: '🕳️', boss: 'Queen of Clutter', bossEmoji: '🐀', mech: { t: 'weak', stat: 'STR' } },
  },
  {
    id: 1, name: 'Sunken Ruins', emoji: '🏛️', level: 6, color: '#38bdf8', mat: 'pearl',
    blurb: 'A drowned city where old to-do lists rot in the tide.',
    mobs: [['Drowned Skeletons', '💀'], ['Snapjaw Crabs', '🦀'], ['Bog Eels', '🐍'], ['Inkjellies', '🪼']],
    dungeon: { name: 'Vault of Tides', emoji: '🌊', boss: 'The Drowned Archivist', bossEmoji: '📜', mech: { t: 'weak', stat: 'INT' } },
  },
  {
    id: 2, name: 'Ashen Peaks', emoji: '🌋', level: 12, color: '#f97316', mat: 'ember',
    blurb: 'Volcanic ridges, where burnout takes the shape of fire.',
    mobs: [['Fire Imps', '😈'], ['Lava Beetles', '🪲'], ['Ash Harpies', '🦅'], ['Ash Wisps', '🔥']],
    dungeon: { name: 'The Cinder Forge', emoji: '🔥', boss: 'Forgemaster Scorch', bossEmoji: '🔨', mech: { t: 'enrage' } },
  },
  {
    id: 3, name: 'Frostveil', emoji: '🏔️', level: 20, color: '#93c5fd', mat: 'frost',
    blurb: 'Endless snow. Inertia freezes the careless in place.',
    mobs: [['Ice Wolves', '🐺'], ['Snow Sprites', '❄️'], ['Frost Trolls', '🧌'], ['Frostweb Spiders', '🕷️']],
    dungeon: { name: 'Glacier Tomb', emoji: '🧊', boss: 'The Frozen Regret', bossEmoji: '🥶', mech: { t: 'regen' } },
  },
  {
    id: 4, name: 'The Clockwork City', emoji: '🏙️', level: 28, color: '#fbbf24', mat: 'cog',
    blurb: 'Gears, steam and machines built to steal your attention.',
    mobs: [['Rogue Automatons', '🤖'], ['Gear Spiders', '🕷️'], ['Steam Golems', '⚙️'], ['Ping Bats', '🦇']],
    dungeon: { name: 'The Infinite Factory', emoji: '🏭', boss: 'Notification Engine', bossEmoji: '🔔', mech: { t: 'enrage' } },
  },
  {
    id: 5, name: 'Shadowmere', emoji: '🌫️', level: 37, color: '#818cf8', mat: 'shade',
    blurb: 'A marsh of fog and whispers. Doubt lives here.',
    mobs: [['Wraiths', '👻'], ['Bog Witches', '🧙'], ['Shadow Cats', '🐈‍⬛'], ['Whisper Toads', '🐸']],
    dungeon: { name: 'Witchlight Hollow', emoji: '🕯️', boss: 'The Hollow Matron', bossEmoji: '🧙‍♀️', mech: { t: 'shield' } },
  },
  {
    id: 6, name: 'Skyreach', emoji: '☁️', level: 47, color: '#7dd3fc', mat: 'feather',
    blurb: 'Floating isles above the storm, ruled by sky pirates.',
    mobs: [['Storm Hawks', '🦅'], ['Cloud Serpents', '🐉'], ['Sky Pirates', '🏴‍☠️'], ['Gale Sharks', '🦈']],
    dungeon: { name: 'The Thunder Spire', emoji: '⚡', boss: 'Captain Galeheart', bossEmoji: '🏴‍☠️', mech: { t: 'weak', stat: 'WIS' } },
  },
  {
    id: 7, name: 'The Void Gate', emoji: '🌀', level: 58, color: '#ec4899', mat: 'void',
    blurb: 'Where the world frays. Things from outside push through.',
    mobs: [['Void Spawn', '👾'], ['Star Eaters', '🌌'], ['Rift Horrors', '🦑'], ['Null Wisps', '🌀']],
    dungeon: { name: 'The Rift Below', emoji: '🕳️', boss: 'The Nameless Hunger', bossEmoji: '🦑', mech: { t: 'shield' } },
  },
  {
    id: 8, name: 'Crystal Depths', emoji: '💠', level: 70, color: '#22d3ee', mat: 'prism',
    blurb: 'Caverns of singing crystal that echo every thought back.',
    mobs: [['Crystal Golems', '🗿'], ['Echo Bats', '🦇'], ['Prism Wisps', '✨'], ['Mirror Crabs', '🦀']],
    dungeon: { name: 'The Echoing Geode', emoji: '🔷', boss: 'The Mirror Tyrant', bossEmoji: '🪞', mech: { t: 'weak', stat: 'VIT' } },
  },
  {
    id: 9, name: 'Dragonspine', emoji: '⛰️', level: 84, color: '#ef4444', mat: 'scale',
    blurb: 'A mountain range that is actually a sleeping dragon.',
    mobs: [['Drakes', '🦎'], ['Wyvern Riders', '🐲'], ['Ember Knights', '🛡️'], ['Ember Drakelings', '🐉']],
    dungeon: { name: 'The Wyrm’s Heart', emoji: '❤️‍🔥', boss: 'Old Ashfang', bossEmoji: '🐉', mech: { t: 'regen' } },
  },
  {
    id: 10, name: 'The Astral Sea', emoji: '🌌', level: 100, color: '#a78bfa', mat: 'star',
    blurb: 'An ocean of stars. Only the disciplined can sail it.',
    mobs: [['Star Whales', '🐋'], ['Comet Sharks', '🦈'], ['Nebula Jellies', '🪼'], ['Starlight Jellies', '🪼']],
    dungeon: { name: 'The Drowned Constellation', emoji: '✨', boss: 'The Tidecaller of Night', bossEmoji: '🌊', mech: { t: 'shield' } },
  },
  {
    id: 11, name: 'The Last Citadel', emoji: '🏰', level: 120, color: '#fde047', mat: 'sigil',
    blurb: 'The fortress at the end of the world. Its master is every excuse you ever made.',
    mobs: [['Royal Guards', '💂'], ['Doubt Knights', '♞'], ['Gargoyles', '🦇'], ['Siege Golems', '🗿']],
    dungeon: { name: 'The Throne of Excuses', emoji: '👑', boss: 'The Excuse King', bossEmoji: '🤴', mech: { t: 'enrage' } },
  },
  {
    id: 12, name: 'The Shattered Coast', emoji: '🏝️', level: 132, color: '#2dd4bf', mat: 'shard',
    blurb: 'Past the Citadel the land breaks into islands. The tide keeps washing up every promise you ever broke.',
    mobs: [['Riptide Sirens', '🧜'], ['Shardback Crabs', '🦀'], ['Wreck Ghouls', '🧟'], ['Gullwing Harpies', '🦅']],
    dungeon: { name: 'The Sunken Promise', emoji: '⚓', boss: 'The Broken Oath', bossEmoji: '⛓️', mech: { t: 'regen' } },
  },
  {
    id: 13, name: 'The Mirage Dunes', emoji: '🏜️', level: 143, color: '#f59e0b', mat: 'sandglass',
    blurb: 'Every horizon shows someone doing better than you. None of it is real, and the sand never ends.',
    mobs: [['Mirage Stalkers', '🐆'], ['Scarab Swarms', '🪲'], ['Dune Wurms', '🪱'], ['Dust Djinn', '🌪️']],
    dungeon: { name: 'The Tomb of Lost Hours', emoji: '⏳', boss: 'The Sleepless Pharaoh', bossEmoji: '🧟‍♂️', mech: { t: 'enrage' } },
  },
  {
    id: 14, name: 'The Tangled Wilds', emoji: '🌴', level: 155, color: '#84cc16', mat: 'vine',
    blurb: 'A jungle that grows a new vine for every task you add. Cut one and two grow back.',
    mobs: [['Strangler Vines', '🌿'], ['Spore Hulks', '🍄'], ['Thorn Panthers', '🐆'], ['Rootback Toads', '🐸']],
    dungeon: { name: 'The Root Labyrinth', emoji: '🌳', boss: 'The Many-Mouthed Bloom', bossEmoji: '🌺', mech: { t: 'shield' } },
  },
  {
    id: 15, name: 'The Gilded Foundry', emoji: '⚖️', level: 167, color: '#cbd5e1', mat: 'alloy',
    blurb: 'A city of flawless machines that never ship anything. Everything here is almost ready.',
    mobs: [['Polish Drones', '🛸'], ['Gilded Sentinels', '🗿'], ['Inspector Wraiths', '👻'], ['Rivet Spiders', '🕷️']],
    dungeon: { name: 'The Proving Grounds', emoji: '📏', boss: 'Grand Inspector Vex', bossEmoji: '🧐', mech: { t: 'weak', stat: 'WIS' } },
  },
  {
    id: 16, name: 'The Dreamsea', emoji: '🌙', level: 179, color: '#c084fc', mat: 'dream',
    blurb: 'A warm, glittering sea of daydreams. Sail it too long and you forget you had somewhere to be.',
    mobs: [['Lullaby Moths', '🦋'], ['Dream Eaters', '🐡'], ['Sleepwalkers', '🧍'], ['Pillow Slimes', '💤']],
    dungeon: { name: 'The Unwaking Palace', emoji: '🏯', boss: 'The Dreamer Who Never Wakes', bossEmoji: '😴', mech: { t: 'regen' } },
  },
  {
    id: 17, name: 'The Dawnspire', emoji: '🌄', level: 190, color: '#fb7185', mat: 'dawn',
    blurb: 'The mountain at the edge of morning. At the top waits the enemy you’ve always known: who you used to be.',
    mobs: [['Echoes of Yesterday', '👤'], ['Comfort Golems', '🛋️'], ['Dawn Wardens', '🛡️'], ['Sunrise Wyrms', '🐉']],
    dungeon: { name: 'The Last Sunrise', emoji: '🌅', boss: 'The Ouroboros of Habit', bossEmoji: '🐍', mech: { t: 'weak', stat: 'VIT' } },
  },
];

export const ZONE_NAMES = ZONES.map((z) => z.name);

/** the bosses for zones 8 and up (zones 0-7 use the original 24) */
export const EXTRA_BOSSES: [name: string, icon: string, color: string, slot: 'weapon' | 'helmet' | 'armor' | 'shield' | 'boots' | 'cape', drop: string][] = [
  ['Prism Basilisk', '🦎', '#22d3ee', 'weapon', 'Refraction Blade'],
  ['The Hollow Choir', '🎶', '#67e8f9', 'helmet', 'Crown of Clarity'],
  ['Geode Colossus', '🗿', '#06b6d4', 'armor', 'Crystalheart Plate'],
  ['Wyvern Matriarch', '🐲', '#f87171', 'cape', 'Wyrmwing Mantle'],
  ['Ember Paladin', '🛡️', '#fb923c', 'shield', 'Dragonscale Bulwark'],
  ['Ashfang the Elder', '🐉', '#dc2626', 'weapon', 'Fang of Ashfang'],
  ['Star Leviathan', '🐋', '#a78bfa', 'boots', 'Tidewalkers of Night'],
  ['The Comet Queen', '☄️', '#c4b5fd', 'helmet', 'Comet Diadem'],
  ['Nebula Titan', '🌌', '#8b5cf6', 'armor', 'Nebula Aegis'],
  ['Captain of the Guard', '💂', '#fde047', 'shield', 'Citadel Wall'],
  ['The Doubt Knight', '♞', '#facc15', 'boots', 'Steps of Certainty'],
  ['The Excuse King', '🤴', '#fef08a', 'weapon', 'Crown-Breaker'],
  // ---- Act II: beyond the Citadel ----
  ['The Siren of Someday', '🧜‍♀️', '#2dd4bf', 'helmet', 'Circlet of Right Now'],
  ['Driftwood Colossus', '🪵', '#14b8a6', 'armor', 'Anchorheart Plate'],
  ['Admiral Overcommit', '🏴‍☠️', '#0d9488', 'weapon', 'The Admiral’s No'],
  ['The Mirage of Comparison', '🪞', '#fbbf24', 'cape', 'Veil of Your Own Path'],
  ['The Riddling Sphinx', '🦁', '#d97706', 'helmet', 'Sphinx-Crown of Answers'],
  ['The Hourglass Tyrant', '⌛', '#b45309', 'boots', 'Sandsteps of the Present'],
  ['The Overwhelm Hydra', '🐉', '#65a30d', 'shield', 'Hydrascale Ward'],
  ['Queen of Thorns', '🌹', '#be123c', 'weapon', 'Thornqueen’s Briar'],
  ['The Rot Beneath', '🦠', '#4d7c0f', 'armor', 'Heartwood Hauberk'],
  ['The Perfectionist Engine', '⚙️', '#94a3b8', 'helmet', 'Good-Enough Helm'],
  ['Lady Flawless', '💎', '#e2e8f0', 'cape', 'Mantle of Done'],
  ['The Endless Revision', '📝', '#64748b', 'weapon', 'The Final Edit'],
  ['The Daydream Leviathan', '🐋', '#a855f7', 'boots', 'Wakewalkers'],
  ['Mother of Maybes', '🕸️', '#9333ea', 'shield', 'Ward of Definitely'],
  ['The Sandman Unbound', '💤', '#7e22ce', 'armor', 'Dawnbreaker Plate'],
  ['Herald of Yesterday', '📯', '#fda4af', 'shield', 'Bulwark of Today'],
  ['The Comfort Colossus', '🛋️', '#f43f5e', 'helmet', 'Helm of the Hard Road'],
  ['Your Old Self', '🪞', '#ffffff', 'weapon', 'Blade of Who You Became'],
];

export const zoneOf = (i: number) => ZONES[Math.max(0, Math.min(ZONES.length - 1, i))];
export const unlocked = (level: number) => ZONES.filter((z) => level >= z.level);
export const topZone = (level: number) => unlocked(level).length - 1;
/** the zone you're adventuring in (defaults to the highest you've reached) */
export const currentZone = (h: { zone?: number; level: number }) => zoneOf(Math.min(h.zone ?? topZone(h.level), topZone(h.level)));

/** recommended power for a zone */
// a typical hero at level L has roughly 6×L power (levels + stats + gear), so arriving at a zone's level is an even fight
export const zonePower = (z: Zone) => Math.max(6, Math.round(6 * z.level));

/** how fast you clear monsters in a zone, from your power vs its recommendation (the starting zone is never slow) */
export function zoneSpeed(power: number, z: Zone) {
  const r = power / zonePower(z);
  return Math.max(z.id === 0 ? 1 : 0.5, overpower(r));
}
export function zoneRating(power: number, z: Zone): { label: string; tone: 'easy' | 'even' | 'hard' | 'deadly' } {
  const r = z.id === 0 ? Math.max(1, power / zonePower(z)) : power / zonePower(z);
  if (r >= 1.15) return { label: 'Easy', tone: 'easy' };
  if (r >= 0.9) return { label: 'Even fight', tone: 'even' };
  if (r >= 0.65) return { label: 'Tough', tone: 'hard' };
  return { label: 'Deadly', tone: 'deadly' };
}

/** power a story boss expects: its zone's, a bit more for each boss in the zone (the endless bosses keep climbing) */
export function bossPower(i: number) {
  const last = ZONES.length * 3;
  if (i >= last) return Math.round(zonePower(ZONES[ZONES.length - 1]) * (1.2 + 0.03 * (i - last)));
  return Math.round(zonePower(ZONES[Math.floor(i / 3)]) * (1 + 0.1 * (i % 3)));
}
/** a dungeon boss expects a bit more than its zone */
export const dungeonBossPower = (zone: number) => Math.round(zonePower(ZONES[zone]) * 1.2);
/** being stronger than needed always helps: exactly your ratio up to 1.25×, then diminishing returns up to 2× */
export function overpower(r: number) {
  if (r <= 1.25) return r;
  return Math.min(2, 1.25 + 0.4 * Math.log2(r / 1.25));
}
/** damage multiplier from your power vs what a boss expects (0.4× when badly under-geared, up to 2× when far stronger; the first zone is never below 1×) */
export function powerFactor(power: number, need: number, gentle = false) {
  return Math.max(gentle ? 1 : 0.4, overpower(power / need));
}

export function mechText(m: Mechanic): string {
  switch (m.t) {
    case 'enrage':
      return '😡 Enrages (+30% HP) if you go over a time-sink limit while fighting it';
    case 'weak':
      return `🎯 Weak to ${m.stat}: actions that train ${m.stat} deal double damage`;
    case 'shield':
      return '🛡️ Shielded: quests and habits hit hard, other actions deal half damage';
    case 'regen':
      return '💚 Regenerates 15% HP each day you don’t hit it';
  }
}

// ---------- weekly invasion ----------
/** each week, one of your unlocked lands (not the first) is invaded: double materials there and more rare elites */
export function invasion(level: number, weekStart: number): Zone | undefined {
  const open = unlocked(level).filter((z) => z.id > 0);
  if (open.length < 2) return undefined;
  let h = 0;
  const key = `inv-${weekStart}`;
  for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) >>> 0;
  return open[h % open.length];
}
export const INVASION_ELITE = 0.2;
