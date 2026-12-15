// The Chronicle: the world's history, one page per zone. A zone's history opens when you reach it;
// each boss's tale opens when you defeat it. Pure flavor, written to reward reading as you go.
import type { Hero } from './types';
import { BOSSES } from './game';
import { ZONES } from './world';

export const ZONE_HISTORY: string[] = [
  // 0 Mossy Hollow
  'Long ago, the Hollow was the busiest valley in the land. Then someone said “let’s rest for a minute”, and the moss grew over everything while they did. The slimes are what’s left of the people who never got back up. They are not unhappy. That’s the problem.',
  // 1 Sunken Ruins
  'Atlantica-of-Lists was a city that wrote everything down and did nothing. When the sea came, it came slowly: one unchecked box at a time. The tide still carries their lists in and out, a thousand years of “tomorrow” going soggy in the dark.',
  // 2 Ashen Peaks
  'The forge-monks of the Peaks believed a fire that burned brighter was always better. They stoked the mountain day and night until it burned through them. The ash you walk on was once a monastery. The fire still remembers how to be hungry.',
  // 3 Frostveil
  'Frostveil did not freeze in a storm. It froze in a hundred quiet mornings when nobody got out of bed. The cold here is not weather. It is the weight of things never started, and it only thaws for people who move.',
  // 4 The Clockwork City
  'The tinkers built a machine to save time, and a second machine to remind them about the first, and a third to notify them about the second. Now the City is all bells and no hours. Somewhere in the middle, the very first clock still keeps true time, if anyone can hear it.',
  // 5 Shadowmere
  'A fog of “what if” rolled in from the marsh one evening and never left. The Mere’s witches learned to light lanterns of attention against it. Not all of the witches stayed kind. The lanterns that still burn belong to the ones who did.',
  // 6 Skyreach
  'The sky-cities float because their founders refused to be weighed down by anything, including plans. They drift wherever the wind takes them. The sky-pirates are the descendants who decided drifting was easier than steering.',
  // 7 The Void Gate
  'The Gate was not opened by a sorcerer. It was opened by forgetting. Every hour lost to nothing in particular leaks through it into the Void, and the Void grows hungrier the more it is fed. Last Light was built to stand guard, and to remember.',
  // 8 Crystal Depths
  'Deep under the world, crystals grow from honest moments. The miners of Echo Hall say every true word you say is reflected down here forever. The Mirror Tyrant grew from the opposite: every time someone pretended to be what they weren’t.',
  // 9 Dragonspine
  'Dragons are not greedy. They are collectors of unfinished things: half-built towers, abandoned quests, gold that was meant for something. The Spine is their hoard. Old Ashfang has been sitting on the same pile for three hundred years, waiting for someone to finish anything.',
  // 10 The Astral Sea
  'Above the clouds, the stars are close enough to swim between. Each star was once a dream someone actually followed. The whales sing them into place. The Comet Queen hates that sound, because her comets are dreams that burned out from going too fast.',
  // 11 The Last Citadel
  'The Citadel was built by a king who promised he would start his reign tomorrow. He never did, and the Citadel grew around his excuse, wall upon wall, until it touched the sky. The Unmade King is not a man anymore. He is every tomorrow ever promised.',
  // 12 The Shattered Coast
  'Beyond the Citadel, the land breaks into islands. They were one country once, until its people made more promises than there were days, and the promises cracked the coast apart. Each shard on the beach still holds one. Wrackhaven collects them, hoping to keep a few.',
  // 13 The Mirage Dunes
  'The desert shows you other people’s lives, shimmering and perfect, just out of reach. Travellers walk toward them until they forget where they were going. The nine wells of Ninewells are the only water that is real. The Sphinx guards the tenth.',
  // 14 The Tangled Wilds
  'The Wilds grow from everything people add and never finish: every new plan, every extra project, every “while I’m at it”. Nothing here is ever cut back, so nothing here ever blooms. Canopy Rest is a single clearing someone kept clear, day after day.',
  // 15 The Gilded Foundry
  'The Foundry has been building the perfect product for six hundred years. It has never shipped a single one. Every gear is polished, every bolt inspected twice, and the warehouses are full of things that are “almost ready”. Ledgerton is where the workers who gave up on perfect went to actually make things.',
  // 16 The Dreamsea
  'Everyone who ever said “someday I will” has a boat on the Dreamsea. Most of them are asleep at the wheel. The sea is beautiful and calm and goes nowhere at all. Lanternsleep keeps one light lit in every window, so sleepers can find their way back to waking.',
  // 17 The Dawnspire
  'At the edge of the world stands the Dawnspire, where the sun rises for the first time each day. Legends say whoever climbs it meets the person they used to be, and has to decide which of them comes back down. The Hermit says most people are surprised by the answer.',
];

