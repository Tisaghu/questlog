// Bestiary: every monster type you slay on adventures. Milestones unlock lore, gold, reputation,
// and at 500 kills a permanent +1% adventure progress ("you know how they fight").
import { ZONES } from './world';

export const BEAST_STEPS = [25, 100, 500];
export const BEAST_RANK = ['Unknown', 'Sighted', 'Studied', 'Mastered'];

/** one line of lore per monster, unlocked at 25 kills */
export const LORE: Record<string, string> = {
  'Couch Beetles': 'They roll into the softest spot in the room and refuse to leave. Their shells are shaped exactly like a cushion.',
  'Inkjellies': 'Drifting blobs of spilled ink. Brush against one and you forget what you were writing.',
  'Ash Wisps': 'Little sparks of “just one more hour”. Each one burns a tiny hole in tomorrow.',
  'Frostweb Spiders': 'They spin webs of frost across doorways at dawn, so leaving the house feels impossible.',
  'Ping Bats': 'Each one squeaks a tiny notification. A swarm sounds exactly like a group chat.',
  'Whisper Toads': 'They croak your own worries back at you, slightly louder each time.',
  'Gale Sharks': 'They circle any sky-island that has no anchor, waiting for it to drift too far.',
  'Null Wisps': 'Lights that lead nowhere. Follow one and an hour is simply gone.',
  'Mirror Crabs': 'Their shells reflect whoever looks at them, but a little more impressive. Very rude.',
  'Ember Drakelings': 'Young dragons learning to hoard. They start with socks and work up to whole unfinished castles.',
  'Starlight Jellies': 'They glow brighter the longer you look at the sky instead of your feet.',
  'Siege Golems': 'Built to knock down the Citadel, then forgotten. They still push the wall, very slowly.',
  'Gullwing Harpies': 'They snatch shiny promises off the beach and drop them somewhere out at sea.',
  'Dust Djinn': 'They grant wishes made by comparing yourself to others. The wishes are all sand.',
  'Rootback Toads': 'So many plans have sprouted on their backs that they can no longer move.',
  'Rivet Spiders': 'They re-tighten every bolt in the Foundry, forever. Nothing is ever loose enough to ship.',
  'Pillow Slimes': 'Soft, warm and very persuasive. They only want you to rest for five more minutes. Then five more.',
  'Sunrise Wyrms': 'They coil around the Dawnspire, testing climbers by asking: “why not start tomorrow?”',
  Slimes: 'They’re not evil, just extremely comfortable. They absorb anyone who sits still too long.',
  Goblins: 'Every goblin has a hundred half-built contraptions at home. None of them work.',
  'Giant Rats': 'They nest in the piles you were going to sort out "later".',
  'Drowned Skeletons': 'Former scribes who never finished their scrolls. They still clutch their quills.',
  'Snapjaw Crabs': 'They hoard shiny things and refuse to let go of anything, ever.',
  'Bog Eels': 'Slippery as an excuse. Grab one and it’s already somewhere else.',
  'Fire Imps': 'They whisper "just one more hour" to people working at midnight.',
  'Lava Beetles': 'Their shells are made of everything you said yes to this week.',
  'Ash Harpies': 'They shriek the moment you try to rest. Ignore them; they hate that.',
  'Ice Wolves': 'They only hunt the motionless. Keep moving and they lose interest.',
  'Snow Sprites': 'Pretty, harmless, and very good at making you forget what you came here for.',
  'Frost Trolls': 'A troll frozen mid-step can stay that way for a hundred years.',
  'Rogue Automatons': 'Built to help, reprogrammed to ping you every four minutes.',
  'Gear Spiders': 'They spin webs of tiny tasks that feel urgent and aren’t.',
  'Steam Golems': 'All pressure, no direction. They vent loudly and go nowhere.',
  Wraiths: 'Made of every "what if" you’ve ever thought at 3am.',
  'Bog Witches': 'Not the nice one. These brew potions of "you’re not good enough".',
  'Shadow Cats': 'They follow you home if you dwell on things.',
  'Storm Hawks': 'Fast and loud, they snatch your attention and drop it miles away.',
  'Cloud Serpents': 'They coil around big plans and squeeze until they’re just daydreams.',
  'Sky Pirates': 'They steal hours. Nobody knows where they keep them.',
  'Void Spawn': 'Little bits of nothing that want to become a lot of nothing.',
  'Star Eaters': 'They devour ambition, one dream at a time. Slowly. Patiently.',
  'Rift Horrors': 'Too many arms, each one reaching for a different distraction.',
  'Crystal Golems': 'Each one is a perfect reflection of how stubborn you can be.',
  'Echo Bats': 'They repeat your worst thoughts back to you. Louder.',
  'Prism Wisps': 'They split your focus into seven pretty colours.',
  Drakes: 'Young, hungry and convinced the world owes them a hoard.',
  'Wyvern Riders': 'Knights who chose speed over sense. Still dangerous.',
  'Ember Knights': 'They swore an oath once. They’ve forgotten which one.',
  'Star Whales': 'Peaceful, mostly. They sing songs older than the world.',
  'Comet Sharks': 'They smell hesitation from a galaxy away.',
  'Nebula Jellies': 'Beautiful drifting clouds of "maybe tomorrow". They sting.',
  'Royal Guards': 'Sworn to defend the King’s excuses to the last man.',
  'Doubt Knights': 'Their armour is made of "but what if it doesn’t work".',
  Gargoyles: 'Stone-still until you look away. Then they’re closer.',
  'Riptide Sirens': 'They sing about someday. Someday never comes, but the song is lovely.',
  'Shardback Crabs': 'Their shells are made of broken promises, and they are very proud of them.',
  'Wreck Ghouls': 'Sailors who said yes to every voyage at once. They never reached any port.',
  'Mirage Stalkers': 'They wear the faces of people who seem to have it all figured out.',
  'Scarab Swarms': 'Each one carries a tiny worry. Together they can carry off a whole afternoon.',
  'Dune Wurms': 'They tunnel under your plans and come up somewhere you didn’t mean to be.',
  'Strangler Vines': 'A new tendril for every "I’ll just add this to the list".',
  'Spore Hulks': 'Breathe their spores and everything feels urgent. Hold your breath and finish one thing.',
  'Thorn Panthers': 'They only pounce on people trying to do ten things at once.',
  'Polish Drones': 'They buff the same spot forever. It was already shiny.',
  'Gilded Sentinels': 'They guard work that is ninety-nine percent done and will never be shown to anyone.',
  'Inspector Wraiths': 'They whisper "is it good enough yet?" They never say yes.',
  'Lullaby Moths': 'Their wings hum the tune of "five more minutes".',
  'Dream Eaters': 'They don’t eat dreams. They eat the plans you were going to make about them.',
  Sleepwalkers: 'Busy all day, going nowhere. Wake one gently and they’ll thank you.',
  'Echoes of Yesterday': 'They do exactly what you used to do. It’s strange to watch.',
  'Comfort Golems': 'Soft, warm and very hard to get up from.',
  'Dawn Wardens': 'Not enemies at all. They only fight to see if you’re ready.',
};

export interface Beast {
  name: string;
  emoji: string;
  zone: number;
}
export const BEASTS: Beast[] = ZONES.flatMap((z) => z.mobs.map(([name, emoji]) => ({ name, emoji, zone: z.id })));

export const beastRank = (kills: number) => BEAST_STEPS.filter((s) => kills >= s).length;
/** one-time rewards when a monster reaches a milestone */
export function beastReward(step: number, zone: number) {
  return { gold: [60, 200, 600][step] * (1 + zone * 0.3), rep: [25, 100, 250][step] };
}
/** permanent bonus: +1% adventure progress per mastered monster */
export const masteredCount = (b: Record<string, number> | undefined) => Object.values(b ?? {}).filter((n) => n >= BEAST_STEPS[2]).length;
