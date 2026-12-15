// Boss loot tables (WoW-style): every story boss and dungeon boss has its own named items.
// Each kill rolls the table; the strong pieces are rare, and every drop rolls its bonus strength,
// so it's worth fighting a boss again for the piece you want (or a better roll of it).
// Pure data, no store / game imports.
import type { Slot } from './types';
import type { AffixKind, When } from './gear';
import type { Src } from './classes';

export interface LootAffix {
  k: AffixKind;
  src?: Src;
  when?: When;
}
export interface BossLoot {
  /** "s<boss>-<n>" for story bosses, "d<zone>-<n>" for dungeon bosses */
  id: string;
  name: string;
  slot: Slot;
  /** chase pieces: legendary rarity, low drop chance */
  rare: boolean;
  fx: LootAffix[];
  /** relative drop weight in its table */
  weight: number;
  /** where it drops (story boss index or dungeon zone) */
  from: { kind: 'story' | 'dungeon' | 'rep'; i: number };
}

/** affix shorthand: "xp.task", "gold", "xp@morning" */
function fx(code: string): LootAffix[] {
  return code.split(',').map((c) => {
    const [base, when] = c.trim().split('@');
    const [k, src] = base.split('.');
    return { k: k as AffixKind, src: src as Src | undefined, when: when as When | undefined };
  });
}

