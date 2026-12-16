// Dev-only helpers: open http://localhost:5173/#tab=hero&seed to preview with sample data.
import { affixText } from './gear';
import { merchantStock } from './merchant';
import { dungeonLootTier, makeBossLoot, rollDrop, storyLootTier } from './loot';
import { lootById, storyTable } from './bossloot';
import { bonusesFor, stat } from './effects';
import { contractsFor, goalText, qmStock, townOf } from './town';
import { currentZone } from './world';
import { RARITY, rollAffixes, setFor, type GearInst } from './gear';
import { foundKeys, heroPower } from './game';
import { specsFor } from './talents';
import { makeBoard } from './adventures';
import { bossTarget, refightHp, useStore, type Tab } from './store';
import { MIN, addDays, dayKey, startOfDay, startOfWeek, uid } from './time';

export function devHash() {
  const p = new URLSearchParams(location.hash.slice(1));
  if (p.has('artcheck')) {
    Promise.all([import('./art/creatures'), import('./game'), import('./world')]).then(([c, gm, w]) => {
      const names = new Set<string>();
      gm.BOSSES.forEach((b) => names.add(b.name));
      w.ZONES.forEach((z) => { names.add(z.dungeon.boss); z.mobs.forEach((m) => names.add(m[0])); });
      const missing = [...names].filter((n) => !c.hasCreature(n));
      console.log('ARTCHECK', names.size, 'missing', missing.length, JSON.stringify(missing));
    });
    return;
  }
  if (p.has('playtest')) {
    const n = (k: string, d: number) => Number(p.get(k) ?? d);
    setTimeout(() => import('./playtest').then((m) => m.runPlaytest({ days: n('days', 120), deeds: n('deeds', 6), tasks: n('tasks', 3), cls: (p.get('cls') as never) ?? 'warrior', upgrade: p.has('upgrade'), habits: p.has('habits') })), 100);
    return;
  }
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
  if (p.has('stopreview')) {
    const a = useStore.getState().activities[2];
    useStore.setState({ running: [{ activityId: a.id, start: Date.now() - 41 * MIN, stopAt: Date.now() }] });
  }
  const tab = p.get('tab') as Tab | null;
  if (tab) s.setTab(tab);
  if (p.has('event')) s.logManual(s.activities[0].id, 35);
  if (p.has('weekly')) useStore.setState({ lastDailyReport: dayKey(addDays(Date.now(), -1)), lastWeeklyReport: undefined });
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
      mk({ slot: 'gloves', set: 'emberforged', rarity: 'uncommon', affixes: rollAffixes(1, 7, 'uncommon') }),
      mk({ slot: 'gloves', set: 'emberforged', rarity: 'rare', affixes: rollAffixes(2, 7, 'rare') }),
      mk({ slot: 'ring', rarity: 'uncommon', affixes: rollAffixes(2, 7, 'uncommon') }),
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
  if (p.has('loot') || p.has('smoke2')) {
    // boss loot + gems sample state
    const h0 = useStore.getState().hero;
    const inv = [...(h0.inventory ?? [])];
    const mk = (id: string, rq: number) => {
      const def = lootById(id)!;
      const g = makeBossLoot(def, def.from.kind === 'story' ? storyLootTier(def.from.i) : dungeonLootTier(def.from.i));
      g.rq = rq;
      return g;
    };
    const a = mk('s4-0', 62);
    a.gems = ['ruby:2', null];
    inv.push(a, mk('s4-1', 91), mk('s5-2', 40), mk('d1-0', 77), mk('s4-0', 30));
    useStore.setState({
      hero: {
        ...h0,
        level: Math.max(h0.level, 22),
        bossIndex: Math.max(h0.bossIndex, 8),
        bossDmg: 1800,
        inventory: inv,
        found: [...(h0.found ?? []), 'bd:s4-0', 'bd:s4-1', 'bd:s5-2', 'bd:d1-0', 'bd:s0-0', 'bd:s0-1', 'bd:s1-0'],
        bossKills: { 0: 3, 1: 1, 2: 1, 3: 1, 4: 4, 5: 2, 6: 1, 7: 1 },
        gems: { 'ruby:0': 4, 'sapphire:1': 2, 'emerald:0': 3, 'topaz:2': 1, 'diamond:1': 1, 'onyx:0': 2 },
        pouch: { ...(h0.pouch ?? {}), drill: 1 },
        refight: p.has('refight') ? { i: 4, dmg: 900 } : undefined,
      },
    });
  }
  if (p.has('smoke2')) {
    const g = () => useStore.getState();
    const log = (...a: unknown[]) => console.log('SMOKE2', ...a);
    try {
      const pow0 = heroPower(g().hero);
      // story kill
      const t = bossTarget(g().hero);
      useStore.setState({ hero: { ...g().hero, bossDmg: t.hp - 1 } });
      const inv0 = g().hero.inventory!.length;
      g().quickLog({ text: '10 push-ups', emoji: '💪' });
      const ev = g().events.find((e) => e.kind === 'boss');
      log('story kill', g().hero.bossIndex, JSON.stringify(ev), 'bag +', g().hero.inventory!.length - inv0);
      // re-fight
      g().setRefight(2);
      log('refight', JSON.stringify(g().hero.refight), 'target', bossTarget(g().hero).boss.name, bossTarget(g().hero).hp);
      useStore.setState({ hero: { ...g().hero, refight: { i: 2, dmg: refightHp(2) - 1 } } });
      const bi = g().hero.bossIndex;
      g().quickLog({ text: '10 push-ups', emoji: '💪' });
      const ev2 = g().events.filter((e) => e.kind === 'boss').pop();
      log('refight kill', JSON.stringify(ev2), 'story idx unchanged', g().hero.bossIndex === bi, 'kills', JSON.stringify(g().hero.bossKills), 'refight', JSON.stringify(g().hero.refight));
      g().setRefight(undefined);
      log('back to story', !g().hero.refight, JSON.stringify(g().hero.refightProg));
      // gems
      const item = g().hero.inventory!.find((x) => x.bd === 's4-0' && x.gems)!;
      g().drillSocket(item.uid);
      g().socketGem(item.uid, 1, 'onyx:0');
      g().equip(item.slot, item.uid);
      log('socketed', JSON.stringify(g().hero.inventory!.find((x) => x.uid === item.uid)!.gems), 'power', pow0, '->', heroPower(g().hero), 'boss%', stat(g().hero, 'boss'), 'gems', JSON.stringify(g().hero.gems));
      g().combineGems('ruby:0');
      log('fused', JSON.stringify(g().hero.gems));
      // swapping moves gems
      const other = g().hero.inventory!.find((x) => x.slot === item.slot && x.uid !== item.uid && x.gems?.length);
      if (other) {
        g().equip(item.slot, other.uid);
        log('swap gems: new', JSON.stringify(g().hero.inventory!.find((x) => x.uid === other.uid)!.gems), 'old', JSON.stringify(g().hero.inventory!.find((x) => x.uid === item.uid)!.gems), 'pouch', JSON.stringify(g().hero.gems));
        g().equip(item.slot, item.uid);
      } else log('no other socketed piece for that slot');
      // salvage returns gems
      g().equip(item.slot, undefined);
      const before = JSON.stringify(g().hero.gems);
      g().salvageGear([item.uid]);
      log('salvage returns gems', before, '->', JSON.stringify(g().hero.gems));
      // dungeon clear
      useStore.setState({ hero: { ...g().hero, dungeon: { zone: 1, floors: [{ kind: 'deed', need: 1 }, { kind: 'boss', need: 10 }], at: 1, prog: 9, startedAt: Date.now(), expires: Date.now() + 86400e3, lastHit: Date.now() } } });
      g().quickLog({ text: '10 push-ups', emoji: '💪' });
      log('dungeon', JSON.stringify(g().events.filter((e) => e.kind === 'reward').pop()));
      // reforge boss loot keeps kinds
      const bdItem = g().hero.inventory!.find((x) => x.bd)!;
      useStore.setState({ hero: { ...g().hero, pouch: { ...g().hero.pouch, reroll: 1 } } });
      const kinds = bdItem.affixes.map((a) => a.k + (a.src ?? '')).join();
      g().reforge(bdItem.uid);
      const after = g().hero.inventory!.find((x) => x.uid === bdItem.uid)!;
      log('reforge kinds same', kinds === after.affixes.map((a) => a.k + (a.src ?? '')).join(), 'rq', bdItem.rq, '->', after.rq);
      // lots of kills: drop rates
      let rare = 0, n = 0, sig = 0;
      g().setRefight(4);
      for (let k = 0; k < 300; k++) {
        useStore.setState({ hero: { ...g().hero, refight: { i: 4, dmg: refightHp(4) }, inventory: g().hero.inventory!.slice(0, 40) } });
        const e0 = g().events.length;
        g().quickLog({ text: '10 push-ups', emoji: '💪' });
        for (const e of g().events.slice(e0)) if (e.kind === 'boss') { n++; if (e.lines?.some((l) => l.includes('RARE'))) rare++; if (e.drop) sig++; }
      }
      log('300 refights', n, 'kills', rare, 'with rare', sig, 'signature', 'gems', Object.values(g().hero.gems ?? {}).reduce((a, b) => a + b, 0));
      log('toasts', JSON.stringify(g().toasts.slice(-5).map((t) => t.text)));
    } catch (e) {
      log('ERROR', String(e), (e as Error).stack);
    }
  }
  if (p.has('town') || p.has('smoke3')) {
    const h0 = useStore.getState().hero;
    const z = h0.zone ?? 0;
    const st = townOf(z).story;
    useStore.setState({
      hero: {
        ...h0,
        rep: { ...(h0.rep ?? {}), [z]: 1150, 0: 4100, 1: 2300 },
        story: { [z]: 2, 0: 6 },
        quests: p.has('smoke3') ? [] : [
          { id: `story:${z}:2`, zone: z, npc: st[2].npc, goal: st[2].goal, prog: Math.max(1, st[2].goal.n - 1), story: true, line: st[2].ask },
          { id: 'c:demo:1', zone: z, npc: 1, goal: { k: 'act', n: 3, src: 'deed' }, prog: 3, line: 'Demo' },
        ],
        bestiary: { Slimes: 140, Goblins: 30, 'Giant Rats': 510, 'Drowned Skeletons': 8 },
      },
    });
  }
  if (p.has('smoke3')) {
    const g = () => useStore.getState();
    const log = (...a: unknown[]) => console.log('SMOKE3', ...a);
    try {
      const z = currentZone(g().hero).id;
      const t = townOf(z);
      useStore.setState({ hero: { ...g().hero, story: {}, rep: {} } });
      g().acceptStory(z);
      log('story accepted', JSON.stringify(g().hero.quests));
      const offers = contractsFor(z, dayKey(), { habits: true });
      for (const c of offers) g().acceptContract(c);
      log('contracts', g().hero.quests!.length, 'taken', g().hero.taken?.length);
      for (let i = 0; i < 6; i++) g().quickLog({ text: '10 push-ups', emoji: '💪' });
      log('progress', JSON.stringify(g().hero.quests!.map((q) => [q.id, goalText(q.goal), q.prog])));
      // undo the last deed: quest progress goes back
      const before = JSON.stringify(g().hero.quests!.map((q) => q.prog));
      g().undoDeed(g().deedLog[g().deedLog.length - 1].id);
      log('undo', before, '->', JSON.stringify(g().hero.quests!.map((q) => q.prog)));
      // force-complete and turn in everything
      useStore.setState({ hero: { ...g().hero, quests: g().hero.quests!.map((q) => ({ ...q, prog: q.goal.n })) } });
      for (const q of [...g().hero.quests!]) g().turnInQuest(q.id);
      log('turned in: rep', JSON.stringify(g().hero.rep), 'story', JSON.stringify(g().hero.story), 'quests left', g().hero.quests!.length);
      log('reward events', JSON.stringify(g().events.slice(-2)));
      // walk the whole story
      for (let s = 1; s < t.story.length; s++) {
        g().acceptStory(z);
        useStore.setState({ hero: { ...g().hero, quests: g().hero.quests!.map((q) => ({ ...q, prog: q.goal.n })) } });
        g().turnInQuest(`story:${z}:${s}`);
      }
      log('story done', JSON.stringify(g().hero.story), 'rep', JSON.stringify(g().hero.rep), 'chests', JSON.stringify(g().hero.chests));
      // kills: bestiary + rep
      const board = makeBoard(g().hero, 'x');
      useStore.setState({ hero: { ...g().hero, adventure: { def: { ...board[2], count: 999 }, kills: 0, startedAt: Date.now() } } });
      const r0 = g().hero.rep?.[z] ?? 0;
      for (let i = 0; i < 20; i++) g().logManual(g().activities[0].id, 60);
      log('bestiary', JSON.stringify(g().hero.bestiary), 'rep from kills', (g().hero.rep?.[z] ?? 0) - r0);
      // quartermaster + exalted
      useStore.setState({ hero: { ...g().hero, rep: { ...g().hero.rep, [z]: 4000 }, gold: 100000 } });
      for (const it of qmStock(z)) g().buyFromQm(z, it.id);
      log('bought', JSON.stringify(g().toasts.slice(-6).map((x) => x.text)));
      const pre = JSON.stringify([stat(g().hero, t.perk.k as 'boss'), bonusesFor(g().hero, t.perk.src).xp]);
      g().claimExalted(z);
      g().claimExalted(z);
      log('exalted', JSON.stringify(g().hero.eggs), 'perk now', pre, 'claimed', JSON.stringify(g().hero.exalted));
    } catch (e) {
      log('ERROR', String(e), (e as Error).stack);
    }
  }
  if (p.has('home')) {
    const h0 = useStore.getState().hero;
    const now = Date.now();
    useStore.setState({
      hero: {
        ...h0,
        bossIndex: Math.max(h0.bossIndex, 14),
        rep: { 0: 400, 1: 350, 2: 320 },
        home: {
          lv: p.has('homemax') ? { house: 10, garden: 10, mine: 9, vault: 8, library: 7, yard: 6, trophy: 10, forge: 10, stable: 10, jeweler: 7 } : { house: 3, garden: 2, mine: 2, vault: 1, library: 2, yard: 1, trophy: 1, forge: 1 },
          at: { garden: now - 30 * 3600e3, mine: now - 5 * 3600e3, vault: now - 2 * 3600e3 },
          timber: 42,
          ...(p.has('homemax') ? { dlv: { statue: 3, hourglass: 2, campfire: 1 } } : {}),
          trophies: [
            { id: 't1', name: 'The Move Apartments Hydra', icon: '🐉', what: 'Move apartments', at: now - 9 * 86400e3, kind: 'epic' },
            { id: 't2', name: 'The Tax Return Golem', icon: '🪨', what: 'Tax return', at: now - 3 * 86400e3, kind: 'epic' },
          ],
        },
      },
    });
    const s = useStore.getState();
    if (!s.tasks.some((t) => t.epic)) {
      const id = uid();
      const kids = ['Pack kitchen', 'Book movers', 'Change address', 'Clean old place', 'Return keys'].map((title, i) => ({ id: uid(), parentId: id, title, difficulty: 'easy' as const, done: i < 2, createdAt: now + i }));
      useStore.setState({ tasks: [...s.tasks, { id, parentId: null, title: 'Move to the new apartment', difficulty: 'hard', done: false, createdAt: now, epic: { name: 'The Move To The New Behemoth', icon: '🦣', at: now } }, ...kids] });
    }
  }
  if (p.has('smoke4')) {
    const g = () => useStore.getState();
    const log = (...a: unknown[]) => console.log('SMOKE4', ...a);
    try {
      g().addTask('Plan the party');
      const root = g().tasks.find((t) => t.title === 'Plan the party')!;
      g().makeEpic(root.id, true);
      log('too few subtasks', !g().tasks.find((t) => t.id === root.id)!.epic);
      for (const s of ['Guests', 'Food', 'Music', 'Decor']) g().addTask(s, root.id);
      g().makeEpic(root.id, true);
      log('epic', JSON.stringify(g().tasks.find((t) => t.id === root.id)!.epic));
      const kids = g().tasks.filter((t) => t.parentId === root.id);
      g().toggleTask(kids[0].id);
      g().toggleTask(kids[1].id);
      log('toasts', JSON.stringify(g().toasts.slice(-2).map((t) => t.text)));
      const timber0 = g().hero.home?.timber ?? 15;
      g().toggleTask(root.id);
      log('win', JSON.stringify(g().events.filter((e) => e.kind === 'reward').pop()), 'timber', timber0, '->', g().hero.home?.timber, 'trophies', g().hero.home?.trophies.length);
      g().toggleTask(root.id);
      g().toggleTask(root.id);
      log('no double reward: trophies', g().hero.home?.trophies.length);
      // jackpot rate
      let jp = 0;
      for (let i = 0; i < 400; i++) {
        const id = uid();
        useStore.setState({ tasks: [...g().tasks, { id, parentId: null, title: 'x', difficulty: 'medium', done: false, createdAt: Date.now(), epic: { name: 'X', icon: '🦣', at: 0 } }, ...[1, 2, 3, 4, 5].map((n) => ({ id: uid(), parentId: id, title: `s${n}`, difficulty: 'easy' as const, done: true, createdAt: n }))], hero: { ...g().hero, inventory: [] } });
        g().toggleTask(id);
        if (g().events.some((ev) => 'lines' in ev && ev.lines?.some((l) => l.includes('JACKPOT')))) jp++;
        useStore.setState({ events: [] });
      }
      log('jackpots in 400 (5 subtasks, medium)', jp);
      // buildings
      useStore.setState({ hero: { ...g().hero, gold: 1e6, shards: 1e4, mats: { herb: 999, ore: 999, ink: 999, crystal: 999 }, home: { ...g().hero.home!, timber: 999 } } });
      g().upgradeBuilding('garden');
      g().upgradeBuilding('garden');
      log('garden capped by house', g().hero.home?.lv.garden, g().toasts.slice(-1)[0]?.text);
      for (let i = 0; i < 5; i++) for (const b of ['house', 'garden', 'mine', 'vault', 'library', 'yard', 'stable', 'forge', 'jeweler', 'trophy'] as const) g().upgradeBuilding(b);
      log('levels', JSON.stringify(g().hero.home?.lv), 'boss%', stat(g().hero, 'boss'), 'petxp', stat(g().hero, 'petxp'));
      useStore.setState({ hero: { ...g().hero, home: { ...g().hero.home!, at: { garden: Date.now() - 50 * 3600e3, mine: Date.now() - 50 * 3600e3, vault: Date.now() - 10 * 3600e3 } } } });
      const before = JSON.stringify([g().hero.gold, g().hero.mats?.herb, Object.values(g().hero.gems ?? {}).reduce((a, b) => a + b, 0)]);
      g().collectBuilding();
      log('collect', before, '->', JSON.stringify([g().hero.gold, g().hero.mats?.herb, Object.values(g().hero.gems ?? {}).reduce((a, b) => a + b, 0)]), g().toasts.slice(-1)[0]?.text);
      // forge at level 5
      useStore.setState({ hero: { ...g().hero, mats: { ...g().hero.mats, [currentZone(g().hero).mat]: 99, ore: 99 } } });
      const n0 = g().hero.inventory!.length;
      g().craft('forge', { slot: 'boots' });
      const fg = g().hero.inventory![n0];
      log('forged', fg?.rarity, fg?.slot, 'sockets', fg?.gems?.length);
    } catch (e) {
      log('ERROR', String(e), (e as Error).stack);
    }
  }
  if (p.has('heroictest')) {
    setTimeout(() => {
      useStore.getState().enterDungeon(true);
      console.log('HEROIC', JSON.stringify(useStore.getState().hero.dungeon?.floors), useStore.getState().hero.dungeon?.heroic);
    }, 50);
  }
  if (p.has('someach')) useStore.setState({ achievements: Object.fromEntries(['first', 'ten-hours', 'boss-1', 'lv-5', 'lv-10', 'task-1', 'adv-10'].map((k) => [k, Date.now()])) });
  if (p.has('eggs')) useStore.setState({ hero: { ...useStore.getState().hero, eggs: [{ uid: 'e1', rarity: 'common', prog: 40 }, { uid: 'e2', rarity: 'rare', prog: 0 }, { uid: 'e3', rarity: 'mythic', prog: 0 }] } });
  if (p.has('newzone')) useStore.setState({ events: [{ kind: 'zone', zone: 13 }] });
  if (p.has('elite')) {
    useStore.setState({ events: [{ kind: 'adventure', title: '60 Wreck Ghouls slain!', emoji: '🧟', xp: 5400, gold: 2100, loot: 'Abyssal Greaves · 🔷 +7', lootColor: '#a855f7', elite: 'Saltjaw, Wreck Ghoul Warlord', eliteLoot: 'Tidewrought Visor · 🔷 +7', eliteColor: '#f59e0b', mob: 'Wreck Ghouls' }] });
  }
  if (p.has('act2')) {
    const h = useStore.getState().hero;
    useStore.setState({ hero: { ...h, level: 170, xp: 0, bossIndex: p.has('alldecor') ? 55 : 46, bossDmg: 0, zone: 15, keys: 2, dungeonClears: { 15: 1 }, ...(p.has('alldecor') ? { elites: 12, story: { 14: 12 } } : {}) } });
  }
  if (p.has('grind')) {
    const h = useStore.getState().hero;
    const t = storyTable(4);
    const g1 = makeBossLoot(t[0], storyLootTier(4));
    const g2 = makeBossLoot(t[1], storyLootTier(4));
    const now = Date.now();
    useStore.setState({
      hero: {
        ...h,
        bossIndex: Math.max(h.bossIndex, 14),
        inventory: [...(h.inventory ?? []), g1, g2],
        equipped: { ...h.equipped, [t[0].slot]: g1.uid, [t[1].slot]: g2.uid },
        luck: { s4: 11, s13: 3 },
        marks: { 1: 26, 4: 7 },
        pin: { k: 'loot', id: t[2].id },
        best: [
          { name: 'Crown of Lists', rarity: 'legendary', at: now - 5 * 86400e3, from: 'Drowned Scrollkeeper' },
          { name: 'Doomscroll Breaker', rarity: 'epic', at: now - 2 * 86400e3, from: 'Epic Quest', uq: true },
        ],
      },
    });
  }
  if (p.has('fanfare')) {
    useStore.setState({ events: [{ kind: 'loot', name: 'Tinker’s Perfect Hands', rarity: 'legendary', icon: '', color: RARITY.legendary.color, lines: ['+42 STR · +18 VIT', '🌟 A rare chase piece · roll 87%'], big: true, from: 'Clockwork Overseer' }] });
  }
  if (p.has('styled')) {
    // dev: a hero who owns and wears some style-shop things
    useStore.setState({ hero: { ...useStore.getState().hero, cosmetics: ['dye:crimson', 'aura:golden', 'theme:winter', 'title:golden'], dye: 'dye:crimson', aura: 'aura:golden', homeTheme: p.get('theme') ? `theme:${p.get('theme')}` : 'theme:winter', title: 'the Golden' } });
  }
  if (p.has('smoke7')) {
    // gold sinks: merchant (all kinds over many days), endless upgrades, decor polish, building past 5
    const g = () => useStore.getState();
    const log = (...a: unknown[]) => console.log('SMOKE7', ...a);
    try {
      useStore.setState({ hero: { ...g().hero, gold: 1e8, shards: 1e5, mats: { herb: 9999, ore: 9999, ink: 9999, crystal: 9999 } } });
      const before = { chests: JSON.stringify(g().hero.chests), eggs: g().hero.eggs?.length ?? 0, keys: g().hero.keys ?? 0, inv: g().hero.inventory?.length ?? 0, timber: g().hero.home?.timber ?? 0 };
      const kinds = new Set<string>();
      for (let i = 0; i < 40; i++) {
        const day = dayKey(Date.now() + i * 86400e3);
        for (const o of merchantStock(day, g().hero.level)) {
          kinds.add(o.kind);
          useStore.setState({ hero: { ...g().hero, merchant: { day: dayKey(), bought: [] } } });
        }
      }
      for (const o of merchantStock(dayKey(), g().hero.level)) g().buyFromMerchant(o.id);
      for (const o of merchantStock(dayKey(), g().hero.level)) g().buyFromMerchant(o.id);
      log('merchant kinds over 40 days', [...kinds].sort().join(','), 'bought', JSON.stringify(g().hero.merchant), 'before', JSON.stringify(before), 'after chests', JSON.stringify(g().hero.chests), 'eggs', g().hero.eggs?.length, 'keys', g().hero.keys, 'inv', g().hero.inventory?.length, 'timber', g().hero.home?.timber);
      useStore.setState({ hero: { ...g().hero, inventory: [...(g().hero.inventory ?? []), { uid: 'sm7', slot: 'weapon', tier: 10, rarity: 'epic', plus: 0, affixes: [{ k: 'gold', v: 6 }] }] } });
      const it = g().hero.inventory!.find((x) => x.uid === 'sm7')!;
      const gold0 = g().hero.gold;
      for (let i = 0; i < 25; i++) g().upgradeGear(it.uid);
      const it2 = g().hero.inventory!.find((x) => x.uid === it.uid)!;
      log('upgraded to +' + it2.plus, 'spent', Math.round(gold0 - g().hero.gold), 'affix', affixText(it2.affixes[0], it2.plus));
      for (const id of ['house', 'garden', 'library'] as const) for (let i = 0; i < 12; i++) { useStore.setState({ hero: { ...g().hero, home: { ...(g().hero.home ?? { lv: { house: 1 }, at: {}, trophies: [], timber: 0 }), timber: 9999 } } }); g().upgradeBuilding(id); }
      log('buildings', JSON.stringify(g().hero.home?.lv));
      for (let i = 0; i < 5; i++) g().polishDecor('flowers');
      log('decor stars', JSON.stringify(g().hero.home?.dlv), 'gold left', Math.round(g().hero.gold));
      for (const id of ['dye:gold', 'aura:void', 'title:golden', 'theme:sakura']) g().buyCosmetic(id);
      g().buyCosmetic('dye:gold');
      log('style', JSON.stringify({ owned: g().hero.cosmetics, dye: g().hero.dye, aura: g().hero.aura, title: g().hero.title, theme: g().hero.homeTheme }));
      g().wearCosmetic('aura:void');
      log('aura off', g().hero.aura ?? 'none');
    } catch (e) {
      log('ERROR', String(e));
    }
  }
  if (p.has('smoke6')) {
    const g = () => useStore.getState();
    const log = (...a: unknown[]) => console.log('SMOKE6', ...a);
    try {
      const h0 = g().hero;
      useStore.setState({ hero: { ...h0, bossIndex: 6, refight: { i: 4, dmg: 0 }, focus: 'boss', adventure: undefined, inventory: [], luck: {}, marks: {} } });
      // refight boss 4 a lot: check pity guarantee + marks
      let maxDry = 0, rares = 0;
      for (let k = 0; k < 200; k++) {
        const t = bossTarget(g().hero);
        useStore.setState({ hero: { ...g().hero, refight: { i: 4, dmg: t.hp - 1 }, inventory: [] }, events: [] });
        g().quickLog({ text: 'kill', emoji: '⚔️' });
        const dry = g().hero.luck?.s4 ?? 0;
        maxDry = Math.max(maxDry, dry);
        if (dry === 0) rares++;
      }
      log('200 refights: rares', rares, 'max dry streak', maxDry, 'marks z1', g().hero.marks?.[1], 'best drops', g().hero.best?.length);
      // fanfare event present?
      log('big events seen in last kill?', JSON.stringify(g().events.filter((e) => e.kind === 'loot').map((e) => e.name)));
      // buy
      const id = storyTable(4)[2].id;
      useStore.setState({ hero: { ...g().hero, inventory: [], marks: { 1: 31 } }, events: [] });
      g().buyLoot(id);
      log('bought rare', g().hero.inventory?.[0]?.bd, g().hero.inventory?.[0]?.rarity, 'marks left', g().hero.marks?.[1], 'fanfare', g().events.some((e) => e.kind === 'loot' && e.big));
      g().buyLoot(id);
      log('second buy blocked marks', g().hero.marks?.[1], g().hero.inventory?.length);
      // set bonus
      const t = storyTable(4);
      const items = t.map((l) => makeBossLoot(l, storyLootTier(4)));
      const base = JSON.stringify(bonusesFor(g().hero));
      useStore.setState({ hero: { ...g().hero, inventory: items, equipped: { ...g().hero.equipped, ...Object.fromEntries(items.map((x) => [x.slot, x.uid])) } } });
      log('set: before', base.slice(0, 120));
      log('set: after ', JSON.stringify(bonusesFor(g().hero)).slice(0, 120));
      log('boss hp #0, #5', bossTarget({ ...g().hero, refight: undefined, bossIndex: 0 }).hp, bossTarget({ ...g().hero, refight: undefined, bossIndex: 5 }).hp);
    } catch (e) {
      log('ERROR', String(e), (e as Error).stack);
    }
  }
  if (p.has('advfocus')) {
    const h = useStore.getState().hero;
    const b = makeBoard(h, 'f');
    useStore.setState({ hero: { ...h, adventure: { def: b[1], kills: 12, startedAt: Date.now() }, focus: 'adventure' } });
  }
  if (p.has('smoke5')) {
    const g = () => useStore.getState();
    const log = (...a: unknown[]) => console.log('SMOKE5', ...a);
    try {
      useStore.setState({ hero: { ...g().hero, adventure: undefined, focus: undefined } });
      const b = makeBoard(g().hero, 'f');
      g().startAdventure(b[1], true);
      const snap = () => [Math.floor(g().hero.adventure?.kills ?? -1), g().hero.bossDmg];
      const s0 = snap();
      for (let i = 0; i < 5; i++) g().quickLog({ text: '10 push-ups', emoji: '💪' });
      log('adventure focus: kills/bossDmg', JSON.stringify(s0), '->', JSON.stringify(snap()));
      g().setFocus('boss');
      const s1 = snap();
      for (let i = 0; i < 5; i++) g().quickLog({ text: '10 push-ups', emoji: '💪' });
      log('boss focus: kills/bossDmg', JSON.stringify(s1), '->', JSON.stringify(snap()));
      g().abandonAdventure();
      log('after abandon focus', g().hero.focus);
    } catch (e) {
      log('ERROR', String(e));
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
