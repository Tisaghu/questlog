// Dev-only: simulate a steady player over many days and log how progression feels.
// Open /#playtest (fresh profile) and read the PLAYTEST lines in the console.
import { useStore } from './store';
import { makeBoard } from './adventures';
import { contractsFor } from './town';
import { currentZone, ZONES, zonePower } from './world';
import { gearScore, heroPower } from './game';
import { specsFor } from './talents';
import { bonusesFor, stat } from './effects';
import { dayKey } from './time';
import type { ClassId } from './classes';
import type { GearInst } from './gear';
import type { ChestTier } from './bounties';

const DAY = 86_400_000;

export function runPlaytest(opts: { days: number; deeds: number; tasks: number; cls: ClassId; upgrade?: boolean; habits?: boolean }) {
  const RealDate = Date;
  let off = 0;
  class FakeDate extends RealDate {
    constructor(...a: unknown[]) {
      if (a.length === 0) super(RealDate.now() + off);
      else super(...(a as [number]));
    }
    static now() {
      return RealDate.now() + off;
    }
  }
  (globalThis as unknown as { Date: DateConstructor }).Date = FakeDate as unknown as DateConstructor;
  const g = () => useStore.getState();
  const log = (...a: unknown[]) => console.log('PLAYTEST', ...a);
  // quiet confirms/alerts from the store
  window.confirm = () => true;
  window.alert = () => {};

  const deeds = g().deeds.slice(0, 12);
  if (opts.habits) {
    g().saveHabit({ id: 'pt-h1', name: 'Morning walk', emoji: '🚶', days: [], completions: {}, createdAt: Date.now(), bestStreak: 0, stat: 'VIT' });
    g().saveHabit({ id: 'pt-h2', name: 'Read 10 pages', emoji: '📖', days: [], completions: {}, createdAt: Date.now(), bestStreak: 0, stat: 'INT' });
  }
  const start = RealDate.now();
  let firstAt: Record<string, number> = {};
  const mark = (k: string, d: number) => (firstAt[k] ??= d);
  let evCount = 0;
  let quietDays = 0;
  const kinds: Record<string, number> = {};
  for (let day = 0; day < opts.days; day++) {
    off = day * DAY;
    // morning
    off += 0;
    g().processDays();
    g().processWorld();
    if (!g().hero.cls && g().hero.level >= 1) g().chooseClass(opts.cls);
    const ev0 = g().events.length;
    // spread actions over the day
    for (let i = 0; i < opts.deeds; i++) {
      off = day * DAY + (8 + i) * 3_600_000;
      const d = deeds[(day * 3 + i) % deeds.length];
      g().quickLog({ text: d.text, emoji: d.emoji });
    }
    if (opts.habits) for (const id of ['pt-h1', 'pt-h2']) g().toggleHabit(id);
    for (let i = 0; i < opts.tasks; i++) {
      const id = g().addTask(`Task ${day}-${i}`, null, { difficulty: i === 0 ? 'hard' : 'medium' });
      g().toggleTask(id);
    }
    off = day * DAY + 20 * 3_600_000;
    // housekeeping a steady player does
    const h = g().hero;
    for (const t of [0, 1, 2, 3] as ChestTier[]) for (let n = 0; n < (g().hero.chests?.[t] ?? 0) && n < 20; n++) g().openChest(t);
    const b = g().bounty;
    if (b) for (const x of b.list) if (!b.claimed.includes(x.id)) g().claimBounty(x.id);
    if (b && !b.weeklyClaimed) g().claimBounty(b.weekly.id);
    while (g().hero.statPoints > 0) g().allocate(day % 3 ? 'STR' : 'VIT');
    {
      // a sensible player: XP and damage talents first, utility last
      const pri: Record<string, number> = { xp: 0, crit: 1, boss: 2, mobs: 3, gold: 4, loot: 5 };
      const all = specsFor(g().hero.cls).flatMap((sp) => sp.talents);
      const order = [...all].sort((x, y) => (pri[x.per[0]?.k ?? ''] ?? 9) - (pri[y.per[0]?.k ?? ''] ?? 9));
      for (let pass = 0; pass < 3; pass++) for (const t of order) for (let r = 0; r < t.max; r++) g().learnTalent(t.id);
    }
    // best gear on
    const inv = g().hero.inventory ?? [];
    const bySlot: Record<string, GearInst> = {};
    for (const it of inv) if (!bySlot[it.slot] || gearScore(it, g().hero.cls) > gearScore(bySlot[it.slot], g().hero.cls)) bySlot[it.slot] = it;
    for (const [slot, it] of Object.entries(bySlot)) if (g().hero.equipped[slot as keyof typeof h.equipped] !== it.uid) g().equip(slot as never, it.uid);
    // upgrade what you wear while you can afford it
    if (opts.upgrade) {
      for (let pass = 0; pass < 3; pass++)
        for (const u of Object.values(g().hero.equipped)) {
          const it = (g().hero.inventory ?? []).find((x) => x.uid === u);
          if (it && it.plus < 40) g().upgradeGear(it.uid);
        }
    }
        // newest land
    const open = ZONES.filter((z) => g().hero.level >= z.level);
    const target = Math.min(open.length - 1, Math.floor(g().hero.bossIndex / 3));
    if (currentZone(g().hero).id !== target) g().travel(target);
    // adventure, dungeon, town
    // a real player flips between hunting and the boss
    if (g().hero.adventure) g().updateHero({ focus: day % 2 === 0 ? 'adventure' : 'boss' });
    if (!g().hero.adventure) {
      const board = makeBoard(g().hero, `${dayKey()}-0`);
      if (board.length) g().startAdventure(board[day % board.length], day % 2 === 0);
    }
    if (!g().hero.dungeon && (g().hero.keys ?? 0) > 0) g().enterDungeon((g().hero.dungeonClears?.[currentZone(g().hero).id] ?? 0) > 0 && day % 2 === 0);
    const z = currentZone(g().hero).id;
    g().acceptStory(z);
    for (const c of contractsFor(z, dayKey(), { habits: false })) if ((g().hero.quests ?? []).length < 4) g().acceptContract(c);
    for (const q of [...(g().hero.quests ?? [])]) if (q.prog >= q.goal.n) g().turnInQuest(q.id);
    // what happened today
    const today = g().events.slice(ev0);
    if (!today.length) quietDays++;
    evCount += today.length;
    for (const e of today) {
      const k = e.kind === 'reward' ? `reward:${(e as { title?: string }).title?.replace(/[^A-Za-z ]/g, '').trim().split(' ').slice(0, 2).join(' ')}` : e.kind;
      kinds[k] = (kinds[k] ?? 0) + 1;
    }
    for (const n of [1, 2, 3, 6]) if (g().hero.bossIndex >= n) mark(`boss${n}`, day);
    if (g().hero.level >= 5) mark('lv5', day);
    if (g().hero.level >= 10) mark('lv10', day);
    if (g().hero.level >= 25) mark('lv25', day);
    if (g().hero.level >= 50) mark('lv50', day);
    if (g().hero.level >= 100) mark('lv100', day);
    if (g().hero.bossIndex >= 18) mark('act1-half', day);
    if (g().hero.bossIndex >= 36) mark('act1', day);
    if ((g().hero.dungeonClears && Object.keys(g().hero.dungeonClears!).length) || 0) mark('dungeon1', day);
    // trim the event queue like the UI would
    useStore.setState({ events: [] });
    if (day % 7 === 6 || day === opts.days - 1) {
      const hh = g().hero;
      const zz = currentZone(hh);
      const leg = (hh.inventory ?? []).filter((x) => x.rarity === 'legendary').length;
      const epic = (hh.inventory ?? []).filter((x) => x.rarity === 'epic').length;
      log(
        `day ${day + 1}: lv ${hh.level} · bosses ${hh.bossIndex} · zone ${zz.id} ${zz.name} (lv ${zz.level}) · power ${heroPower(hh)} vs ${zonePower(zz)} · gold ${hh.gold} · shards ${hh.shards ?? 0} · plus ${(hh.inventory ?? []).filter((x) => Object.values(hh.equipped).includes(x.uid)).reduce((a, x) => a + x.plus, 0)} · bag ${(hh.inventory ?? []).length} (epic ${epic}, leg ${leg}) · pets ${(hh.pets ?? []).length} · uniques ${(hh.inventory ?? []).filter((x) => x.uq).length} · dungeons ${Object.values(hh.dungeonClears ?? {}).reduce((a, b) => a + b, 0)} · story ${JSON.stringify(hh.story ?? {})}`,
      );
    }
  }
  {
    const hh = g().hero;
    log('legendaries', JSON.stringify((hh.inventory ?? []).filter((x) => x.rarity === 'legendary').map((x) => [x.slot, x.tier, x.leg, x.bd, x.uq, x.set])));
    log('equipped', JSON.stringify(Object.values(hh.equipped).map((u) => { const x = (hh.inventory ?? []).find((i) => i.uid === u); return x && [x.slot, x.tier, x.rarity, x.plus]; })));
    log('quests', JSON.stringify((hh.quests ?? []).map((q) => [q.id, q.goal, q.prog])));
    log('keys', hh.keys, 'stats', JSON.stringify(hh.stats), 'chests', JSON.stringify(hh.chests));
  }
  {
    const hh = g().hero;
    log('bonuses', JSON.stringify(Object.fromEntries((['task', 'deed', 'habit', 'timer'] as const).map((src) => [src, bonusesFor(hh, src)]))), 'boss', stat(hh, 'boss'), 'mobs', stat(hh, 'mobs'), 'talents', JSON.stringify(hh.talents));
    const tot = Object.values(g().xpByDay).reduce((a, b) => a + b, 0);
    log('total xp', tot);
  }
  log('milestones (day reached):', JSON.stringify(firstAt));
  log('events per day', (evCount / opts.days).toFixed(1), 'quiet days', quietDays);
  log('event kinds', JSON.stringify(Object.entries(kinds).sort((a, b) => b[1] - a[1]).slice(0, 30)));
  log('took', RealDate.now() - start, 'ms');
  firstAt = {};
}