type Row = [slot: Slot, name: string, fx: string];
// three per story boss: two regular pieces and one rare chase piece (last)
const STORY: Row[][] = [
  // ---- Mossy Hollow ----
  [['belt', 'Slime-Slick Sash', 'xp.habit,armor'], ['gloves', 'Sticky Mitts', 'mats,loot'], ['ring', 'Ring of Slow Mornings', 'xp@morning,xp.habit,petxp']],
  [['weapon', 'Not-Tomorrow Cleaver', 'xp.task,boss'], ['helmet', 'Goblin Excuse Hat', 'gold,loot'], ['amulet', 'Deadline Locket', 'xp.task,crit,gold']],
  [['cape', 'Drowsewing Cloak', 'bank,xp.timer'], ['boots', 'Night-Flutter Slippers', 'cdr,petxp'], ['helmet', 'Echolocator Hood', 'xp@night,crit,loot']],
  // ---- Sunken Ruins ----
  [['shield', 'Bogwart Buckler', 'armor,xp.deed'], ['ring', 'Lilyring', 'mats,gold'], ['boots', 'Toadleap Greaves', 'mobs,xp.deed,cdr']],
  [['gloves', 'Quill-Tip Gloves', 'xp.task,cdr'], ['belt', 'Belt of Footnotes', 'xp.timer,mats'], ['weapon', 'The Final Draft', 'xp.task,boss,crit']],
  [['armor', 'Barnacle Hauberk', 'armor,loot'], ['amulet', 'Inkpot Pendant', 'gold,mats'], ['cape', 'Eight-Armed Mantle', 'xp,mobs,loot']],
  // ---- Ashen Peaks ----
  [['weapon', 'Imp-Sting', 'crit,gold'], ['gloves', 'Cinderpaw Wraps', 'boss,mats'], ['ring', 'Ring of Little Fires', 'crit,boss,xp.deed']],
  [['armor', 'Slag Carapace', 'armor,bank'], ['belt', 'Magma-Core Girdle', 'boss,light'], ['shield', 'Heart of the Mountain', 'armor,boss,xp.timer']],
  [['cape', 'Second-Wind Plumage', 'xp.habit,light'], ['helmet', 'Burnout Circlet', 'cdr,bank'], ['amulet', 'Ash-Born Phylactery', 'xp,light,armor']],
  // ---- Frostveil ----
  [['helmet', 'Rimewhisper Cowl', 'xp.timer,cdr'], ['ring', 'Shivering Band', 'crit,petxp'], ['cape', 'Shroud of Stillness', 'xp.timer,bank,cdr']],
  [['boots', 'Snowdrift Stompers', 'mobs,armor'], ['gloves', 'Yeti-Grip Mitts', 'mats,boss'], ['belt', 'Belt of First Steps', 'xp@morning,mobs,xp.habit']],
  [['armor', 'Floe-Plated Hauberk', 'armor,dungeon'], ['weapon', 'Icicle Lance', 'boss,crit'], ['amulet', 'Wyrm-Frost Heart', 'dungeon,boss,light']],
  // ---- Clockwork City ----
  [['weapon', 'Spring-Loaded Breaker', 'boss,cdr'], ['ring', 'Ratchet Ring', 'gold,loot'], ['helmet', 'Blinkerhelm of Focus', 'xp.timer,xp.task,light']],
  [['amulet', 'Do-Not-Disturb Charm', 'light,xp.timer'], ['gloves', 'Scroll-Stop Gauntlets', 'light,armor'], ['ring', 'The Unplugged Band', 'light,xp,bank']],
  [['shield', 'Piston Guard', 'armor,dungeon'], ['belt', 'Gearwork Girdle', 'mats,mobs'], ['armor', 'Prime Chassis', 'armor,boss,dungeon']],
  // ---- Shadowmere ----
  [['cape', 'Doubtweave Cloak', 'light,xp.deed'], ['boots', 'Fogstep Boots', 'mobs,loot'], ['helmet', 'Crown of Certainty', 'light,crit,xp.task']],
  [['gloves', 'Hag-Knuckle Gloves', 'mats,petxp'], ['amulet', 'Bog-Witch Bauble', 'gold,loot'], ['belt', 'Cauldron Belt', 'mats,petxp,xp.habit']],
  [['armor', 'Lich-Ward Robes', 'armor,light'], ['ring', 'Ring of No More Excuses', 'xp.task,boss'], ['weapon', 'Phylactery-Breaker', 'boss,crit,light']],
  // ---- Skyreach ----
  [['weapon', 'Talon of the Roc', 'crit,mobs'], ['cape', 'Stormfeather Cape', 'cdr,xp.timer'], ['boots', 'Updraft Boots', 'mobs,cdr,loot']],
  [['helmet', 'Leviathan Visor', 'xp.timer,loot'], ['belt', 'Cloudbelly Belt', 'gold,bank'], ['ring', 'Ring of the Open Sky', 'xp@weekend,gold,loot']],
  [['shield', 'Thunderhead Targe', 'armor,boss'], ['gloves', 'Titan-Grip Gauntlets', 'boss,mats'], ['armor', 'Stormcore Plate', 'armor,boss,xp']],
  // ---- The Void Gate ----
  [['amulet', 'Unblinking Eye', 'crit,loot'], ['helmet', 'Watcher’s Veil', 'light,xp.timer'], ['ring', 'Band of the Hundred Eyes', 'loot,crit,dungeon']],
  [['boots', 'Coil-Step Boots', 'mobs,cdr'], ['belt', 'Ouroboros Belt', 'xp.habit,bank'], ['cape', 'Entropy Shroud', 'xp,cdr,bank']],
  [['armor', 'Unmade Regalia', 'armor,gold'], ['gloves', 'Hands of Discipline', 'xp.habit,xp.deed'], ['weapon', 'Kingmaker', 'xp,boss,gold']],
  // ---- Crystal Depths ----
  [['weapon', 'Prism Fang', 'crit,boss'], ['ring', 'Refracting Band', 'xp.task,loot'], ['amulet', 'Basilisk Eye', 'crit,boss,dungeon']],
  [['helmet', 'Chorister’s Hood', 'xp.timer,cdr'], ['amulet', 'Tuning-Fork Pendant', 'xp@morning,petxp'], ['cape', 'Mantle of Harmony', 'xp,cdr,petxp']],
  [['armor', 'Geode-Hide Plate', 'armor,mats'], ['shield', 'Colossus Facet', 'armor,dungeon'], ['belt', 'Heartstone Girdle', 'mats,armor,xp.habit']],
  // ---- Dragonspine ----
  [['cape', 'Brood-Mother Wings', 'petxp,mobs'], ['boots', 'Wyvern-Talon Boots', 'mobs,crit'], ['ring', 'Ring of the Clutch', 'petxp,xp.habit,loot']],
  [['shield', 'Oathbound Aegis', 'armor,xp.deed'], ['gloves', 'Ember Paladin Gauntlets', 'boss,light'], ['helmet', 'Helm of the Kept Oath', 'xp.deed,xp.habit,armor']],
  [['weapon', 'Elder’s Molar', 'boss,crit'], ['armor', 'Ashfang Scale Coat', 'armor,boss'], ['amulet', 'Heart of the Old Wyrm', 'xp,boss,crit']],
  // ---- The Astral Sea ----
  [['boots', 'Starwake Treads', 'mobs,xp.timer'], ['belt', 'Leviathan Cord', 'bank,gold'], ['cape', 'Mantle of the Deep Sky', 'xp@night,bank,xp.timer']],
  [['helmet', 'Comet-Tail Diadem', 'crit,cdr'], ['ring', 'Queen’s Orbit', 'gold,loot'], ['weapon', 'Falling Star', 'crit,boss,xp.task']],
  [['armor', 'Nebula Weave', 'armor,xp'], ['amulet', 'Pocket Galaxy', 'loot,mats'], ['shield', 'Event Horizon', 'armor,light,dungeon']],
  // ---- The Last Citadel ----
  [['shield', 'Gate-Captain’s Wall', 'armor,dungeon'], ['gloves', 'Gauntlets of the Watch', 'xp.timer,boss'], ['helmet', 'Captain’s Plume', 'xp,armor,dungeon']],
  [['boots', 'Steps Without Doubt', 'mobs,light'], ['belt', 'Knight’s Resolve', 'armor,xp.habit'], ['ring', 'Signet of Certainty', 'light,xp,crit']],
  [['armor', 'Excuse-Proof Mail', 'armor,light'], ['amulet', 'The Last Word', 'xp.task,gold'], ['weapon', 'Reason’s End', 'xp,boss,crit']],
  // ---- The Shattered Coast ----
  [['helmet', 'Earplugs of the Present', 'xp.task,cdr'], ['ring', 'Ring of Kept Promises', 'xp.habit,gold'], ['amulet', 'Siren’s Last Pearl', 'xp,crit,loot']],
  [['armor', 'Barnacle Bulwark', 'armor,mobs'], ['belt', 'Driftwood Cinch', 'mats,bank'], ['boots', 'Tide-Anchored Treads', 'mobs,armor,xp.deed']],
  [['weapon', 'Boarding Cutlass', 'boss,crit'], ['gloves', 'Gloves of Saying No', 'light,xp.task'], ['cape', 'The Admiral’s Ensign', 'gold,boss,loot']],
  // ---- The Mirage Dunes ----
  [['cape', 'Sandveil Shroud', 'light,xp.deed'], ['boots', 'Own-Pace Sandals', 'mobs,xp.habit'], ['ring', 'Band of Your Own Race', 'xp,light,crit']],
  [['helmet', 'Riddle-Wrapped Headdress', 'xp.timer,cdr'], ['amulet', 'Answer Stone', 'xp.task,loot'], ['gloves', 'Paws of the Sphinx', 'crit,boss,cdr']],
  [['belt', 'Belt of Spent Sand', 'bank,xp.timer'], ['shield', 'Hourglass Aegis', 'armor,cdr'], ['weapon', 'Now-Edge', 'xp.timer,boss,crit']],
  // ---- The Tangled Wilds ----
  [['shield', 'Seven-Head Targe', 'armor,boss'], ['gloves', 'Vine-Cutter Grips', 'xp.task,mats'], ['helmet', 'Crown of One Thing at a Time', 'xp.task,xp.habit,cdr']],
  [['weapon', 'Rosethorn Rapier', 'crit,gold'], ['cape', 'Petal Mantle', 'xp.deed,petxp'], ['ring', 'Thornheart Ring', 'boss,crit,light']],
  [['armor', 'Rootbound Hauberk', 'armor,mats'], ['boots', 'Mycelium Walkers', 'mobs,mats'], ['belt', 'Girdle of New Growth', 'xp.habit,petxp,armor']],
  // ---- The Gilded Foundry ----
  [['helmet', 'Good-Enough Goggles', 'xp.task,cdr'], ['belt', 'Ship-It Sash', 'xp.task,gold'], ['gloves', 'Hands That Let Go', 'xp.task,xp.deed,cdr']],
  [['cape', 'Flawless Train', 'gold,loot'], ['ring', 'Ring of Rough Edges', 'crit,xp.habit'], ['amulet', 'The Imperfect Jewel', 'xp,crit,gold']],
  [['weapon', 'Red-Pen Halberd', 'boss,xp.task'], ['armor', 'Draft-Zero Plate', 'armor,xp.timer'], ['shield', 'Shield of Version One', 'armor,boss,dungeon']],
  // ---- The Dreamsea ----
  [['boots', 'Wake-Walkers', 'mobs,xp@morning'], ['belt', 'Leviathan Line', 'bank,mobs'], ['cape', 'Cloak of Waking', 'xp@morning,light,xp']],
  [['shield', 'Ward of Decisions', 'armor,xp.task'], ['amulet', 'Maybe-Breaker Charm', 'light,cdr'], ['helmet', 'Helm of Definitely', 'xp.task,boss,crit']],
  [['armor', 'Sandman’s Nightcoat', 'armor,bank'], ['gloves', 'Sleepless Grips', 'boss,xp.timer'], ['ring', 'Ring of the Open Eye', 'xp,light,loot']],
  // ---- The Dawnspire ----
  [['shield', 'Today’s Bulwark', 'armor,light'], ['boots', 'Forward Boots', 'mobs,xp.habit'], ['amulet', 'Herald’s Silence', 'light,xp,cdr']],
  [['helmet', 'Hard-Road Helm', 'xp,armor'], ['belt', 'Belt of Getting Up', 'xp@morning,xp.habit'], ['cape', 'Mantle of Discomfort', 'xp,boss,light']],
  [['armor', 'Who-You-Are Plate', 'armor,xp'], ['ring', 'Ring of the New Self', 'xp,crit'], ['weapon', 'Dawnbringer', 'xp,boss,crit']],
];

