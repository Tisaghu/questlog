import { cosmeticById, cosmeticPrice } from './cosmetics';
import { merchantStock } from './merchant';
import { STALL, stallPrice, type StallId } from './stall';
import { scaled, priceScale } from './prices';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { CLASS_CHANGE_COST, classInfo, classSkills, consumeCharges, describe, skillById, skillIcon, skillName, skillRank, type ClassId, type Src } from './classes';
import { armorTotal, bonusesFor, stat } from './effects';
import { RARITIES, RARITY, MAX_PLUS, rollAffixes, rollFixedAffixes, salvageValue, upgradeCost, type GearInst, type Rarity } from './gear';
import { BONUS_ROLL, MARKS, RARE_PITY, SIGNATURE_REPEAT, dungeonTable, lootById, markCost, markZone, pickLoot, rareChance, storyTable, tableKey, type BossLoot } from './bossloot';
import { BONUS_GEMS, GEM_MAXQ, MAX_SOCKETS, STAT_GEM, actionGemChance, combineCost, gemEmoji, gemId, gemName, parseGem, rollGemQuality } from './gems';
import { INVENTORY_CAP, PITY, dropChance, dungeonLootTier, fixLegendarySlots, repLootTier, makeBossLoot, migrateGear, rollDrop, storyLootTier, tierForLevel } from './loot';
import { BOSS_TALES } from './chronicle';
import { ELITE_CHANCE, REROLL_COST, eliteName, killsFor, makeBoard, type AdventureDef } from './adventures';
import { RESPEC_COST, specsFor, spentIn, spentTotal, talentById, talentPoints } from './talents';
import type {
  Activity, BreakTimer, CelebrationEvent, Deed, DeedLog, Difficulty, Habit, Hero, Note, Running,
  Session, SessionRewards, EquipSlot, Slot, StatKey, Task, Toast,
  PcLink,
} from './types';
import {
  ACHIEVEMENTS, AchCtx, ASCEND_LEVEL, BOSSES, deedReward, DEFAULT_DEEDS, DIFFICULTY_XP, HABIT_XP, MAX_LEVEL, MILESTONES_H, NOTE_XP,
  BODY_MSG, bodyStage, equipSlotsOf, heroPower, POTION, SUBTASK_XP, TRAIN, TRAIN_PER_POINT, bossAt, guessStat, critChance, gearScore, instItem, isClearUpgrade, itemPower, placeFor, foundKeys, itemById, legendaryItem, maxHp,
  monthlyGoal, titleFor, totalStats, weeklyGoal, xpToNext,
} from './game';
import { DAY, HOUR, MIN, addDays, dayKey, keyToDate, fmtDate, fmtDur, fmtTime, minutesByDay, minutesIn, startOfDay, startOfMonth, startOfWeek, uid } from './time';

import { anchored, nextOccurrence } from './recur';
import { DEFAULT_SLEEP_GOAL, sleptMin, type SleepEstimate, type SleepNight } from './sleep';
import { INVASION_ELITE, ZONES, bossPower, currentZone, dungeonBossPower, invasion, powerFactor, zoneOf, zoneSpeed } from './world';
import { MATS, RECIPES, STAT_MAT, canAfford, gatherFor, recipeById, recipeCost, type Cost } from './crafting';
import { abilityText, AB_ICON, EGG, PET_MAX, hatchSpecies, mergedStars, petAbilities, petBonusText, petDuplicates, petForm, petStage, petTotalXp, petXpToNext, speciesById, type AbilityKind, type Egg, type EggRarity, type Pet } from './pets';
import { FLOOR_TEXT, DUNGEON_DAYS, bossHp, dungeonOf, floorNeed, floorProgress, makeFloors } from './dungeons';
import { newShadow, shadowName, weekScore } from './shadow';
import { CHESTS, REROLL_BOUNTY, makeDaily, makeWeekly, progress as bountyProgress, type BountyState, type ChestTier, type Counters, type Snapshot } from './bounties';
import { codexClaimable } from './codex';
import { MAX_CONTRACTS, REP, REP_RANKS, adaptGoal, contractsFor, goalGain, goalText, type PlayStyle, qmStock, questReward, repRank, townOf, type ActiveQuest, type Contract, type QuestEvent } from './town';
import { BEAST_STEPS, BEAST_RANK, beastReward } from './bestiary';
import { whenActive } from './gear';
import { BUILDINGS, DECOR_MAX, DECOR_STAR_XP, EPIC_MIN_SUBTASKS, FORGE_FLOOR, JEWELER, MAX_BLEVEL, polishCost, buildingById, epicName, epicReward, homeOf, pending, upgradeCostB, type BuildingId } from './homestead';
import { masteryLevel, masteryMatPct, masteryTitle, minutesOf, rankName } from './mastery';
import { activityNowLine, activityWeekLine, compare, dataStart, diffText, toneIcon } from './insights';
import { REP_MILESTONES, TIMES_MILESTONES, fmtDeedTotal, neglectBonus, parseDeed, parseDuration, tallyDeeds } from './deeds';

// ---------------- helpers ----------------
export function subtreeIds(tasks: Task[], rootId: string): Set<string> {
  const ids = new Set([rootId]);
  let grew = true;
  while (grew) {
    grew = false;
    for (const t of tasks) if (t.parentId && ids.has(t.parentId) && !ids.has(t.id)) (ids.add(t.id), (grew = true));
  }
  return ids;
}

/** fresh, undone copies of a recurring task + its subtasks, shifted to the next occurrence */
function spawnNext(tasks: Task[], t: Task): Task[] {
  const due = t.due ?? Date.now();
  const rule = anchored(t.repeat!, due);
  const nextDue = nextOccurrence(rule, due);
  const delta = nextDue - due;
  const idMap = new Map<string, string>();
  const tree = subtreeIds(tasks, t.id);
  const out: Task[] = [];
  const now = Date.now();
  for (const x of [t, ...tasks.filter((y) => tree.has(y.id) && y.id !== t.id)]) {
    const nid = uid();
    idMap.set(x.id, nid);
    out.push({
      ...x,
      id: nid,
      parentId: x.id === t.id ? null : (idMap.get(x.parentId!) ?? null),
      ...(x.id === t.id ? { repeat: rule } : {}),
      done: false,
      doneAt: undefined,
      nextId: undefined,
      createdAt: now + out.length,
      due: x.id === t.id ? nextDue : x.due !== undefined ? x.due + delta : undefined,
      remindAt: x.remindAt !== undefined ? x.remindAt + delta : undefined,
    });
  }
  return out;
}

export function isScheduled(h: Habit, t: number) {
  return h.days.length === 0 || h.days.includes(new Date(t).getDay());
}

export function habitStreak(h: Habit, now = Date.now()): number {
  let t = startOfDay(now);
  if (!h.completions[dayKey(t)]) t = addDays(t, -1); // today not done yet doesn't break streak
  const created = startOfDay(h.createdAt);
  let streak = 0;
  for (let i = 0; i < 2000 && t >= created; i++) {
    const done = !!h.completions[dayKey(t)];
    if (done) streak++;
    else if (isScheduled(h, t)) break;
    t = addDays(t, -1);
  }
  return streak;
}

export const streakMult = (streak: number) => 1 + Math.min(streak, 50) * 0.02;

function newHero(): Hero {
  return {
    name: 'Hero',
    level: 1,
    xp: 0,
    totalXp: 0,
    gold: 0,
    hp: 52,
    statPoints: 0,
    stats: { STR: 0, INT: 0, VIT: 0, WIS: 0 },
    training: { STR: 0, INT: 0, VIT: 0, WIS: 0 },
    trained: { STR: 0, INT: 0, VIT: 0, WIS: 0 },
    owned: [],
    inventory: [],
    shards: 0,
    equipped: {},
    bossIndex: 0,
    bossDmg: 0,
    bossesDefeated: 0,
    knockouts: 0,
    skin: '#f1c27d',
    hair: '#4a3020',
    ...starterKit(),
  };
}

/** what every hero starts the world update with: an egg to hatch, a chest and a dungeon key */
function starterKit(): Partial<Hero> {
  return { eggs: [{ uid: uid(), rarity: 'common', prog: 0 }], chests: [0, 1, 0, 0], keys: 1, mats: {} };
}

const defaultActivities = (): Activity[] => [
  { id: uid(), name: 'Exercise', emoji: '🏋️', color: '#22c55e', kind: 'good', stat: 'STR', dailyTarget: 30, maxMin: 120, order: 0 },
  { id: uid(), name: 'Meditate', emoji: '🧘', color: '#8b5cf6', kind: 'good', stat: 'WIS', dailyTarget: 10, maxMin: 60, order: 1 },
  { id: uid(), name: 'Read', emoji: '📚', color: '#06b6d4', kind: 'good', stat: 'INT', dailyTarget: 20, maxMin: 180, order: 2 },
  { id: uid(), name: 'Deep Work', emoji: '🎯', color: '#3b82f6', kind: 'good', stat: 'INT', maxMin: 240, order: 3 },
  { id: uid(), name: 'Video Games', emoji: '🎮', color: '#ef4444', kind: 'bad', stat: 'VIT', dailyTarget: 60, maxMin: 120, order: 4 },
  { id: uid(), name: 'Computer', emoji: '💻', color: '#f97316', kind: 'bad', stat: 'VIT', dailyTarget: 120, maxMin: 120, order: 5 },
  { id: uid(), name: 'Scrolling', emoji: '📱', color: '#ec4899', kind: 'bad', stat: 'VIT', dailyTarget: 30, maxMin: 45, order: 6 },
];

// ---------------- state ----------------
export interface UIState {
  events: CelebrationEvent[];
  toasts: Toast[];
  quickNoteOpen: boolean;
  breakPromptId: string | null;
  /** countdown for a timed good thing (not persisted) */
  deedTimer: DeedTimer | null;
  tab: Tab;
  /** last night's sleep waiting for a ✓ (not persisted) */
  sleepReview: SleepEstimate | null;
  /** a quest/habit/note to open once its screen shows (from search) */
  openItem: string | null;
}
export interface NudgeSettings {
  enabled: boolean;
  /** check in every N minutes of continuous use (0 = off) */
  sessionMin: number;
  dailyAlerts: boolean;
}
export const DEFAULT_NUDGES: NudgeSettings = { enabled: true, sessionMin: 15, dailyAlerts: true };

/** time-sink damage: free up to the daily limit, then 0.5/min over it. No limit set = mild 0.2/min. */
function sinkDamage(minutes: number, before: number, after: number, limit: number) {
  if (!limit) return minutes * 0.2;
  return Math.max(0, after - Math.max(limit, before)) * 0.5;
}

function subtractIntervals(seg: [number, number], covers: [number, number][]): [number, number][] {
  let parts: [number, number][] = [seg];
  for (const [a, b] of covers) {
    parts = parts.flatMap(([s, e]): [number, number][] => {
      if (b <= s || a >= e) return [[s, e]];
      const out: [number, number][] = [];
      if (a > s) out.push([s, a]);
      if (b < e) out.push([b, e]);
      return out;
    });
  }
  return parts.filter(([s, e]) => e - s >= 1000);
}

/** auto sessions logged before their activity's apps were linked (from the old history-reading bug) */
export function bogusAutoSessions(s: { sessions: Session[]; activities: Activity[] }) {
  const since = new Map<string, number>();
  for (const a of s.activities) {
    const t = Math.min(...(a.autoApps ?? []).map((x) => x.since ?? Infinity));
    since.set(a.id, Number.isFinite(t) ? t : Infinity);
  }
  return s.sessions.filter((x) => x.auto && !x.pc && x.start < (since.get(x.activityId) ?? Infinity));
}

export interface DeedTimer {
  deed: { text: string; emoji: string; difficulty?: Difficulty };
  startedAt: number;
  endsAt: number;
  /** started from a break prompt: complete that break when done */
  brk?: { id: string; again: boolean; stopLinked: boolean };
}

/** good minutes per banked minute, and the bank's cap */
export const BANK_RATE = 2;
export const BANK_CAP = 600;

/** a time sink's allowance today, including any banked time spent on it */
export function todayLimit(s: { limitBoosts?: Record<string, Record<string, number>> }, a: Activity): number {
  if (a.kind !== 'bad' || !a.dailyTarget) return 0;
  return a.dailyTarget + (s.limitBoosts?.[dayKey()]?.[a.id] ?? 0);
}

/** pages that existed before v1.9, so only the new ones get a 'new' dot */
export const OLD_PAGES = ['track', 'good', 'tasks', 'habits', 'notes', 'hero', 'stats', 'home'];
export type Tab = 'launcher' | 'track' | 'good' | 'tasks' | 'habits' | 'notes' | 'hero' | 'gear' | 'trophies' | 'fight' | 'town' | 'home' | 'stats' | 'armory' | 'shop' | 'pets';

export interface Data {
  /** adventure board: day + reroll count seed the offers */
  advBoard?: { day: string; n: number };
  /** gear uids protected from salvage */
  gearLocks?: string[];
  installedAt: number;
  activities: Activity[];
  sessions: Session[];
  running: Running[];
  tasks: Task[];
  taskXp: Record<string, { xp: number; gold: number }>;
  tasksDoneCount: number;
  habits: Habit[];
  habitChecks: number;
  notes: Note[];
  notesCreated: number;
  breaks: BreakTimer[];
  lastBreakMin: number;
  deeds: Deed[];
  deedLog: DeedLog[];
  hero: Hero;
  xpByDay: Record<string, number>;
  achievements: Record<string, number>;
  lastProcessedDay: string;
  lastDailyReport?: string;
  /** app-usage auto-tracking has been read up to this time */
  usageCursor?: number;
  pcLink?: PcLink;
  /** banked minutes earned from good time, spendable on time-sink allowances */
  timeBank?: number;
  /** extra allowance bought with banked time: dayKey -> activityId -> minutes */
  limitBoosts?: Record<string, Record<string, number>>;
  lastWeeklyReport?: string;
  /** daily / weekly bounties */
  bounty?: BountyState;
  /** sleep: tapped "Going to bed" at */
  bedAt?: number;
  nights?: SleepNight[];
  /** sleep goal in minutes */
  sleepGoal?: number;
  /** bedtime reminder, "HH:MM" (unset = off) */
  bedtime?: string;
  /** day key of the evening the on-time bedtime bonus was last paid */
  bedBonus?: string;
  /** day the morning check was answered or skipped */
  sleepAsked?: string;
  /** minutes you moved "fell asleep" later than a phone-down bedtime (learns your wind-down) */
  sleepLags?: number[];
  settings: { haptics: boolean; sounds: boolean; nudges?: NudgeSettings; /** pages opened at least once (others get a small 'new' dot) */ seen?: string[]; /** home screen icon order (the first few also make the dock) */ appOrder?: string[] };
}

interface Actions {
  // ui
  setTab: (t: Tab) => void;
  shiftEvent: () => void;
  toast: (text: string, tone?: Toast['tone']) => void;
  dropToast: (id: number) => void;
  setQuickNote: (open: boolean) => void;
  setBreakPrompt: (id: string | null) => void;
  setOpenItem: (id: string | null) => void;
  // activities
  toggleTimer: (activityId: string) => void;
  startTimer: (activityId: string) => void;
  stopTimer: (activityId: string, endAt?: number) => void;
  logManual: (activityId: string, minutes: number, endAt?: number) => void;
  /** deleting takes back the session's XP, gold and boss damage (loot is kept) */
  deleteSession: (id: string) => void;
  /** drop a stopped-for-review timer without logging it */
  discardTimer: (activityId: string) => void;
  /** a stop held for review was a mistake: keep the timer running */
  resumeTimer: (activityId: string) => void;
  chooseClass: (cls: ClassId) => void;
  // gear / talents / adventures / ascension
  upgradeGear: (uid: string) => void;
  salvageGear: (uids: string[]) => void;
  toggleLock: (uid: string) => void;
  learnTalent: (id: string) => void;
  respecTalents: () => void;
  startAdventure: (def: AdventureDef, focus?: boolean) => void;
  setFocus: (f: 'boss' | 'adventure') => void;
  buyLoot: (id: string) => void;
  setPin: (pin: Hero['pin']) => void;
  abandonAdventure: () => void;
  rerollAdventures: () => void;
  ascend: () => void;
  useSkill: (id: string) => void;
  /** remove auto-tracked sessions from before their app was linked; heals the hero. Returns minutes removed. */
  cleanBogusAuto: () => number;
  spendBank: (activityId: string, minutes: number) => void;
  updateSession: (id: string, patch: Partial<Session>) => void;
  saveActivity: (a: Activity) => void;
  deleteActivity: (id: string) => void;
  // tasks
  addTask: (title: string, parentId?: string | null, opts?: Partial<Task>) => string;
  updateTask: (id: string, patch: Partial<Task>) => void;
  toggleTask: (id: string) => void;
  deleteTask: (id: string) => void;
  skipOccurrence: (id: string) => void;
  // habits
  saveHabit: (h: Habit) => void;
  deleteHabit: (id: string) => void;
  toggleHabit: (id: string, key?: string) => void;
  // notes
  addNote: (text: string) => void;
  updateNote: (id: string, patch: Partial<Note>) => void;
  deleteNote: (id: string) => void;
  // breaks
  startBreak: (minutes: number, linkedActivityId?: string, repeat?: boolean) => void;
  cancelBreak: (id: string) => void;
  extendBreak: (id: string, minutes: number) => void;
  snoozeBreak: (id: string, minutes?: number) => void;
  startDeedTimer: (deed: { text: string; emoji: string; difficulty?: Difficulty }, secs: number, brk?: DeedTimer['brk']) => void;
  cancelDeedTimer: () => void;
  finishDeedTimer: () => void;
  completeBreak: (id: string, deed: { text: string; emoji: string; difficulty?: Difficulty }, stopLinked?: boolean, again?: boolean) => void;
  fireDueBreaks: () => void;
  logDeed: (deed: { text: string; emoji: string; difficulty?: Difficulty }) => void;
  /** one tap = one log; quiet toast (with undo) unless a milestone is hit */
  quickLog: (deed: { text: string; emoji: string; difficulty?: Difficulty }) => void;
  undoDeed: (logId: string) => void;
  saveDeeds: (d: Deed[]) => void;
  // hero
  allocate: (k: StatKey) => void;
  buyItem: (id: string) => void;
  equip: (slot: EquipSlot, id: string | undefined) => void;
  saveLoadout: (name: string, index?: number) => void;
  applyLoadout: (index: number) => void;
  deleteLoadout: (index: number) => void;
  setMog: (slot: Slot, key: string | undefined) => void;
  claimCodex: (key: string) => void;
  buyPotion: () => void;
  updateHero: (p: Partial<Hero>) => void;
  // system
  processDays: () => void;
  processWorld: () => void;
  claimBounty: (id: string) => void;
  rerollBounty: (id: string) => void;
  openChest: (tier: ChestTier) => void;
  craft: (id: string, opt?: { slot?: Slot; wk?: number }) => void;
  reforge: (uid: string) => void;
  /** re-fight a beaten story boss for its loot (undefined = back to the story boss) */
  setRefight: (i: number | undefined) => void;
  acceptStory: (zone: number) => void;
  makeEpic: (taskId: string, on: boolean) => void;
  collectBuilding: (id?: BuildingId) => void;
  upgradeBuilding: (id: BuildingId) => void;
  polishDecor: (id: string) => void;
  toggleDecor: (id: string) => void;
  acceptContract: (c: Contract) => void;
  abandonQuest: (id: string) => void;
  turnInQuest: (id: string) => void;
  buyFromQm: (zone: number, itemId: string) => void;
  buyFromMerchant: (offerId: string) => void;
  buyStall: (id: StallId) => void;
  buyCosmetic: (id: string) => void;
  wearCosmetic: (id: string) => void;
  claimExalted: (zone: number) => void;
  socketGem: (uid: string, idx: number, gem: string) => void;
  unsocketGem: (uid: string, idx: number) => void;
  combineGems: (gem: string) => void;
  drillSocket: (uid: string) => void;
  travel: (zone: number) => void;
  enterDungeon: (heroic?: boolean) => void;
  abandonDungeon: () => void;
  setActivePet: (uid: string) => void;
  renamePet: (uid: string, name: string) => void;
  /** merge a duplicate into another pet of its species: a star, plus all its XP */
  mergePet: (keep: string, dup: string) => void;
  setTitle: (t?: string) => void;
  goToBed: () => void;
  cancelBed: () => void;
  setSleepReview: (e: SleepEstimate | null) => void;
  logSleep: (n: { start: number; end: number; awakeMin: number; bedAt?: number }, est?: SleepEstimate) => void;
  skipSleep: () => void;
  deleteNight: (id: string) => void;
  setSleepGoal: (min: number) => void;
  setBedtime: (t?: string) => void;
  processReports: () => void;
  addAutoSessions: (items: { activityId: string; app: string; start: number; end: number }[], cursor: number, from?: 'apps' | 'pc') => void;
  importData: (d: Data) => void;
  resetAll: () => void;
}

export type State = Data & UIState & Actions;

function initialData(): Data {
  return {
    installedAt: Date.now(),
    activities: defaultActivities(),
    sessions: [],
    running: [],
    tasks: [],
    taskXp: {},
    tasksDoneCount: 0,
    habits: [],
    habitChecks: 0,
    notes: [],
    notesCreated: 0,
    breaks: [],
    lastBreakMin: 15,
    deeds: DEFAULT_DEEDS.map(([emoji, text]) => ({ id: uid(), emoji, text, timer: parseDuration(text) })),
    deedLog: [],
    hero: newHero(),
    xpByDay: {},
    achievements: {},
    lastProcessedDay: dayKey(addDays(Date.now(), -1)),
    settings: { haptics: true, sounds: true },
  };
}

