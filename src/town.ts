// Towns: each zone has townsfolk with a 6-step story, optional contracts you pick up (like quests in an MMO),
// reputation that unlocks a quartermaster's stock and permanent perks, and an Exalted pet + title.
// Pure data + helpers (no store imports).
import type { StatKey } from './types';
import type { Src } from './classes';
import type { AffixKind, When } from './gear';
import { ZONES } from './world';
import { hashId } from './time';

// ---------- goals ----------
/** what a quest asks for. Progress only counts after you accept it. */
export type Goal =
  | { k: 'act'; n: number; src?: Src; stat?: StatKey; when?: When }
  | { k: 'xp'; n: number; src?: Src }
  | { k: 'kills'; n: number; zone: number }
  | { k: 'dmg'; n: number }
  | { k: 'boss'; n: number };

const SRC_WORD: Record<string, [string, string]> = { task: ['quest', 'quests'], habit: ['habit', 'habits'], deed: ['deed', 'deeds'], timer: ['tracked activity', 'tracked activities'] };
const STAT_WORD: Record<StatKey, string> = { STR: 'STR things (exercise, chores…)', INT: 'INT things (study, reading, work…)', VIT: 'VIT things (sleep, food, health…)', WIS: 'WIS things (mindfulness, planning, people…)' };
const WHEN_WORD: Record<When, string> = { morning: 'before 10am', night: 'after 9pm', weekend: 'on a weekend', weekday: 'on a weekday' };

export function goalText(g: Goal): string {
  switch (g.k) {
    case 'act': {
      const what = g.stat ? STAT_WORD[g.stat] : g.src ? SRC_WORD[g.src][g.n === 1 ? 0 : 1] : g.n === 1 ? 'good thing' : 'good things';
      const verb = g.src === 'task' ? 'Finish' : g.src === 'habit' ? 'Check off' : g.stat ? 'Do' : 'Log';
      return `${verb} ${g.n} ${what}${g.when ? ` ${WHEN_WORD[g.when]}` : ''}`;
    }
    case 'xp':
      return `Earn ${g.n} XP${g.src ? ` from ${SRC_WORD[g.src][1]}` : ''}`;
    case 'kills':
      return `Slay ${g.n} monsters in ${ZONES[g.zone].name} (adventures)`;
    case 'dmg':
      return `Deal ${g.n} damage to bosses`;
    case 'boss':
      return `Defeat ${g.n} boss${g.n > 1 ? 'es' : ''} (story or re-fight)`;
  }
}

/** something that happened, for quest progress */
export interface QuestEvent {
  src?: Src;
  stat?: StatKey;
  xp?: number;
  kills?: number;
  killZone?: number;
  dmg?: number;
  boss?: number;
  /** time of the action */
  at?: number;
}
export function goalGain(g: Goal, e: QuestEvent, whenOk: (w: When) => boolean): number {
  switch (g.k) {
    case 'act':
      if (!e.src || e.src === 'note' || e.xp === undefined) return 0;
      if (g.src && e.src !== g.src) return 0;
      if (g.stat && e.stat !== g.stat) return 0;
      if (g.when && !whenOk(g.when)) return 0;
      return 1;
    case 'xp':
      if (!e.xp || (g.src && e.src !== g.src) || e.src === 'note') return 0;
      return e.xp;
    case 'kills':
      return e.kills && e.killZone === g.zone ? e.kills : 0;
    case 'dmg':
      return e.dmg ?? 0;
    case 'boss':
      return e.boss ?? 0;
  }
}

/** quest sizes grow with the zone */
function scale(g: Goal, z: number): Goal {
  const m = { act: 1 + z * 0.12, xp: 1 + z * 0.35, kills: 1 + z * 0.1, dmg: 1 + z * 0.8, boss: 1 }[g.k];
  return { ...g, n: Math.max(1, Math.round(g.n * m)) } as Goal;
}
/** goal shorthand: "task:2", "STR:3", "morning:2", "deed:5", "xp:250", "timer:80" (timer XP), "kills:20", "dmg:300", "boss:1" */
function goal(code: string, z: number, scaled = true): Goal {
  const [k, v] = code.split(':');
  const n = Number(v);
  let g: Goal;
  if (k === 'task' || k === 'deed' || k === 'habit') g = { k: 'act', n, src: k };
  else if (k === 'STR' || k === 'INT' || k === 'VIT' || k === 'WIS') g = { k: 'act', n, stat: k };
  else if (k === 'morning' || k === 'night' || k === 'weekend') g = { k: 'act', n, when: k };
  else if (k === 'timer') g = { k: 'xp', n, src: 'timer' };
  else if (k === 'xp') g = { k: 'xp', n };
  else if (k === 'kills') g = { k: 'kills', n, zone: z };
  else if (k === 'dmg') g = { k: 'dmg', n };
  else g = { k: 'boss', n };
  return scaled ? scale(g, z) : g;
}