// six per dungeon boss: five regular pieces and one rare chase piece (last)
const DUNGEON: Row[][] = [
  // The Rotting Burrow · Queen of Clutter
  [['helmet', 'Hoarder’s Crown', 'loot,gold'], ['gloves', 'Tidy-Paw Gloves', 'xp.deed,mats'], ['belt', 'Belt of a Hundred Pockets', 'mats,loot'], ['boots', 'Burrow Boots', 'dungeon,mobs'], ['cape', 'Ratking’s Train', 'gold,petxp'], ['ring', 'Ring of the Clean Slate', 'xp.deed,xp.task,dungeon']],
  // Vault of Tides · The Drowned Archivist
  [['helmet', 'Archivist’s Lens', 'xp.task,cdr'], ['armor', 'Tide-Bound Robes', 'armor,xp.timer'], ['amulet', 'Catalogue Charm', 'loot,mats'], ['weapon', 'Waterlogged Tome', 'xp.task,boss'], ['ring', 'Index Ring', 'xp.timer,gold'], ['cape', 'Mantle of Every Page', 'xp,dungeon,cdr']],
  // The Cinder Forge · Forgemaster Scorch
  [['weapon', 'Scorch’s Hammerhand', 'boss,mats'], ['gloves', 'Tongs of the Forge', 'mats,crit'], ['armor', 'Anvil-Plate', 'armor,boss'], ['shield', 'Quench Shield', 'armor,light'], ['belt', 'Bellows Belt', 'cdr,mats'], ['amulet', 'Forgeheart Ember', 'mats,boss,crit']],
  // Glacier Tomb · The Frozen Regret
  [['cape', 'Cloak of Letting Go', 'light,xp.habit'], ['boots', 'Thaw-Walkers', 'mobs,dungeon'], ['helmet', 'Hindsight Helm', 'cdr,xp.timer'], ['ring', 'Ring of Second Chances', 'armor,xp.deed'], ['gloves', 'Frostbitten Grips', 'boss,dungeon'], ['armor', 'Regret’s Rime', 'armor,light,xp']],
  // The Infinite Factory · Notification Engine
  [['helmet', 'Silencer Helm', 'light,xp.timer'], ['ring', 'Airplane-Mode Ring', 'light,bank'], ['belt', 'Conveyor Belt', 'mats,mobs'], ['gloves', 'Off-Switch Gauntlets', 'light,boss'], ['shield', 'Firewall', 'armor,dungeon'], ['amulet', 'The Quiet Hour', 'light,xp.timer,bank']],
  // Witchlight Hollow · The Hollow Matron
  [['cape', 'Witchlight Shawl', 'xp@night,cdr'], ['amulet', 'Candle-Wick Charm', 'light,petxp'], ['gloves', 'Hexbinder Gloves', 'crit,dungeon'], ['boots', 'Mirewalk Boots', 'mobs,mats'], ['helmet', 'Matron’s Veil', 'xp.habit,armor'], ['weapon', 'Hollow-Heart Hex', 'crit,boss,light']],
  // The Thunder Spire · Captain Galeheart
  [['weapon', 'Galeheart’s Cutlass', 'gold,crit'], ['helmet', 'Tricorn of Plunder', 'gold,loot'], ['boots', 'Deckrunner Boots', 'mobs,cdr'], ['ring', 'Pirate’s Promise', 'gold,xp.deed'], ['belt', 'Bandolier of Spoils', 'loot,mats'], ['cape', 'Jolly Stormsail', 'gold,loot,mobs']],
  // The Rift Below · The Nameless Hunger
  [['armor', 'Hungering Carapace', 'armor,boss'], ['amulet', 'Void-Tooth Pendant', 'crit,loot'], ['gloves', 'Grasp of Nothing', 'boss,dungeon'], ['ring', 'Ring of Enough', 'gold,bank'], ['cape', 'Starless Wrap', 'light,xp@night'], ['belt', 'Belt of the Endless Maw', 'xp,dungeon,loot']],
  // The Echoing Geode · The Mirror Tyrant
  [['shield', 'Mirror-Shield', 'armor,light'], ['helmet', 'Facet Crown', 'xp.task,crit'], ['ring', 'Reflection Band', 'xp.habit,xp.deed'], ['armor', 'Prismplate', 'armor,xp.timer'], ['amulet', 'True-Self Locket', 'light,cdr'], ['weapon', 'Shatterpoint', 'boss,crit,xp']],
  // The Wyrm’s Heart · Old Ashfang
  [['armor', 'Wyrmheart Cuirass', 'armor,boss'], ['helmet', 'Horned Dragonhelm', 'boss,crit'], ['gloves', 'Hoardclaw Gauntlets', 'gold,loot'], ['boots', 'Lava-Wade Boots', 'mobs,armor'], ['belt', 'Scaled Cinch', 'dungeon,mats'], ['ring', 'Ashfang’s Eye', 'boss,crit,gold']],
  // The Drowned Constellation · The Tidecaller of Night
  [['cape', 'Tidecaller’s Mantle', 'xp@night,bank'], ['ring', 'Moon-Tide Ring', 'xp@morning,cdr'], ['amulet', 'Astrolabe Pendant', 'xp.timer,loot'], ['shield', 'Night-Wave Ward', 'armor,dungeon'], ['boots', 'Starlit Sandals', 'mobs,petxp'], ['helmet', 'Crown of Tides', 'xp,cdr,light']],
  // The Throne of Excuses · The Excuse King
  [['weapon', 'Scepter of No Excuses', 'xp.task,boss'], ['armor', 'Kingslayer Plate', 'armor,boss'], ['cape', 'Royal Train of Resolve', 'light,xp.habit'], ['amulet', 'Crownjewel of Discipline', 'xp,gold'], ['gloves', 'Throne-Breaker Fists', 'boss,crit'], ['ring', 'The One Habit', 'xp,xp.habit,light']],
  // The Sunken Promise · The Broken Oath
  [['helmet', 'Oath-Keeper’s Coif', 'xp.habit,armor'], ['ring', 'Unbroken Band', 'xp.habit,light'], ['belt', 'Chain-Link Girdle', 'armor,dungeon'], ['boots', 'Salt-Crust Greaves', 'mobs,dungeon'], ['gloves', 'Mended Gauntlets', 'boss,xp.deed'], ['amulet', 'The Promise Kept', 'xp,xp.habit,light']],
  // The Tomb of Lost Hours · The Sleepless Pharaoh
  [['helmet', 'Pharaoh’s Nemes', 'gold,dungeon'], ['armor', 'Linen of Rest', 'armor,bank'], ['ring', 'Scarab Signet', 'loot,gold'], ['cape', 'Burial Shroud of Hours', 'bank,xp.timer'], ['gloves', 'Embalmer’s Wraps', 'mats,dungeon'], ['weapon', 'Khopesh of Found Time', 'xp.timer,boss,crit']],
  // The Root Labyrinth · The Many-Mouthed Bloom
  [['cape', 'Bloomcloak', 'petxp,xp.deed'], ['boots', 'Labyrinth Runners', 'dungeon,mobs'], ['amulet', 'Seed of Focus', 'xp.task,cdr'], ['shield', 'Root-Woven Ward', 'armor,mats'], ['helmet', 'Petal Crown', 'xp.habit,petxp'], ['armor', 'Heart of the Bloom', 'armor,xp,mats']],
  // The Proving Grounds · Grand Inspector Vex
  [['helmet', 'Inspector’s Monocle', 'crit,loot'], ['gloves', 'Stamp of Approval', 'xp.task,gold'], ['belt', 'Measuring Belt', 'mats,cdr'], ['ring', 'Ring of Passing Grade', 'xp,armor'], ['boots', 'Clipboard Boots', 'mobs,dungeon'], ['shield', 'The Seal of Done', 'armor,xp.task,boss']],
  // The Unwaking Palace · The Dreamer Who Never Wakes
  [['cape', 'Starlit Duvet', 'bank,armor'], ['helmet', 'Nightcap of Waking', 'xp@morning,cdr'], ['ring', 'Alarm Ring', 'xp@morning,light'], ['gloves', 'Dreamcatcher Gloves', 'loot,mats'], ['belt', 'Sash of Sweet Dreams', 'xp.timer,bank'], ['weapon', 'Waking Blade', 'boss,crit,xp@morning']],
  // The Last Sunrise · The Ouroboros of Habit
  [['armor', 'Scales of the Ouroboros', 'armor,xp.habit'], ['amulet', 'Tail-in-Mouth Pendant', 'xp.habit,cdr'], ['boots', 'Sunrise Treads', 'mobs,xp@morning'], ['cape', 'Cloak of the Unbroken Chain', 'xp.habit,bank'], ['helmet', 'Daybreak Crown', 'xp,light'], ['ring', 'The Ring of Every Day', 'xp.habit,xp,crit']],
];