// ------------- reward engine (pure-ish, operates on a draft) -------------
interface Draft {
  hero: Hero;
  events: CelebrationEvent[];
  xpByDay: Record<string, number>;
  toasts: string[];
  /** extra lines (adventure progress, loot) appended to the main reward pop-up, or shown as toasts */
  notes?: string[];
  /** gear auto-equipped during this action (so a deed undo can put the old piece back) */
  swaps?: { slot: EquipSlot; prev?: string }[];
  /** quest progress gained during this action */
  qp?: Record<string, number>;
  /** big-drop fanfares, shown after the action's other pop-ups */
  big?: CelebrationEvent[];
}

// ---------- towns: quests, reputation, bestiary ----------
function questTick(d: Draft, e: QuestEvent) {
  const h = d.hero;
  if (!h.quests?.length) return;
  for (const q of h.quests) {
    if (q.prog >= q.goal.n) continue;
    const g = Math.min(q.goal.n - q.prog, goalGain(q.goal, e, (w) => whenActive(w)));
    if (g <= 0) continue;
    q.prog += g;
    (d.qp ??= {})[q.id] = (d.qp[q.id] ?? 0) + g;
    const npc = townOf(q.zone).npcs[q.npc];
    if (q.prog >= q.goal.n) note(d, `❓ Quest done: turn it in to ${npc.emoji} ${npc.name}`);
  }
}
function addRep(d: Draft, zone: number, n: number) {
  const h = d.hero;
  if (n <= 0) return;
  const before = h.rep?.[zone] ?? 0;
  h.rep = { ...(h.rep ?? {}), [zone]: before + n };
  const r0 = repRank(before);
  const r1 = repRank(before + n);
  if (r1 > r0) {
    const t = townOf(zone);
    d.toasts.push(`🏅 You are now ${REP_RANKS[r1].name} with ${t.name}!${r1 === 4 ? ' Claim your Exalted reward from the quartermaster.' : ' New perks and wares unlocked.'}`);
  }
}
function beastTick(d: Draft, mob: string, zone: number, n: number) {
  const h = d.hero;
  const before = h.bestiary?.[mob] ?? 0;
  h.bestiary = { ...(h.bestiary ?? {}), [mob]: before + n };
  BEAST_STEPS.forEach((s, i) => {
    if (before < s && before + n >= s) {
      const r = beastReward(i, zone);
      h.gold += Math.round(r.gold);
      addRep(d, zone, r.rep);
      note(d, `🐾 Bestiary: ${mob} ${BEAST_RANK[i + 1]}! +${Math.round(r.gold)} 🪙${i === 2 ? ' · +1% adventure progress forever' : ''}`);
    }
  });
}

/** put a gear drop in the bag (if full, the weakest unworn unlocked item makes room), auto-equipping clear upgrades */
function addGear(d: Draft, g: GearInst, announce: boolean, from?: string) {
  const h = d.hero;
  h.inventory = h.inventory ?? [];
  const it = instItem(g, h.cls);
  const locks = new Set(useStore.getState().gearLocks ?? []);
  const worn = new Set(Object.values(h.equipped));
  for (const key of foundKeys(g)) if (!(h.found ??= []).includes(key)) {
    h.found.push(key);
    if (key.startsWith('uq:') || key.startsWith('set:')) (d.notes ??= []).push(`📖 New in your collection: ${it.name}`);
  }
  const place = placeFor(h, g);
  const cur = h.inventory.find((x) => x.uid === h.equipped[place]);
  const upgrade = !(cur && locks.has(cur.uid)) && isClearUpgrade(g, cur, h.cls);
  if (h.inventory.length >= INVENTORY_CAP) {
    let worst: GearInst | undefined;
    for (const x of h.inventory) if (!worn.has(x.uid) && !locks.has(x.uid) && (!worst || gearScore(x, h.cls) < gearScore(worst, h.cls))) worst = x;
    if (!upgrade && (!worst || gearScore(worst, h.cls) >= gearScore(g, h.cls))) {
      const v = salvageValue(g);
      h.shards = (h.shards ?? 0) + v;
      d.toasts.push(`🎒 Bag full: salvaged ${it.name} for ${v} 💎 (everything you have is better)`);
      return it;
    }
    if (worst) {
      const v = salvageValue(worst);
      h.inventory = h.inventory.filter((x) => x.uid !== worst!.uid);
      reclaimGems(h, worst);
      h.shards = (h.shards ?? 0) + v;
      d.toasts.push(`🎒 Bag full: salvaged ${instItem(worst, h.cls).name} for ${v} 💎 to make room`);
    }
  }
  h.inventory.push(g);
  if (upgrade) {
    (d.swaps ??= []).push({ slot: place, prev: h.equipped[place] });
    moveGems(h, h.equipped[place], g.uid);
    h.equipped[place] = g.uid;
    h.hp = Math.min(h.hp, maxHp(h));
    (d.notes ??= []).push(`⬆️ Equipped ${it.name}${cur ? ` (+${itemPower(it) - itemPower(instItem(cur, h.cls))} stats)` : ''}`);
  }
  // the big moments: legendaries and uniques get a full-screen reveal and go in your best drops
  if (g.rarity === 'legendary' || g.uq) {
    h.best = [...(h.best ?? []), { name: it.name, rarity: g.rarity, at: Date.now(), from, uq: !!g.uq }].slice(-30);
    const lines = [Object.entries(it.stats).map(([k, v]) => `+${v} ${k}`).join(' · ')];
    const bd = lootById(g.bd);
    if (bd?.rare) lines.push(`🌟 A rare chase piece${g.rq != null ? ` · roll ${g.rq}%` : ''}`);
    (d.big ??= []).push({ kind: 'loot', name: it.name, rarity: g.rarity, icon: '', color: RARITY[g.rarity].color, lines, big: true, from, uq: !!g.uq, uid: g.uid });
    return it;
  }
  if (!announce) return it;
  const ri = RARITIES.indexOf(g.rarity);
  if (ri >= 2) {
    const lines = [Object.entries(it.stats).map(([k, v]) => `+${v} ${k}`).join(' · ')];
    d.events.push({ kind: 'loot', name: it.name, rarity: g.rarity, icon: '', color: RARITY[g.rarity].color, lines, uid: g.uid });
  } else (d.notes ??= []).push(`🎁 Found ${RARITY[g.rarity].name.toLowerCase()} loot: ${it.name}`);
  return it;
}

// ---------- gems ----------
function giveGem(h: Hero, id: string, n = 1) {
  h.gems = { ...(h.gems ?? {}), [id]: (h.gems?.[id] ?? 0) + n };
}
/** an item leaving the bag hands its gems back to the pouch */
function reclaimGems(h: Hero, g: GearInst | undefined) {
  for (const id of g?.gems ?? []) if (id) giveGem(h, id);
}
/** swapping gear: gems follow you into the new piece's empty sockets; any that don't fit go to the pouch */
function moveGems(h: Hero, fromUid: string | undefined, toUid: string) {
  if (!fromUid || fromUid === toUid) return;
  const from = h.inventory?.find((x) => x.uid === fromUid);
  const to = h.inventory?.find((x) => x.uid === toUid);
  if (!from?.gems?.some(Boolean) || !to) return;
  const left = from.gems.filter(Boolean) as string[];
  from.gems = from.gems.map(() => null);
  if (to.gems) to.gems = to.gems.map((x) => x ?? left.shift() ?? null);
  for (const id of left) giveGem(h, id);
}
/** a random gem: stat gems mostly, sometimes a bonus gem (topaz / diamond / onyx) */
function randomGem(base: number, bonusChance: number) {
  const t = Math.random() < bonusChance ? BONUS_GEMS[Math.floor(Math.random() * BONUS_GEMS.length)] : Object.values(STAT_GEM)[Math.floor(Math.random() * 4)];
  return gemId(t, rollGemQuality(base));
}
/** gem quality floor for where you are (better zones, better gems) */
const gemBase = (zone: number) => Math.min(3, Math.floor(zone / 3));

/** roll a boss's loot table: one guaranteed piece, sometimes a second. Returns lines to show. */
function rollTable(d: Draft, table: BossLoot[], tier: number, key: string, from: string): string[] {
  const h = d.hero;
  const lines: string[] = [];
  const dry = h.luck?.[key] ?? 0;
  const rare = table.find((x) => x.rare);
  // first piece: bad-luck protection makes the rare likelier with every dry kill
  const picks = [rare && Math.random() < rareChance(table, dry) ? rare : pickLoot(table.filter((x) => !x.rare))];
  // the bonus piece is always a regular one: the rare only comes through luck (or marks)
  if (Math.random() < BONUS_ROLL) picks.push(pickLoot(table.filter((x) => !x.rare)));
  let got = false;
  for (const def of picks) {
    const g = makeBossLoot(def, tier);
    const it = addGear(d, g, false, from);
    if (def.rare) got = true;
    lines.push(`${def.rare ? '🌟 RARE DROP: ' : '🎁 '}${it.name} (${RARITY[g.rarity].name}, roll ${g.rq}%)`);
  }
  h.luck = { ...(h.luck ?? {}), [key]: got ? 0 : dry + 1 };
  if (got && dry >= 4) lines.push(`🍀 Your luck paid off after ${dry + 1} kills!`);
  else if (!got && rare) lines.push(dry + 2 >= RARE_PITY ? '🍀 Luck maxed: the rare piece is guaranteed next kill!' : `🍀 Luck ${dry + 1}/${RARE_PITY}: the rare piece gets likelier`);
  return lines;
}

function giveMarks(d: Draft, zone: number, n: number, lines: string[]) {
  const h = d.hero;
  h.marks = { ...(h.marks ?? {}), [zone]: (h.marks?.[zone] ?? 0) + n };
  lines.push(`🎖️ +${n} ${ZONES[zone].name} Marks`);
}

/** you've beaten this piece's boss, so its marks shop is open */
export function lootUnlocked(h: Hero, l: BossLoot) {
  if (l.from.kind === 'story') return h.bossIndex > l.from.i || Object.keys(h.bossKills ?? {}).some((k) => Number(k) % 36 === l.from.i && (h.bossKills![Number(k)] ?? 0) > 0);
  if (l.from.kind === 'dungeon') return (h.dungeonClears?.[l.from.i] ?? 0) > 0;
  return false;
}

/** actions go to your adventure instead of the boss */
/** which features this player uses lately (quests and dungeons adapt to it) */
export function playStyle(s: Pick<Data, 'habits' | 'sessions' | 'running' | 'deedLog' | 'tasks'>, now = Date.now()): PlayStyle {
  const since = now - 14 * DAY;
  return {
    habits: s.habits.some((h) => !h.archived),
    timers: (s.running?.length ?? 0) > 0 || s.sessions.some((x) => x.end > since),
    mornings: s.deedLog.some((l) => l.at > since && new Date(l.at).getHours() < 10) || s.tasks.some((t) => !!t.doneAt && t.doneAt > since && new Date(t.doneAt).getHours() < 10),
  };
}
export const advFocus = (h: Hero) => !!h.adventure && h.focus === 'adventure';

/** the story boss you're hitting right now (a re-fight target, or the next story boss) */
export function bossTarget(h: Hero) {
  const i = h.refight ? h.refight.i : h.bossIndex;
  const b = bossAt(i);
  const hp = h.refight ? refightHp(i) : b.hp;
  const dmg = h.refight ? h.refight.dmg : h.bossDmg;
  return { i, boss: b, hp, dmg, refight: !!h.refight, power: bossPower(i) };
}
/** re-fights are shorter than the first kill */
export const refightHp = (i: number) => Math.round(bossAt(i).hp * 0.3);
/** your damage multiplier against the boss you're fighting (power vs what it expects) */
export function bossFactor(h: Hero) {
  const i = h.refight ? h.refight.i : h.bossIndex;
  return powerFactor(heroPower(h), bossPower(i), i < 3) * (1 + wornDown(h));
}

/** a long story-boss fight wears the boss down: from day 4, +15% damage a day, up to double */
export function wornDown(h: Hero, now = Date.now()): number {
  if (h.refight || !h.bossSince) return 0;
  const days = Math.floor((now - h.bossSince) / 86_400_000);
  return Math.min(1, Math.max(0, (days - 3) * 0.15));
}

/** today / this week counters (for bounties) */
function counters(h: Hero): Counters {
  const day = dayKey();
  const week = dayKey(startOfWeek());
  let c = h.counters;
  if (!c || c.week !== week) {
    if (c) h.prevWeek = { week: c.week, wdmg: c.wdmg, wkills: c.wkills };
    c = { day, kills: 0, dmg: 0, week, wkills: 0, wdmg: 0 };
  }
  else if (c.day !== day) c = { ...c, day, kills: 0, dmg: 0 };
  h.counters = c;
  return c;
}

function addMats(h: Hero, id: string, n: number) {
  if (n <= 0) return;
  h.mats = { ...(h.mats ?? {}), [id]: (h.mats?.[id] ?? 0) + n };
}
const note = (d: Draft, line: string) => (d.notes ??= []).push(line);

interface ActionCtx {
  src: Src;
  stat?: StatKey;
  /** extra material find (mastery) */
  matBonus?: number;
  xp: number;
  dmg: number;
  /** counts toward dungeon floors (bonus rewards don't) */
  counts: boolean;
  /** the pet struck alongside you: half again as much adventure progress */
  strike?: boolean;
}

/** everything a real action does in the world: loot, materials, adventure kills, dungeon floors */
function actionExtras(d: Draft, baseXp: number, ctx: ActionCtx) {
  const h = d.hero;
  // loot
  h.lootPity = (h.lootPity ?? 0) + 1;
  if (h.lootPity >= PITY || Math.random() < dropChance(baseXp, stat(h, 'loot'))) {
    h.lootPity = 0;
    addGear(d, rollDrop(h, { luck: stat(h, 'loot') }), true);
  }
  // materials from the stat the action trains
  if (ctx.stat) {
    const id = STAT_MAT[ctx.stat];
    const n = gatherFor(baseXp, (ctx.matBonus ?? 0) + stat(h, 'mats'));
    if (n > 0) {
      addMats(h, id, n);
      note(d, `${MATS[id].emoji} +${n} ${MATS[id].name}`);
    }
  }
  // gems: the stat you train sometimes turns up a gem of its color
  if (ctx.stat && Math.random() < actionGemChance(baseXp)) {
    const id = gemId(STAT_GEM[ctx.stat], rollGemQuality(gemBase(currentZone(h).id) - 1));
    giveGem(h, id);
    note(d, `${gemEmoji(id)} Found a ${gemName(id)}!`);
  }
  // dungeon
  if (ctx.counts) dungeonStep(d, ctx);
  // adventure
  const a = h.adventure;
  if (!a || !advFocus(h)) return;
  const z = zoneOf(a.def.zone);
  const before = Math.floor(a.kills);
  a.kills = Math.min(a.def.count, a.kills + killsFor(baseXp, stat(h, 'mobs')) * zoneSpeed(heroPower(h), z) * (ctx.strike ? 1.5 : 1));
  const now = Math.floor(a.kills);
  if (now > before) {
    const c = counters(h);
    c.kills += now - before;
    c.wkills += now - before;
    questTick(d, { kills: now - before, killZone: z.id });
    addRep(d, z.id, (now - before) * REP.kill);
    beastTick(d, a.def.mob, z.id, now - before);
    const inv = invasion(h.level, startOfWeek())?.id === z.id;
    const zn = Math.floor((now - before) * 0.3 * (1 + stat(h, 'mats') / 100) * (inv ? 2 : 1) + Math.random());
    if (zn > 0) addMats(h, z.mat, zn);
    if (now < a.def.count) note(d, `${a.def.emoji} +${now - before} ${a.def.mob} slain (${now}/${a.def.count})${zn > 0 ? ` · ${MATS[z.mat].emoji} +${zn}` : ''}`);
  }
  if (ctx.strike) petNote(d, 'strike', 'fights at your side');
  if (a.kills >= a.def.count) {
    h.xp += a.def.xp;
    h.totalXp += a.def.xp;
    h.gold += a.def.gold;
    const k = dayKey();
    d.xpByDay[k] = (d.xpByDay[k] ?? 0) + a.def.xp;
    const it = addGear(d, rollDrop(h, { floor: a.def.floor, luck: stat(h, 'loot') }), false);
    const invaded = invasion(h.level, startOfWeek())?.id === z.id;
    const bonusMats = { patrol: 3, hunt: 7, crusade: 16 }[a.def.size] * (invaded ? 2 : 1);
    addMats(h, z.mat, bonusMats);
    // a rare elite sometimes shows up at the end: more XP and gold, and a better drop
    let elite: { name: string; loot: string; color?: string; xp: number; gold: number } | undefined;
    if (Math.random() < ELITE_CHANCE[a.def.size] + (invaded ? INVASION_ELITE : 0)) {
      const floor = RARITIES[Math.min(4, RARITIES.indexOf(a.def.floor) + 1)];
      const eg = addGear(d, rollDrop(h, { floor, luck: stat(h, 'loot') + 25 }), false);
      const ex = Math.round(a.def.xp * 0.5);
      const eo = Math.round(a.def.gold * 0.5);
      h.xp += ex;
      h.totalXp += ex;
      h.gold += eo;
      d.xpByDay[k] = (d.xpByDay[k] ?? 0) + ex;
      addMats(h, z.mat, bonusMats);
      h.elites = (h.elites ?? 0) + 1;
      elite = { name: eliteName(a.def.mob), loot: `${eg.name} · ${MATS[z.mat].emoji} +${bonusMats}`, color: eg.rarity ? RARITY[eg.rarity].color : undefined, xp: ex, gold: eo };
    }
    h.adventure = undefined;
    h.focus = undefined;
    h.adventuresDone = (h.adventuresDone ?? 0) + 1;
    d.events.push({
      kind: 'adventure',
      title: `${a.def.count} ${a.def.mob} slain!`,
      emoji: a.def.emoji,
      xp: a.def.xp + (elite?.xp ?? 0),
      gold: a.def.gold + (elite?.gold ?? 0),
      loot: `${it.name} · ${MATS[z.mat].emoji} +${bonusMats}`,
      lootColor: it.rarity ? RARITY[it.rarity].color : undefined,
      elite: elite?.name,
      eliteLoot: elite?.loot,
      eliteColor: elite?.color,
      mob: a.def.mob,
    });
  }
}

/** a real action pushes the current dungeon floor forward */
function dungeonStep(d: Draft, ctx: ActionCtx) {
  const h = d.hero;
  const dg = h.dungeon;
  if (!dg) return;
  if (Date.now() > dg.expires) return;
  const def = dungeonOf(dg.zone);
  const f = dg.floors[dg.at];
  const pf = f.kind === 'boss' ? powerFactor(heroPower(h), dungeonBossPower(dg.zone), dg.zone === 0) : 1;
  const gain = Math.round(floorProgress(f, ctx.src, ctx.xp, ctx.dmg, ctx.stat, def.mech) * pf * (f.kind === 'deed' || f.kind === 'habit' || f.kind === 'task' ? 1 : 1 + stat(h, 'dungeon') / 100));
  if (gain <= 0) return;
  if (f.kind === 'boss') dg.lastHit = Date.now();
  dg.prog += gain;
  const need = floorNeed(dg);
  if (dg.prog < need) {
    if (f.kind === 'boss') note(d, `${def.bossEmoji} ${def.boss}: ${Math.max(0, need - dg.prog)} HP left`);
    else note(d, `${def.emoji} Floor ${dg.at + 1}: ${FLOOR_TEXT[f.kind].text(f.need)} (${Math.min(dg.prog, need)}/${need})`);
    return;
  }
  const z = zoneOf(dg.zone);
  if (dg.at < dg.floors.length - 1) {
    // floor cleared
    const gold = Math.round((25 + z.id * 15) * (1 + h.level / 30));
    h.gold += gold;
    addMats(h, z.mat, 2 + Math.floor(z.id / 3));
    note(d, `${def.emoji} Floor ${dg.at + 1} cleared! +${gold} 🪙 · ${MATS[z.mat].emoji} +${2 + Math.floor(z.id / 3)}`);
    dg.at++;
    dg.prog = 0;
    if (dg.at === dg.floors.length - 1) {
      dg.lastHit = Date.now();
      note(d, `${def.bossEmoji} ${def.boss} awaits on the last floor!`);
    }
    return;
  }
  // boss down: dungeon cleared
  const hero = !!dg.heroic;
  const xp = Math.round((150 + z.id * 90) * (1 + h.level / 40) * (hero ? 1.5 : 1));
  const gold = Math.round((120 + z.id * 70) * (1 + h.level / 40) * (hero ? 1.5 : 1));
  h.xp += xp;
  h.totalXp += xp;
  h.gold += gold;
  const k = dayKey();
  d.xpByDay[k] = (d.xpByDay[k] ?? 0) + xp;
  const lines: string[] = rollTable(d, dungeonTable(z.id), dungeonLootTier(z.id), tableKey('dungeon', z.id), def.boss);
  giveMarks(d, z.id, MARKS.dungeon, lines);
  const roll = Math.random();
  if (roll < (hero ? 0.25 : 0.1)) lines.push(`👑 ${addGear(d, rollDrop(h, { leg: Math.min(z.id * 3 + Math.floor(Math.random() * 3), h.bossIndex + 2) }), false).name}`);
  else if (roll < (hero ? 0.75 : 0.35)) lines.push(`★ ${addGear(d, rollDrop(h, { floor: 'epic', luck: stat(h, 'loot'), uq: true }), false).name}`);
  for (let i = 0; i < (hero ? 4 : 2); i++) {
    const gid = randomGem(gemBase(z.id) + 1, 0.4);
    giveGem(h, gid);
    lines.push(`${gemEmoji(gid)} ${gemName(gid)}`);
  }
  const zm = (8 + z.id * 2) * (hero ? 2 : 1);
  addMats(h, z.mat, zm);
  lines.push(`${MATS[z.mat].emoji} +${zm} ${MATS[z.mat].name}`);
  h.chests = addChest(h.chests, hero ? 3 : 2);
  lines.push(`${CHESTS[hero ? 3 : 2].emoji} ${CHESTS[hero ? 3 : 2].name}`);
  if (hero) h.heroicClears = (h.heroicClears ?? 0) + 1;
  if (Math.random() < 0.3) {
    (h.eggs ??= []).push({ uid: uid(), rarity: Math.random() < 0.25 ? 'mythic' : 'rare', prog: 0 });
    lines.push(`🥚 A ${EGG[h.eggs[h.eggs.length - 1].rarity].name}!`);
  }
  h.dungeonClears = { ...(h.dungeonClears ?? {}), [z.id]: (h.dungeonClears?.[z.id] ?? 0) + 1 };
  addRep(d, z.id, REP.dungeon);
  lines.push(`🏅 +${REP.dungeon} ${townOf(z.id).name} reputation`);
  h.dungeon = undefined;
  d.events.push({ kind: 'reward', tone: 'good', title: `${def.bossEmoji} ${def.boss} defeated!`, subtitle: `${hero ? 'Heroic ' : ''}${def.name} cleared`, xp, gold, lines });
}