// ---------- townsfolk ----------
export interface Npc {
  id: string;
  name: string;
  emoji: string;
  role: string;
  /** the kind of help they ask for in contracts */
  stat: StatKey;
}
export interface StoryStep {
  npc: number;
  /** what they say when offering it */
  ask: string;
  /** what they say when you turn it in */
  done: string;
  goal: Goal;
}
export interface Town {
  zone: number;
  name: string;
  npcs: Npc[];
  /** the quartermaster (rep vendor) */
  qm: { name: string; emoji: string };
  story: StoryStep[];
  /** rep perk: a permanent bonus that grows with your rank */
  perk: { k: AffixKind; src?: Src; v: [number, number, number, number] };
  /** Exalted: a pet egg of this zone's species and a title */
  pet: string;
  title: string;
}

type S = [npc: number, goal: string, ask: string, done: string];
type TownRow = [name: string, npcs: [string, string, string, StatKey][], qm: [string, string], perk: Town['perk'], pet: string, title: string, story: S[]];

const T: TownRow[] = [
  [
    'Bramblewick',
    [['Old Tilly', '👵', 'Herbalist', 'VIT'], ['Pip', '🧑‍🌾', 'Goblin-wrangler', 'STR']],
    ['Mayor Burrows', '🧔'],
    { k: 'xp', src: 'habit', v: [2, 4, 6, 9] },
    'mossling',
    'Friend of Bramblewick',
    [
      [0, 'task:2', 'Slimes have eaten half my garden. Show me you can see a thing through: finish 2 quests.', 'Well now! You actually finished. That’s rare round here.'],
      [1, 'kills:20', 'Goblins nicked my tools again. Go on an adventure here and thin them out a bit.', 'Ha! They’ll think twice before raiding my shed.'],
      [0, 'deed:5', 'Herbs grow from small, steady care. Log 5 deeds and I’ll teach you a thing or two.', 'See? Little things add up. That’s the whole secret.'],
      [1, 'dmg:300', 'The goblins answer to something bigger. Hit the bosses hard, show it we’re not scared.', 'I heard the roar from here! Good work.'],
      [0, 'morning:2', 'The best hours are the early ones. Do 2 things before 10am, dear.', 'Up with the sun! You’ll go far.'],
      [1, 'xp:250', 'One last push before the harvest. Earn 250 XP and Bramblewick will owe you.', 'The whole village is talking about you. Here, you’ve earned this.'],
    ],
  ],
  [
    'Saltmarrow',
    [['Archivist Nell', '📚', 'Keeper of drowned books', 'INT'], ['Captain Brine', '⚓', 'Retired sailor', 'STR']],
    ['Dockmaster Wren', '🧑‍✈️'],
    { k: 'xp', src: 'task', v: [2, 4, 6, 9] },
    'tidepup',
    'Friend of Saltmarrow',
    [
      [0, 'INT:3', 'The tide took our records. Help me rebuild: do 3 INT things.', 'Every page saved is a page remembered. Thank you.'],
      [1, 'kills:20', 'Crabs on the docks, eels in the nets. Go hunt them, sailor.', 'The docks are quiet again. Good hands, those.'],
      [0, 'task:3', 'An unfinished list is just a wish. Finish 3 quests for me.', 'Crossed off! Do you know how satisfying that is to an archivist?'],
      [1, 'STR:3', 'A sailor’s back is a sailor’s fortune. Do 3 STR things.', 'Now that’s a crew I’d sail with.'],
      [0, 'timer:80', 'Deep study takes deep focus. Earn 80 XP from tracked activities.', 'You sat with it. Most people don’t.'],
      [1, 'boss:1', 'Something big is stirring in the ruins. Bring down a boss.', 'The ruins breathe easier. Saltmarrow won’t forget it.'],
    ],
  ],
  [
    'Cinderhold',
    [['Forge-sister Ada', '👩‍🏭', 'Smith', 'STR'], ['Brother Sol', '🧘', 'Ember monk', 'WIS']],
    ['Quartermaster Kael', '🧑‍🏭'],
    { k: 'boss', v: [3, 6, 9, 13] },
    'cinderkit',
    'Friend of Cinderhold',
    [
      [0, 'STR:4', 'The forge wants arms that can swing. Do 4 STR things.', 'Ha! You’ve got the shoulders for it now.'],
      [1, 'WIS:3', 'Fire that burns too hot burns out. Do 3 WIS things to cool your mind.', 'Calm flame, long flame.'],
      [0, 'kills:25', 'Imps keep stealing my coal. Hunt them down.', 'Coal stays in the scuttle where it belongs. Thanks!'],
      [1, 'deed:6', 'Rest is part of the work. Log 6 deeds between your efforts.', 'You’re learning to pace yourself. Good.'],
      [0, 'dmg:400', 'I made something for the bosses up there. Go test it: deal some real damage.', 'It held! I’ll make a hundred more.'],
      [1, 'xp:300', 'Burnout lives on this mountain. Beat it by keeping on: earn 300 XP.', 'You walked through the fire and kept your spark. Cinderhold is yours.'],
    ],
  ],
  [
    'Hearthstead',
    [['Granny Frost', '🧶', 'Knitter of warm things', 'VIT'], ['Ranger Ilse', '🏹', 'Snow scout', 'STR']],
    ['Trader Olaf', '🧑‍🦰'],
    { k: 'xp', src: 'timer', v: [2, 4, 6, 9] },
    'snowkit',
    'Friend of Hearthstead',
    [
      [0, 'VIT:3', 'The cold gets into the bones. Take care of yourself: 3 VIT things.', 'There, a bit of colour in your cheeks.'],
      [1, 'kills:25', 'Ice wolves are circling the village. Thin the pack.', 'They’ve gone back to the mountains. Well hunted.'],
      [0, 'task:3', 'Inertia freezes people right where they stand. Finish 3 quests and keep moving.', 'Look at you, not frozen at all!'],
      [1, 'morning:3', 'Scouts move at first light. Do 3 things before 10am.', 'You’ve got a ranger’s clock now.'],
      [0, 'timer:100', 'Long winter nights are for long, focused work. Earn 100 XP from tracked activities.', 'Warm work for cold days. Lovely.'],
      [1, 'dmg:500', 'The Glacier Wyrm is waking. Hit the bosses before it’s fully up.', 'The ice is cracking and it’s not us that’s breaking. Hearthstead thanks you.'],
    ],
  ],
  [
    'Gearwick',
    [['Tinker Bolt', '🧑‍🔧', 'Inventor', 'INT'], ['Brother Ota', '🤫', 'Monk of silence', 'WIS']],
    ['Supplier Gizmo', '🤖'],
    { k: 'light', v: [5, 10, 15, 22] },
    'cogpup',
    'Friend of Gearwick',
    [
      [0, 'INT:4', 'My machines need a sharp mind. Do 4 INT things.', 'Brilliant! Now hand me that spanner.'],
      [1, 'timer:100', '…(He hands you a note: "Focus. 100 XP from tracked activities. No distractions.")', '…(He bows. You feel quieter inside.)'],
      [0, 'kills:30', 'Rogue automatons are loose again. Help me round them up.', 'Back in their crates. I owe you a gear.'],
      [1, 'WIS:3', '…(Another note: "3 WIS things. Breathe.")', '…(A smile. The first one you’ve seen from him.)'],
      [0, 'task:4', 'Every machine is just a list of small jobs. Finish 4 quests.', 'Clunk, whirr, done! That’s how it’s supposed to sound.'],
      [1, 'boss:1', '…(The note just says: "The Engine.")', '…(He rings a single bell. The whole city goes quiet for you.)'],
    ],
  ],
  [
    'Lanternfen',
    [['Lamplighter Moss', '🏮', 'Keeps the lanterns lit', 'WIS'], ['Agatha', '🧙‍♀️', 'Bog witch (the nice one)', 'INT']],
    ['Peddler Hob', '🧌'],
    { k: 'crit', v: [0.5, 1, 1.5, 2.5] },
    'wisp',
    'Friend of Lanternfen',
    [
      [0, 'night:2', 'Doubt comes out after dark. Do 2 good things after 9pm and keep a lantern lit.', 'Still burning. Doubt hates that.'],
      [1, 'INT:4', 'A witch is just someone who studied. Do 4 INT things.', 'Ooh, you’ve got the knack.'],
      [0, 'kills:30', 'Wraiths keep snuffing my lamps. Chase them off.', 'Every lamp is lit. First time in years.'],
      [1, 'deed:7', 'Little rituals keep the fog away. Log 7 deeds.', 'There. Can you feel how much lighter it is?'],
      [0, 'WIS:4', 'Light comes from inside, mostly. Do 4 WIS things.', 'You’re glowing a bit. Truly.'],
      [1, 'dmg:700', 'The Lich of Excuses thinks it can’t be touched. Prove it wrong.', 'Its excuses ran out before your patience did. Lanternfen is in your debt.'],
    ],
  ],
  [
    'Windport',
    [['Sky-Captain Vela', '👩‍✈️', 'Airship captain', 'STR'], ['Finch', '🗺️', 'Cartographer', 'INT']],
    ['Purser Gull', '🦜'],
    { k: 'gold', v: [3, 6, 9, 13] },
    'skyray',
    'Friend of Windport',
    [
      [0, 'STR:4', 'Rigging doesn’t climb itself. Do 4 STR things.', 'You’d make a fine deckhand.'],
      [1, 'task:4', 'Maps are just finished journeys. Finish 4 quests.', 'Another island charted, thanks to you.'],
      [0, 'kills:30', 'Sky pirates raided the docks. Hunt them down.', 'Their flag’s in my trophy chest now.'],
      [1, 'timer:120', 'Charting takes patience. Earn 120 XP from tracked activities.', 'Steady hand, steady map.'],
      [0, 'weekend:3', 'Even captains need shore leave done right. Do 3 good things on a weekend.', 'Rested and ready. That’s how you fly.'],
      [1, 'boss:1', 'The storm has a heart, and it’s a boss. Take it down.', 'Clear skies as far as the map goes. Windport salutes you.'],
    ],
  ],
  [
    'Last Light',
    [['Watcher Ren', '👁️', 'Guards the Gate', 'WIS'], ['Orrin', '📖', 'Void scholar', 'INT']],
    ['Keeper Mott', '🕯️'],
    { k: 'loot', v: [4, 8, 12, 18] },
    'voidling',
    'Friend of Last Light',
    [
      [0, 'WIS:4', 'Things from outside feed on chaos. Do 4 WIS things to keep your head clear.', 'Steady. The Gate flickers less when you’re near.'],
      [1, 'INT:5', 'The Void has rules, if you study hard enough. Do 5 INT things.', 'Fascinating. You might understand it better than I do.'],
      [0, 'kills:35', 'Void spawn are slipping through. Push them back.', 'The seam is holding. For now.'],
      [1, 'xp:500', 'Energy holds the Gate shut. Earn 500 XP.', 'The readings are… remarkable.'],
      [0, 'task:4', 'Entropy wins when things are left undone. Finish 4 quests.', 'Order, against all odds.'],
      [1, 'dmg:1200', 'The Unmade King is coming through. Strike first.', 'The Gate is sealed tighter than ever. Last Light will tell stories of you.'],
    ],
  ],
  [
    'Echo Hall',
    [['Lyra', '🎶', 'Crystal singer', 'WIS'], ['Grub', '⛏️', 'Deep miner', 'STR']],
    ['Gemcutter Fen', '💎'],
    { k: 'cdr', v: [2, 4, 7, 10] },
    'geodling',
    'Friend of Echo Hall',
    [
      [1, 'STR:5', 'Crystals don’t mine themselves. Do 5 STR things.', 'Strong arms! The seam’s open.'],
      [0, 'WIS:4', 'The crystals echo every thought. Make yours kind: 4 WIS things.', 'Listen… they’re humming your tune.'],
      [1, 'kills:35', 'Golems are blocking the tunnels. Clear them.', 'Tunnels are open. Mind your head.'],
      [0, 'morning:3', 'The caves sing best at dawn. Do 3 things before 10am.', 'Did you hear that? The whole hall answered.'],
      [1, 'deed:8', 'Mining’s a hundred small swings. Log 8 deeds.', 'Swing, swing, swing, gem! That’s the job.'],
      [0, 'boss:1', 'Something in the deep is singing wrong. Silence it.', 'Harmony again. Echo Hall will sing your name.'],
    ],
  ],
  [
    'Scalebridge',
    [['Hesk', '🐲', 'Dragon-tender', 'VIT'], ['Sir Aldric', '🛡️', 'Old knight', 'STR']],
    ['Armorer Brann', '🧔‍♂️'],
    { k: 'armor', v: [1, 2, 3, 5] },
    'drakelet',
    'Friend of Scalebridge',
    [
      [0, 'VIT:5', 'Dragons respect the healthy. Do 5 VIT things.', 'The hatchlings like you. That’s a good sign.'],
      [1, 'STR:5', 'A knight trains every day. Do 5 STR things.', 'Not bad, squire. Not bad at all.'],
      [0, 'kills:40', 'Drakes are raiding the herd. Drive them off.', 'The herd sleeps safe tonight.'],
      [1, 'task:5', 'An oath is a promise you finish. Finish 5 quests.', 'Spoken like a true knight.'],
      [0, 'xp:700', 'The mountain shifts when the dragon dreams. Earn 700 XP to keep it calm.', 'Still sleeping. You did that.'],
      [1, 'dmg:1800', 'Ashfang the Elder stirs. Meet it with steel.', 'The old wyrm bows its head. Scalebridge names you knight.'],
    ],
  ],
  [
    'Starharbor',
    [['Navigator Io', '🧭', 'Star-reader', 'INT'], ['Nami', '🐋', 'Whale-singer', 'VIT']],
    ['Chandler Orla', '🧑‍🚀'],
    { k: 'xp', v: [1, 2, 3, 5] },
    'starfry',
    'Friend of Starharbor',
    [
      [0, 'INT:5', 'Only the disciplined can read the stars. Do 5 INT things.', 'You see it too, don’t you? The pattern.'],
      [1, 'VIT:5', 'Sailing the stars takes a body that’s cared for. Do 5 VIT things.', 'The whales sang for you just now.'],
      [0, 'timer:200', 'A long voyage is a long focus. Earn 200 XP from tracked activities.', 'Course held true. Well sailed.'],
      [1, 'kills:40', 'Comet sharks are hunting the calves. Protect them.', 'The pod is safe. Thank you.'],
      [0, 'night:3', 'The stars only come out at night. Do 3 good things after 9pm.', 'Look up. They’re brighter for you.'],
      [1, 'boss:2', 'Two great shadows move under the stars. Defeat 2 bosses.', 'The sea is calm and full of song. Starharbor is home to you now.'],
    ],
  ],
  [
    'Siege Camp',
    [['General Rowe', '🎖️', 'Leads the siege', 'STR'], ['Herald Pell', '📯', 'Carries the word', 'WIS']],
    ['Provisioner Tam', '🪖'],
    { k: 'dungeon', v: [4, 8, 12, 18] },
    'gryphling',
    'Friend of the Siege',
    [
      [0, 'STR:6', 'The walls won’t fall to wishes. Do 6 STR things.', 'That’s the strength we need on the line.'],
      [1, 'WIS:5', 'Every excuse is a voice in your head. Answer it: 5 WIS things.', 'The camp is louder with courage now.'],
      [0, 'kills:45', 'The Royal Guard sallies out at dawn. Push them back.', 'The line holds! Hurrah!'],
      [1, 'task:6', 'The King feeds on unfinished things. Finish 6 quests.', 'Word is spreading: the excuses are running out.'],
      [0, 'xp:1000', 'One great push. Earn 1000 XP.', 'The gate is cracking!'],
      [1, 'dmg:3000', 'The Excuse King waits on his throne. End it.', 'No more excuses. The war is won, and it was you.'],
    ],
  ],
  [
    'Wrackhaven',
    [['Beachcomber Sela', '🐚', 'Keeps what the tide returns', 'WIS'], ['Old Marrow', '⚓', 'Wreck-diver', 'STR']],
    ['Harbormistress Quill', '🧭'],
    { k: 'mobs', v: [5, 10, 15, 22] },
    'shellfin',
    'Friend of Wrackhaven',
    [
      [0, 'WIS:6', 'Every shard on this beach is a promise someone broke. Make a few good ones instead: do 6 WIS things.', 'Look at that. The tide brought nothing back today.'],
      [1, 'STR:6', 'I dive the wrecks for what’s worth saving. Keep your strength up with me: 6 STR things.', 'Lungs like a whale. You’ll do.'],
      [0, 'task:6', 'A promise kept is a quest finished. Finish 6 quests.', 'Six promises, kept. The sirens went quiet for a moment.'],
      [1, 'kills:50', 'Wreck ghouls are dragging divers under. Clear the shallows.', 'The water’s safe again. I owe you a drink.'],
      [0, 'morning:4', 'The sirens sing loudest at night. Beat them to the day: 4 good things before 10am.', 'You got up before the song did. Clever.'],
      [1, 'boss:2', 'Something huge keeps the islands apart. Bring down 2 bosses and we can sail again.', 'The islands are joining up. Wrackhaven is yours as much as ours now.'],
    ],
  ],
  [
    'Ninewells',
    [['Water-Keeper Amun', '🏺', 'Guards the last true well', 'VIT'], ['Sand-Seer Ila', '🔮', 'Sees through mirages', 'WIS']],
    ['Caravan-Master Dov', '🐪'],
    { k: 'bank', v: [5, 10, 15, 22] },
    'dunefox',
    'Friend of Ninewells',
    [
      [0, 'VIT:6', 'Out here, the ones who drink and rest are the ones who make it. Do 6 VIT things.', 'You look ten years younger. The desert will notice.'],
      [1, 'WIS:6', 'A mirage only works if you keep looking at other people. Look inward: 6 WIS things.', 'There. Did you see it flicker? It knows you’re not watching it anymore.'],
      [0, 'habit:10', 'The well fills drop by drop. Check off 10 habits.', 'The water’s higher than it’s been in years.'],
      [1, 'timer:300', 'Hours vanish in the dunes. Hold on to yours: earn 300 XP from tracked activities.', 'Every hour accounted for. The Tomb will hate you.'],
      [0, 'kills:55', 'Scarab swarms are eating the caravan’s grain. Drive them off.', 'Dov says the next caravan’s on him.'],
      [1, 'dmg:4000', 'The Hourglass Tyrant keeps everyone anxious about time. Show it yours is spent well.', 'The sand stopped falling. Ninewells will tell this story for a hundred years.'],
    ],
  ],
  [
    'Canopy Rest',
    [['Warden Thessaly', '🏹', 'Keeps the paths cut', 'STR'], ['Mossbeard', '🧙', 'Speaks to the roots', 'VIT']],
    ['Forager Bix', '🧺'],
    { k: 'mats', v: [5, 10, 15, 22] },
    'thornkit',
    'Friend of Canopy Rest',
    [
      [0, 'task:7', 'Overwhelm grows when you only add, never finish. Finish 7 quests and the path opens.', 'I can see daylight through the vines. Well cut.'],
      [1, 'VIT:7', 'The roots say you look tired. Rest is part of the work: 7 VIT things.', 'They feel stronger already. So do you.'],
      [0, 'kills:60', 'Thorn panthers stalk the canopy bridges. Make them think twice.', 'The bridges are quiet. Good hunting.'],
      [1, 'deed:12', 'Small kindnesses are seeds. Log 12 deeds.', 'Look. Flowers where there were thorns.'],
      [0, 'STR:7', 'A machete only works with an arm behind it. 7 STR things.', 'Thessaly approves. That’s rare.'],
      [1, 'boss:2', 'The hydra and the queen hold the heart of the jungle. Defeat 2 bosses.', 'The wilds breathe out. Canopy Rest owes you its roofs and its roots.'],
    ],
  ],
  [
    'Ledgerton',
    [['Clerk Ambrose', '🗂️', 'Files everything twice', 'INT'], ['Apprentice Dot', '🔧', 'Ships things anyway', 'STR']],
    ['Assessor Grey', '📐'],
    { k: 'xp', src: 'task', v: [2, 4, 6, 9] },
    'brassowl',
    'Friend of Ledgerton',
    [
      [1, 'task:8', 'Everyone here polishes forever. Help me prove done beats perfect: finish 8 quests.', 'Shipped! Ambrose fainted. It was great.'],
      [0, 'INT:7', 'I suppose some study wouldn’t hurt. Properly, mind you. 7 INT things.', 'Hm. Adequate. No. Good. That was good.'],
      [1, 'kills:65', 'The polish drones keep sanding my work away. Scrap a few.', 'Ha! Let’s see them buff that.'],
      [0, 'timer:350', 'Focus without fussing. Earn 350 XP from tracked activities.', 'You didn’t check it twice once. I’m almost jealous.'],
      [1, 'deed:12', 'Little imperfect kindnesses count too. Log 12 deeds.', 'See? Nobody graded them.'],
      [0, 'dmg:4500', 'The Endless Revision runs this city. End it, and please don’t revise the ending.', 'Ledgerton shipped its first thing in a century. That was you.'],
    ],
  ],
  [
    'Lanternsleep',
    [['Dreamwarden Oriel', '🌙', 'Wakes the sleepers', 'WIS'], ['Captain Hush', '⛵', 'Sails the Dreamsea', 'INT']],
    ['Keeper Lune', '🏮'],
    { k: 'xp', src: 'timer', v: [2, 4, 6, 9] },
    'moonmare',
    'Friend of Lanternsleep',
    [
      [0, 'WIS:7', 'Dreams are lovely. Waking up is better. Do 7 WIS things.', 'Your eyes are clear. The moths can’t get you.'],
      [1, 'INT:7', 'Charting a dream needs a sharp mind. 7 INT things.', 'There’s the coast. You read it like a map.'],
      [0, 'morning:5', 'Sleepers forget mornings exist. Remind them: 5 good things before 10am.', 'Three of them woke up just watching you.'],
      [1, 'kills:70', 'Dream eaters are swallowing whole villages’ plans. Hunt them.', 'The plans are coming back. Somebody’s building a boat!'],
      [0, 'habit:12', 'A routine is a lantern in the fog. Check off 12 habits.', 'The lanterns are lit all the way down the shore.'],
      [1, 'boss:2', 'The leviathan and the Mother of Maybes keep everyone dreaming. Defeat 2 bosses.', 'The whole town is awake. Lanternsleep should probably change its name.'],
    ],
  ],
  [
    'First Light',
    [['Guide Asha', '🧗', 'Has climbed the spire twice', 'STR'], ['The Hermit', '🕯️', 'Lives where the light begins', 'WIS']],
    ['Quartermaster Sol', '🌄'],
    { k: 'xp', v: [1, 2, 3, 5] },
    'dawnling',
    'Hero of the Dawn',
    [
      [0, 'STR:8', 'The last climb is the hardest. Get your legs ready: 8 STR things.', 'You might actually make it. Most don’t.'],
      [1, 'WIS:8', 'Up there you’ll meet who you used to be. Know who you are now: 8 WIS things.', 'Good. Remember that feeling at the top.'],
      [0, 'task:10', 'Every quest you finish is a step cut into the rock. Finish 10.', 'Ten steps. I can see the ledge from here.'],
      [1, 'deed:15', 'The old you didn’t do these. The new you does. Log 15 deeds.', 'They’re talking about you at the top already.'],
      [0, 'xp:3000', 'One last push. Earn 3000 XP.', 'The summit. Look at the sunrise. You did that.'],
      [1, 'dmg:6000', 'Your Old Self waits at the summit. Face it.', 'There’s nobody at the top now except you. Welcome to the dawn, hero.'],
    ],
  ],
];