// three per town quartermaster (Honored / Revered / Exalted); the last is legendary
const REPG: Row[][] = [
  [['cape', 'Bramblewick Shawl', 'xp.habit,mats'], ['boots', 'Harvest Boots', 'xp.deed,mobs'], ['amulet', 'Heart of the Hollow', 'xp.habit,petxp,xp@morning']],
  [['helmet', 'Saltmarrow Tricorn', 'xp.task,loot'], ['belt', 'Dockhand’s Belt', 'mats,gold'], ['ring', 'Archivist’s Seal', 'xp.task,xp.timer,cdr']],
  [['gloves', 'Cinderhold Gauntlets', 'boss,mats'], ['armor', 'Ember Monk’s Robe', 'light,armor'], ['weapon', 'Forge-Sister’s Masterwork', 'boss,crit,xp.timer']],
  [['cape', 'Hearthstead Wool Cloak', 'armor,xp.habit'], ['boots', 'Snow Scout Boots', 'mobs,xp@morning'], ['armor', 'Granny’s Great Jumper', 'armor,xp.timer,bank']],
  [['helmet', 'Gearwick Goggles', 'xp.task,cdr'], ['ring', 'Ring of Silence', 'light,xp.timer'], ['gloves', 'Tinker’s Perfect Hands', 'mats,cdr,xp.task']],
  [['amulet', 'Lanternfen Lantern-Charm', 'light,xp@night'], ['cape', 'Fogwalker Mantle', 'crit,loot'], ['helmet', 'Agatha’s Good Hat', 'crit,xp,petxp']],
  [['boots', 'Windport Sky-Boots', 'mobs,gold'], ['belt', 'Purser’s Purse-Belt', 'gold,loot'], ['weapon', 'Captain Vela’s Saber', 'gold,crit,mobs']],
  [['ring', 'Last Light Signet', 'loot,light'], ['armor', 'Watcher’s Coat', 'armor,xp.timer'], ['amulet', 'Orrin’s Void Compass', 'loot,dungeon,xp']],
  [['gloves', 'Echo Hall Gemcutters', 'mats,crit'], ['amulet', 'Lyra’s Tuning Stone', 'cdr,xp@morning'], ['shield', 'Singing Crystal Ward', 'armor,cdr,light']],
  [['shield', 'Scalebridge Tower Shield', 'armor,boss'], ['helmet', 'Dragon-Tender’s Helm', 'petxp,armor'], ['armor', 'Sir Aldric’s Oathplate', 'armor,boss,xp.task']],
  [['belt', 'Starharbor Sash', 'xp.timer,bank'], ['ring', 'Navigator’s Ring', 'xp,cdr'], ['cape', 'Whale-Song Mantle', 'xp,petxp,xp@night']],
  [['weapon', 'General’s Warblade', 'boss,dungeon'], ['boots', 'Herald’s Boots', 'mobs,light'], ['helmet', 'Crown of the Siege', 'xp,boss,dungeon']],
  [['boots', 'Wrackhaven Wading Boots', 'mobs,loot'], ['cape', 'Harbormistress’s Oilcloak', 'armor,gold'], ['ring', 'Quill’s Compass Ring', 'mobs,loot,xp.deed']],
  [['belt', 'Caravan Sash', 'gold,bank'], ['helmet', 'Desert Wrap of Clear Sight', 'light,xp.timer'], ['amulet', 'Ninewells Water-Charm', 'xp,xp.habit,armor']],
  [['gloves', 'Forager’s Gloves', 'mats,loot'], ['boots', 'Canopy Climbers', 'mobs,cdr'], ['weapon', 'Thessaly’s Longbow-Blade', 'boss,crit,mats']],
  [['ring', 'Assessor’s Seal', 'xp.task,gold'], ['gloves', 'Dot’s Workshop Gloves', 'xp.task,mats'], ['armor', 'Ledgerton Field Plate', 'armor,xp.task,cdr']],
  [['cape', 'Lantern-Keeper’s Cloak', 'light,xp@night'], ['ring', 'Moonstone of Waking', 'xp@morning,xp.timer'], ['helmet', 'Captain Hush’s Tricorn', 'xp,loot,cdr']],
  [['boots', 'Summit Boots', 'mobs,armor'], ['amulet', 'Hermit’s Candle', 'light,xp'], ['shield', 'Shield of First Light', 'armor,xp,boss']],
];