const addChest = (c: number[] | undefined, tier: number) => {
  const out = [...(c ?? [0, 0, 0, 0])];
  out[tier] = (out[tier] ?? 0) + 1;
  return out;
};

/** pets grow from the XP you earn (double for their favourite stat); the first egg incubates */
function petGrowth(d: Draft, xp: number, trained?: StatKey) {
  const h = d.hero;
  const egg = h.eggs?.[0];
  const pm = 1 + stat(h, 'petxp') / 100;
  if (egg) {
    egg.prog += Math.round(xp * pm);
    if (egg.prog >= EGG[egg.rarity].hatch) hatchEgg(d);
  }
  const pet = h.pets?.find((p) => p.uid === h.pet);
  if (!pet) return;
  const sp = speciesById(pet.sp);
  feedPet(d, pet, Math.max(1, Math.round(xp * 0.3 * pm * (trained === sp.stat ? 2 : 1))));
}

function feedPet(d: Draft, pet: Pet, amount: number) {
  if (pet.level >= PET_MAX) return;
  pet.xp += amount;
  while (pet.level < PET_MAX && pet.xp >= petXpToNext(pet.level)) {
    pet.xp -= petXpToNext(pet.level);
    pet.level++;
    const sp = speciesById(pet.sp);
    if (petStage(pet.level) > petStage(pet.level - 1))
      d.events.push({
        kind: 'reward',
        tone: 'good',
        title: `${sp.stages[petStage(pet.level)]} ${pet.name} evolved!`,
        subtitle: `Now a ${petForm(pet)}`,
        lines: [`🐾 Level ${pet.level}`, `✨ ${petBonusText(pet)}`, ...petAbilities(pet).slice(-1).map((a) => `${AB_ICON[a.k]} New ability: ${a.name}. ${abilityText(a)}`)],
      });
    else note(d, `🐾 ${pet.name} reached level ${pet.level}`);
  }
  if (pet.level >= PET_MAX) pet.xp = 0;
}

function hatchEgg(d: Draft) {
  const h = d.hero;
  const egg = h.eggs!.shift()!;
  const sp = egg.sp ? speciesById(egg.sp) : hatchSpecies(egg.rarity);
  const pet: Pet = { uid: uid(), sp: sp.id, name: sp.name, level: 1, xp: 0, at: Date.now() };
  h.pets = [...(h.pets ?? []), pet];
  const first = !h.pet;
  const twin = petDuplicates(h.pets, pet).length > 0;
  if (first) h.pet = pet.uid;
  d.events.push({
    kind: 'reward',
    tone: 'good',
    title: `${sp.stages[0]} Your egg hatched!`,
    subtitle: `It’s a ${sp.stageNames[0]}${sp.rarity !== 'common' ? ` (${sp.rarity}!)` : ''}`,
    lines: [`✨ ${petBonusText(pet)} (grows with its level)`, `💗 Loves ${sp.stat} actions: double pet XP from them`, first ? '🐾 It’s now your companion' : twin ? '⭐ You already have one: merge them on the Pets page for a star' : '🐾 Make it your companion on the Pets page'],
  });
}

/** roll a chest's contents into the draft, returning lines to show */
function rollChest(d: Draft, tier: ChestTier): string[] {
  const h = d.hero;
  const z = currentZone(h);
  const lines: string[] = [];
  const rnd = Math.random;
  const gold = Math.round([25, 60, 140, 320][tier] * (1 + h.level / 20) * (0.8 + rnd() * 0.4));
  h.gold += gold;
  lines.push(`🪙 ${gold} gold`);
  const shards = Math.round([2, 5, 12, 30][tier] * (0.8 + rnd() * 0.4));
  h.shards = (h.shards ?? 0) + shards;
  lines.push(`💎 ${shards} shards`);
  const statMats = Object.values(STAT_MAT);
  const got: Record<string, number> = {};
  for (let i = 0; i < [1, 2, 2, 3][tier]; i++) {
    const id = statMats[Math.floor(rnd() * statMats.length)];
    got[id] = (got[id] ?? 0) + [2, 3, 5, 8][tier];
  }
  got[z.mat] = (got[z.mat] ?? 0) + [1, 2, 4, 7][tier];
  for (const [id, n] of Object.entries(got)) {
    addMats(h, id, n);
    lines.push(`${MATS[id].emoji} ${n} ${MATS[id].name}`);
  }
  const floors: Rarity[] = ['common', 'uncommon', 'rare', 'epic'];
  if (rnd() < [0.3, 0.7, 1, 1][tier]) lines.push(`🎁 ${addGear(d, rollDrop(h, { floor: floors[tier], luck: stat(h, 'loot') }), true).name}`);
  if (tier === 3) lines.push(`🎁 ${addGear(d, rollDrop(h, { floor: 'rare', luck: stat(h, 'loot'), uq: rnd() < 0.15 }), true).name}`);
  if (rnd() < [0, 0.05, 0.12, 0.35][tier]) {
    const r: EggRarity = tier === 3 ? (rnd() < 0.25 ? 'mythic' : 'rare') : tier === 2 && rnd() < 0.3 ? 'rare' : 'common';
    (h.eggs ??= []).push({ uid: uid(), rarity: r, prog: 0 });
    lines.push(`${EGG[r].emoji} ${EGG[r].name}!`);
  }
  if (rnd() < [0.15, 0.4, 0.75, 1][tier]) {
    const gid = randomGem(gemBase(z.id) + (tier >= 2 ? 1 : 0) - (tier === 0 ? 1 : 0), tier >= 2 ? 0.35 : 0);
    giveGem(h, gid);
    lines.push(`${gemEmoji(gid)} ${gemName(gid)}`);
  }
  if (rnd() < [0, 0.2, 0.5, 1][tier]) {
    const tb = [0, 2, 3, 6][tier] + Math.floor(rnd() * 3);
    h.home = { ...homeOf(h), timber: homeOf(h).timber + tb };
    lines.push(`🪵 ${tb} Timber`);
  }
  if (rnd() < [0.05, 0.15, 0.35, 0.7][tier]) {
    h.keys = (h.keys ?? 0) + 1;
    lines.push('🗝️ Dungeon Key');
  }
  return lines;
}

function draftOf(s: State): Draft {
  return { hero: structuredClone(s.hero), events: [], xpByDay: { ...s.xpByDay }, toasts: [] };
}

/** last week at a glance, for the weekly report. Undefined if nothing happened. */
function weekRecap(s: State, w0: number): { bars: number[]; best: number; lines: string[] } | undefined {
  const w1 = addDays(w0, 7);
  const bars = Array.from({ length: 7 }, (_, i) => s.xpByDay[dayKey(addDays(w0, i))] ?? 0);
  const xp = bars.reduce((a, b) => a + b, 0);
  const inWeek = (t?: number) => t !== undefined && t >= w0 && t < w1;
  const quests = s.tasks.filter((t) => t.done && inWeek(t.doneAt)).length;
  let checks = 0;
  for (const h of s.habits) for (let i = 0; i < 7; i++) if (h.completions[dayKey(addDays(w0, i))]) checks++;
  const deeds = s.deedLog.filter((l) => inWeek(l.at)).length;
  const good = new Set(s.activities.filter((a) => a.kind === 'good').map((a) => a.id));
  const goodMin = minutesIn(s.sessions.filter((x) => good.has(x.activityId)), w0, w1);
  const h = s.hero;
  const wk = dayKey(w0);
  const fight = h.counters?.week === wk ? h.counters : h.prevWeek?.week === wk ? h.prevWeek : undefined;
  if (!xp && !quests && !checks && !deeds) return undefined;
  const best = bars.indexOf(Math.max(...bars));
  const lines = [
    xp > 0 && `⭐ ${xp} XP earned`,
    goodMin >= 1 && `⏱️ ${fmtDur(goodMin)} of good time`,
    quests > 0 && `📜 ${quests} quest${quests > 1 ? 's' : ''} done`,
    checks > 0 && `🔁 ${checks} habit check${checks > 1 ? 's' : ''}`,
    deeds > 0 && `✨ ${deeds} deed${deeds > 1 ? 's' : ''}`,
    fight && fight.wdmg > 0 && `⚔️ ${fight.wdmg} boss damage`,
    fight && fight.wkills > 0 && `💀 ${Math.floor(fight.wkills)} monsters slain`,
  ].filter(Boolean) as string[];
  return { bars, best, lines };
}

/** what a timer session changed, so deleting it can take that back */
function sessionRewards(h0: Hero, d: Draft, r: { xp: number; gold: number; dmg: number }): SessionRewards {
  const rw: SessionRewards = { xp: r.xp, gold: r.gold, day: dayKey() };
  const t = bossTarget(h0);
  const kc = h0.bossKills?.[t.i] ?? 0;
  // only remember damage on a boss that survived it
  if (r.dmg && (d.hero.bossKills?.[t.i] ?? 0) === kc) Object.assign(rw, { dmg: r.dmg, boss: t.i, rf: t.refight || undefined, kc });
  const a0 = h0.adventure;
  const a1 = d.hero.adventure;
  if (a0 && a1 && a0.def.id === a1.def.id && a1.kills > a0.kills) rw.kills = a1.kills - a0.kills;
  const g0 = h0.dungeon;
  const g1 = d.hero.dungeon;
  if (g0 && g1 && g0.at === g1.at && g1.prog > g0.prog) rw.dprog = g1.prog - g0.prog;
  if (d.qp) rw.qp = { ...d.qp };
  return rw;
}

/** a timer stopped after this many minutes asks to be kept or trimmed first: about twice your usual session, never under 20 min */
export function reviewMin(sessions: Session[], a: Activity): number {
  const recent = sessions
    .filter((x) => x.activityId === a.id && !x.manual && !x.auto)
    .slice(-15)
    .map((x) => (x.end - x.start) / MIN)
    .sort((p, q) => p - q);
  if (recent.length < 3) return a.maxMin;
  const median = recent[Math.floor(recent.length / 2)];
  return Math.min(a.maxMin, Math.max(20, Math.round(median * 2)));
}

function levelLoop(d: Draft) {
  const h = d.hero;
  while (h.level < MAX_LEVEL && h.xp >= xpToNext(h.level)) {
    h.xp -= xpToNext(h.level);
    h.level++;
    h.statPoints++;
    h.hp = maxHp(h);
    const skills: string[] = [];
    for (const sk of classSkills(h.cls)) {
      const r = skillRank(sk, h.level);
      if (r === 0 || r === skillRank(sk, h.level - 1)) continue;
      const evolved = skillName(sk, r) !== skillName(sk, r - 1);
      if (r === 1) skills.push(`🆕 New skill: ${skillIcon(sk, r)} ${skillName(sk, r)}`);
      else if (evolved) skills.push(`🌟 ${skillName(sk, r - 1)} evolved into ${skillIcon(sk, r)} ${skillName(sk, r)}!`);
      else skills.push(`⬆️ ${skillIcon(sk, r)} ${skillName(sk, r)} → rank ${r}`);
    }
    // milestone gifts: every 5 levels a chest, every 10 a guaranteed epic, every 25 a guaranteed legendary
    if (h.level % 5 === 0) {
      const ct = h.level >= 100 ? 3 : h.level >= 50 ? 2 : h.level >= 20 ? 1 : 0;
      const tier = (h.level % 25 === 0 ? Math.min(3, ct + 1) : ct) as ChestTier;
      h.chests = addChest(h.chests, tier);
      skills.push(`🎁 Level gift: ${CHESTS[tier].emoji} ${CHESTS[tier].name}`);
    }
    if (h.level % 25 === 0) skills.push(`👑 Level gift: ${addGear(d, rollDrop(h, { floor: 'legendary' }), false, 'Level ' + h.level).name}`);
    else if (h.level % 10 === 0) skills.push(`★ Level gift: ${addGear(d, rollDrop(h, { floor: 'epic' }), false, 'Level ' + h.level).name}`);
    d.events.push({ kind: 'levelup', level: h.level, title: titleFor(h.level), skills });
    const nz = ZONES.find((z) => z.level === h.level && z.id > 0);
    if (nz) d.events.push({ kind: 'zone', zone: nz.id });
  }
}

function train(d: Draft, stat: StatKey, amount: number) {
  const h = d.hero;
  h.training[stat] += amount;
  while (h.training[stat] >= TRAIN_PER_POINT) {
    h.training[stat] -= TRAIN_PER_POINT;
    h.trained[stat]++;
    d.toasts.push(`${stat} trained up! +1 ${stat}`);
  }
}

/** deal damage to the current boss (handles defeat + drop) */
function hitBoss(d: Draft, dmg: number) {
  const h = d.hero;
  const k = dayKey();
  const t = bossTarget(h);
  if (h.refight) h.refight.dmg += dmg;
  else {
    h.bossDmg += dmg;
    h.bossSince ??= Date.now();
  }
  if (t.dmg + dmg < t.hp) return;
  const boss = t.boss;
  const bxp = Math.round(t.hp * 0.3);
  const bgold = Math.round(t.hp * 0.2);
  // first kill: the signature legendary for sure; re-fights: sometimes
  const sig = !t.refight || Math.random() < SIGNATURE_REPEAT;
  const drop = sig ? addGear(d, rollDrop(h, { leg: t.i }), false, boss.name) : undefined;
  const lines = rollTable(d, storyTable(t.i), storyLootTier(t.i), tableKey('story', t.i), boss.name);
  giveMarks(d, markZone('story', t.i), t.refight ? MARKS.refight : MARKS.first, lines);
  const gid = randomGem(gemBase(Math.floor((t.i % 36) / 3)), 0.35);
  giveGem(h, gid);
  lines.push(`${gemEmoji(gid)} ${gemName(gid)}`);
  h.xp += bxp;
  h.totalXp += bxp;
  h.gold += bgold;
  d.xpByDay[k] = (d.xpByDay[k] ?? 0) + bxp;
  h.bossKills = { ...(h.bossKills ?? {}), [t.i]: (h.bossKills?.[t.i] ?? 0) + 1 };
  questTick(d, { boss: 1 });
  addRep(d, Math.min(ZONES.length - 1, Math.floor((t.i % BOSSES.length) / 3)), t.refight ? REP.refight : REP.boss);
  if (t.refight) {
    h.refight = { i: t.i, dmg: 0 };
    lines.push('🔁 It rises again: keep fighting, or go back to the story');
  } else {
    h.bossesDefeated++;
    h.bossIndex++;
    h.bossDmg = 0;
    h.bossSince = Date.now();
    if (BOSS_TALES[boss.name]) lines.push(`📜 New Chronicle page: the tale of ${boss.name} (World → Town)`);
  }
  d.events.push({ kind: 'boss', name: boss.name, icon: boss.icon, xp: bxp, gold: bgold, drop: drop?.name, lines, refight: t.refight });
  // the end of each act: an epilogue and a gift
  const ACT_END: Record<number, { title: string; text: string; lines: string[] }> = {
    36: {
      title: '🏰 Act I complete',
      text: 'The Excuse King falls, and the Last Citadel opens its gates for the first time in a thousand years. Beyond them, the land breaks into islands, deserts and wilds no map has shown. Act II begins.',
      lines: ['🗺️ Six new lands lie beyond the Citadel', '🏘️ New towns, new stories, new gear tiers'],
    },
    54: {
      title: '🌅 The summit of the Dawnspire',
      text: 'Your Old Self steps aside and lets you go first. The sun rises on someone who keeps their promises. The story is told, but the road goes on: stronger bosses still rise at the edges of the world.',
      lines: ['🏷️ Title unlocked: Reborn', '🌅 Homestead decor: Sunstone', '♾️ Endless bosses keep rising, with ever better loot'],
    },
  };
  const end = !t.refight ? ACT_END[h.bossIndex] : undefined;
  if (end) {
    h.chests = addChest(h.chests, 3);
    d.events.push({ kind: 'reward', tone: 'good', title: end.title, subtitle: end.text, xp: 0, gold: 0, lines: [...end.lines, `${CHESTS[3].emoji} ${CHESTS[3].name}`] });
  }
}

/** returns final xp/gold/crit/damage. `src` lets class skills apply. */
/** the bedtime ("HH:MM") closest to `now`: tonight's, or last night's if it's past midnight */
function bedtimeNear(t: string, now: number) {
  const [h, m] = t.split(':').map(Number);
  let at = startOfDay(now) + (h * 60 + m) * MIN;
  if (now - at > 12 * HOUR) at += 24 * HOUR;
  if (at - now > 12 * HOUR) at -= 24 * HOUR;
  return at;
}

// ---------- pet abilities ----------
const activePet = (h: Hero) => h.pets?.find((p) => p.uid === h.pet);
/** strength of the companion's unlocked ability of this kind, or undefined */
const petAb = (h: Hero, k: AbilityKind) => {
  const p = activePet(h);
  return p && petAbilities(p).find((a) => a.k === k);
};
/** "🌅 Fang · Pack Howl: +50% XP" */
const petNote = (d: Draft, k: AbilityKind, what: string) => note(d, `${AB_ICON[k]} ${activePet(d.hero)!.name} · ${petAb(d.hero, k)!.name}: ${what}`);
/** uses up a once-a-day ability; false if it was already used today (whichever pet used it) */
function petDaily(h: Hero, k: AbilityKind): boolean {
  const day = dayKey();
  const used = h.petDay?.day === day ? h.petDay.used : [];
  if (used.includes(k)) return false;
  h.petDay = { day, used: [...used, k] };
  return true;
}
/** a chance ability: did it go off? */
const petRoll = (h: Hero, k: AbilityKind) => {
  const a = petAb(h, k);
  return !!a && Math.random() * 100 < a.v;
};

function grant(
  d: Draft,
  baseXp: number,
  baseGold: number,
  opts: { boss?: boolean; train?: [StatKey, number]; src?: Src; once?: string; matBonus?: number; noCount?: boolean } = {},
) {
  const h = d.hero;
  const st = totalStats(h);
  const b = bonusesFor(h, opts.src);
  const crit = Math.random() < Math.min(0.9, critChance(h) + b.crit / 100);
  let fresh = true;
  if (opts.once) {
    const seen = h.extrasSeen ?? [];
    fresh = !seen.includes(opts.once);
    if (fresh) h.extrasSeen = [...seen.slice(-299), opts.once];
  }
  // pet abilities only answer to real things you finish, once each
  const real = fresh && !!opts.src && opts.src !== 'note' && baseXp > 0 && !!activePet(h);
  const normalXp = Math.round(baseXp * (1 + st.INT * 0.01 + b.xp / 100) * (crit ? 1.5 : 1));
  let xp = normalXp;
  let gold = Math.round(baseGold * (1 + st.WIS * 0.01 + b.gold / 100) * (crit ? 1.5 : 1));
  if (real) {
    const first = petAb(h, 'first');
    if (first && petDaily(h, 'first')) {
      const more = Math.round((normalXp * first.v) / 100);
      xp += more;
      petNote(d, 'first', `+${more} XP`);
    }
    if (petRoll(h, 'echo')) {
      const more = Math.round(normalXp / 2);
      xp += more;
      petNote(d, 'echo', `+${more} XP`);
    }
    if (petRoll(h, 'dig')) {
      const found = 8 + h.level;
      gold += found;
      petNote(d, 'dig', `+${found} 🪙`);
    }
    if (petRoll(h, 'forage')) {
      const mat = currentZone(h).mat;
      addMats(h, mat, 2);
      petNote(d, 'forage', `${MATS[mat].emoji} +2`);
    }
    if (petRoll(h, 'gem')) {
      const id = randomGem(gemBase(currentZone(h).id) - 1, 0.1);
      giveGem(h, id);
      petNote(d, 'gem', `${gemEmoji(id)} ${gemName(id)}`);
    }
    const mend = petAb(h, 'mend');
    if (mend) h.hp = Math.min(maxHp(h), h.hp + Math.max(1, Math.round((maxHp(h) * mend.v) / 100)));
    const chest = petAb(h, 'treasure');
    if (chest && (opts.src === 'task' || opts.src === 'habit') && petDaily(h, 'treasure')) {
      h.chests = addChest(h.chests, chest.v);
      petNote(d, 'treasure', `${CHESTS[chest.v as ChestTier].emoji} ${CHESTS[chest.v as ChestTier].name}`);
    }
  }
  const strike = real && petRoll(h, 'strike');
  h.xp += xp;
  h.totalXp += xp;
  h.gold += gold;
  const k = dayKey();
  d.xpByDay[k] = (d.xpByDay[k] ?? 0) + xp;
  if (opts.src && xp > 0) consumeCharges(h, opts.src);
  if (b.heal > 0) h.hp = Math.min(maxHp(h), h.hp + b.heal);
  if (opts.train) train(d, opts.train[0], opts.train[1]);
  let dmg = 0;
  // real actions go to your focus (boss or adventure); source-less bonuses always hit the boss
  if (opts.boss !== false && xp > 0 && !(opts.src && advFocus(h))) {
    dmg = Math.round(xp * (1 + st.STR * 0.025 + stat(h, 'boss') / 100) * (crit ? 2 : 1) * bossFactor(h));
    if (strike) {
      const more = Math.max(1, Math.round(dmg / 2));
      dmg += more;
      petNote(d, 'strike', `+${more} damage`);
    }
    hitBoss(d, dmg);
  }
  if (dmg > 0) {
    const c = counters(h);
    c.dmg += dmg;
    c.wdmg += dmg;
  }
  if (opts.src !== 'note' && (xp > 0 || dmg > 0)) questTick(d, { src: opts.src, stat: opts.train?.[0], xp, dmg });
  if (xp > 0 && opts.src && opts.src !== 'note') petGrowth(d, xp, opts.train?.[0]);
  if (fresh && opts.src && opts.src !== 'note' && baseXp > 0)
    actionExtras(d, baseXp, { src: opts.src, stat: opts.train?.[0], matBonus: opts.matBonus, xp, dmg, counts: !opts.noCount, strike });
  levelLoop(d);
  return { xp, gold, crit, dmg };
}

