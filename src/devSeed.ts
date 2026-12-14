// Dev-only helpers: open http://localhost:5173/#tab=hero&seed to preview with sample data.
import { rollDrop } from './loot';
import { RARITY, rollAffixes, setFor, type GearInst } from './gear';
import { foundKeys } from './game';
import { specsFor } from './talents';
import { makeBoard } from './adventures';
import { useStore, type Tab } from './store';
import { MIN, addDays, dayKey, startOfDay, startOfWeek, uid } from './time';

export function devHash() {
  const p = new URLSearchParams(location.hash.slice(1));
  const s = useStore.getState();
  if (p.has('seed') && !s.sessions.length) {
    const acts = s.activities;
    const sessions = [];
    for (let d = 0; d < 20; d++) {
      const day = addDays(startOfDay(), -d) + 9 * 60 * MIN;
      for (const a of acts) {
        if (Math.random() < 0.55) {
          const len = (10 + Math.random() * (a.kind === 'good' ? 50 : 110)) * MIN;
          const st = day + Math.random() * 8 * 60 * MIN;
          if (st + len < Date.now()) sessions.push({ id: uid(), activityId: a.id, start: st, end: st + len });
        }
      }
    }
    const t1 = uid();
    const completions: Record<string, true> = {};
    for (let d = 1; d < 9; d++) completions[dayKey(addDays(Date.now(), -d))] = true;
    useStore.setState({
      sessions,
      running: [{ activityId: acts[0].id, start: Date.now() - 23 * MIN }],
      tasks: [
        { id: t1, parentId: null, title: 'Finish portfolio site', difficulty: 'hard', done: false, createdAt: Date.now(), due: Date.now() + 26 * 60 * MIN },
        { id: uid(), parentId: t1, title: 'Write about page', difficulty: 'easy', done: true, createdAt: Date.now() },
        { id: uid(), parentId: t1, title: 'Deploy', difficulty: 'easy', done: false, createdAt: Date.now() + 1 },
        { id: uid(), parentId: null, title: 'Call dentist', difficulty: 'trivial', done: false, createdAt: Date.now(), due: Date.now() - 60 * MIN },
        { id: uid(), parentId: null, title: 'Groceries', difficulty: 'easy', done: false, createdAt: Date.now() },
        { id: uid(), parentId: null, title: 'Gym session', difficulty: 'medium', done: false, createdAt: Date.now(), due: startOfDay() + 18 * 60 * MIN, repeat: { unit: 'week', every: 1, weekdays: [1, 3, 5] } },
        { id: uid(), parentId: null, title: 'Pay rent', difficulty: 'easy', done: false, createdAt: Date.now(), due: addDays(startOfDay(), 5) + 9 * 60 * MIN, repeat: { unit: 'month', every: 1 } },
        { id: uid(), parentId: null, title: 'Old chore', difficulty: 'easy', done: true, doneAt: Date.now() - 3 * 86400e3, createdAt: Date.now() },
      ],
      habits: [
        { id: uid(), name: 'Drink 2L water', emoji: '💧', days: [], completions, createdAt: addDays(Date.now(), -30), bestStreak: 8 },
        { id: uid(), name: 'Meditate', emoji: '🧘', days: [], completions: { [dayKey()]: true }, createdAt: addDays(Date.now(), -30), bestStreak: 3 },
        { id: uid(), name: 'Gym', emoji: '🏃', days: [1, 3, 5], completions: {}, createdAt: addDays(Date.now(), -30), bestStreak: 2 },
      ],
      deedLog: [
        ...Array.from({ length: 30 }, (_, i) => ({ id: uid(), text: ['10 push-ups', '15 squats', 'Drink a glass of water'][i % 3], emoji: ['💪', '🦵', '💧'][i % 3], at: Date.now() - i * 7 * 3600e3 })),
      ],
      notes: [
        { id: uid(), text: 'App idea: habit tracker that yells at you', createdAt: Date.now() - 3600e3 },
        { id: uid(), text: 'Book rec: Deep Work', createdAt: Date.now() - 7200e3, pinned: true },
      ],
      timeBank: 95,
      hero: {
        ...s.hero,
        level: 34, xp: 420, gold: 1240, hp: 160, statPoints: 2, totalXp: 30000, bossIndex: 4, bossDmg: 600,
        stats: { STR: 10, INT: 8, VIT: 6, WIS: 8 },
        owned: ['weapon:7', 'helmet:6', 'armor:5', 'shield:4', 'boots:3', 'cape:7'],
        equipped: { weapon: 'weapon:7', helmet: 'helmet:6', armor: 'armor:5', shield: 'shield:4', boots: 'boots:3', cape: 'cape:7' },
      },
    });
  }
  if (p.has('noanim')) {
    const st = document.createElement('style');
    st.textContent = '*,*::before,*::after{animation:none!important;transition:none!important}';
    document.head.appendChild(st);
  }
  if (p.has('deedtimer')) useStore.getState().startDeedTimer({ text: 'Look away from screens for 1 min', emoji: '👀' }, 60);
  const cls = p.get('cls');
  if (cls) {
    const h = useStore.getState().hero;
    useStore.setState({ hero: { ...h, cls: cls as never, cooldowns: { m4: Date.now() + 5 * 3600e3, w4: Date.now() + 5 * 3600e3 }, buffs: [{ skill: cls[0] + '2', stat: 'xp', src: 'all', pct: 60, until: Date.now() + 50 * 60e3 }] } });
    // loot sample: rolled gear incl. set pieces, talents and an adventure
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const h2 = useStore.getState().hero;
    const set = setFor(cls as never)!;
    const inv = (['common', 'uncommon', 'rare', 'epic', 'legendary', 'rare', 'epic', 'uncommon', 'rare', 'common'] as const).map((floor, i) => {
      const g = rollDrop(h2, { floor, rnd });
      g.rarity = floor;
      g.affixes = rollAffixes(RARITY[floor].affixes, g.tier, floor, rnd);
      if (i % 3 === 1 && floor !== 'legendary') g.set = set.id;
      if (i < 2) g.at = Date.now();
      g.plus = i % 4;
      return g;
    });
    const equipped: typeof h2.equipped = {};
    for (const g of inv) if (!equipped[g.slot] && g.rarity !== 'common') equipped[g.slot] = g.uid;
    const spec = specsFor(cls as never)[0];
    const talents = Object.fromEntries(spec.talents.slice(0, 3).map((t, i) => [t.id, [5, 3, 1][i]]));
    const def = makeBoard(h2, 'seed')[1];
    useStore.setState({ hero: { ...h2, inventory: inv, equipped, shards: 64, talents, adventure: p.has('noadv') ? undefined : { def, kills: Math.round(def.count * 0.45), startedAt: Date.now() } } });
  }
  const tab = p.get('tab') as Tab | null;
  if (tab) s.setTab(tab);
  if (p.has('event')) s.logManual(s.activities[0].id, 35);
  if (p.has('report')) useStore.getState().processReports();
  if (p.has('breakdue')) {
    const now = Date.now();
    useStore.setState({ breaks: [{ id: 'b1', startedAt: now - 15 * MIN, endsAt: now - 1000, durationMin: 15, repeat: true }] });
    useStore.getState().fireDueBreaks();
  }
  if (p.has('gear')) {
    // jewelry, uniques and zone-set pieces worn, plus a partly filled collection
    const h = structuredClone(useStore.getState().hero);
    const mk = (o: Partial<GearInst>): GearInst => ({ uid: uid(), slot: 'ring', tier: 7, rarity: 'rare', plus: 0, affixes: rollAffixes(3, 7, 'rare'), at: Date.now() - 2 * 86400_000, ...o });
    const extra = [
      mk({ slot: 'ring', uq: 'early-riser', rarity: 'legendary', affixes: [] }),
      mk({ slot: 'ring', rarity: 'epic', affixes: rollAffixes(4, 7, 'epic') }),
      mk({ slot: 'amulet', uq: 'night-owl', rarity: 'legendary', affixes: [], plus: 3 }),
      mk({ slot: 'gloves', set: 'emberforged', rarity: 'rare', affixes: rollAffixes(2, 7, 'rare') }),
      mk({ slot: 'belt', set: 'emberforged', rarity: 'epic', affixes: rollAffixes(3, 7, 'epic') }),
      mk({ slot: 'boots', set: 'emberforged', rarity: 'rare', affixes: rollAffixes(2, 7, 'rare') }),
      mk({ slot: 'gloves', uq: 'smith-gauntlets', rarity: 'legendary', affixes: [], at: Date.now() }),
    ];
    h.inventory = [...(h.inventory ?? []), ...extra];
    h.equipped = { ...h.equipped, ring: extra[0].uid, ring2: extra[1].uid, amulet: extra[2].uid, gloves: extra[3].uid, belt: extra[4].uid, boots: extra[5].uid };
    h.found = [...new Set([...(h.found ?? []), ...h.inventory.flatMap(foundKeys), 'uq:acorn', 'uq:clover', 'uq:moss-treads', 'leg:0', 'leg:1', 'leg:2', 'leg:3', 'leg:4', 'leg:5', 'set:emberforged:weapon', 'set:emberforged:cape', 'set:emberforged:helmet', 'look:armor:9:0', 'look:armor:12:0'])];
    h.loadouts = [{ name: 'Boss fight', eq: { ...h.equipped } }, { name: 'XP farming', eq: {} }];
    h.mog = p.has('mog') ? { armor: 'look:armor:12:0' } : undefined;
    useStore.setState({ hero: h });
  }
  if (p.has('world')) {
    const st = useStore.getState();
    const h = st.hero;
    const now = Date.now();
    useStore.setState({
      hero: {
        ...h,
        level: Math.max(h.level, 30),
        mats: { ore: 14, ink: 9, herb: 11, crystal: 6, moss: 12, pearl: 7, ember: 5, frost: 3 },
        chests: [1, 2, 1, 1],
        keys: 2,
        pouch: { reroll: 1 },
        pets: [
          { uid: 'p1', sp: 'wolf', name: 'Fang', level: 12, xp: 120, at: now },
          { uid: 'p2', sp: 'dragon', name: 'Ember', level: 22, xp: 40, at: now },
        ],
        pet: 'p1',
        eggs: [{ uid: 'e1', rarity: 'rare', prog: 340 }, { uid: 'e2', rarity: 'common', prog: 0 }],
        zone: 3,
        shadow: { level: 2, wins: 1, losses: 1, week: dayKey(startOfWeek()) },
        counters: { day: dayKey(), kills: 9, dmg: 140, week: dayKey(startOfWeek()), wkills: 40, wdmg: 600 },
        dungeon: p.has('nodungeon')
          ? undefined
          : { zone: 3, floors: [{ kind: 'deed', need: 5 }, { kind: 'habit', need: 3 }, { kind: 'task', need: 1 }, { kind: 'timer', need: 86 }, { kind: 'boss', need: 1010 }], at: p.has('dboss') ? 4 : 1, prog: p.has('dboss') ? 420 : 1, startedAt: now - 2 * 86400e3, expires: now + 5 * 86400e3, lastHit: now },
      },
    });
    useStore.getState().processWorld();
  }
  if (p.has('smoke')) {
    const g = () => useStore.getState();
    const log = (...a: unknown[]) => console.log('SMOKE', ...a);
    try {
      g().processWorld();
      log('bounties', JSON.stringify(g().bounty?.list.map((b) => [b.kind, b.target])));
      log('chests', JSON.stringify(g().hero.chests), 'keys', g().hero.keys, 'eggs', g().hero.eggs?.length);
      g().openChest(1);
      log('after chest', JSON.stringify(g().hero.mats), 'gold', g().hero.gold);
      g().enterDungeon();
      log('dungeon', JSON.stringify(g().hero.dungeon?.floors));
      for (let i = 0; i < 12; i++) g().quickLog({ text: '10 push-ups', emoji: '💪' });
      log('after deeds: floor', g().hero.dungeon?.at, 'prog', g().hero.dungeon?.prog, 'mats', JSON.stringify(g().hero.mats), 'egg prog', g().hero.eggs?.[0]?.prog, 'pets', g().hero.pets?.length);
      g().logManual(g().activities[0].id, 300);
      log('after 5h exercise: lvl', g().hero.level, 'egg', JSON.stringify(g().hero.eggs), 'pets', JSON.stringify(g().hero.pets), 'dungeon', g().hero.dungeon?.at, g().hero.dungeon?.prog);
      g().craft('potion');
      g().craft('treat');
      g().craft('forge', { slot: 'weapon', wk: 2 });
      log('forged', JSON.stringify(g().hero.inventory?.slice(-1)));
      g().travel(1);
      log('zone', g().hero.zone, 'counters', JSON.stringify(g().hero.counters));
      log('events', g().events.length, JSON.stringify(g().events.map((e) => ('title' in e ? e.title : e.kind))));
      log('toasts', JSON.stringify(g().toasts.map((t) => t.text)));
      // gear stress: lots of chests in a high zone, full bag
      useStore.setState({ hero: { ...g().hero, level: 80, zone: 8, chests: [0, 0, 0, 200] } });
      for (let i = 0; i < 200; i++) g().openChest(3);
      const h = g().hero;
      log('bag', h.inventory?.length, 'equipped', JSON.stringify(Object.keys(h.equipped)), 'uniques found', (h.found ?? []).filter((k) => k.startsWith('uq:')).join(','));
      log('sets found', (h.found ?? []).filter((k) => k.startsWith('set:')).length, 'codex claimable', JSON.stringify((window as any).__codex?.(h)));
      g().saveLoadout('A');
      g().equip('ring', undefined);
      g().applyLoadout(0);
      log('after loadout ring', !!g().hero.equipped.ring, 'loadouts', g().hero.loadouts?.length);
    } catch (e) {
      log('ERROR', String(e), (e as Error).stack);
    }
  }
  if (p.has('nights')) {
    const mins = [452, 395, 488, 501, 330, 470];
    const nights = mins.map((m, i) => {
      const end = addDays(startOfDay(), -(i + 1)) + 7 * 60 * MIN;
      return { id: uid(), day: dayKey(end), start: end - m * MIN, end, awakeMin: 0 };
    });
    useStore.setState({ nights, sleepLags: [15, 20, 25] });
  }
  if (p.has('inbed')) useStore.setState({ bedAt: Date.now() - 95 * MIN });
  if (p.has('sleepreview'))
    {
      const t = startOfDay();
      useStore.getState().setSleepReview({ bedAt: t - 70 * MIN, lastUse: t - 8 * MIN, start: t - 8 * MIN, end: t + 425 * MIN, firstUse: t + 425 * MIN, awakeMin: 15, blips: 1, lagMin: 0, fromPhone: true });
    }
}