const build = (rows: Row[][], kind: 'story' | 'dungeon' | 'rep'): BossLoot[][] =>
  rows.map((list, i) =>
    list.map(([slot, name, code], n) => {
      const rare = n === list.length - 1;
      return { id: `${kind[0]}${i}-${n}`, name, slot, rare, fx: fx(code), weight: rare ? (kind === 'dungeon' ? 2.5 : 1) : 10, from: { kind, i } };
    }),
  );

export const STORY_LOOT = build(STORY, 'story');
export const DUNGEON_LOOT = build(DUNGEON, 'dungeon');
export const REP_LOOT = build(REPG, 'rep');
/** boss loot (story + dungeon), the collection's Boss loot pages */
export const ALL_LOOT: BossLoot[] = [...STORY_LOOT.flat(), ...DUNGEON_LOOT.flat()];
const BY_ID = new Map([...ALL_LOOT, ...REP_LOOT.flat()].map((x) => [x.id, x]));
export const lootById = (id?: string) => (id ? BY_ID.get(id) : undefined);

/** a story boss's table (the endless bosses after the last story boss reuse the story tables) */
export const storyTable = (bossIdx: number) => STORY_LOOT[bossIdx % STORY_LOOT.length];
export const dungeonTable = (zone: number) => DUNGEON_LOOT[zone];