function hurt(d: Draft, amount: number): number {
  const h = d.hero;
  const boss = bossAt(h.bossIndex);
  let dmg = Math.max(1, Math.round(amount * boss.attack * (1 - armorTotal(h))));
  const guard = petAb(h, 'guard');
  if (guard && petDaily(h, 'guard')) {
    const kept = Math.round((dmg * guard.v) / 100);
    dmg -= kept;
    if (kept) petNote(d, 'guard', `took ${kept} damage for you`);
    if (!dmg) return 0;
  }
  h.hp -= dmg;
  if (h.hp <= 0) {
    const lost = Math.floor(h.gold * 0.1);
    h.gold -= lost;
    h.knockouts++;
    h.hp = maxHp(h);
    d.events.push({ kind: 'knockout', goldLost: lost });
  }
  return dmg;
}

function achCtx(s: Data): AchCtx {
  const goodIds = new Set(s.activities.filter((a) => a.kind === 'good').map((a) => a.id));
  const badIds = new Set(s.activities.filter((a) => a.kind === 'bad').map((a) => a.id));
  let goodMinutes = 0;
  let longest = 0;
  for (const x of s.sessions) {
    if (!goodIds.has(x.activityId)) continue;
    const m = (x.end - x.start) / MIN;
    goodMinutes += m;
    if (!x.manual) longest = Math.max(longest, m);
  }
  const badDays = minutesByDay(s.sessions, (x) => badIds.has(x.activityId));
  let badFree = 0;
  for (let t = addDays(startOfDay(), -1); t >= startOfDay(s.installedAt); t = addDays(t, -1)) {
    if ((badDays.get(dayKey(t)) ?? 0) > 0) break;
    badFree++;
  }
  return {
    level: s.hero.level,
    goodMinutes,
    badFreeDays: badFree,
    tasksDone: s.tasksDoneCount,
    habitBestStreak: Math.max(0, ...s.habits.map((h) => Math.max(h.bestStreak, habitStreak(h)))),
    habitChecks: s.habitChecks,
    notes: s.notesCreated,
    deeds: s.deedLog.length,
    bosses: s.hero.bossesDefeated,
    gold: s.hero.gold,
    ownedCount: (s.hero.inventory ?? []).length,
    longestSession: longest,
    elites: s.hero.elites ?? 0,
    adventures: s.hero.adventuresDone ?? 0,
    heroics: s.hero.heroicClears ?? 0,
  };
}

let toastSeq = 1;

/** the data bounties read their progress from */
export function snapshot(s: Data): Snapshot {
  return {
    activities: s.activities,
    sessions: s.sessions,
    habits: s.habits,
    tasks: s.tasks,
    deedLog: s.deedLog,
    nights: s.nights,
    sleepGoal: s.sleepGoal,
    xpByDay: s.xpByDay,
    counters: s.hero.counters,
    limitBoosts: s.limitBoosts,
  };
}

