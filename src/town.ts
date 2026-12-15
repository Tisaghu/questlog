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

/** what this player actually uses, so a quest never asks for something they can't do */
export interface PlayStyle {
  habits: boolean;
  /** tracked activity time lately */
  timers: boolean;
  /** anything logged before 10am lately */
  mornings: boolean;
}
/** swap a goal that needs a feature the player doesn't use for a fair equivalent */
export function adaptGoal(g: Goal, has: PlayStyle): Goal {
  if (g.k === 'act' && g.src === 'habit' && !has.habits) return { k: 'act', n: g.n, src: 'deed' };
  if (g.k === 'act' && g.when === 'morning' && !has.mornings) return { ...g, when: undefined };
  if (g.k === 'xp' && g.src === 'timer' && !has.timers) return { k: 'xp', n: g.n };
  return g;
}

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
      return `Slay ${g.n} monsters in ${ZONES[g.zone].name} or any later land (adventures)`;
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
      // kills in this land or any later one count, so moving on never strands a quest
      return e.kills && (e.killZone ?? -1) >= g.zone ? e.kills : 0;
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
      // chapter 2
      [1, 'kills:30', 'The goblins are back, and this time they brought a cousin. A bigger cousin. Help me out again?', 'Cousin’s gone home crying. Serves him right.'],
      [0, 'VIT:4', 'My knees say rain, and my herbs say rest. Look after yourself: 4 VIT things.', 'Rosy cheeks! Now that’s the best medicine I know.'],
      [0, 'habit:6', 'A garden is just the same small job, done every day. Check off 6 habits.', 'See the sprouts? That’s what “every day” looks like.'],
      [1, 'task:4', 'I found the goblins’ plan. It was a to-do list. They never finished it. Don’t be a goblin: finish 4 quests.', 'Four done. You’re officially more organized than a goblin army.'],
      [0, 'night:2', 'The moonflowers only open late. Do 2 good things after 9pm and come see them with me.', 'Aren’t they lovely? Most folk are asleep and miss it.'],
      [1, 'boss:1', 'The thing behind the goblins woke up again. Bring down a boss and we’ll throw you a feast.', 'A feast it is! Bramblewick will sing your name till spring.'],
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
      // chapter 2
      [0, 'INT:5', 'I’ve dried out a whole shelf of drowned books. Help me read them: do 5 INT things.', 'This one’s a recipe for courage. I think you already knew it.'],
      [1, 'kills:30', 'The ruins are crawling again. A sailor never leaves a deck dirty: clear them.', 'Shipshape! I’d hire you on any crew.'],
      [0, 'deed:6', 'Every book says the same thing in the end: be kind. Log 6 deeds.', 'Six kindnesses. The ink is darker on those pages, have you noticed?'],
      [1, 'morning:3', 'Sailors are up before the gulls. Do 3 good things before 10am.', 'Ha! You’d make a fine first mate.'],
      [0, 'timer:120', 'The Archivist downstairs drowned in unread pages. Read with purpose: earn 120 XP from tracked activities.', 'Every minute filed and accounted for. The old Archivist would be jealous.'],
      [1, 'dmg:600', 'Something is still down there, under the Vault. Hit it hard enough that it remembers us.', 'The tide went out further than I’ve ever seen. We’re free.'],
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
      // chapter 2
      [0, 'STR:6', 'A blade isn’t made in one strike. Come back to the anvil: 6 STR things.', 'Look at those arms! I could use you at the bellows.'],
      [1, 'night:2', 'The embers speak after dark. Sit with them: 2 good things after 9pm.', 'You heard them too, didn’t you? “Rest, then rise.”'],
      [0, 'task:5', 'Unfinished blades crack in the cold. Finish 5 quests before they do.', 'Five finished, five strong. Not a crack among them.'],
      [1, 'WIS:5', 'Burnout begins when you forget why you started. Remember: 5 WIS things.', 'The fire’s steady now. Not too hot, not too cold.'],
      [0, 'kills:40', 'Ash-hounds have been sniffing round the forge. Run them off the mountain.', 'Not a howl in the night. I’ll forge you something special next.'],
      [1, 'boss:1', 'The Phoenix rises again every time we forget to rest. Strike a boss down and let it stay down.', 'The mountain’s breathing easy. So am I. Thank you, friend.'],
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
      // chapter 2
      [0, 'habit:5', 'Scarves are knitted one row a day. Check off 5 habits with me.', 'Warm already, aren’t you? That’s the habits working.'],
      [1, 'kills:35', 'The snow-wolves came down from the pass. Help me drive them back up.', 'Tracks all heading uphill. Good. That’s their side.'],
      [0, 'VIT:5', 'You look frozen through. Sleep, soup, a walk in the sun: 5 VIT things.', 'There’s colour in your face again. Granny approves.'],
      [1, 'STR:5', 'The pass needs clearing before the thaw. Put your back into it: 5 STR things.', 'The road’s open. First caravan in months.'],
      [0, 'weekend:3', 'Weekends are for the people you love. Do 3 good things on a weekend.', 'Did you call someone? You did. I can tell.'],
      [1, 'dmg:800', 'The Frozen Regret is stirring under the glacier. Show it the past can’t hold you.', 'The ice cracked clean through. Spring’s coming early this year.'],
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
      // chapter 2
      [0, 'timer:150', 'My new machine runs on focused minutes. Feed it: earn 150 XP from tracked activities.', 'It’s alive! Well. It whirrs. Close enough.'],
      [1, 'WIS:5', 'The bells ring every minute here. Find your quiet anyway: 5 WIS things.', 'You stood in the square and didn’t flinch. Remarkable.'],
      [0, 'kills:45', 'The automatons got loose again. Not my fault. Mostly. Round them up?', 'All accounted for! I’ve added a “stop” button this time.'],
      [1, 'deed:7', 'A machine can’t be kind. That’s our job. Log 7 deeds.', 'The city feels warmer. Even the gears sound gentler.'],
      [0, 'INT:6', 'I’m building a clock that only counts the moments that matter. Help me think: 6 INT things.', 'It ticked! Only six times, but every tick was yours.'],
      [1, 'boss:1', 'The Notification Engine has a new model. Unplug it: defeat a boss.', 'Silence. Real silence. Brother Ota is smiling. I didn’t know he could.'],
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
      // chapter 2
      [0, 'WIS:5', 'The lanterns burn on attention. Lend some: 5 WIS things.', 'Brighter than I’ve ever seen them. Look how far the light goes.'],
      [1, 'habit:6', 'A good spell is a habit with a fancy hat. Check off 6 habits.', 'Told you. Magic. Just very boring magic.'],
      [0, 'kills:45', 'Will-o’-wisps are leading travellers into the deep bog. Scatter them.', 'Three lost travellers walked in tonight. They asked about you.'],
      [1, 'INT:6', 'My spellbook got soggy. Help me rewrite it from memory: 6 INT things.', 'Spell of Getting Things Done, page one. Perfect.'],
      [0, 'night:3', 'The fen’s quiet hours are the best for thinking. 3 good things after 9pm.', 'Every lantern stayed lit through the night. First time in years.'],
      [1, 'dmg:1000', 'The Hollow Matron sends doubts through the fog. Answer her with strength.', 'The fog lifted all the way to the hills. Agatha cried. Don’t tell her I said.'],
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
      // chapter 2
      [1, 'INT:6', 'I’m charting the winds above the clouds. Help me with the maths: 6 INT things.', 'This map will save a hundred ships. Your name’s in the corner.'],
      [0, 'kills:45', 'Sky pirates took our cargo. Board them back!', 'They’ll be telling stories about you in every sky-tavern.'],
      [1, 'morning:3', 'The best winds blow at dawn. Be up for them: 3 good things before 10am.', 'Perfect tailwind! We’ll make port by lunch.'],
      [0, 'STR:6', 'Hauling rigging builds a captain. 6 STR things, sailor.', 'Ropes don’t scare you anymore. Good.'],
      [1, 'task:6', 'Every journey is a list of small ports. Finish 6 quests.', 'Six ports, six stamps. You’re a real traveller now.'],
      [0, 'boss:1', 'Galeheart’s storm is back. Ride it out and bring down a boss.', 'Clear skies to the horizon. Windport is in your debt, Captain.'],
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
      // chapter 2
      [1, 'timer:220', 'The Void eats unmeasured hours. Count yours: earn 220 XP from tracked activities.', 'Every hour you counted is an hour it couldn’t take.'],
      [0, 'kills:50', 'Things are slipping through the cracks in the Gate. Push them back.', 'The cracks are closing. I can sleep a little tonight.'],
      [1, 'INT:7', 'I think I can write down what the Void is. Help me think it through: 7 INT things.', 'It’s just… forgetting. Forgetting what matters. We can fight that.'],
      [0, 'habit:8', 'The lamp at the Gate stays lit only if someone tends it daily. Check off 8 habits.', 'Eight days of light. The Gate looks smaller from here.'],
      [1, 'deed:8', 'The Void hates kindness. It makes things matter. Log 8 deeds.', 'Did you see? The rift flinched.'],
      [0, 'dmg:1800', 'The Nameless Hunger is awake. Strike at it until it remembers fear.', 'The Gate is quiet. For now. Last Light owes you its name.'],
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
      // chapter 2
      [0, 'night:3', 'Crystals sing best at night. Sing with them: 3 good things after 9pm.', 'Did you hear the harmony? That was you.'],
      [1, 'kills:50', 'The deep tunnels are full of crystal-mites again. Help me clear the shafts.', 'We’ll be mining gems for a year. Thanks, friend.'],
      [0, 'deed:9', 'Every kind word echoes forever down here. Log 9 deeds.', 'The hall is full of them. Listen.'],
      [1, 'STR:7', 'Digging’s honest work. 7 STR things and I’ll show you the vein of starlight.', 'Here it is. No one else has seen this. Keep it secret.'],
      [0, 'WIS:6', 'The Mirror Tyrant shows you who you fear you are. Know who you are: 6 WIS things.', 'Your reflection smiled back. That’s how you know.'],
      [1, 'boss:2', 'Something cracked the great geode. Bring down 2 bosses before the whole hall falls.', 'Holding steady. You saved Echo Hall, plain and simple.'],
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
      // chapter 2
      [0, 'VIT:7', 'The hatchlings need a calm keeper. Take care of yourself first: 7 VIT things.', 'They’re curling up beside you. Dragons know.'],
      [1, 'task:7', 'A knight finishes what he starts. Finish 7 quests.', 'Spoken like a true knight. I’ll put in a word with the order.'],
      [0, 'kills:55', 'Wyrmlings are raiding the sheep again. Shoo them, gently if you can.', 'Not a sheep lost. And not a wyrmling hurt. Well done.'],
      [1, 'weekend:4', 'Even knights rest on the seventh day. Do 4 good things on a weekend.', 'Rested and ready. That’s the secret of old knights.'],
      [0, 'habit:10', 'Dragons grow scale by scale. Check off 10 habits.', 'Look, the little one has its first gold scale. Named after you.'],
      [1, 'dmg:2500', 'Old Ashfang has a brood-mother older than he was. Show her what we’re made of.', 'The bridge stands. The dragons and us, side by side. I never thought I’d see it.'],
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
      // chapter 2
      [1, 'kills:55', 'Star-eels are tangling the whale-songs. Clear them from the shallows.', 'The whales are singing again. Hear that?'],
      [0, 'INT:7', 'The stars are a map for anyone who’ll study it. 7 INT things.', 'You found a new star! We’re naming it after you.'],
      [1, 'deed:10', 'The whales sing of every kind thing done beneath them. Log 10 deeds.', 'They sang your name. I’m sure of it.'],
      [0, 'timer:300', 'Navigating takes patience. Earn 300 XP from tracked activities.', 'Steady hands on the wheel. We’ll reach the far stars yet.'],
      [1, 'VIT:7', 'Long voyages need rested sailors. 7 VIT things.', 'Fit to sail to the end of the sky.'],
      [0, 'boss:2', 'The Comet that keeps knocking us off course is back. Bring down 2 bosses.', 'Course set, stars clear. Starharbor will remember you as long as there are stars.'],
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
      // chapter 2
      [1, 'WIS:7', 'Morale wins sieges. Keep yours up: 7 WIS things.', 'The troops are singing again. That’s your doing.'],
      [0, 'kills:65', 'The Citadel’s sentries keep raiding our supply lines. Clear them.', 'Supplies are through. We eat well tonight.'],
      [1, 'morning:4', 'The herald’s first. Be up before the bugle: 4 good things before 10am.', 'You beat the bugle. The General noticed.'],
      [0, 'STR:8', 'Siege engines don’t push themselves. 8 STR things.', 'The wall’s cracking. Not long now.'],
      [1, 'task:8', 'Every wall falls one stone at a time. Finish 8 quests.', 'Eight stones down. I can see light through the gate.'],
      [0, 'dmg:4000', 'The Unmade King’s champions guard the inner keep. Break them.', 'The keep is open. Whatever happens next, it happens because of you.'],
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
      // chapter 2
      [1, 'kills:70', 'Shardback crabs have taken over the old pier. Take it back.', 'Pier’s ours again. I’ll carve your name on the first post.'],
      [0, 'deed:12', 'The tide brought back a message in a bottle. It just says “be kind”. Log 12 deeds.', 'I think the bottle was for you.'],
      [1, 'VIT:8', 'Diving deep takes healthy lungs. 8 VIT things.', 'You held your breath longer than me. Don’t let it go to your head.'],
      [0, 'habit:12', 'Shells wash up one at a time. So do good days. Check off 12 habits.', 'Twelve shells. Look at the pattern they make.'],
      [1, 'timer:400', 'The Admiral overcommitted the whole fleet. Show them focus: earn 400 XP from tracked activities.', 'One ship, one course, one day at a time. That’s how you sail.'],
      [0, 'dmg:5000', 'The Broken Oath walks the sunken deck at night. Make it keep one last promise: to leave.', 'The coast is whole again. Wrackhaven will light a lantern for you every night.'],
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
      // chapter 2
      [1, 'INT:8', 'The mirages have a pattern. Help me find it: 8 INT things.', 'They only appear when you compare. Fascinating. And useful.'],
      [0, 'kills:75', 'Dune wurms are shaking the wells loose. Drive them deeper.', 'The water’s clear. Cleanest it’s been in a generation.'],
      [1, 'morning:5', 'The sun is kindest before it climbs. 5 good things before 10am.', 'Early and steady. That’s how you cross a desert.'],
      [0, 'deed:12', 'Water shared is water doubled. Log 12 deeds.', 'Strangers stopped at the well and left gifts. That’s your doing.'],
      [1, 'task:9', 'The Sphinx’s riddle is just a list of things you keep putting off. Finish 9 quests.', 'Riddle answered. The Sphinx bowed. I’ve never seen it bow.'],
      [0, 'boss:3', 'The Pharaoh who never sleeps is waking the old tombs. Bring down 3 bosses.', 'Nine wells, all full. Ninewells is a city of ten wells now: one has your name.'],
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
      // chapter 2
      [1, 'habit:12', 'The roots grow a little every day, or not at all. Check off 12 habits.', 'They reached the old stream. The whole forest drank tonight.'],
      [0, 'kills:80', 'Strangler vines have swallowed the east path. Cut it open again.', 'Path’s clear. I can see the far canopy for the first time.'],
      [1, 'WIS:8', 'The Queen of Thorns feeds on rushing. Slow down: 8 WIS things.', 'Her thorns are wilting. Calm is the sharpest blade.'],
      [0, 'STR:9', 'Bridge-ropes don’t mend themselves. 9 STR things.', 'Solid as a giant’s handshake. Good work.'],
      [1, 'night:4', 'The glow-moss blooms late. 4 good things after 9pm and see it.', 'Beautiful, isn’t it? It only blooms for the patient.'],
      [0, 'dmg:5500', 'The Many-Mouthed Bloom is choking the heart-tree. Cut it back for good.', 'The heart-tree is breathing. Canopy Rest will grow around your name.'],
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
      // chapter 2
      [0, 'deed:14', 'I’ve filed every complaint in Ledgerton twice. Now let’s file some good deeds: log 14.', 'Fourteen deeds, filed once. Only once! I’m growing.'],
      [1, 'kills:85', 'Polish drones are buffing the same statue for the hundredth day. Scrap them.', 'The statue’s still a bit scuffed. It’s perfect.'],
      [0, 'habit:12', 'Ambrose says a ledger is just a habit written down. Check off 12 habits.', 'Neat columns. Very satisfying. Dot doesn’t get it.'],
      [1, 'task:10', 'Ship it! Finish 10 quests. They don’t need to be perfect, they need to be done.', 'TEN! Ambrose fainted. He’s fine. He’s filing it.'],
      [0, 'WIS:8', 'Grand Inspector Vex finds fault in everything. Be gentle with yourself: 8 WIS things.', 'Good enough is good. I wrote it on the wall.'],
      [1, 'boss:3', 'The Perfectionist Engine runs the foundry. Shut it down: bring down 3 bosses.', 'The foundry ships again. Ledgerton’s first product: a medal. It’s yours.'],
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
      // chapter 2
      [1, 'timer:500', 'Hush steers the dream-ship by the hours you keep awake and focused. Earn 500 XP from tracked activities.', 'Full sails. The dream-tides are with us.'],
      [0, 'VIT:8', 'Real sleep is the only shield against bad dreams. 8 VIT things.', 'The sleepers stirred and smiled. They felt it too.'],
      [1, 'kills:90', 'Dream eaters are circling the ship. Drive them off.', 'They’ve gone to sulk in a nightmare somewhere. Good riddance.'],
      [0, 'night:5', 'Wind down well and the dreams come gentle. 5 good things after 9pm.', 'Peaceful dreams all over town tonight.'],
      [1, 'INT:9', 'The Dreamer leaves riddles in the stars. Help me read them: 9 INT things.', '“Wake up and do the thing.” Simple. Profound. Annoying.'],
      [0, 'dmg:6500', 'The Dreamer Who Never Wakes sleeps under the town. Wake it, gently, with a hard hit.', 'Lanternsleep is awake. Every lantern in town is lit for you.'],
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
      // chapter 2
      [1, 'morning:6', 'The spire’s shadow is shortest at dawn. Climb then: 6 good things before 10am.', 'Halfway already. The light is different up here.'],
      [0, 'kills:100', 'Dawn Wardens test everyone who climbs. Prove yourself to them.', 'They saluted you. They don’t salute anyone.'],
      [1, 'habit:15', 'Your Old Self lived on wishes. Your new one lives on habits. Check off 15.', 'Fifteen days of becoming. Can you feel it?'],
      [0, 'VIT:10', 'Climbers who rest reach the top. 10 VIT things.', 'Strong legs, clear head. The summit is close.'],
      [1, 'task:12', 'Every promise you made at the bottom, keep it at the top. Finish 12 quests.', 'Promises kept. That’s all the spire ever wanted.'],
      [0, 'boss:3', 'The Ouroboros at the summit circles back every time you slip. Break the circle: 3 bosses.', 'The sun is rising, and it’s rising on you. Welcome to the top. Now keep going.'],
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
const MORE: Record<StatKey, string[]> = {
  STR: ['The fences in {town} won’t mend themselves.', 'Carry something heavy. Your future self will thank you.', 'Strong backs built {town}. Lend yours.'],
  INT: ['Read something that makes your head hurt a little.', 'I’ve got a puzzle, and you’ve got a brain.', 'Learn one new thing and tell me about it.'],
  VIT: ['Drink some water, eat a proper meal, sleep. Hero stuff.', 'You can’t pour from an empty flask.', 'Go for a walk. {town} will still be here.'],
  WIS: ['Plan tomorrow tonight. It’s a kind of magic.', 'Sit quietly for a bit. The world can wait.', 'Call someone you’ve been meaning to call.'],
};
/** lines for the other kinds of contract, with this land's own details filled in */
const KIND_LINES: Record<string, string[]> = {
  task: ['Got a list? Knock a couple off it.', 'Finish something you started. Anything.', 'Small quests still count. Clear a couple for me.'],
  deed: ['Little good things add up. Log a few.', 'Do some small kindnesses around {town}.', 'Every good deed lights a lantern somewhere.'],
  timer: ['Give an hour or so to something that matters.', 'Track your good time today. Every minute is a brick in the wall.', 'Focus. That’s all I ask.'],
  kills: ['The {mob} are getting bold again. Thin them out.', 'Too many {mob} on the roads to {town}.', 'A hunt in {zone} would help us all.'],
  dmg: ['Whatever’s behind all this trouble, hit it hard.', 'Give the boss a bruise from {town}.', 'Show the big one we’re not scared.'],
  xp: ['Just keep at it today. That’s all.', 'A good day of work is the best help there is.', 'Grow a little stronger, for {town}.'],
  morning: ['Early hours are golden. Use a couple.', 'Beat the sun up for me.', 'The morning belongs to the bold.'],
  habit: ['Keep your streaks alive. Habits hold {town} together.', 'Do your dailies. Boring is powerful.', 'A habit kept is a wall built.'],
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
export function contractsFor(zone: number, day: string, has: { habits: boolean } & Partial<PlayStyle>): Contract[] {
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
    const g = adaptGoal(goal(code, zone), { habits: has.habits, timers: has.timers ?? true, mornings: has.mornings ?? true });
    const kind = code.split(':')[0];
    const pick = (l: string[]) => l[Math.floor(rnd() * l.length)];
    const z = ZONES[Math.min(ZONES.length - 1, zone)];
    const raw = g.k === 'act' && g.stat ? pick([...LINES[g.stat], ...MORE[g.stat]]) : KIND_LINES[kind] ? pick(KIND_LINES[kind]) : pick([...LINES[p.stat], ...MORE[p.stat]]);
    const line = raw.replace('{town}', t.name).replace('{zone}', z.name).replace('{mob}', z.mobs[Math.floor(rnd() * z.mobs.length)][0]);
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
