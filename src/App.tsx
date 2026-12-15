import { DateTimeSheet, Top } from './components/Pickers';
import { useEffect, useRef, useState } from 'react';
import { OLD_PAGES, useStore, type Tab } from './store';
import { BreakPrompt, Celebration, HeroStrip, QuickNote, RunningBanner, Toasts } from './components/overlays';
import { Track } from './screens/Track';
import { DeedTimerOverlay } from './components/DeedTimer';
import { Good } from './screens/Good';
import { Tasks } from './screens/Tasks';
import { Habits } from './screens/Habits';
import { Notes } from './screens/Notes';
import { FightScreen, GearScreen, HeroScreen, HomeScreen, TownScreen, TrophiesScreen } from './screens/Hero';
import { Stats } from './screens/Stats';
import { haptic } from './native';
import { SleepReview, useSleepCheck } from './components/Sleep';
import { useWorldAlerts } from './components/World';
import { useCodexAlerts } from './components/Gear';
import { useHomeAlerts } from './components/Home';

/** six sections on the bottom bar; each opens its own row of sub-tabs */
type Group = { id: string; icon: string; label: string; subs: { id: Tab; label: string }[] };
const GROUPS: Group[] = [
  { id: 'track', icon: '⏱️', label: 'Track', subs: [{ id: 'track', label: '⏱️ Timers' }, { id: 'good', label: '✨ Deeds' }] },
  { id: 'quests', icon: '📜', label: 'Quests', subs: [{ id: 'tasks', label: '📜 Quests' }, { id: 'habits', label: '🔁 Habits' }] },
  { id: 'notes', icon: '💡', label: 'Notes', subs: [{ id: 'notes', label: '💡 Notes' }] },
  { id: 'hero', icon: '🛡️', label: 'Hero', subs: [{ id: 'hero', label: '🛡️ Hero' }, { id: 'gear', label: '🎒 Gear' }, { id: 'trophies', label: '🏆 Trophies' }] },
  { id: 'world', icon: '🗺️', label: 'World', subs: [{ id: 'fight', label: '⚔️ Fight' }, { id: 'town', label: '🏘️ Town' }, { id: 'home', label: '🏡 Home' }] },
  { id: 'stats', icon: '📊', label: 'Stats', subs: [{ id: 'stats', label: '📊 Stats' }] },
];
const groupOf = (t: Tab) => GROUPS.find((g) => g.subs.some((x) => x.id === t)) ?? GROUPS[0];
/** every page in bottom-bar order, for swiping */
const PAGES: Tab[] = GROUPS.flatMap((g) => g.subs.map((x) => x.id));

/** a sideways swipe on the page moves to the next/previous page. Ignored in text boxes, sheets and anything that scrolls sideways. */
function useSwipe(tab: Tab, go: (t: Tab, dir: 1 | -1) => void) {
  const start = useRef<{ x: number; y: number; t: number; ok: boolean } | null>(null);
  const blocked = (el: EventTarget | null) => {
    for (let n = el as HTMLElement | null; n && n !== document.body; n = n.parentElement) {
      if (n.matches('input, textarea, select, .sheet, .sheet-backdrop, [data-noswipe], .home-scene, svg')) return true;
      const ox = getComputedStyle(n).overflowX;
      if ((ox === 'auto' || ox === 'scroll') && n.scrollWidth > n.clientWidth + 2) return true;
    }
    return false;
  };
  return {
    onTouchStart: (e: React.TouchEvent) => {
      const p = e.touches[0];
      start.current = e.touches.length === 1 ? { x: p.clientX, y: p.clientY, t: Date.now(), ok: !blocked(e.target) } : null;
    },
    onTouchEnd: (e: React.TouchEvent) => {
      const s0 = start.current;
      start.current = null;
      if (!s0?.ok) return;
      const p = e.changedTouches[0];
      const dx = p.clientX - s0.x;
      const dy = p.clientY - s0.y;
      if (Math.abs(dx) < 70 || Math.abs(dy) > Math.abs(dx) * 0.6 || Date.now() - s0.t > 700) return;
      const i = PAGES.indexOf(tab);
      const j = i + (dx < 0 ? 1 : -1);
      if (j < 0 || j >= PAGES.length) return;
      go(PAGES[j], dx < 0 ? 1 : -1);
    },
  };
}

/** the sub-tab you were last on in each section, so going back lands where you left off */
const lastSub: Record<string, Tab> = {};