export const useStore = create<State>()(
  persist(
    (set, get) => {
      /** commit a draft + extra data patch, then check achievements */
      const commit = (d: Draft, patch: Partial<Data> = {}, primary?: CelebrationEvent) => {
        set((s) => {
          const next: Data = { ...(s as Data), ...patch, hero: d.hero, xpByDay: d.xpByDay };
          const events = [...s.events];
          if (primary && primary.kind === 'reward' && d.notes?.length) primary = { ...primary, lines: [...(primary.lines ?? []), ...d.notes] };
          else if (d.notes?.length) d.toasts.push(d.notes.join(' · '));
          if (primary) events.push(primary);
          events.push(...d.events, ...(d.big ?? []));
          // achievements
          const ctx = achCtx(next);
          const ach = { ...s.achievements };
          for (const a of ACHIEVEMENTS) {
            if (!ach[a.id] && a.test(ctx)) {
              ach[a.id] = Date.now();
              events.push({ kind: 'achievement', name: a.name, desc: a.desc, icon: a.icon });
            }
          }
          for (const k of ['STR', 'INT', 'VIT', 'WIS'] as StatKey[]) if (bodyStage(d.hero, k) > bodyStage(s.hero, k)) d.toasts.push(BODY_MSG[k]);
          const toasts = [...s.toasts, ...d.toasts.map((text) => ({ id: toastSeq++, text, tone: 'good' as const }))];
          return { ...patch, hero: d.hero, xpByDay: d.xpByDay, achievements: ach, events, toasts };
        });
      };

      const logSession = (activityId: string, start: number, end: number, manual: boolean) => {
        const s = get();
        const a = s.activities.find((x) => x.id === activityId);
        if (!a) return;
        const minutes = (end - start) / MIN;
        const session: Session = { id: uid(), activityId, start, end, manual: manual || undefined };
        const prevSessions = s.sessions.filter((x) => x.activityId === activityId);
        const today0 = startOfDay();
        const before = minutesIn(prevSessions, today0, today0 + DAY);
        const after = minutesIn([...prevSessions, session], today0, today0 + DAY);
        const sessions = [...s.sessions, session];
        const d = draftOf(s);
        const lines: string[] = [];

        if (a.kind === 'good') {
          let xp = Math.round(minutes) + 5 * Math.floor(minutes / 15);
          if (a.dailyTarget && before < a.dailyTarget && after >= a.dailyTarget) {
            xp += 25;
            lines.push(`🎯 Daily goal hit! +25 bonus XP`);
          }
          const wGoal = weeklyGoal(a);
          if (wGoal) {
            const w0 = startOfWeek();
            const wb = minutesIn(prevSessions, w0, w0 + 7 * DAY);
            const wa = wb + minutesIn([session], w0, w0 + 7 * DAY);
            if (wb < wGoal && wa >= wGoal) {
              xp += 75;
              lines.push(`🏅 Weekly goal smashed! +75 bonus XP`);
            }
          }
          const mGoal = monthlyGoal(a);
          if (mGoal) {
            const m0 = startOfMonth();
            const mb = minutesIn(prevSessions, m0, Date.now() + DAY);
            const ma = mb + minutesIn([session], m0, Date.now() + DAY);
            if (mb < mGoal && ma >= mGoal) {
              xp += 250;
              lines.push(`👑 Monthly goal conquered! +250 bonus XP`);
            }
          }
          if (wGoal || mGoal) {
            const w0 = startOfWeek();
            const wk = minutesIn([...prevSessions, session], w0, w0 + 7 * DAY);
            const mo = minutesIn([...prevSessions, session], startOfMonth(), Date.now() + DAY);
            const parts: string[] = [];
            if (wGoal) parts.push(`Week ${fmtDur(wk)} / ${fmtDur(wGoal)}${wk >= wGoal ? ' ✓' : ''}`);
            if (mGoal) parts.push(`Month ${fmtDur(mo)} / ${fmtDur(mGoal)}${mo >= mGoal ? ' ✓' : ''}`);
            lines.push(`📅 ${parts.join(' · ')}`);
          }
          const lifeBefore = prevSessions.reduce((t, x) => t + (x.end - x.start) / MIN, 0);
          const lifeAfter = lifeBefore + minutes;
          for (const h of MILESTONES_H) {
            if (lifeBefore < h * 60 && lifeAfter >= h * 60) {
              xp += h * 10;
              lines.push(`🏆 ${h} hour${h > 1 ? 's' : ''} of ${a.name} lifetime! +${h * 10} XP`);
            }
          }
          if (!manual && prevSessions.length > 0) {
            const longest = Math.max(...prevSessions.filter((x) => !x.manual).map((x) => x.end - x.start), 0) / MIN;
            if (longest > 0 && minutes > longest) lines.push(`⚡ New longest ${a.name} session!`);
          }
          const byDay = minutesByDay(prevSessions, () => true);
          byDay.delete(dayKey());
          const bestDay = Math.max(0, ...byDay.values());
          if (bestDay > 0 && before <= bestDay && after > bestDay) lines.push(`📈 New best day for ${a.name}!`);
          // mastery: +1% XP per level on this activity, more materials, titles at ranks
          const mBefore = masteryLevel(lifeBefore);
          const mAfter = masteryLevel(lifeAfter);
          if (mBefore > 0) xp = Math.round(xp * (1 + mBefore / 100));
          const r = grant(d, xp, Math.round(xp * 0.5), { train: [a.stat, minutes], src: 'timer', matBonus: masteryMatPct(mBefore) });
          if (r.crit) lines.unshift('💥 CRITICAL! x1.5 rewards');
          if (mAfter > mBefore) {
            lines.push(`📈 ${a.name} mastery ${mAfter}! (+${mAfter}% XP from ${a.name})`);
            if (rankName(mAfter) !== rankName(mBefore)) lines.push(`🏅 New title unlocked: ${masteryTitle(a, mAfter)}`);
          }
          {
            const ds = dataStart(s.sessions, s.installedAt);
            const nowLine = activityNowLine(a, sessions, ds);
            const weekLine = activityWeekLine(a, sessions, ds);
            if (nowLine) lines.push(nowLine);
            if (weekLine) lines.push(weekLine);
          }
          if (r.dmg) lines.push(`⚔️ Hit ${bossTarget(s.hero).boss.name} for ${r.dmg}`);
          const bank0 = s.timeBank ?? 0;
          const timeBank = Math.min(BANK_CAP, bank0 + (minutes / BANK_RATE) * (1 + stat(s.hero, 'bank') / 100));
          if (timeBank - bank0 >= 1) lines.push(`🏦 +${fmtDur(timeBank - bank0)} banked (${fmtDur(timeBank)} total)`);
          session.rw = sessionRewards(s.hero, d, r);
          if (timeBank > bank0) session.rw.bank = timeBank - bank0;
          commit(
            d,
            { sessions, timeBank },
            {
              kind: 'reward',
              tone: 'good',
              title: `${a.emoji} +${fmtDur(minutes)} ${a.name}`,
              subtitle: `${fmtDur(after)} today`,
              xp: r.xp,
              gold: r.gold,
              lines,
              progress: a.dailyTarget
                ? { label: `Daily goal · ${fmtDur(after)} / ${fmtDur(a.dailyTarget)}`, value: after, max: a.dailyTarget, color: a.color }
                : undefined,
            },
          );
        } else {
          const limit = todayLimit(s, a);
          const raw = sinkDamage(minutes, before, after, limit);
          const dmg = raw > 0 ? hurt(d, raw) : 0;
          {
            const dg = d.hero.dungeon;
            if (raw > 0 && dg && dg.at === dg.floors.length - 1 && dungeonOf(dg.zone).mech.t === 'enrage' && !dg.enraged) {
              dg.enraged = true;
              dg.bonusHp = (dg.bonusHp ?? 0) + Math.round(dg.floors[dg.floors.length - 1].need * 0.3);
              lines.push(`😡 ${dungeonOf(dg.zone).boss} enrages! +30% HP`);
            }
          }
          const w0 = startOfWeek();
          const weekMin = minutesIn([...prevSessions, session], w0, w0 + 7 * DAY);
          const lastWeek = minutesIn(prevSessions, w0 - 7 * DAY, w0);
          lines.push(`${fmtDur(after)} of ${a.name} today`);
          if (limit) {
            if (after > limit) lines.push(`🚨 ${fmtDur(after - limit)} over your ${fmtDur(limit)} limit`);
            else lines.push(`✅ Within your allowance: no damage. ${fmtDur(limit - after)} left today`);
          }
          {
            const ds = dataStart(s.sessions, s.installedAt);
            const nowLine = activityNowLine(a, sessions, ds);
            const weekLine = activityWeekLine(a, sessions, ds);
            if (nowLine) lines.push(nowLine);
            if (weekLine) lines.push(weekLine);
            else lines.push(`${fmtDur(weekMin)} this week${lastWeek ? ` · ${fmtDur(lastWeek)} all last week` : ''}`);
          }
          if (dmg) session.rw = { hp: dmg };
          if (dmg) lines.push(`${bossTarget(s.hero).boss.icon} ${bossTarget(s.hero).boss.name} hits you for ${dmg}`);
          else if (!limit) lines.push('Tip: set a daily limit and time under it is free');
          commit(
            d,
            { sessions },
            {
              kind: 'reward',
              tone: dmg ? 'bad' : 'good',
              title: `${a.emoji} ${fmtDur(minutes)} of ${a.name}`,
              subtitle: dmg ? 'Over your limit: your hero takes a hit.' : 'Guilt-free: within your daily allowance.',
              hp: dmg ? -dmg : undefined,
              lines,
              progress: limit ? { label: `Daily limit · ${fmtDur(after)} / ${fmtDur(limit)}`, value: after, max: limit, color: '#ef4444' } : undefined,
            },
          );
        }
      };

      return {
        ...initialData(),
        events: [],
        toasts: [],
        quickNoteOpen: false,
        breakPromptId: null,
        openItem: null,
        tab: 'launcher',
        deedTimer: null,
        sleepReview: null,
        processWorld: () => {
          const s = get();
          const now = Date.now();
          const d = draftOf(s);
          const h = d.hero;
          const patch: Partial<Data> = {};
          let changed = false;
          // quests nobody has started that ask for a feature this player doesn't use: swap for a fair equivalent
          if (h.quests?.length) {
            const ps = playStyle(s, now);
            for (const q of h.quests) {
              if (q.prog > 0) continue;
              const ng = adaptGoal(q.goal, ps);
              if (ng !== q.goal) {
                q.goal = ng;
                changed = true;
              }
            }
          }
          // bounties: new dailies each day, a new weekly each week
          const day = dayKey(now);
          const week = dayKey(startOfWeek(now));
          const snap = snapshot(s);
          const b = s.bounty;
          if (!b || b.day !== day || b.week !== week) {
            patch.bounty = {
              day,
              list: b?.day === day ? b.list : makeDaily(snap, h.level, `${day}-0`),
              claimed: b?.day === day ? b.claimed : [],
              sweep: b?.day === day ? b.sweep : false,
              rerolls: b?.day === day ? b.rerolls : 0,
              week,
              weekly: b?.week === week ? b.weekly : makeWeekly(snap, h.level, week),
              weeklyClaimed: b?.week === week ? b.weeklyClaimed : false,
            };
            changed = true;
          }
          // dungeon: expiry and regenerating bosses
          const dg = h.dungeon;
          if (dg) {
            if (now > dg.expires) {
              h.dungeon = undefined;
              d.toasts.push(`${dungeonOf(dg.zone).emoji} Your run through ${dungeonOf(dg.zone).name} ran out of time. The key is spent.`);
              changed = true;
            } else if (dg.at === dg.floors.length - 1 && dungeonOf(dg.zone).mech.t === 'regen') {
              const idle = Math.floor((startOfDay(now) - startOfDay(dg.lastHit ?? dg.startedAt)) / DAY) - 1;
              if (idle > 0) {
                const base = dg.floors[dg.floors.length - 1].need;
                dg.bonusHp = Math.min(base, (dg.bonusHp ?? 0) + Math.round(base * 0.15 * idle));
                dg.lastHit = startOfDay(now) - DAY;
                d.toasts.push(`💚 ${dungeonOf(dg.zone).boss} regenerated while you were away`);
                changed = true;
              }
            }
          }
          // the Shadow: settle last week
          const sh = h.shadow ?? newShadow();
          if (sh.week !== week) {
            if (sh.week) {
              const from = keyToDate(sh.week).getTime();
              const to = from + 7 * DAY;
              let goodXp = 0;
              for (let t = from; t < to; t = addDays(t, 1)) goodXp += s.xpByDay[dayKey(t)] ?? 0;
              const bad = new Set(s.activities.filter((a) => a.kind === 'bad').map((a) => a.id));
              const sinkMin = minutesIn(s.sessions.filter((x) => bad.has(x.activityId)), from, to);
              const sc = weekScore(sh, h.level, Math.round(goodXp * (1 + stat(h, 'light') / 100)), sinkMin);
              if (sc.light >= sc.dark) {
                sh.wins++;
                const epic = sh.wins % 3 === 0 || sh.level >= 5;
                const bonus = 40 * sh.level;
                h.gold += bonus;
                h.chests = addChest(h.chests, epic ? 3 : 2);
                d.events.push({
                  kind: 'reward',
                  tone: 'good',
                  title: `🌗 You beat your ${shadowName(sh.level)}!`,
                  subtitle: `Last week: ${sc.light} light vs ${sc.dark} darkness`,
                  gold: bonus,
                  lines: [`${epic ? CHESTS[3].emoji : CHESTS[2].emoji} ${epic ? CHESTS[3].name : CHESTS[2].name}`, `🏆 ${sh.wins} win${sh.wins === 1 ? '' : 's'} total${sh.wins === 1 ? ' · title unlocked: Shadowbane' : ''}`],
                });
              } else {
                sh.losses++;
                sh.level++;
                d.events.push({
                  kind: 'reward',
                  tone: 'bad',
                  title: `👤 Your Shadow won last week`,
                  subtitle: `${sc.light} light vs ${sc.dark} darkness`,
                  lines: [`It grew into a ${shadowName(sh.level)} (Lv ${sh.level})`, 'A stronger Shadow pays more when you beat it: +40 gold per level and Epic chests from Lv 5'],
                });
              }
            }
            sh.week = week;
            h.shadow = sh;
            changed = true;
          }
          if (changed || d.events.length) commit(d, patch);
        },
        claimBounty: (id) => {
          const s = get();
          const b = s.bounty;
          if (!b) return;
          const snap = snapshot(s);
          const weekly = b.weekly.id === id;
          const bt = weekly ? b.weekly : b.list.find((x) => x.id === id);
          if (!bt || (weekly ? b.weeklyClaimed : b.claimed.includes(id))) return;
          if (bountyProgress(bt, snap, weekly) < bt.target) return;
          const d = draftOf(s);
          const tier = bt.chest as ChestTier;
          d.hero.chests = addChest(d.hero.chests, tier);
          const nb: BountyState = weekly ? { ...b, weeklyClaimed: true } : { ...b, claimed: [...b.claimed, id] };
          const lines = [`${CHESTS[tier].emoji} ${CHESTS[tier].name} added`];
          if (!weekly && !nb.sweep && nb.list.every((x) => nb.claimed.includes(x.id))) {
            nb.sweep = true;
            d.hero.chests = addChest(d.hero.chests, 2);
            lines.push(`🌟 All of today’s bounties done: bonus ${CHESTS[2].emoji} ${CHESTS[2].name}!`);
          }
          commit(d, { bounty: nb }, { kind: 'reward', tone: 'good', title: weekly ? '🏆 Weekly bounty complete!' : '🎯 Bounty complete!', subtitle: 'Open chests in World → Town', lines });
        },
        rerollBounty: (id) => {
          const s = get();
          const b = s.bounty;
          if (!b || b.claimed.includes(id)) return;
          const cost = scaled(REROLL_BOUNTY * ((b.rerolls ?? 0) + 1), s.hero.level);
          if (s.hero.gold < cost) return get().toast(`Re-rolling costs ${cost} 🪙`, 'bad');
          const n = (b.rerolls ?? 0) + 1;
          const fresh = makeDaily(snapshot(s), s.hero.level, `${b.day}-${n}`).filter((x) => !b.list.some((y) => y.kind === x.kind));
          if (!fresh.length) return get().toast('No other bounties to swap in right now', 'info');
          const list = b.list.map((x) => (x.id === id ? { ...fresh[0], id: `${fresh[0].id}-r${n}` } : x));
          set({ hero: { ...s.hero, gold: s.hero.gold - cost }, bounty: { ...b, list, rerolls: n } });
        },
        openChest: (tier) => {
          const s = get();
          if (!(s.hero.chests?.[tier] ?? 0)) return;
          const d = draftOf(s);
          d.hero.chests = [...(d.hero.chests ?? [0, 0, 0, 0])];
          d.hero.chests[tier]--;
          const lines = rollChest(d, tier);
          commit(d, {}, { kind: 'reward', tone: 'good', title: `${CHESTS[tier].emoji} ${CHESTS[tier].name}`, subtitle: 'You found…', lines });
        },
        craft: (id, opt) => {
          const s = get();
          const rc = recipeById(id);
          if (!rc) return;
          const h0 = s.hero;
          const z = currentZone(h0);
          const cost: Cost = recipeCost(rc, z.id, h0.level);
          if (!canAfford(cost, { gold: h0.gold, shards: h0.shards, mats: h0.mats })) return get().toast('Not enough materials', 'bad');
          if (rc.effect.t === 'treat' && !h0.pets?.some((p) => p.uid === h0.pet)) return get().toast('Hatch a pet first', 'bad');
          if (rc.effect.t === 'heal' && h0.hp >= maxHp(h0)) return get().toast('Already at full HP', 'info');
          const d = draftOf(s);
          const h = d.hero;
          h.gold -= cost.gold ?? 0;
          h.shards = (h.shards ?? 0) - (cost.shards ?? 0);
          h.mats = { ...(h.mats ?? {}) };
          for (const [k, n] of Object.entries(cost.mats)) h.mats[k] = (h.mats[k] ?? 0) - (n ?? 0);
          const e = rc.effect;
          let msg = `${rc.emoji} Crafted ${rc.name}`;
          if (e.t === 'heal') {
            const heal = Math.round((maxHp(h) * e.pct) / 100);
            h.hp = Math.min(maxHp(h), h.hp + heal);
            msg += `: +${heal} HP`;
          } else if (e.t === 'buff') {
            h.buffs = [...(h.buffs ?? []).filter((b) => b.skill !== `item:${id}`), { skill: `item:${id}`, stat: e.stat, src: 'all', pct: e.pct, until: e.mins ? Date.now() + e.mins * MIN : undefined, charges: e.charges }];
            msg += `: ${rc.desc}`;
          } else if (e.t === 'key') h.keys = (h.keys ?? 0) + 1;
          else if (e.t === 'treat') {
            const pet = h.pets!.find((p) => p.uid === h.pet)!;
            feedPet(d, pet, e.xp);
            msg = `🍖 ${pet.name} loved it! +${e.xp} pet XP`;
          } else if (e.t === 'egg') {
            const x = Math.random();
            const r: EggRarity = x < 0.05 ? 'mythic' : x < 0.3 ? 'rare' : 'common';
            (h.eggs ??= []).push({ uid: uid(), rarity: r, prog: 0 });
            msg = `${EGG[r].emoji} You got a ${EGG[r].name}!`;
          } else if (e.t === 'reroll') h.pouch = { ...(h.pouch ?? {}), reroll: (h.pouch?.reroll ?? 0) + 1 };
          else if (e.t === 'socket') h.pouch = { ...(h.pouch ?? {}), drill: (h.pouch?.drill ?? 0) + 1 };
          else if (e.t === 'forge') {
            const slot = opt?.slot ?? 'weapon';
            const fl = homeOf(h).lv.forge ?? 0;
            const g = rollDrop(h, { floor: FORGE_FLOOR[fl], luck: stat(h, 'loot'), noUq: true });
            if (fl >= 3) g.gems = [...(g.gems ?? []), null].slice(0, MAX_SOCKETS);
            g.slot = slot;
            g.tier = tierForLevel(h.level);
            g.wk = slot === 'weapon' ? (opt?.wk ?? 0) : undefined;
            g.affixes = rollAffixes(RARITY[g.rarity].affixes, g.tier, g.rarity);
            const it = addGear(d, g, true);
            msg = `⚒️ Forged ${it.name} (${RARITY[g.rarity].name})`;
          }
          d.toasts.push(msg);
          commit(d);
        },
        reforge: (uidArg) => {
          const s = get();
          if (!(s.hero.pouch?.reroll ?? 0)) return get().toast('Craft a Scroll of Reforging first', 'bad');
          const hero = structuredClone(s.hero);
          const g = hero.inventory?.find((x) => x.uid === uidArg);
          if (!g || !RARITY[g.rarity].affixes) return;
          const bd = lootById(g.bd);
          if (bd) {
            const r = rollFixedAffixes(bd.fx, g.tier, g.rarity);
            g.affixes = r.affixes;
            g.rq = r.rq;
          } else g.affixes = rollAffixes(RARITY[g.rarity].affixes, g.tier, g.rarity);
          hero.pouch = { ...hero.pouch, reroll: hero.pouch!.reroll - 1 };
          set({ hero });
          get().toast('📜 New bonus effects rolled!', 'good');
        },
        makeEpic: (taskId, on) => {
          const s = get();
          const t = s.tasks.find((x) => x.id === taskId);
          if (!t || t.parentId || t.done) return;
          if (!on) return set({ tasks: s.tasks.map((x) => (x.id === taskId ? { ...x, epic: x.epic?.won ? x.epic : undefined } : x)) });
          if (t.repeat) return get().toast('Repeating quests can’t be Epic Quests', 'bad');
          const n = subtreeIds(s.tasks, taskId).size - 1;
          if (n < EPIC_MIN_SUBTASKS) return get().toast(`An Epic Quest needs at least ${EPIC_MIN_SUBTASKS} subtasks`, 'bad');
          const e = epicName(t.title, t.createdAt);
          set({ tasks: s.tasks.map((x) => (x.id === taskId ? { ...x, epic: { ...e, at: Date.now() } } : x)) });
          get().toast(`${e.icon} ${e.name} appears! Every subtask you finish is a hit.`, 'good');
        },
        collectBuilding: (id) => {
          const s = get();
          const hero = structuredClone(s.hero);
          const home = homeOf(hero);
          const now = Date.now();
          const got: Record<string, number> = {};
          for (const b of id ? [id] : (['garden', 'mine', 'vault'] as BuildingId[])) {
            const p = pending(hero, b, now);
            if (!Object.keys(p.got).length) continue;
            for (const [k, v] of Object.entries(p.got)) got[k] = (got[k] ?? 0) + v;
            home.at = { ...home.at, [b]: now };
          }
          if (!Object.keys(got).length) return get().toast('Nothing to collect yet', 'info');
          const parts: string[] = [];
          for (const [k, v] of Object.entries(got)) {
            if (k === 'gold') hero.gold += v;
            else if (k === 'gem') for (let i = 0; i < v; i++) {
              const gid = randomGem(Math.max(0, Math.floor(currentZone(hero).id / 3) - 1), 0.15);
              giveGem(hero, gid);
            }
            else addMats(hero, k, v);
            parts.push(k === 'gold' ? `🪙 ${v}` : k === 'gem' ? `💎 ${v} gem${v > 1 ? 's' : ''}` : `${MATS[k].emoji} ${v}`);
          }
          hero.home = home;
          set({ hero });
          get().toast(`🏡 Collected ${parts.join(' · ')}`, 'good');
        },
        upgradeBuilding: (id) => {
          const s = get();
          const home = homeOf(s.hero);
          const lv = home.lv[id] ?? 0;
          if (lv >= MAX_BLEVEL) return;
          if (id !== 'house' && lv >= (home.lv.house ?? 1)) return get().toast(`Upgrade your house first (buildings can’t pass its level)`, 'bad');
          const c = upgradeCostB(id, lv, s.hero.level);
          if (s.hero.gold < c.gold) return get().toast(`Needs ${c.gold} 🪙`, 'bad');
          if (home.timber < c.timber) return get().toast(`Needs ${c.timber} 🪵 Timber (from Epic Quests, chests or the Shop)`, 'bad');
          if ((s.hero.shards ?? 0) < c.shards) return get().toast(`Needs ${c.shards} 💎 shards`, 'bad');
          for (const [k, v] of Object.entries(c.mats)) if ((s.hero.mats?.[k] ?? 0) < v) return get().toast(`Needs ${v} ${MATS[k].emoji} ${MATS[k].name}`, 'bad');
          const hero = structuredClone(s.hero);
          hero.gold -= c.gold;
          hero.shards = (hero.shards ?? 0) - c.shards;
          hero.mats = { ...(hero.mats ?? {}) };
          for (const [k, v] of Object.entries(c.mats)) hero.mats[k] -= v;
          const h2 = structuredClone(home);
          h2.timber -= c.timber;
          h2.lv[id] = lv + 1;
          // producing buildings start counting from now when first built
          if (!lv && (id === 'garden' || id === 'mine' || id === 'vault')) h2.at[id] = Date.now();
          hero.home = h2;
          set({ hero });
          const b = buildingById(id);
          get().toast(`${b.emoji} ${lv ? 'Upgraded to' : 'Built'} ${b.names[lv + 1]}!`, 'good');
        },
        polishDecor: (id) => {
          const s = get();
          const home = homeOf(s.hero);
          const n = home.dlv?.[id] ?? 0;
          if (n >= DECOR_MAX) return;
          const cost = polishCost(n, s.hero.level);
          if (s.hero.gold < cost) return get().toast(`Needs ${cost} 🪙`, 'bad');
          const hero = structuredClone(s.hero);
          hero.gold -= cost;
          hero.home = { ...structuredClone(home), dlv: { ...(home.dlv ?? {}), [id]: n + 1 } };
          set({ hero });
          get().toast(`✨ Polished to ${'★'.repeat(n + 1)}! +${DECOR_STAR_XP}% XP`, 'good');
        },
        toggleDecor: (id) => {
          const hero = structuredClone(get().hero);
          const home = homeOf(hero);
          const hide = new Set(home.hide ?? []);
          if (hide.has(id)) hide.delete(id);
          else hide.add(id);
          hero.home = { ...home, hide: [...hide] };
          set({ hero });
        },
        acceptStory: (zone) => {
          const s = get();
          const t = townOf(zone);
          const step = s.hero.story?.[zone] ?? 0;
          const st = t.story[step];
          const id = `story:${zone}:${step}`;
          if (!st || s.hero.quests?.some((q) => q.id === id)) return;
          const goal = adaptGoal(st.goal, playStyle(s));
          const q: ActiveQuest = { id, zone, npc: st.npc, goal, prog: 0, story: true, line: st.ask };
          set({ hero: { ...s.hero, quests: [...(s.hero.quests ?? []), q] } });
          get().toast(`📜 Quest accepted: ${goalText(goal)}`, 'good');
        },
        acceptContract: (c) => {
          const s = get();
          const h = s.hero;
          if ((h.taken ?? []).includes(c.id)) return;
          if ((h.quests ?? []).filter((q) => !q.story).length >= MAX_CONTRACTS) return get().toast(`Your quest log holds ${MAX_CONTRACTS} contracts: finish or drop one first`, 'bad');
          const q: ActiveQuest = { id: c.id, zone: c.zone, npc: c.npc, goal: c.goal, prog: 0, line: c.line };
          const taken = [...(h.taken ?? []).filter((x) => x.split(':')[1] >= dayKey(addDays(Date.now(), -2))), c.id];
          set({ hero: { ...h, quests: [...(h.quests ?? []), q], taken } });
          get().toast(`📜 Contract accepted: ${goalText(c.goal)}`, 'good');
        },
        abandonQuest: (id) => {
          const h = get().hero;
          set({ hero: { ...h, quests: (h.quests ?? []).filter((q) => q.id !== id), taken: (h.taken ?? []).filter((x) => x !== id) } });
        },
        turnInQuest: (id) => {
          const s = get();
          const q = s.hero.quests?.find((x) => x.id === id);
          if (!q || q.prog < q.goal.n) return;
          const t = townOf(q.zone);
          const npc = t.npcs[q.npc];
          const d = draftOf(s);
          const h = d.hero;
          h.quests = (h.quests ?? []).filter((x) => x.id !== id);
          const r = questReward(q.zone, h.level, !!q.story);
          const g = grant(d, r.xp, r.gold, { boss: false });
          addRep(d, q.zone, r.rep);
          const lines = [`🏅 +${r.rep} ${t.name} reputation`];
          let say = '';
          if (q.story) {
            const step = Number(id.split(':')[2]);
            say = t.story[step].done;
            h.story = { ...(h.story ?? {}), [q.zone]: Math.max(h.story?.[q.zone] ?? 0, step + 1) };
            // each 6-step chapter ends with an Epic Chest; later chapters add a unique from that zone
            if ((step + 1) % 6 === 0) {
              const ch = (step + 1) / 6;
              h.chests = addChest(h.chests, 3);
              h.home = { ...homeOf(h), timber: homeOf(h).timber + 15 * ch };
              lines.push(`${CHESTS[3].emoji} ${CHESTS[3].name}`, `🪵 ${15 * ch} Timber`);
              if (ch >= 2) lines.push(`★ ${addGear(d, rollDrop(h, { uq: true, zone: q.zone }), false, t.name).name}`);
              lines.push(step === t.story.length - 1 ? `📖 ${t.name}’s story is complete!` : `📖 Chapter ${ch} of ${t.name}’s story complete! There’s more to come.`);
            }
          } else if (Math.random() < 0.3) {
            const gid = randomGem(gemBase(q.zone), 0.2);
            giveGem(h, gid);
            lines.push(`${gemEmoji(gid)} ${gemName(gid)}`);
          }
          commit(d, {}, { kind: 'reward', tone: 'good', title: `${npc.emoji} ${npc.name}`, subtitle: say ? `“${say}”` : 'Contract complete. Thanks, friend!', xp: g.xp, gold: g.gold, lines });
        },
        buyCosmetic: (id) => {
          const s = get();
          const c = cosmeticById(id);
          if (!c || s.hero.cosmetics?.includes(id)) return;
          const price = cosmeticPrice(c, s.hero.level);
          if (s.hero.gold < price) return get().toast(`Costs ${price} 🪙`, 'bad');
          set({ hero: { ...s.hero, gold: s.hero.gold - price, cosmetics: [...(s.hero.cosmetics ?? []), id] } });
          get().wearCosmetic(id);
          get().toast(`🎨 ${c.name} is yours!`, 'good');
        },
        wearCosmetic: (id) => {
          const s = get();
          const c = cosmeticById(id);
          if (!c || !s.hero.cosmetics?.includes(id)) return;
          const h = { ...s.hero };
          // tapping what you already wear takes it off
          if (c.kind === 'dye') h.dye = h.dye === id ? undefined : id;
          else if (c.kind === 'aura') h.aura = h.aura === id ? undefined : id;
          else if (c.kind === 'theme') h.homeTheme = h.homeTheme === id ? undefined : id;
          else h.title = h.title === c.value ? undefined : c.value;
          set({ hero: h });
        },
        buyFromMerchant: (offerId) => {
          const s = get();
          const day = dayKey(Date.now());
          const o = merchantStock(day, s.hero.level).find((x) => x.id === offerId);
          if (!o) return get().toast('The merchant has moved on. New wares today!', 'bad');
          const m = s.hero.merchant?.day === day ? s.hero.merchant : { day, bought: [] };
          if (m.bought.includes(o.id)) return get().toast('Already bought today', 'bad');
          if (s.hero.gold < o.gold) return get().toast(`Costs ${o.gold} 🪙`, 'bad');
          const d = draftOf(s);
          const h = d.hero;
          h.gold -= o.gold;
          h.merchant = { day, bought: [...m.bought, o.id] };
          const lines: string[] = [];
          if (o.kind === 'chest') {
            h.chests = addChest(h.chests, o.n);
            lines.push(`${CHESTS[o.n].emoji} ${CHESTS[o.n].name}`);
          } else if (o.kind === 'egg') {
            (h.eggs ??= []).push({ uid: uid(), rarity: o.n === 2 ? 'mythic' : 'rare', prog: 0 });
            lines.push(`🥚 ${o.name}`);
          } else if (o.kind === 'gems') {
            const z = currentZone(h).id;
            for (let i = 0; i < o.n; i++) {
              const gid = randomGem(gemBase(z) + 1, 0.4);
              giveGem(h, gid);
              lines.push(`${gemEmoji(gid)} ${gemName(gid)}`);
            }
          } else if (o.kind === 'timber') {
            h.home = { ...homeOf(h), timber: homeOf(h).timber + o.n };
            lines.push(`🪵 ${o.n} Timber`);
          } else if (o.kind === 'key') {
            h.keys = (h.keys ?? 0) + o.n;
            lines.push(`🗝️ ${o.n} Dungeon Keys`);
          } else if (o.kind === 'scroll') {
            h.pouch = { ...(h.pouch ?? {}), reroll: (h.pouch?.reroll ?? 0) + o.n };
            lines.push(`📜 ${o.n} Reforging Scrolls`);
          } else if (o.kind === 'drill') {
            h.pouch = { ...(h.pouch ?? {}), drill: (h.pouch?.drill ?? 0) + o.n };
            lines.push('🪛 Socket Drill');
          } else {
            lines.push(`★ ${addGear(d, rollDrop(h, { uq: true, zone: currentZone(h).id }), false, 'the traveling merchant').name}`);
          }
          commit(d, {}, { kind: 'reward', tone: 'good', title: '🐪 The Traveling Merchant', subtitle: '“A fine choice. Safe travels!”', lines });
        },
        buyStall: (id) => {
          const s = get();
          const it = STALL.find((x) => x.id === id);
          if (!it) return;
          const day = dayKey(Date.now());
          const st = s.hero.stall?.day === day ? s.hero.stall : { day, n: {} };
          const k = st.n[id] ?? 0;
          const price = stallPrice(it, k, s.hero.level);
          if (s.hero.gold < price) return get().toast(`Costs ${price} 🪙`, 'bad');
          const d = draftOf(s);
          const h = d.hero;
          h.gold -= price;
          h.stall = { day, n: { ...st.n, [id]: k + 1 } };
          if (id === 'timber') h.home = { ...homeOf(h), timber: homeOf(h).timber + it.n };
          else h.mats = { ...(h.mats ?? {}), [id]: (h.mats?.[id] ?? 0) + it.n };
          commit(d);
          get().toast(`🏪 +${it.n} ${id === 'timber' ? '🪵 Timber' : `${MATS[id].emoji} ${MATS[id].name}`}`, 'good');
        },
        buyFromQm: (zone, itemId) => {
          const s = get();
          const it = qmStock(zone).find((x) => x.id === itemId);
          if (!it) return;
          if (repRank(s.hero.rep?.[zone] ?? 0) < it.rank) return get().toast(`Needs ${REP_RANKS[it.rank].name} reputation`, 'bad');
          const qmGold = scaled(it.gold, s.hero.level);
          if (s.hero.gold < qmGold) return get().toast(`Costs ${qmGold} 🪙`, 'bad');
          const d = draftOf(s);
          const h = d.hero;
          h.gold -= qmGold;
          if (it.kind === 'drill') {
            h.pouch = { ...(h.pouch ?? {}), drill: (h.pouch?.drill ?? 0) + 1 };
            d.toasts.push('🪛 Bought a Socket Drill');
          } else if (it.kind === 'key') {
            h.keys = (h.keys ?? 0) + 1;
            d.toasts.push('🗝️ Bought a Dungeon Key');
          } else if (it.kind === 'gems') {
            const got: string[] = [];
            for (let i = 0; i < 3; i++) {
              const gid = randomGem(gemBase(zone) + 1, 0.3);
              giveGem(h, gid);
              got.push(`${gemEmoji(gid)} ${gemName(gid)}`);
            }
            d.toasts.push(`💎 Gem satchel: ${got.join(', ')}`);
          } else {
            const def = lootById(it.loot)!;
            const g = makeBossLoot(def, repLootTier(zone));
            const item = addGear(d, g, false);
            d.toasts.push(`🛒 Bought ${item.name} (roll ${g.rq}%)`);
          }
          commit(d);
        },
        claimExalted: (zone) => {
          const s = get();
          if (repRank(s.hero.rep?.[zone] ?? 0) < 4 || s.hero.exalted?.includes(zone)) return;
          const t = townOf(zone);
          const hero = structuredClone(s.hero);
          hero.exalted = [...(hero.exalted ?? []), zone];
          (hero.eggs ??= []).push({ uid: uid(), rarity: 'mythic', prog: 0, sp: t.pet });
          hero.gold += 1000 * (zone + 1);
          set({ hero, events: [...s.events, { kind: 'reward', tone: 'good', title: `👑 Exalted with ${t.name}!`, subtitle: `${t.qm.emoji} ${t.qm.name}: “You’re one of us now.”`, gold: 1000 * (zone + 1), lines: ['🌟 A Mythic Egg of this land’s own creature', `🏷️ Title unlocked: ${t.title}`] }] });
        },
        setRefight: (i) => {
          const s = get();
          const hero = structuredClone(s.hero);
          if (i !== undefined && (i < 0 || i >= hero.bossIndex)) return;
          if (hero.refight) hero.refightProg = { ...(hero.refightProg ?? {}), [hero.refight.i]: hero.refight.dmg };
          if (i === undefined) hero.refight = undefined;
          else {
            hero.refight = { i, dmg: hero.refightProg?.[i] ?? 0 };
            if (hero.refightProg) delete hero.refightProg[i];
          }
          set({ hero });
          const b = bossTarget(hero).boss;
          get().toast(i === undefined ? `📖 Back to the story: ${b.icon} ${b.name}` : `🔁 Re-fighting ${b.icon} ${b.name} for its loot`, 'info');
        },
        socketGem: (gu, idx, gem) => {
          const s = get();
          if (!(s.hero.gems?.[gem] ?? 0)) return;
          const hero = structuredClone(s.hero);
          const g = hero.inventory?.find((x) => x.uid === gu);
          if (!g?.gems || idx >= g.gems.length) return;
          const old = g.gems[idx];
          if (old) giveGem(hero, old);
          g.gems[idx] = gem;
          giveGem(hero, gem, -1);
          if (!hero.gems![gem]) delete hero.gems![gem];
          hero.hp = Math.min(hero.hp, maxHp(hero));
          set({ hero });
        },
        unsocketGem: (gu, idx) => {
          const hero = structuredClone(get().hero);
          const g = hero.inventory?.find((x) => x.uid === gu);
          const old = g?.gems?.[idx];
          if (!g || !old) return;
          g.gems![idx] = null;
          giveGem(hero, old);
          hero.hp = Math.min(hero.hp, maxHp(hero));
          set({ hero });
        },
        combineGems: (gem) => {
          const s = get();
          const p = parseGem(gem);
          if (!p || p.q >= GEM_MAXQ) return;
          if ((s.hero.gems?.[gem] ?? 0) < 3) return get().toast('You need 3 of the same gem', 'bad');
          const jl = homeOf(s.hero).lv.jeweler ?? 0;
          const cost = Math.round(scaled(combineCost(p.q), s.hero.level) * (1 - JEWELER.off[jl] / 100));
          if (s.hero.gold < cost) return get().toast(`Combining costs ${cost} 🪙`, 'bad');
          const hero = structuredClone(s.hero);
          hero.gold -= cost;
          giveGem(hero, gem, -3);
          if (!hero.gems![gem]) delete hero.gems![gem];
          const up = gemId(p.t, p.q + 1);
          giveGem(hero, up);
          const bonus = Math.random() * 100 < JEWELER.bonus[jl];
          if (bonus) giveGem(hero, gem);
          set({ hero });
          get().toast(`${gemEmoji(up)} Fused a ${gemName(up)}!${bonus ? ` 💎 The jeweler found a spare ${gemName(gem)} too!` : ''}`, 'good');
        },
        drillSocket: (gu) => {
          const s = get();
          if (!(s.hero.pouch?.drill ?? 0)) return get().toast('Craft a 🪛 Socket Drill first', 'bad');
          const hero = structuredClone(s.hero);
          const g = hero.inventory?.find((x) => x.uid === gu);
          if (!g) return;
          const max = RARITIES.indexOf(g.rarity) <= 1 ? 1 : MAX_SOCKETS;
          if ((g.gems?.length ?? 0) >= max) return get().toast(max === 1 ? 'Common and uncommon gear only holds 1 socket' : `Already has ${MAX_SOCKETS} sockets`, 'bad');
          g.gems = [...(g.gems ?? []), null];
          hero.pouch = { ...hero.pouch, drill: hero.pouch!.drill - 1 };
          set({ hero });
          get().toast('🪛 New socket added!', 'good');
        },
        travel: (zone) => {
          const s = get();
          const z = ZONES[zone];
          if (!z || s.hero.level < z.level) return get().toast(`Reach level ${z?.level} to travel there`, 'bad');
          set({ hero: { ...s.hero, zone } });
          get().toast(`${z.emoji} You travel to ${z.name}`, 'info');
        },
        enterDungeon: (heroic) => {
          const s = get();
          if (s.hero.dungeon) return;
          if (heroic && !(s.hero.dungeonClears?.[currentZone(s.hero).id] ?? 0)) return get().toast('Clear this dungeon once to unlock Heroic', 'bad');
          if (!(s.hero.keys ?? 0)) return get().toast('You need a 🗝️ Dungeon Key (craft one, or find one in chests)', 'bad');
          const z = currentZone(s.hero);
          const now = Date.now();
          const floors = makeFloors(z.id, `${now}`, playStyle(s)).map((f) => (heroic ? { ...f, need: Math.ceil(f.need * 1.5) } : f));
          set({ hero: { ...s.hero, keys: (s.hero.keys ?? 0) - 1, dungeon: { zone: z.id, floors, at: 0, prog: 0, startedAt: now, expires: now + DUNGEON_DAYS * DAY, lastHit: now, heroic: heroic || undefined } } });
          get().toast(`${z.dungeon.emoji} You enter ${heroic ? 'Heroic ' : ''}${z.dungeon.name}…`, 'good');
        },
        abandonDungeon: () => set((s) => ({ hero: { ...s.hero, dungeon: undefined } })),
        setActivePet: (u) => set((s) => ({ hero: { ...s.hero, pet: u } })),
        renamePet: (u, name) => set((s) => ({ hero: { ...s.hero, pets: (s.hero.pets ?? []).map((p) => (p.uid === u ? { ...p, name: name.trim().slice(0, 20) || p.name } : p)) } })),
        mergePet: (keep, dupUid) => {
          const s = get();
          const d = draftOf(s);
          const h = d.hero;
          const main = h.pets?.find((p) => p.uid === keep);
          const dup = h.pets?.find((p) => p.uid === dupUid);
          if (!main || !dup || !petDuplicates(h.pets!, main).includes(dup)) return;
          main.stars = mergedStars(main, dup);
          h.pets = h.pets!.filter((p) => p.uid !== dupUid);
          if (h.pet === dupUid) h.pet = keep;
          d.toasts.push(`⭐ ${main.name} now has ${main.stars} star${main.stars > 1 ? 's' : ''}: ${petBonusText(main)}`);
          feedPet(d, main, petTotalXp(dup));
          commit(d);
        },
        setTitle: (t) => set((s) => ({ hero: { ...s.hero, title: t } })),
        goToBed: () => {
          const s = get();
          const now = Date.now();
          const at = s.bedtime ? bedtimeNear(s.bedtime, now) : 0;
          // on time = any time in the evening before bedtime, up to 30 min after it
          const onTime = at && now <= at + 30 * MIN && now >= at - 4 * HOUR;
          const night = at ? dayKey(at) : '';
          if (!onTime || s.bedBonus === night) {
            set({ bedAt: now });
            s.toast(at && !onTime && now > at ? '😴 Good night! Try for within 30 min of bedtime for a bonus.' : '😴 Good night! Questlog will work out when you actually fell asleep.', 'info');
            return;
          }
          const d = draftOf(s);
          const r = grant(d, 25, 12, { train: ['VIT', TRAIN.habit], src: 'habit', noCount: true });
          const early = Math.round((at - now) / MIN);
          const lines = [early > 0 ? `🌙 ${fmtDur(early)} before your ${fmtTime(at)} bedtime` : `🌙 Bedtime was ${fmtTime(at)}, you made it`];
          if (r.crit) lines.unshift('💥 CRITICAL!');
          commit(d, { bedAt: now, bedBonus: night } as Partial<Data>, { kind: 'reward', tone: 'good', title: '😴 In bed on time', subtitle: 'Good night!', xp: r.xp, gold: r.gold, lines });
        },
        cancelBed: () => set({ bedAt: undefined }),
        setSleepReview: (e) => set({ sleepReview: e }),
        skipSleep: () => set({ sleepReview: null, sleepAsked: dayKey(), bedAt: undefined }),
        deleteNight: (id) => set({ nights: (get().nights ?? []).filter((n) => n.id !== id) }),
        setSleepGoal: (min) => set({ sleepGoal: min }),
        setBedtime: (t) => set({ bedtime: t }),
        logSleep: (n, est) => {
          const s = get();
          const day = dayKey(n.end);
          const nights = s.nights ?? [];
          const prev = nights.find((x) => x.day === day);
          const night: SleepNight = { id: prev?.id ?? uid(), day, start: n.start, end: n.end, awakeMin: n.awakeMin, bedAt: n.bedAt };
          const list = [...nights.filter((x) => x.day !== day), night].sort((a, b) => a.end - b.end).slice(-120);
          const patch: Partial<Data> = { nights: list, bedAt: undefined, sleepAsked: dayKey(), sleepReview: null } as Partial<Data>;
          // learn the wind-down: how much later than "phone down" you say you fell asleep
          if (est && est.fromPhone && !est.lastUse && est.bedAt) {
            const lag = Math.round((n.start - (est.start - est.lagMin * MIN)) / MIN);
            if (lag >= 0 && lag <= 180) patch.sleepLags = [...(s.sleepLags ?? []), lag].slice(-7);
          }
          const mins = sleptMin(night);
          const goal = s.sleepGoal ?? DEFAULT_SLEEP_GOAL;
          if (prev) {
            // editing a night that was already rewarded
            commit(draftOf(s), patch);
            s.toast(`🌙 Updated: ${fmtDur(mins)} asleep`, 'info');
            return;
          }
          const d = draftOf(s);
          const before = list.slice(0, -1).filter((x) => x.day !== day);
          const met = (x: SleepNight) => sleptMin(x) >= goal - 15;
          let streak = met(night) ? 1 : 0;
          if (streak) for (let i = before.length - 1; i >= 0 && met(before[i]) && before[i].day === dayKey(addDays(keyToDate(day).getTime(), -(streak))); i--) streak++;
          if (mins >= goal - 15) {
            const r = grant(d, 40, 20, { train: ['VIT', TRAIN.habit], src: 'habit', once: `sleep:${day}`, noCount: true });
            const heal = Math.round(maxHp(d.hero) * 0.25);
            d.hero.hp = Math.min(maxHp(d.hero), d.hero.hp + heal);
            const lines = [`❤️ Well rested: +${heal} HP`, `🎯 Goal ${fmtDur(goal)} reached`];
            if (streak > 1) lines.push(`🔥 ${streak} rested nights in a row`);
            if (r.crit) lines.unshift('💥 CRITICAL!');
            commit(d, patch, { kind: 'reward', tone: 'good', title: `😴 ${fmtDur(mins)} of sleep`, subtitle: 'Well rested', xp: r.xp, gold: r.gold, lines });
          } else if (mins >= goal - 90) {
            const r = grant(d, 20, 10, { src: 'habit', once: `sleep:${day}`, noCount: true });
            commit(d, patch, { kind: 'reward', tone: 'good', title: `🌙 ${fmtDur(mins)} of sleep`, subtitle: `A bit short of your ${fmtDur(goal)} goal`, xp: r.xp, gold: r.gold, lines: [`${fmtDur(goal - mins)} short. Try heading to bed a little earlier tonight.`] });
          } else {
            // no penalty for a short night, just logged
            commit(d, patch);
            s.toast(`🥱 ${fmtDur(mins)} of sleep logged. Rest up tonight for the bonus.`, 'info');
          }
        },
        startDeedTimer: (deed, secs, brk) => {
          const now = Date.now();
          if (brk) get().snoozeBreak(brk.id, Math.ceil(secs / 60) + 1); // hold the break alarm while the countdown runs
          set({ deedTimer: { deed: { text: deed.text, emoji: deed.emoji, difficulty: deed.difficulty }, startedAt: now, endsAt: now + secs * 1000, brk }, breakPromptId: null });
        },
        cancelDeedTimer: () => set({ deedTimer: null }),
        finishDeedTimer: () => {
          const t = get().deedTimer;
          if (!t) return;
          set({ deedTimer: null });
          if (t.brk) get().completeBreak(t.brk.id, t.deed, t.brk.stopLinked, t.brk.again);
          else get().logDeed(t.deed);
        },

        setTab: (tab) =>
          set((s) => {
            const seen = s.settings.seen ?? OLD_PAGES;
            return seen.includes(tab) ? { tab } : { tab, settings: { ...s.settings, seen: [...seen, tab] } };
          }),
        shiftEvent: () => set((s) => ({ events: s.events.slice(1) })),
        toast: (text, tone = 'info') => set((s) => ({ toasts: [...s.toasts, { id: toastSeq++, text, tone }] })),
        dropToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
        setQuickNote: (quickNoteOpen) => set({ quickNoteOpen }),
        setBreakPrompt: (breakPromptId) => set({ breakPromptId }),
        setOpenItem: (openItem) => set({ openItem }),

        // ---------- activities ----------
        toggleTimer: (id) => (get().running.some((r) => r.activityId === id) ? get().stopTimer(id) : get().startTimer(id)),
        startTimer: (id) => {
          if (get().running.some((r) => r.activityId === id)) return;
          set((s) => ({ running: [...s.running, { activityId: id, start: Date.now() }] }));
        },
        stopTimer: (id, endAt) => {
          const r = get().running.find((x) => x.activityId === id);
          if (!r) return;
          if (endAt === undefined) {
            // already waiting on a review: the sheet is showing
            if (r.stopAt) return;
            // ran much longer than usual: hold it so a forgotten timer can be trimmed before rewards land
            const a = get().activities.find((x) => x.id === id);
            if (a && Date.now() - r.start > reviewMin(get().sessions, a) * MIN) {
              const now = Date.now();
              set((s) => ({ running: s.running.map((x) => (x.activityId === id ? { ...x, stopAt: now } : x)) }));
              return;
            }
          }
          const end = Math.min(Date.now(), Math.max(r.start, endAt ?? Date.now()));
          set((s) => ({ running: s.running.filter((x) => x.activityId !== id) }));
          if (end - r.start < 30_000) {
            get().toast('Under 30 seconds, not logged', 'info');
            return;
          }
          logSession(id, r.start, end, false);
        },
        logManual: (id, minutes, endAt) => {
          if (minutes <= 0) return;
          const end = endAt ?? Date.now();
          logSession(id, end - minutes * MIN, end, true);
        },
        discardTimer: (id) => set((s) => ({ running: s.running.filter((x) => x.activityId !== id) })),
        resumeTimer: (id) => set((s) => ({ running: s.running.map((x) => (x.activityId === id ? { activityId: x.activityId, start: x.start } : x)) })),
        deleteSession: (id) => {
          const s = get();
          const x = s.sessions.find((y) => y.id === id);
          if (!x) return;
          const sessions = s.sessions.filter((y) => y.id !== id);
          const rw = x.rw;
          if (!rw) return set({ sessions });
          const hero = structuredClone(s.hero);
          hero.xp = Math.max(0, hero.xp - (rw.xp ?? 0));
          hero.totalXp = Math.max(0, hero.totalXp - (rw.xp ?? 0));
          hero.gold = Math.max(0, hero.gold - (rw.gold ?? 0));
          if (rw.hp) hero.hp = Math.min(maxHp(hero), hero.hp + rw.hp);
          if (rw.dmg && rw.boss !== undefined) {
            // heal the boss only if it's still the same fight (a kill stays a kill)
            const t = bossTarget(hero);
            if (t.i === rw.boss && t.refight === !!rw.rf && (hero.bossKills?.[t.i] ?? 0) === (rw.kc ?? 0)) {
              if (hero.refight) hero.refight.dmg = Math.max(0, hero.refight.dmg - rw.dmg);
              else hero.bossDmg = Math.max(0, hero.bossDmg - rw.dmg);
            }
          }
          if (rw.kills && hero.adventure) hero.adventure.kills = Math.max(0, hero.adventure.kills - rw.kills);
          if (rw.dprog && hero.dungeon) hero.dungeon.prog = Math.max(0, hero.dungeon.prog - rw.dprog);
          for (const [qid, n] of Object.entries(rw.qp ?? {})) {
            const q = hero.quests?.find((y) => y.id === qid);
            if (q) q.prog = Math.max(0, q.prog - n);
          }
          const xpByDay = { ...s.xpByDay };
          if (rw.xp && rw.day) xpByDay[rw.day] = Math.max(0, (xpByDay[rw.day] ?? 0) - rw.xp);
          const timeBank = rw.bank ? Math.max(0, (s.timeBank ?? 0) - rw.bank) : s.timeBank;
          const back = [rw.xp && `${rw.xp} XP`, rw.gold && `${rw.gold} gold`].filter(Boolean).join(' and ');
          set({ sessions, hero, xpByDay, timeBank });
          if (back) get().toast(`Session deleted: took back ${back}`, 'info');
        },
        chooseClass: (cls) => {
          const s = get();
          const h = s.hero;
          if (h.cls === cls) return;
          const cost = h.cls ? CLASS_CHANGE_COST : 0;
          if (h.gold < cost) return get().toast(`Changing class costs ${cost} gold`, 'bad');
          const c = classInfo(cls)!;
          const hero: Hero = { ...h, cls, gold: h.gold - cost, buffs: [], cooldowns: {}, classChanges: (h.classChanges ?? 0) + (h.cls ? 1 : 0) };
          set({
            hero,
            events: [
              ...s.events,
              {
                kind: 'reward',
                tone: 'good',
                title: `${c.icon} You are now a ${c.name}!`,
                subtitle: c.tagline,
                gold: cost ? -cost : undefined,
                lines: [`+${1 + Math.floor(h.level / 10)} ${c.stat} class bonus`, 'Check your skills on the Hero tab'],
              },
            ],
          });
        },
        useSkill: (id) => {
          const s = get();
          const sk = skillById(id);
          const h0 = s.hero;
          if (!sk || sk.kind !== 'active' || sk.cls !== h0.cls) return;
          const rank = skillRank(sk, h0.level);
          if (!rank) return;
          const now = Date.now();
          if ((h0.cooldowns?.[id] ?? 0) > now) return;
          const d = draftOf(s);
          const h = d.hero;
          const e = sk.effect(rank, h.level);
          const lines: string[] = [];
          let gold: number | undefined;
          let hp: number | undefined;
          if (e.t === 'buff') {
            h.buffs = [
              ...(h.buffs ?? []).filter((b) => b.skill !== id),
              { skill: id, stat: e.stat, src: e.src, pct: e.pct, until: e.mins ? now + e.mins * MIN : undefined, charges: e.charges },
            ];
            lines.push(describe(e));
          } else if (e.t === 'heal') {
            const before = h.hp;
            h.hp = Math.min(maxHp(h), h.hp + Math.round((maxHp(h) * e.pct) / 100));
            hp = h.hp - before;
            lines.push(`❤️ ${h.hp} / ${maxHp(h)} HP`);
          } else if (e.t === 'goldNow') {
            h.gold += e.amount;
            gold = e.amount;
          } else if (e.t === 'strike') {
            const boss = bossTarget(h).boss;
            const crit = Math.random() < critChance(h);
            const dmg = Math.round(e.dmg * (1 + stat(h, 'boss') / 100) * (crit ? 2 : 1) * bossFactor(h));
            if (crit) lines.push('💥 CRITICAL!');
            lines.push(`${boss.icon} ${dmg} damage to ${boss.name}`);
            hitBoss(d, dmg);
            questTick(d, { dmg });
            levelLoop(d);
          }
          h.cooldowns = { ...(h.cooldowns ?? {}), [id]: now + (sk.cooldownH ?? 24) * 3600_000 * (1 - stat(h, 'cdr') / 100) };
          commit(d, {}, { kind: 'reward', tone: 'good', title: `${skillIcon(sk, rank)} ${skillName(sk, rank)}!`, subtitle: `Rank ${rank}`, gold, hp, lines });
        },
        spendBank: (activityId, minutes) => {
          const s = get();
          const a = s.activities.find((x) => x.id === activityId);
          const bank = s.timeBank ?? 0;
          const m = Math.min(Math.floor(bank), Math.round(minutes));
          if (!a || m <= 0) return;
          const k = dayKey();
          const today = { ...(s.limitBoosts?.[k] ?? {}) };
          today[activityId] = (today[activityId] ?? 0) + m;
          set({ timeBank: bank - m, limitBoosts: { [k]: today } }); // only today's boosts matter
          get().toast(`🏦 +${fmtDur(m)} ${a.emoji} ${a.name} allowance today`, 'good');
        },
        cleanBogusAuto: () => {
          const s = get();
          const bad = new Set(bogusAutoSessions(s).map((x) => x.id));
          if (!bad.size) return 0;
          const mins = s.sessions.filter((x) => bad.has(x.id)).reduce((a, x) => a + (x.end - x.start) / MIN, 0);
          const hero = { ...s.hero, hp: maxHp(s.hero) };
          set({ sessions: s.sessions.filter((x) => !bad.has(x.id)), hero });
          return mins;
        },
        updateSession: (id, patch) => set((s) => ({ sessions: s.sessions.map((x) => (x.id === id ? { ...x, ...patch } : x)) })),
        saveActivity: (a) =>
          set((s) => ({
            activities: s.activities.some((x) => x.id === a.id) ? s.activities.map((x) => (x.id === a.id ? a : x)) : [...s.activities, a],
          })),
        deleteActivity: (id) =>
          set((s) => ({
            activities: s.activities.map((x) => (x.id === id ? { ...x, archived: true } : x)),
            running: s.running.filter((r) => r.activityId !== id),
          })),

        // ---------- tasks ----------
        addTask: (title, parentId = null, opts = {}) => {
          const t: Task = { id: uid(), parentId, title: title.trim(), difficulty: 'easy', done: false, createdAt: Date.now(), ...opts };
          set((s) => ({ tasks: [...s.tasks, t] }));
          return t.id;
        },
        updateTask: (id, patch) => set((s) => ({ tasks: s.tasks.map((t) => (t.id === id ? { ...t, ...patch } : t)) })),
        toggleTask: (id) => {
          const s = get();
          const t = s.tasks.find((x) => x.id === id);
          if (!t) return;
          const d = draftOf(s);
          if (t.done) {
            const prev = s.taskXp[id];
            if (prev) {
              d.hero.xp = Math.max(0, d.hero.xp - prev.xp);
              d.hero.gold = Math.max(0, d.hero.gold - prev.gold);
            }
            const taskXp = { ...s.taskXp };
            delete taskXp[id];
            // un-completing a recurring task removes the occurrence it spawned (if untouched)
            let remaining = s.tasks;
            const next = t.nextId ? s.tasks.find((x) => x.id === t.nextId) : undefined;
            if (next && !next.done) {
              const del = subtreeIds(s.tasks, next.id);
              remaining = s.tasks.filter((x) => !del.has(x.id));
            }
            commit(d, {
              tasks: remaining.map((x) => (x.id === id ? { ...x, done: false, doneAt: undefined, nextId: undefined } : x)),
              taskXp,
              tasksDoneCount: Math.max(0, s.tasksDoneCount - 1),
            });
            return;
          }
          const now = Date.now();
          const isSub = !!t.parentId;
          let xp = isSub ? SUBTASK_XP : DIFFICULTY_XP[t.difficulty];
          const lines: string[] = [];
          if (t.due && now <= t.due && !isSub) {
            xp = Math.round(xp * 1.5);
            lines.push('⏰ On time! x1.5');
          }
          const tStat = t.stat ?? guessStat(t.title, 'INT');
          const r = grant(d, xp, Math.round(xp * 0.6), { train: [tStat, isSub ? TRAIN.subtask : TRAIN.task[t.difficulty]], src: 'task', once: `t:${t.id}` });
          if (r.crit) lines.unshift('💥 CRITICAL!');
          if (r.dmg) lines.push(`⚔️ ${r.dmg} damage to ${bossTarget(s.hero).boss.name}`);
          // completing a parent completes children
          const descendants = new Set<string>();
          const walk = (pid: string) => s.tasks.filter((x) => x.parentId === pid).forEach((c) => (descendants.add(c.id), walk(c.id)));
          if (!isSub) walk(id);
          let tasks = s.tasks.map((x) => (x.id === id || (descendants.has(x.id) && !x.done) ? { ...x, done: true, doneAt: now } : x));
          // recurring: spawn the next occurrence (with fresh copies of its subtasks)
          if (!isSub && t.repeat) {
            const spawned = spawnNext(s.tasks, t);
            tasks = [...tasks.map((x) => (x.id === id ? { ...x, nextId: spawned[0].id } : x)), ...spawned];
            lines.push(`🔁 Next: ${fmtDate(spawned[0].due!)}`);
          }
          if (isSub) {
            const siblings = tasks.filter((x) => x.parentId === t.parentId);
            // epic quest: a subtask is a hit on the project-boss
            let root = s.tasks.find((x) => x.id === t.parentId);
            while (root?.parentId) root = s.tasks.find((x) => x.id === root!.parentId);
            if (root?.epic && !root.epic.won) {
              const ids = subtreeIds(tasks, root.id);
              ids.delete(root.id);
              const all = tasks.filter((x) => ids.has(x.id));
              const hit = all.filter((x) => x.done).length;
              d.toasts.push(`${root.epic.icon} ${root.epic.name}: ${hit}/${all.length} hits${hit >= all.length ? '. Finish the main quest to defeat it!' : ''}`);
            } else if (siblings.every((x) => x.done)) d.toasts.push('All subtasks done. Finish the main task!');
          }
          if (!isSub && t.epic && !t.epic.won) {
            const size = Math.max(EPIC_MIN_SUBTASKS, descendants.size);
            const er = epicReward(size, t.difficulty, d.hero.level);
            const h = d.hero;
            h.xp += er.xp;
            h.totalXp += er.xp;
            h.gold += er.gold;
            const k = dayKey();
            d.xpByDay[k] = (d.xpByDay[k] ?? 0) + er.xp;
            const jackpot = Math.random() < er.jackpot;
            const g = jackpot ? rollDrop(h, Math.random() < 0.5 ? { uq: true } : { exact: 'legendary', luck: stat(h, 'loot') }) : rollDrop(h, { exact: 'epic', luck: stat(h, 'loot') });
            const it = addGear(d, g, false);
            const home = homeOf(h);
            h.home = { ...home, timber: home.timber + er.timber, trophies: [...home.trophies, { id: t.id, name: t.epic.name, icon: t.epic.icon, what: t.title, at: now, kind: 'epic' }] };
            levelLoop(d);
            lines.push(
              `${t.epic.icon} ${t.epic.name} is defeated!`,
              `${jackpot ? '🌟 JACKPOT: ' : '🎁 '}${it.name}`,
              `⭐ +${er.xp} XP · 🪙 +${er.gold}`,
              `🪵 +${er.timber} Timber`,
              '🏆 Trophy added to your homestead',
            );
            tasks = tasks.map((x) => (x.id === id ? { ...x, epic: { ...t.epic!, won: true } } : x));
          }
          commit(
            d,
            { tasks, taskXp: { ...s.taskXp, [id]: { xp: r.xp, gold: r.gold } }, tasksDoneCount: s.tasksDoneCount + 1 },
            isSub
              ? undefined
              : { kind: 'reward', tone: 'good', title: `✅ ${t.title}`, subtitle: 'Quest complete', xp: r.xp, gold: r.gold, lines },
          );
          if (isSub) get().toast(`+${r.xp} XP · ${t.title}`, 'good');
        },
        skipOccurrence: (id) => {
          const s = get();
          const t = s.tasks.find((x) => x.id === id);
          if (!t?.repeat || !t.due) return;
          const rule = anchored(t.repeat, t.due);
          const nextDue = nextOccurrence(rule, t.due);
          const delta = nextDue - t.due;
          set({
            tasks: s.tasks.map((x) =>
              x.id === id ? { ...x, repeat: rule, due: nextDue, remindAt: x.remindAt !== undefined ? x.remindAt + delta : undefined } : x,
            ),
          });
          get().toast(`Skipped. Next: ${fmtDate(nextDue)}`, 'info');
        },
        deleteTask: (id) =>
          set((s) => {
            const del = new Set([id]);
            let grew = true;
            while (grew) {
              grew = false;
              for (const t of s.tasks) if (t.parentId && del.has(t.parentId) && !del.has(t.id)) (del.add(t.id), (grew = true));
            }
            return { tasks: s.tasks.filter((t) => !del.has(t.id)) };
          }),

        // ---------- habits ----------
        saveHabit: (h) =>
          set((s) => ({ habits: s.habits.some((x) => x.id === h.id) ? s.habits.map((x) => (x.id === h.id ? h : x)) : [...s.habits, h] })),
        deleteHabit: (id) => set((s) => ({ habits: s.habits.filter((h) => h.id !== id) })),
        toggleHabit: (id, key = dayKey()) => {
          const s = get();
          const h = s.habits.find((x) => x.id === id);
          if (!h) return;
          const d = draftOf(s);
          const completions = { ...h.completions };
          if (completions[key]) {
            delete completions[key];
            const nh = { ...h, completions };
            const xp = Math.round(HABIT_XP * streakMult(habitStreak(nh)));
            d.hero.xp = Math.max(0, d.hero.xp - xp);
            d.hero.gold = Math.max(0, d.hero.gold - Math.round(xp * 0.5));
            commit(d, { habits: s.habits.map((x) => (x.id === id ? nh : x)), habitChecks: Math.max(0, s.habitChecks - 1) });
            return;
          }
          completions[key] = true;
          const nh = { ...h, completions };
          const streak = habitStreak(nh);
          nh.bestStreak = Math.max(h.bestStreak, streak);
          const mult = streakMult(streak);
          const r = grant(d, Math.round(HABIT_XP * mult), Math.round(HABIT_XP * 0.5 * mult), { train: [nh.stat ?? guessStat(nh.name, 'VIT'), TRAIN.habit], src: 'habit', once: `h:${id}:${key}` });
          const lines = [`🔥 ${streak}-day streak${mult > 1 ? ` · x${mult.toFixed(2)} XP` : ''}`];
          {
            // streak milestones lay pet eggs
            const eggR: EggRarity | undefined = streak === 7 ? 'common' : streak === 30 ? 'rare' : streak === 100 ? 'mythic' : undefined;
            const ek = `egg:${id}:${streak}`;
            if (eggR && !(d.hero.extrasSeen ?? []).includes(ek)) {
              d.hero.extrasSeen = [...(d.hero.extrasSeen ?? []).slice(-299), ek];
              (d.hero.eggs ??= []).push({ uid: uid(), rarity: eggR, prog: 0 });
              lines.push(`${EGG[eggR].emoji} Your streak earned a ${EGG[eggR].name}!`);
            }
          }
          if (streak > h.bestStreak && h.bestStreak > 0) lines.push('🏆 New best streak!');
          if (r.crit) lines.unshift('💥 CRITICAL!');
          if (r.dmg) lines.push(`⚔️ ${r.dmg} damage to ${bossTarget(s.hero).boss.name}`);
          const big = [3, 7, 14, 21, 30, 50, 75, 100, 150, 200, 365].includes(streak);
          const habits = s.habits.map((x) => (x.id === id ? nh : x));
          // clean sweep: every habit due that day is done -> one bonus per day
          const due = habits.filter((x) => !x.archived && isScheduled(x, keyToDate(key).getTime()));
          const sweepKey = `hall:${key}`;
          if (due.length >= 2 && due.every((x) => x.completions[key]) && !(d.hero.extrasSeen ?? []).includes(sweepKey)) {
            const bonus = 15 + due.length * 10;
            const b = grant(d, bonus, Math.round(bonus / 2), { src: 'habit', once: sweepKey, noCount: true });
            commit(d, { habits, habitChecks: s.habitChecks + 1 }, {
              kind: 'reward',
              tone: 'good',
              title: '🌟 All habits done!',
              subtitle: key === dayKey() ? 'Clean sweep today' : 'Clean sweep',
              xp: r.xp + b.xp,
              gold: r.gold + b.gold,
              lines: [`✅ ${due.length}/${due.length} habits`, `🎁 Clean sweep bonus: +${b.xp} XP`, ...lines],
            });
            return;
          }
          commit(
            d,
            { habits, habitChecks: s.habitChecks + 1 },
            big
              ? { kind: 'reward', tone: 'good', title: `${h.emoji} ${streak} days of ${h.name}!`, subtitle: 'Streak milestone', xp: r.xp, gold: r.gold, lines }
              : undefined,
          );
          if (!big) get().toast(`${h.emoji} +${r.xp} XP · 🔥${streak}`, 'good');
        },

        // ---------- notes ----------
        addNote: (text) => {
          const s = get();
          const today0 = startOfDay();
          const todayCount = s.notes.filter((n) => n.createdAt >= today0).length;
          const d = draftOf(s);
          if (todayCount < 10) grant(d, NOTE_XP, 0, { boss: false, train: ['INT', TRAIN.note], src: 'note' });
          commit(d, { notes: [{ id: uid(), text: text.trim(), createdAt: Date.now() }, ...s.notes], notesCreated: s.notesCreated + 1 });
          get().toast('💡 Saved', 'good');
        },
        updateNote: (id, patch) => set((s) => ({ notes: s.notes.map((n) => (n.id === id ? { ...n, ...patch } : n)) })),
        deleteNote: (id) => set((s) => ({ notes: s.notes.filter((n) => n.id !== id) })),

        // ---------- breaks ----------
        startBreak: (minutes, linkedActivityId, repeat) => {
          const now = Date.now();
          const b: BreakTimer = { id: uid(), startedAt: now, endsAt: now + minutes * MIN, durationMin: minutes, linkedActivityId, repeat };
          set((s) => ({ breaks: [...s.breaks, b], lastBreakMin: minutes }));
          if (linkedActivityId) get().startTimer(linkedActivityId);
        },
        extendBreak: (id, minutes) =>
          set((s) => ({ breaks: s.breaks.map((b) => (b.id === id ? { ...b, endsAt: Math.max(b.endsAt, Date.now()) + minutes * MIN, fired: false } : b)) })),
        cancelBreak: (id) => set((s) => ({ breaks: s.breaks.filter((b) => b.id !== id), breakPromptId: s.breakPromptId === id ? null : s.breakPromptId })),
        snoozeBreak: (id, minutes = 5) =>
          set((s) => ({
            breaks: s.breaks.map((b) => (b.id === id ? { ...b, endsAt: Date.now() + minutes * MIN, fired: false } : b)),
            breakPromptId: null,
          })),
        completeBreak: (id, deed, stopLinked, again) => {
          const s = get();
          const b = s.breaks.find((x) => x.id === id);
          const d = draftOf(s);
          const log: DeedLog = { id: uid(), text: deed.text, emoji: deed.emoji, at: Date.now() };
          // rep/count tracking
          const p = parseDeed(deed.text);
          const before = tallyDeeds(s.deedLog).get(p.key)?.total ?? 0;
          const after = before + p.count;
          const todayTotal = (tallyDeeds(s.deedLog, startOfDay()).get(p.key)?.total ?? 0) + p.count;
          let bonus = 0;
          const lines: string[] = [];
          for (const m of p.counted ? REP_MILESTONES : TIMES_MILESTONES) {
            if (before < m && after >= m) {
              bonus += p.counted ? Math.round(m / 5) : m * 2;
              lines.push(`🏆 ${fmtDeedTotal({ total: m, unit: p.unit, counted: p.counted })} lifetime!`);
            }
          }
          const nb = neglectBonus(s.deedLog, deed.text);
          if (nb.pct) lines.push(nb.days ? `🕰️ First time in ${nb.days} days: +${nb.pct}% XP` : `🆕 First time ever: +${nb.pct}% XP`);
          const worth = deedReward(deed);
          const r = grant(d, Math.round(worth.xp * (1 + nb.pct / 100)) + bonus, worth.gold + Math.round(bonus / 2), { train: [guessStat(deed.text, 'VIT'), worth.train], src: 'deed' });
          Object.assign(log, { xp: r.xp, gold: r.gold }); // so removing it from today's log takes them back
          if (r.crit) lines.unshift('💥 CRITICAL!');
          lines.push(
            `${deed.emoji} ${fmtDeedTotal({ total: todayTotal, unit: p.unit, counted: p.counted })} today · ${fmtDeedTotal({ total: after, unit: p.unit, counted: p.counted })} all time`,
          );
          let breaks = s.breaks.filter((x) => x.id !== id);
          if (b && again) {
            const now = Date.now();
            breaks = [...breaks, { ...b, id: uid(), startedAt: now, endsAt: now + b.durationMin * MIN, fired: false }];
          }
          if (again && b) lines.push(`⏱ Next break in ${b.durationMin}m`);
          const todays = s.deedLog.filter((x) => x.at >= startOfDay()).length + 1;
          commit(
            d,
            { breaks, deedLog: [...s.deedLog, log] },
            {
              kind: 'reward',
              tone: 'good',
              title: `${deed.emoji} ${deed.text}`,
              subtitle: `Deed #${todays} today`,
              xp: r.xp,
              gold: r.gold,
              lines,
            },
          );
          set({ breakPromptId: null });
          if (stopLinked && b?.linkedActivityId) get().stopTimer(b.linkedActivityId);
        },
        logDeed: (deed) => get().completeBreak('', deed),
        quickLog: (deed) => {
          const s = get();
          const d = draftOf(s);
          const p = parseDeed(deed.text);
          const before = tallyDeeds(s.deedLog).get(p.key)?.total ?? 0;
          const after = before + p.count;
          const todayTotal = (tallyDeeds(s.deedLog, startOfDay()).get(p.key)?.total ?? 0) + p.count;
          let bonus = 0;
          const lines: string[] = [];
          for (const m of p.counted ? REP_MILESTONES : TIMES_MILESTONES) {
            if (before < m && after >= m) {
              bonus += p.counted ? Math.round(m / 5) : m * 2;
              lines.push(`🏆 ${fmtDeedTotal({ total: m, unit: p.unit, counted: p.counted })} lifetime!`);
            }
          }
          const nb = neglectBonus(s.deedLog, deed.text);
          if (nb.pct) lines.push(nb.days ? `🕰️ First time in ${nb.days} days: +${nb.pct}% XP` : `🆕 First time ever: +${nb.pct}% XP`);
          const worth = deedReward(deed);
          const r = grant(d, Math.round(worth.xp * (1 + nb.pct / 100)) + bonus, worth.gold + Math.round(bonus / 2), { train: [guessStat(deed.text, 'VIT'), worth.train], src: 'deed' });
          const log: DeedLog = { id: uid(), text: deed.text, emoji: deed.emoji, at: Date.now(), xp: r.xp, gold: r.gold };
          // remember side effects so a quick undo can't be used to farm monsters or loot
          if (s.hero.adventure && d.hero.adventure && d.hero.adventure.def.id === s.hero.adventure.def.id) log.kills = d.hero.adventure.kills - s.hero.adventure.kills;
          const had = new Set((s.hero.inventory ?? []).map((g) => g.uid));
          log.loot = d.hero.inventory?.find((g) => !had.has(g.uid))?.uid;
          {
            // remember what the world gave, so undo can take it back
            const mats: Record<string, number> = {};
            for (const [k, v] of Object.entries(d.hero.mats ?? {})) if (v > (s.hero.mats?.[k] ?? 0)) mats[k] = v - (s.hero.mats?.[k] ?? 0);
            if (Object.keys(mats).length) log.mats = mats;
            const a0 = s.hero.dungeon;
            const a1 = d.hero.dungeon;
            if (a0 && a1 && a0.at === a1.at && a1.prog > a0.prog) log.dprog = a1.prog - a0.prog;
            if (d.swaps?.length) log.swaps = d.swaps;
            if (d.qp) log.qp = d.qp;
          }
          const todayStr = fmtDeedTotal({ total: todayTotal, unit: p.unit, counted: p.counted });
          if (bonus) {
            lines.push(`${deed.emoji} ${todayStr} today · ${fmtDeedTotal({ total: after, unit: p.unit, counted: p.counted })} all time`);
            commit(d, { deedLog: [...s.deedLog, log] }, { kind: 'reward', tone: 'good', title: `${deed.emoji} ${deed.text}`, subtitle: 'Milestone!', xp: r.xp, gold: r.gold, lines });
            return;
          }
          // world notes (materials, dungeon, adventure) ride along in the undo toast instead of piling up
          const extra = d.notes?.length ? ` · ${d.notes.join(' · ')}` : '';
          d.notes = [];
          commit(d, { deedLog: [...s.deedLog, log] });
          set((st) => ({
            // one undo toast at a time, so rapid taps don't pile up
            toasts: [
              ...st.toasts.filter((t) => !t.undoDeedId),
              { id: toastSeq++, text: `${deed.emoji} +${r.xp} XP${nb.pct ? ` (🕰️ +${nb.pct}%)` : ''}${r.crit ? ' 💥' : ''} · ${todayStr} today${extra}`, tone: 'good', undoDeedId: log.id },
            ],
          }));
        },
        undoDeed: (logId) => {
          const s = get();
          const log = s.deedLog.find((l) => l.id === logId);
          if (!log) return;
          const hero = structuredClone(s.hero);
          hero.xp = Math.max(0, hero.xp - (log.xp ?? 0));
          hero.totalXp = Math.max(0, hero.totalXp - (log.xp ?? 0));
          hero.gold = Math.max(0, hero.gold - (log.gold ?? 0));
          if (log.kills && hero.adventure) hero.adventure.kills = Math.max(0, hero.adventure.kills - log.kills);
          for (const sw of [...(log.swaps ?? [])].reverse()) {
            const prev = hero.inventory?.find((g) => g.uid === sw.prev);
            if (prev && equipSlotsOf(prev.slot).includes(sw.slot)) hero.equipped[sw.slot] = prev.uid;
            else delete hero.equipped[sw.slot];
          }
          if (log.loot && !Object.values(hero.equipped).includes(log.loot)) {
            reclaimGems(hero, hero.inventory?.find((g) => g.uid === log.loot));
            hero.inventory = hero.inventory?.filter((g) => g.uid !== log.loot);
          }
          if (log.mats) {
            hero.mats = { ...(hero.mats ?? {}) };
            for (const [k, v] of Object.entries(log.mats)) hero.mats[k] = Math.max(0, (hero.mats[k] ?? 0) - v);
          }
          if (log.dprog && hero.dungeon) hero.dungeon.prog = Math.max(0, hero.dungeon.prog - log.dprog);
          for (const [qid, n] of Object.entries(log.qp ?? {})) {
            const q = hero.quests?.find((x) => x.id === qid);
            if (q) q.prog = Math.max(0, q.prog - n);
          }
          const k = dayKey(log.at);
          const xpByDay = { ...s.xpByDay, [k]: Math.max(0, (s.xpByDay[k] ?? 0) - (log.xp ?? 0)) };
          set({ hero, xpByDay, deedLog: s.deedLog.filter((l) => l.id !== logId), toasts: s.toasts.filter((t) => t.undoDeedId !== logId) });
        },
        fireDueBreaks: () => {
          const s = get();
          const now = Date.now();
          const due = s.breaks.find((b) => !b.fired && b.endsAt <= now);
          if (!due) return;
          set((st) => ({ breaks: st.breaks.map((b) => (b.id === due.id ? { ...b, fired: true } : b)), breakPromptId: due.id }));
        },
        saveDeeds: (deeds) => set({ deeds }),

        // ---------- hero ----------
        allocate: (k) =>
          set((s) => {
            if (s.hero.statPoints <= 0) return {};
            const hero = structuredClone(s.hero);
            hero.statPoints--;
            hero.stats[k]++;
            const grew = bodyStage(hero, k) > bodyStage(s.hero, k);
            return grew ? { hero, toasts: [...s.toasts, { id: toastSeq++, text: BODY_MSG[k], tone: 'good' as const }] } : { hero };
          }),
        upgradeGear: (gid) => {
          const s = get();
          const g = s.hero.inventory?.find((x) => x.uid === gid);
          if (!g) return;
          const c = upgradeCost(g);
          if (s.hero.gold < c.gold) return get().toast(`Need ${c.gold} 🪙`, 'bad');
          if ((s.hero.shards ?? 0) < c.shards) return get().toast(`Need ${c.shards} 💎 shards (salvage gear you don’t use)`, 'bad');
          const hero = structuredClone(s.hero);
          const h2 = hero.inventory!.find((x) => x.uid === gid)!;
          hero.gold -= c.gold;
          hero.shards = (hero.shards ?? 0) - c.shards;
          h2.plus++;
          const d: Draft = { hero, events: [], xpByDay: s.xpByDay, toasts: [`⚒️ ${instItem(h2, hero.cls).name}!`] };
          commit(d);
        },
        salvageGear: (uids) => {
          const s = get();
          const hero = structuredClone(s.hero);
          const eq = new Set(Object.values(hero.equipped));
          const locks = new Set(s.gearLocks ?? []);
          let shards = 0;
          let n = 0;
          hero.inventory = (hero.inventory ?? []).filter((g) => {
            if (!uids.includes(g.uid) || eq.has(g.uid) || locks.has(g.uid)) return true;
            shards += salvageValue(g);
            reclaimGems(hero, g);
            n++;
            return false;
          });
          if (!n) return;
          hero.shards = (hero.shards ?? 0) + shards;
          set({ hero });
          get().toast(`♻️ Salvaged ${n} item${n > 1 ? 's' : ''} for ${shards} 💎`);
        },
        toggleLock: (gid) =>
          set((s) => {
            const l = new Set(s.gearLocks ?? []);
            if (l.has(gid)) l.delete(gid);
            else l.add(gid);
            return { gearLocks: [...l] };
          }),
        learnTalent: (id) => {
          const s = get();
          const h = s.hero;
          const found = talentById(id);
          if (!found || found.spec.cls !== h.cls) return;
          const { spec, talent } = found;
          const rank = h.talents?.[id] ?? 0;
          if (rank >= talent.max) return;
          if (spentTotal(h.talents) >= talentPoints(h.level, h.ascensions)) return get().toast('No talent points left: you get one every 3 levels', 'bad');
          if (spentIn(h.talents, spec) < talent.req) return get().toast(`Spend ${talent.req} points in ${spec.name} first`, 'bad');
          set({ hero: { ...h, talents: { ...(h.talents ?? {}), [id]: rank + 1 } } });
        },
        respecTalents: () => {
          const s = get();
          if (!spentTotal(s.hero.talents)) return;
          const rc = scaled(RESPEC_COST, s.hero.level);
          if (s.hero.gold < rc) return get().toast(`Need ${rc} 🪙 to reset talents`, 'bad');
          set({ hero: { ...s.hero, gold: s.hero.gold - rc, talents: {} } });
          get().toast('🔄 Talents reset: spend your points again');
        },
        startAdventure: (def, focus) => {
          const s = get();
          if (s.hero.adventure) return get().toast('Finish or abandon your current adventure first', 'bad');
          set({ hero: { ...s.hero, adventure: { def, kills: 0, startedAt: Date.now() }, focus: focus ? 'adventure' : 'boss' } });
          get().toast(`${def.emoji} Adventure started: slay ${def.count} ${def.mob}!${focus ? ' Your actions now hunt monsters.' : ' Focus on it in World → Fight when you’re ready.'}`);
        },
        abandonAdventure: () => set((s) => ({ hero: { ...s.hero, adventure: undefined, focus: undefined } })),
        buyLoot: (id) => {
          const s = get();
          const l = lootById(id);
          if (!l || l.from.kind === 'rep') return;
          if (!lootUnlocked(s.hero, l)) return get().toast('Beat this boss once to unlock its marks shop', 'bad');
          const z = markZone(l.from.kind, l.from.i);
          const cost = markCost(l);
          if ((s.hero.marks?.[z] ?? 0) < cost) return get().toast(`Needs ${cost} 🎖️ ${ZONES[z].name} Marks`, 'bad');
          const d = draftOf(s);
          d.hero.marks = { ...(d.hero.marks ?? {}), [z]: (d.hero.marks?.[z] ?? 0) - cost };
          const tier = l.from.kind === 'story' ? storyLootTier(l.from.i) : dungeonLootTier(l.from.i);
          const it = addGear(d, makeBossLoot(l, tier), false, 'Bought with marks');
          if (!d.big?.length) d.toasts.push(`🎖️ Bought ${it.name}`);
          if (d.hero.pin?.k === 'loot' && d.hero.pin.id === id) d.hero.pin = undefined;
          commit(d);
        },
        setPin: (pin) => {
          set((s) => ({ hero: { ...s.hero, pin } }));
          if (pin) get().toast('📌 Pinned: you’ll see it on the Track screen', 'info');
        },
        setFocus: (f) => {
          const s = get();
          if (f === 'adventure' && !s.hero.adventure) return;
          set({ hero: { ...s.hero, focus: f } });
          get().toast(f === 'adventure' ? `🎯 Focus: your adventure. Actions slay ${s.hero.adventure!.def.mob}; the boss waits.` : `🎯 Focus: ${bossTarget(s.hero).boss.icon} ${bossTarget(s.hero).boss.name}. Your adventure waits.`, 'info');
        },
        rerollAdventures: () => {
          const s = get();
          const rr = scaled(REROLL_COST, s.hero.level);
          if (s.hero.gold < rr) return get().toast(`Need ${rr} 🪙`, 'bad');
          const day = dayKey();
          const b = s.advBoard?.day === day ? s.advBoard : { day, n: 0 };
          set({ hero: { ...s.hero, gold: s.hero.gold - rr }, advBoard: { day, n: b.n + 1 } });
        },
        ascend: () => {
          const s = get();
          if (s.hero.level < ASCEND_LEVEL) return;
          const hero = structuredClone(s.hero);
          hero.ascensions = (hero.ascensions ?? 0) + 1;
          hero.level = 1;
          hero.xp = 0;
          hero.talents = {};
          hero.hp = maxHp(hero);
          set({ hero, events: [...s.events, { kind: 'ascend', n: hero.ascensions }] });
        },
        buyItem: (id) => {
          const s = get();
          const it = itemById(id, s.hero.cls);
          if (!it) return;
          if (s.hero.gold < it.price) return get().toast('Not enough gold', 'bad');
          if (s.hero.level < it.level) return get().toast(`Requires level ${it.level}`, 'bad');
          const hero = structuredClone(s.hero);
          hero.gold -= it.price;
          const g: GearInst = { uid: uid(), slot: it.slot, tier: Number(id.split(':')[1]), rarity: 'common', plus: 0, affixes: [], at: Date.now() };
          (hero.inventory ??= []).push(g);
          for (const k of foundKeys(g)) if (!(hero.found ??= []).includes(k)) hero.found.push(k);
          hero.equipped[it.slot] = g.uid;
          const d: Draft = { hero, events: [], xpByDay: s.xpByDay, toasts: [`Equipped ${it.name}!`] };
          commit(d);
        },
        equip: (slot, id) =>
          set((s) => {
            const hero = structuredClone(s.hero);
            if (id) {
              // the same ring can't be on both hands
              for (const k of Object.keys(hero.equipped) as EquipSlot[]) if (hero.equipped[k] === id) delete hero.equipped[k];
              moveGems(hero, hero.equipped[slot], id);
              hero.equipped[slot] = id;
            } else delete hero.equipped[slot];
            hero.hp = Math.min(hero.hp, maxHp(hero));
            return { hero };
          }),
        saveLoadout: (name, index) =>
          set((s) => {
            const list = [...(s.hero.loadouts ?? [])];
            const lo = { name: name.trim() || `Loadout ${list.length + 1}`, eq: { ...s.hero.equipped } };
            if (index !== undefined && list[index]) list[index] = lo;
            else list.push(lo);
            return { hero: { ...s.hero, loadouts: list.slice(0, 6) } };
          }),
        applyLoadout: (index) => {
          const s = get();
          const lo = s.hero.loadouts?.[index];
          if (!lo) return;
          const hero = structuredClone(s.hero);
          const have = new Set((hero.inventory ?? []).map((g) => g.uid));
          let missing = 0;
          const eq: Hero['equipped'] = {};
          for (const [k, v] of Object.entries(lo.eq) as [EquipSlot, string][]) {
            if (v && have.has(v)) eq[k] = v;
            else if (v) missing++;
          }
          // keep what you wear now in slots the loadout couldn't fill
          for (const [k, v] of Object.entries(hero.equipped) as [EquipSlot, string][]) if (!eq[k] && !Object.values(eq).includes(v)) eq[k] = v;
          hero.equipped = eq;
          hero.hp = Math.min(hero.hp, maxHp(hero));
          set({ hero });
          get().toast(`🎽 ${lo.name} equipped${missing ? ` (${missing} piece${missing > 1 ? 's' : ''} no longer in your bag)` : ''}`, 'good');
        },
        deleteLoadout: (index) => set((s) => ({ hero: { ...s.hero, loadouts: (s.hero.loadouts ?? []).filter((_, i) => i !== index) } })),
        setMog: (slot, key) =>
          set((s) => {
            const mog = { ...(s.hero.mog ?? {}) };
            if (key) mog[slot] = key;
            else delete mog[slot];
            return { hero: { ...s.hero, mog } };
          }),
        claimCodex: (key) => {
          const s = get();
          const g = codexClaimable(s.hero).find((x) => x.key === key);
          if (!g) return;
          const hero = structuredClone(s.hero);
          hero.codexClaimed = [...(hero.codexClaimed ?? []), key];
          hero.gold += g.gold;
          hero.chests = addChest(hero.chests, g.chest);
          set({ hero });
          get().toast(`📖 Collection reward: +${g.gold} 🪙 and a ${CHESTS[g.chest].name}!`, 'good');
        },
        buyPotion: () => {
          const s = get();
          const pp = scaled(POTION.price, s.hero.level);
          if (s.hero.gold < pp) return get().toast('Not enough gold', 'bad');
          if (s.hero.hp >= maxHp(s.hero)) return get().toast('Already at full HP', 'info');
          const hero = structuredClone(s.hero);
          hero.gold -= pp;
          const heal = scaled(POTION.heal, s.hero.level);
          hero.hp = Math.min(maxHp(hero), hero.hp + heal);
          set({ hero });
          get().toast(`🧪 +${heal} HP`, 'good');
        },
        updateHero: (p) => set((s) => ({ hero: { ...s.hero, ...p } })),

        // ---------- system ----------
        processDays: () => {
          const s = get();
          const yesterday = dayKey(addDays(Date.now(), -1));
          if (s.lastProcessedDay >= yesterday) return;
          const d = draftOf(s);
          let t = addDays(keyToDate(s.lastProcessedDay).getTime(), 1);
          const start = Math.max(t, addDays(startOfDay(), -14));
          t = start;
          let missed = 0;
          let dmg = 0;
          const yEnd = startOfDay();
          for (; t < yEnd; t = addDays(t, 1)) {
            for (const h of s.habits) {
              if (h.archived || startOfDay(h.createdAt) > t) continue;
              if (isScheduled(h, t) && !h.completions[dayKey(t)]) {
                missed++;
                dmg += hurt(d, 4);
              }
            }
          }
          if (missed) {
            commit(
              d,
              { lastProcessedDay: yesterday },
              {
                kind: 'reward',
                tone: 'bad',
                title: `Missed ${missed} habit${missed > 1 ? 's' : ''}`,
                subtitle: 'While you were away…',
                hp: -dmg,
                lines: ['Streaks reset. Today is a fresh start.'],
              },
            );
          } else set({ lastProcessedDay: yesterday });
        },
        addAutoSessions: (items, cursor, from = 'apps') => {
          const s = get();
          const pc = from === 'pc';
          const seen: Partial<Data> = pc ? { pcLink: s.pcLink && { ...s.pcLink, cursor } } : { usageCursor: cursor };
          const now = Date.now();
          const added: Session[] = [];
          for (const it of items) {
            const covers: [number, number][] = [
              // time on the PC also gives way to anything you timed yourself (a Deep Work timer isn't also Computer time)
              ...s.sessions.filter((x) => x.activityId === it.activityId || (pc && !x.auto)).map((x): [number, number] => [x.start, x.end]),
              ...s.running.filter((r) => r.activityId === it.activityId || pc).map((r): [number, number] => [r.start, r.stopAt ?? now]),
              ...added.filter((x) => x.activityId === it.activityId).map((x): [number, number] => [x.start, x.end]),
            ];
            for (const [a, b] of subtractIntervals([it.start, it.end], covers))
              added.push({ id: uid(), activityId: it.activityId, start: a, end: b, auto: true, pc: pc || undefined, app: it.app });
          }
          if (!added.length) {
            set(seen);
            return;
          }
          const d = draftOf(s);
          const groups = new Map<string, { m: number; apps: Map<string, number> }>();
          for (const x of added) {
            const g = groups.get(x.activityId) ?? { m: 0, apps: new Map() };
            const m = (x.end - x.start) / MIN;
            g.m += m;
            g.apps.set(x.app ?? '?', (g.apps.get(x.app ?? '?') ?? 0) + m);
            groups.set(x.activityId, g);
          }
          const lines: string[] = [];
          let bad = 0;
          let good = 0;
          let hp = 0;
          let xp = 0;
          let gold = 0;
          const t0 = startOfDay();
          for (const [id, g] of groups) {
            const a = s.activities.find((x) => x.id === id);
            if (!a) continue;
            const breakdown = [...g.apps].sort((x, y) => y[1] - x[1]).map(([app, m]) => `${app} ${fmtDur(m)}`).join(', ');
            if (a.kind === 'bad') {
              bad += g.m;
              const prev = s.sessions.filter((x) => x.activityId === id);
              const before = minutesIn(prev, t0, t0 + DAY);
              const after = before + minutesIn(added.filter((x) => x.activityId === id), t0, t0 + DAY);
              const limit = todayLimit(s, a);
              const raw = sinkDamage(g.m, before, after, limit);
              if (raw > 0) hp += hurt(d, raw);
              lines.push(`${a.emoji} ${a.name}: ${fmtDur(g.m)} (${breakdown})`);
              if (limit && after > limit) lines.push(`🚨 ${fmtDur(after - limit)} over your ${fmtDur(limit)} ${a.name} limit today`);
              else if (limit) lines.push(`✅ Within your ${a.name} allowance: ${fmtDur(limit - after)} left today`);
            } else {
              good += g.m;
              const r = grant(d, Math.round(g.m) + 5 * Math.floor(g.m / 15), Math.round(g.m / 2), { train: [a.stat, g.m], src: 'timer' });
              xp += r.xp;
              gold += r.gold;
              lines.push(`${a.emoji} ${a.name}: +${fmtDur(g.m)} (${breakdown})`);
            }
          }
          const patch = { sessions: [...s.sessions, ...added], ...seen, timeBank: Math.min(BANK_CAP, (s.timeBank ?? 0) + (good / BANK_RATE) * (1 + stat(s.hero, 'bank') / 100)) };
          if (bad >= 5) {
            if (hp) lines.push(`${bossTarget(s.hero).boss.icon} ${bossTarget(s.hero).boss.name} hits you for ${hp}`);
            commit(d, patch, { kind: 'reward', tone: hp ? 'bad' : 'good', title: pc ? `🖥️ ${fmtDur(bad)} on your PC` : `📱 ${fmtDur(bad)} in time-sink apps`, subtitle: 'Auto-tracked since you last checked in', hp: hp ? -hp : undefined, xp: xp || undefined, gold: gold || undefined, lines });
          } else if (good >= 5) {
            commit(d, patch, { kind: 'reward', tone: 'good', title: pc ? `🖥️ +${fmtDur(good)} of good PC time` : `📱 +${fmtDur(good)} of good app time`, subtitle: 'Auto-tracked since you last checked in', xp, gold, lines });
          } else {
            commit(d, patch);
            if (bad + good >= 1) get().toast(`${pc ? '🖥️' : '📱'} Auto-tracked ${fmtDur(bad + good)}`, 'info');
          }
        },
        processReports: () => {
          const s = get();
          const now = Date.now();
          const ds = dataStart(s.sessions, s.installedAt);
          const yKey = dayKey(addDays(now, -1));
          const wKey = dayKey(startOfWeek(now));
          const patch: Partial<Data> = {};
          const d = draftOf(s);
          const reports: CelebrationEvent[] = [];
          const toRows = (c: ReturnType<typeof compare>) =>
            [...c.totals, ...c.rows]
              .filter((r) => r.cur >= 1 || r.base >= 1)
              .map((r) => ({ emoji: r.emoji, name: r.name, tone: r.tone, text: `${fmtDur(r.cur)} · ${diffText(r, 'usual')}`, icon: toneIcon(r.tone, r.kind) }));

          if (s.lastDailyReport !== yKey && addDays(startOfDay(now), -1) >= ds) {
            patch.lastDailyReport = yKey;
            const c = compare(s.activities, s.sessions, ds, 'yesterday', now);
            if (c.ready && c.rows.length) {
              const goodTotal = c.totals.find((t) => t.kind === 'good')!;
              const badTotal = c.totals.find((t) => t.kind === 'bad')!;
              const great = goodTotal.tone !== 'slip' && badTotal.tone !== 'slip' && (goodTotal.tone === 'win' || badTotal.tone === 'win');
              const bonus = Math.min(50, c.wins * 10) + (great ? 20 : 0);
              const g = bonus ? grant(d, bonus, Math.round(bonus / 2), { boss: true }) : { xp: 0, gold: 0 };
              reports.push({
                kind: 'report',
                title: great ? '🌟 Yesterday beat your usual!' : c.wins >= c.slips ? '📋 Yesterday’s report' : '📋 Yesterday was a rough one',
                subtitle: `Compared to ${c.baseLabel}`,
                rows: toRows(c),
                wins: c.wins,
                slips: c.slips,
                xp: g.xp,
                gold: g.gold,
              });
            }
          }
          if (s.lastWeeklyReport !== wKey && addDays(startOfWeek(now), -7) >= ds) {
            patch.lastWeeklyReport = wKey;
            const c = compare(s.activities, s.sessions, ds, 'lastweek', now);
            const recap = weekRecap(s, addDays(startOfWeek(now), -7));
            if ((c.ready && c.rows.length) || recap) {
              const bonus = Math.min(100, c.wins * 25);
              const g = bonus ? grant(d, bonus, Math.round(bonus / 2), { boss: true }) : { xp: 0, gold: 0 };
              reports.push({
                kind: 'report',
                title: c.wins > c.slips ? '🏆 Last week was a better week!' : c.wins === c.slips ? '📅 Your week' : '📅 Last week slipped a bit',
                subtitle: c.ready && c.rows.length ? `Compared to ${c.baseLabel}` : 'Here’s what your hero got up to',
                rows: c.ready ? toRows(c) : [],
                recap,
                wins: c.wins,
                slips: c.slips,
                xp: g.xp,
                gold: g.gold,
              });
            }
          }
          if (!patch.lastDailyReport && !patch.lastWeeklyReport) return;
          // reports go first; any level-ups / boss kills from the bonus follow
          d.events.unshift(...reports);
          commit(d, patch);
        },
        importData: (data) => set({ ...initialData(), ...data, hero: fixLegendarySlots(migrateGear({ ...initialData().hero, ...data.hero }), data.gearLocks) }),
        resetAll: () => set({ ...initialData() }),
      };
    },
    {
      name: 'questlog-v1',
      version: 8,
      migrate: (persisted, version) => {
        const st = persisted as Partial<Data>;
        // v2: auto-tracked apps get a start time (older builds read the phone's whole history by mistake)
        if (version < 2 && st.activities)
          st.activities = st.activities.map((a) => (a.autoApps ? { ...a, autoApps: a.autoApps.map((x) => ({ ...x, since: x.since ?? startOfDay() })) } : a));
        // v3: gear becomes instances (rarity, upgrades, affixes)
        if (st.hero) st.hero = migrateGear(st.hero);
        // v4: the world update hands out a starter egg, chest and key
        if (version < 4 && st.hero) st.hero = { ...st.hero, ...starterKit() };
        // v5: collection book starts from what's in the bag
        if (version < 5 && st.hero) st.hero = { ...st.hero, found: [...new Set((st.hero.inventory ?? []).flatMap(foundKeys))] };
        // v6: a deed's timer becomes its own setting instead of being read from its name
        if (version < 6 && st.deeds) st.deeds = st.deeds.map((d) => (d.timer === undefined ? { ...d, timer: parseDuration(d.text) } : d));
        // v7: boss legendaries that dropped into a random slot go to their own
        if (version < 7 && st.hero) st.hero = fixLegendarySlots(st.hero, st.gearLocks);
        // v8: exact looks (set, boss and rare pieces) are kept; start with what's in the bag
        if (version < 8 && st.hero) st.hero = { ...st.hero, found: [...new Set([...(st.hero.found ?? []), ...(st.hero.inventory ?? []).flatMap(foundKeys)])] };
        // v1: default squats 15 -> 10
        if (version < 1 && st.deeds) st.deeds = st.deeds.map((d) => (d.text === '15 squats' ? { ...d, text: '10 squats' } : d));
        return st as State;
      },
      partialize: (s) => {
        const { events, toasts, quickNoteOpen, breakPromptId, tab, deedTimer, sleepReview, openItem, ...rest } = s;
        const out: Record<string, unknown> = {};
        for (const [k, v] of Object.entries(rest)) if (typeof v !== 'function') out[k] = v;
        return out as unknown as State;
      },
    },
  ),
);

export function exportData(): Data {
  const s = useStore.getState();
  const out: Record<string, unknown> = {};
  for (const k of Object.keys(initialData())) out[k] = (s as unknown as Record<string, unknown>)[k];
  return out as unknown as Data;
}