export const TOWNS: Town[] = T.map(([name, npcs, qm, perk, pet, title, story], zone) => ({
  zone,
  name,
  npcs: npcs.map(([n, emoji, role, stat], i) => ({ id: `${zone}-${i}`, name: n, emoji, role, stat })),
  qm: { name: qm[0], emoji: qm[1] },
  perk,
  pet,
  title,
  story: story.map(([npc, code, ask, done]) => {
    const g = goal(code, zone, false);
    // the dialogue says the real (zone-scaled) number
    const base = code.split(':')[1];
    return { npc, ask: ask.replace(new RegExp(`\\b${base}\\b`), String(g.n)), done, goal: g };
  }),
}));
export const townOf = (zone: number) => TOWNS[Math.max(0, Math.min(TOWNS.length - 1, zone))];

// ---------- reputation ----------
export const REP_RANKS = [
  { name: 'Neutral', at: 0, color: '#94a3b8' },
  { name: 'Friendly', at: 300, color: '#4ade80' },
  { name: 'Honored', at: 900, color: '#38bdf8' },
  { name: 'Revered', at: 2000, color: '#a78bfa' },
  { name: 'Exalted', at: 4000, color: '#fbbf24' },
];
export const repRank = (rep: number) => {
  let r = 0;
  REP_RANKS.forEach((x, i) => rep >= x.at && (r = i));
  return r;
};
/** rep from things you do */
export const REP = { story: 250, contract: 100, kill: 1, boss: 60, refight: 25, dungeon: 150 };