/** chance (0–1) a single table roll gives this piece */
export function lootChance(table: BossLoot[], id: string) {
  const tot = table.reduce((a, x) => a + x.weight, 0);
  return (table.find((x) => x.id === id)?.weight ?? 0) / tot;
}
export function pickLoot(table: BossLoot[], rnd = Math.random): BossLoot {
  let x = rnd() * table.reduce((a, b) => a + b.weight, 0);
  for (const it of table) if ((x -= it.weight) <= 0) return it;
  return table[table.length - 1];
}

/** a story boss's signature legendary drops for sure the first time, then this often */
export const SIGNATURE_REPEAT = 0.08;

// ---- bad-luck protection: every kill without the rare piece makes it likelier; guaranteed on the PITY-th dry kill ----
export const RARE_PITY = 15;
const PITY_STEP = 0.008;
/** "s4" / "d2": which table an item or kill belongs to (story tables repeat for endless bosses) */
export const tableKey = (kind: 'story' | 'dungeon', i: number) => (kind === 'story' ? `s${i % STORY.length}` : `d${i}`);
export const keyOfLoot = (id: string) => id.split('-')[0];
/** chance the next kill drops this table's rare piece, after `dry` kills without it */
export function rareChance(table: BossLoot[], dry: number) {
  if (dry + 1 >= RARE_PITY) return 1;
  const rare = table.find((x) => x.rare);
  return rare ? Math.min(1, lootChance(table, rare.id) + dry * PITY_STEP) : 0;
}

// ---- boss marks: per-zone tokens from boss kills, spent on the exact piece you want ----
export const MARK_COST = { regular: 10, rare: 30 };
export const MARKS = { first: 5, refight: 2, dungeon: 6 };
export const markZone = (kind: 'story' | 'dungeon' | 'rep', i: number) => (kind === 'story' ? Math.floor((i % STORY.length) / 3) : i);
export const markCost = (l: BossLoot) => (l.rare ? MARK_COST.rare : MARK_COST.regular);
/** chance of a second table roll on any boss kill */
export const BONUS_ROLL = 0.2;
