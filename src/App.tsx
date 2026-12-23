import { DateTimeSheet, Top } from './components/Pickers';
import { useEffect, useRef, useState } from 'react';
import { useStore, type Tab } from './store';
import { BreakPrompt, Celebration, HeroStrip, QuickNote, RunningBanner, Toasts } from './components/overlays';
import { Track } from './screens/Track';
import { DeedTimerOverlay } from './components/DeedTimer';
import { Good } from './screens/Good';
import { Tasks } from './screens/Tasks';
import { Habits } from './screens/Habits';
import { Notes } from './screens/Notes';
import { ArmoryScreen, FightScreen, GearScreen, HeroScreen, HomeScreen, ShopScreen, TownScreen, TrophiesScreen } from './screens/Hero';
import { PetsScreen } from './components/Pets';
import { Stats } from './screens/Stats';
import { haptic } from './native';
import { SleepReview, useSleepCheck } from './components/Sleep';
import { FeedbackHost } from './components/Feedback';
import { Dock, Launcher, useAppOrder } from './components/Launcher';

/** a sideways swipe on the page moves to the next/previous page. Ignored in text boxes, sheets and anything that scrolls sideways. */
function useSwipe(tab: Tab, pages: Tab[], go: (t: Tab, dir: 1 | -1) => void) {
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
      const i = pages.indexOf(tab);
      if (i < 0) return;
      const j = i + (dx < 0 ? 1 : -1);
      if (j < 0 || j >= pages.length) return;
      go(pages[j], dx < 0 ? 1 : -1);
    },
  };
}

export function App() {
  const tab = useStore((s) => s.tab);
  const setTab = useStore((s) => s.setTab);
  const pages = useAppOrder().map((a) => a.id as Tab);
  // slide direction belongs to the page a swipe landed on; taps just fade
  const [anim, setAnim] = useState<{ tab: Tab; dir: 1 | -1 } | null>(null);
  const dir = anim?.tab === tab ? anim.dir : 0;
  const swipe = useSwipe(tab, pages, (t, d) => {
    haptic.tap();
    setAnim({ tab: t, dir: d });
    setTab(t);
  });
  const onHome = tab === 'launcher';

  useEffect(() => {
    const s = useStore.getState();
    s.processDays();
    s.processReports();
    s.processWorld();
    s.fireDueBreaks();
    import('./update').then((u) => u.checkForUpdate());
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
      {!onHome && (
        <header className="top">
          <HeroStrip />
          <RunningBanner />
        </header>
      )}
      <main {...(onHome ? {} : swipe)} data-dir={dir > 0 ? 'next' : dir < 0 ? 'prev' : undefined} key={tab}>
        {tab === 'launcher' && <Launcher />}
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
        {tab === 'armory' && <ArmoryScreen />}
        {tab === 'shop' && <ShopScreen />}
        {tab === 'pets' && <PetsScreen />}
      </main>
      {!onHome && <Dock />}
      <QuickNote />
      <BreakPrompt />
      <DeedTimerOverlay />
      <SleepReview />
      <FeedbackHost />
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
