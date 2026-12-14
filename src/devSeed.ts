// Dev-only helpers: open http://localhost:5173/#tab=hero&seed to preview with sample data.
import { rollDrop } from './loot';
import { RARITY, rollAffixes, setFor } from './gear';
import { specsFor } from './talents';
import { makeBoard } from './adventures';
import { useStore, type Tab } from './store';
import { MIN, addDays, dayKey, startOfDay, uid } from './time';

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
