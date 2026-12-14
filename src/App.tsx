import { useEffect } from 'react';
import { useStore, type Tab } from './store';
import { BreakPrompt, Celebration, HeroStrip, QuickNote, RunningBanner, Toasts } from './components/overlays';
import { Track } from './screens/Track';
import { DeedTimerOverlay } from './components/DeedTimer';
import { Good } from './screens/Good';
import { Tasks } from './screens/Tasks';
import { Habits } from './screens/Habits';
import { Notes } from './screens/Notes';
import { HeroScreen } from './screens/Hero';
import { Stats } from './screens/Stats';
import { haptic } from './native';
import { SleepReview, useSleepCheck } from './components/Sleep';
import { useWorldAlerts } from './components/World';
import { useCodexAlerts } from './components/Gear';

const TABS: { id: Tab; icon: string; label: string }[] = [
  { id: 'track', icon: '⏱️', label: 'Track' },
  { id: 'good', icon: '✨', label: 'Deeds' },
  { id: 'tasks', icon: '📜', label: 'Quests' },
  { id: 'habits', icon: '🔁', label: 'Habits' },
  { id: 'notes', icon: '💡', label: 'Notes' },
  { id: 'hero', icon: '🛡️', label: 'Hero' },
  { id: 'stats', icon: '📊', label: 'Stats' },
];

export function App() {
  const tab = useStore((s) => s.tab);
  const setTab = useStore((s) => s.setTab);
  const statPoints = useStore((s) => s.hero.statPoints) + useWorldAlerts() + useCodexAlerts();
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
      <main>
        {tab === 'track' && <Track />}
        {tab === 'good' && <Good />}
        {tab === 'tasks' && <Tasks />}
        {tab === 'habits' && <Habits />}
        {tab === 'notes' && <Notes />}
        {tab === 'hero' && <HeroScreen />}
        {tab === 'stats' && <Stats />}
      </main>
      <nav className="bottom-nav">
        {TABS.map((t) => (
          <button
            key={t.id}
            className={tab === t.id ? 'on' : ''}
            onClick={() => {
              haptic.tap();
              setTab(t.id);
            }}
          >
            <span className="nav-icon">
              {t.icon}
              {t.id === 'hero' && statPoints > 0 && <i className="badge">{statPoints}</i>}
              {t.id === 'tasks' && openTasks > 0 && <i className="badge red">{openTasks}</i>}
            </span>
            <span className="nav-label">{t.label}</span>
          </button>
        ))}
      </nav>
      <QuickNote />
      <BreakPrompt />
      <DeedTimerOverlay />
      <SleepReview />
      <Celebration />
      <Toasts />
    </div>
  );
}