/** the zone's perk at a rank (0 until Friendly) */
export const perkValue = (t: Town, rank: number) => (rank ? t.perk.v[rank - 1] : 0);

// ---------- contracts ----------
export interface Contract {
  id: string;
  zone: number;
  npc: number;
  goal: Goal;
  /** a line from the townsperson */
  line: string;
}
export interface ActiveQuest {
  /** contract id, or "story:<zone>:<step>" */
  id: string;
  zone: number;
  npc: number;
  goal: Goal;
  prog: number;
  story?: boolean;
  line: string;
}
export const MAX_CONTRACTS = 4;
export const OFFERS_PER_DAY = 3;

const LINES: Record<StatKey, string[]> = {
  STR: ['Got some heavy lifting if you’re up for it.', 'I need someone with strong arms.', 'Work up a sweat for me, would you?'],
  INT: ['I need a sharp mind for this one.', 'Study something for me, will you?', 'There’s thinking to be done.'],
  VIT: ['Look after yourself for me, will you?', 'Health first, then heroics.', 'Rest and good food win wars too.'],
  WIS: ['Clear your head and help me out.', 'A calm mind is what I need.', 'Be kind to someone today, for me.'],
};

function mulberry(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** today's contracts on a town's board (the same all day) */
export function contractsFor(zone: number, day: string, has: { habits: boolean }): Contract[] {
  const t = townOf(zone);
  const rnd = mulberry(hashId(`${day}-town-${zone}`));
  const out: Contract[] = [];
  const used = new Set<string>();
  for (let i = 0; i < OFFERS_PER_DAY; i++) {
    const npc = i % t.npcs.length;
    const p = t.npcs[npc];
    const pool = [`${p.stat}:4`, `${p.stat}:3`, 'task:2', 'deed:5', 'timer:70', 'kills:25', 'dmg:300', 'xp:200', 'morning:2', ...(has.habits ? ['habit:4'] : [])];
    const free = pool.filter((c) => !used.has(c.split(':')[0]));
    const code = free[Math.floor(rnd() * free.length)];
    used.add(code.split(':')[0]);
    const g = goal(code, zone);
    const line = g.k === 'act' && g.stat ? LINES[g.stat][Math.floor(rnd() * 3)] : LINES[p.stat][Math.floor(rnd() * 3)];
    out.push({ id: `c:${day}:${zone}:${i}`, zone, npc, goal: g, line });
  }
  return out;
}

/** rewards for turning in a contract / story step */
export function questReward(zone: number, level: number, story: boolean) {
  const m = story ? 2.5 : 1;
  return {
    xp: Math.round(40 * (1 + level / 20) * (1 + zone * 0.15) * m),
    gold: Math.round(30 * (1 + level / 25) * (1 + zone * 0.15) * m),
    rep: story ? REP.story : REP.contract,
  };
}

// ---------- quartermaster ----------
export type QmItem =
  | { id: string; kind: 'drill'; rank: number; gold: number }
  | { id: string; kind: 'gems'; rank: number; gold: number }
  | { id: string; kind: 'key'; rank: number; gold: number }
  | { id: string; kind: 'gear'; rank: number; gold: number; loot: string };
export function qmStock(zone: number): QmItem[] {
  const z = zone;
  return [
    { id: `qm:${z}:drill`, kind: 'drill', rank: 1, gold: 150 + z * 60 },
    { id: `qm:${z}:gems`, kind: 'gems', rank: 1, gold: 120 + z * 50 },
    { id: `qm:${z}:key`, kind: 'key', rank: 2, gold: 90 + z * 40 },
    { id: `qm:${z}:g0`, kind: 'gear', rank: 2, gold: 400 + z * 250, loot: `r${z}-0` },
    { id: `qm:${z}:g1`, kind: 'gear', rank: 3, gold: 650 + z * 350, loot: `r${z}-1` },
    { id: `qm:${z}:g2`, kind: 'gear', rank: 4, gold: 1000 + z * 500, loot: `r${z}-2` },
  ];
}