export function App() {
  const tab = useStore((s) => s.tab);
  const setTab = useStore((s) => s.setTab);
  const statPoints = useStore((s) => s.hero.statPoints);
  const codexN = useCodexAlerts();
  const worldN = useWorldAlerts();
  const homeN = useHomeAlerts();
  const group = groupOf(tab);
  // slide direction belongs to the page a swipe landed on; taps on the bars just fade
  const [anim, setAnim] = useState<{ tab: Tab; dir: 1 | -1 } | null>(null);
  const dir = anim?.tab === tab ? anim.dir : 0;
  const swipe = useSwipe(tab, (t, d) => {
    haptic.tap();
    setAnim({ tab: t, dir: d });
    setTab(t);
  });
  lastSub[group.id] = tab;
  const subBadge: Partial<Record<Tab, number>> = { hero: statPoints, gear: codexN, town: worldN, home: homeN };
  const groupBadge: Record<string, number> = { hero: statPoints + codexN, world: worldN + homeN };
  const seen = useStore((s) => s.settings.seen) ?? OLD_PAGES;
  const isNew = (t: Tab) => !seen.includes(t);
  const openTasks = useStore((s) => s.tasks.filter((t) => !t.done && !t.parentId && t.due !== undefined && t.due < Date.now()).length);

  useEffect(() => {
    const s = useStore.getState();
    s.processDays();
    s.processReports();
    s.processWorld();
    s.fireDueBreaks();
    const t = setInterval(() => useStore.getState().fireDueBreaks(), 1000);
    return () => clearInterval(t);
  }, []);

  useSleepCheck();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [tab]);

  // keep focused text boxes visible above the on-screen keyboard
  useEffect(() => {
    const onFocus = (e: FocusEvent) => {
      const el = e.target as HTMLElement;
      if (!el.matches('input, textarea, select')) return;
      const reveal = () => el.scrollIntoView({ block: 'center', behavior: 'smooth' });
      setTimeout(reveal, 250);
      setTimeout(reveal, 600);
    };
    document.addEventListener('focusin', onFocus);
    return () => document.removeEventListener('focusin', onFocus);
  }, []);

  return (
    <div className="app">
      <header className="top">
        <HeroStrip />
        <RunningBanner />
      </header>
      <main {...swipe} data-dir={dir > 0 ? 'next' : dir < 0 ? 'prev' : undefined} key={tab}>
        {group.subs.length > 1 && (
          <div className="hero-tabs sub-tabs">
            {group.subs.map((x) => (
              <button key={x.id} className={tab === x.id ? 'on' : ''} onClick={() => (haptic.tap(), setTab(x.id))}>
                {x.label}
                {(subBadge[x.id] ?? 0) > 0 ? <i className="badge">{subBadge[x.id]}</i> : isNew(x.id) && <i className="page-new" />}
              </button>
            ))}
          </div>
        )}
        {tab === 'track' && <Track />}
        {tab === 'good' && <Good />}
        {tab === 'tasks' && <Tasks />}
        {tab === 'habits' && <Habits />}
        {tab === 'notes' && <Notes />}
        {tab === 'hero' && <HeroScreen />}
        {tab === 'gear' && <GearScreen />}
        {tab === 'trophies' && <TrophiesScreen />}
        {tab === 'fight' && <FightScreen />}
        {tab === 'town' && <TownScreen />}
        {tab === 'home' && <HomeScreen />}
        {tab === 'stats' && <Stats />}
      </main>
      <nav className="bottom-nav">
        {GROUPS.map((t) => (
          <button
            key={t.id}
            className={group.id === t.id ? 'on' : ''}
            onClick={() => {
              haptic.tap();
              // tapping the section you're in goes back to its first page
              setTab(group.id === t.id ? t.subs[0].id : (lastSub[t.id] ?? t.subs[0].id));
            }}
          >
            <span className="nav-icon">
              {t.icon}
              {(groupBadge[t.id] ?? 0) > 0 ? <i className="badge">{groupBadge[t.id]}</i> : t.subs.some((x) => isNew(x.id)) && t.id !== 'quests' && <i className="page-new" />}
              {t.id === 'quests' && openTasks > 0 && <i className="badge red">{openTasks}</i>}
            </span>
            <span className="nav-label">{t.label}</span>
          </button>
        ))}
      </nav>
      <QuickNote />
      <BreakPrompt />
      <DeedTimerOverlay />
      <SleepReview />
      {import.meta.env.DEV && location.hash.includes('pickertest') && (
        <Top>
          <DateTimeSheet title="⏳ Deadline" value={Date.now()} start={location.hash.includes('clock') ? 'time' : 'date'} onDone={() => {}} onClose={() => {}} />
        </Top>
      )}
      <Celebration />
      <Toasts />
    </div>
  );
}