/** a short tale for every story boss, told once you have beaten it */
export const BOSS_TALES: Record<string, string> = {
  'Slime of Sloth': 'It was once a hero who sat down “just for a second”. The crown is real. It just forgot what it was king of.',
  'Goblin Procrastinator': 'The goblin chieftain has a plan for everything, all scheduled to begin next Monday. He has been saying that for eleven years.',
  'The Snooze Bat': 'It feeds on the five extra minutes. Then the five after that. It grew to this size one alarm at a time.',
  'Murk Toad': 'The Toad sits in the middle of the swamp and swallows anyone who says “I’ll deal with it later”. It is very, very full.',
  'Drowned Scrollkeeper': 'She kept every list ever written in Atlantica. When the water rose she was still sorting them by colour.',
  'Kraken of Clutter': 'Every tentacle holds something you were going to throw away. It is the only creature that gets stronger when you buy things.',
  'Cinder Imp': 'Imps are sparks of “I’ll just do it all tonight”. They burn hot, burn fast and leave the forge cold by morning.',
  'Magma Golem': 'The forge-monks built it to work forever without rest. It did. It is still angry about it.',
  'Phoenix of Burnout': 'It rises in flames, crashes in ash and rises again, never learning. Defeated, it finally sleeps. That is all it ever needed.',
  'Frost Wraith': 'The Wraith was the first person in Frostveil to say “it’s too cold to start today”. The chains are every day after that.',
  'Yeti of Inertia': 'Once moving, the Yeti cannot stop. Once still, it cannot start. You caught it standing still.',
  'Glacier Wyrm': 'It moves an inch a year and calls that progress. Underneath the ice, it is terrified of moving faster.',
  'Clockwork Distraction': 'A beautiful machine with a thousand moving parts, none of them connected to anything. It ticks in your direction whenever you sit down to work.',
  'The Infinite Feed': 'It has no end. That is the trick. It is not hungry for your attention, it is hungry for your evenings.',
  'Automaton Prime': 'The first notification. Everything else in the City was built to answer it. With it gone, the bells are finally quiet.',
  'Shade of Doubt': 'It looks like you, slightly smaller. It whispers your own thoughts back to you in a worried voice.',
  'Mire Hag': 'She was a lantern-witch once, until she started using her light to show people only their mistakes.',
  'Lich of Excuses': 'He cannot die because his phylactery is a perfectly good reason. Every excuse he has ever made keeps him going.',
  'Storm Roc': 'The Roc carries off anything left unattended: ideas, plans, whole afternoons. Its nest is made of good intentions.',
  'Sky Leviathan': 'It swims through the clouds swallowing whole sky-cities, not out of malice, but because nobody was steering them.',
  'Cloud Titan': 'Made of fog and thunder, it looks enormous until you walk right up to it. Most fears are like that.',
  'Void Watcher': 'It does not attack. It watches, and while you watch it back, time disappears. You looked away. That was enough.',
  'Entropy Serpent': 'Things fall apart, it whispers. It is right. That is exactly why we keep putting them back together.',
  'The Unmade King': 'He was crowned with a promise to begin tomorrow. Defeated, the crown rolls away, and for the first time in a thousand years, it is today.',
  'Prism Basilisk': 'Its gaze turns you into a perfect statue of the person you are pretending to be. You looked at it as yourself.',
  'The Hollow Choir': 'A choir of echoes, singing the same old complaints in perfect harmony. Silence was the only song they could not sing.',
  'Geode Colossus': 'Rough and ugly on the outside, it guarded the most beautiful crystals in the Depths. It was relieved to finally be opened.',
  'Wyvern Matriarch': 'She raised a hundred wyverns and never let any of them leave the nest. They all left the moment she fell.',
  'Ember Paladin': 'A knight who swore to fight until his strength ran out, and then kept going. He kneels now. It is the first rest he has had.',
  'Ashfang the Elder': 'Three hundred years on the same hoard of unfinished things. With him gone, the dragons have started finishing them.',
  'Star Leviathan': 'It ate stars that were only half-followed dreams. You followed one all the way. It could not swallow that.',
  'The Comet Queen': 'She burns brighter than anything in the sky, for exactly one night. You chose to be a star instead.',
  'Nebula Titan': 'A giant made of every vague, beautiful idea anyone never pinned down. Defeated, it condenses into something small and real.',
  'Captain of the Guard': 'He guarded the Citadel’s gate by asking everyone who entered: “are you sure you’re ready?” You did not need to be sure.',
  'The Doubt Knight': 'His armor is made of every “who am I to try?”. It is surprisingly thin.',
  'The Excuse King': 'The Unmade King’s heir, with a perfect reason for everything. He had no reason left when you stood in front of him.',
  'The Siren of Someday': 'Her song is about all the things you will do someday. It is lovely. Ships that listen never reach any shore.',
  'Driftwood Colossus': 'Built from every abandoned project that washed up on the Coast. Taken apart, the pieces make a very fine raft.',
  'Admiral Overcommit': 'He commands a fleet of a hundred ships and has promised each of them his full attention. All hundred are sinking.',
  'The Mirage of Comparison': 'It shows you someone else, a little ahead of you, always. It vanished the moment you looked at your own road.',
  'The Riddling Sphinx': 'Her riddle has one answer: the thing you keep putting off. Everyone knows it. Few say it out loud.',
  'The Hourglass Tyrant': 'He rules by reminding everyone how little time they have. He forgot to mention that it is still enough.',
  'The Overwhelm Hydra': 'Cut off one task and two grow back, unless you finish them one at a time. Hydras hate lists.',
  'Queen of Thorns': 'She grows walls of “also” and “while I’m at it” around anyone who tries to focus. Her thorns wilt in calm.',
  'The Rot Beneath': 'It feeds on things left half-done in the dark until they spoil. Finishing things starves it.',
  'The Perfectionist Engine': 'It has inspected the same bolt for six hundred years. It was perfect on day one.',
  'Lady Flawless': 'Not one hair out of place, not one thing ever finished. Her gown is stitched from first drafts she never showed anyone.',
  'The Endless Revision': 'It rewrites itself forever, one more pass, one more tweak. It is still revising its own defeat.',
  'The Daydream Leviathan': 'It swims through the Dreamsea carrying every “wouldn’t it be nice”. Beautiful to watch. Impossible to ride.',
  'Mother of Maybes': 'She weaves webs of options so wide that nobody caught in them ever picks one. You picked.',
  'The Sandman Unbound': 'He was meant to bring rest. Unbound, he brings only drifting. Defeated, he goes back to his real job, gratefully.',
  'Herald of Yesterday': 'He announces the past everywhere he goes: old failures, old habits, old names. Today did not need an announcement.',
  'The Comfort Colossus': 'Soft, warm and enormous, it holds you so gently that you never leave. Growth was always just outside its arms.',
  'Your Old Self': 'It knows every excuse you ever made, because it made them. It does not hate you. At the end, it just steps aside, and lets you go first.',
};

export interface ChroniclePage {
  zone: number;
  open: boolean;
  history: string;
  tales: { name: string; icon: string; text?: string }[];
}

/** the Chronicle as this hero has uncovered it */
export function chronicle(h: Hero): ChroniclePage[] {
  return ZONES.map((z) => ({
    zone: z.id,
    open: h.level >= z.level || h.bossIndex >= z.id * 3,
    history: ZONE_HISTORY[z.id],
    tales: [0, 1, 2].map((k) => {
      const i = z.id * 3 + k;
      const b = BOSSES[i];
      return { name: b.name, icon: b.icon, text: h.bossIndex > i ? BOSS_TALES[b.name] : undefined };
    }),
  }));
}
export const chronicleCount = (h: Hero) => chronicle(h).reduce((n, p) => n + (p.open ? 1 : 0) + p.tales.filter((t) => t.text).length, 0);
export const CHRONICLE_TOTAL = ZONES.length * 4;
