// The phone-style home screen: a few widgets over a grid of every page, plus the dock shown inside pages.
import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { OLD_PAGES, useStore, type Tab } from '../store';
import { haptic } from '../native';
import { addDays, fmtClock, fmtTime, startOfDay } from '../time';
import { titleFor, xpToNext } from '../game';
import { Bar, useNow } from './ui';
import { RewardsSheet, TopActions, useRewards } from './Hub';
import { useCodexAlerts, useGearUpgrades } from './Gear';
import { useHomeAlerts } from './Home';
import { useWorldAlerts } from './World';
import { UpdateCard } from './Updates';

export type PageTab = Exclude<Tab, 'launcher'>;
type App = { id: PageTab; emoji: string; label: string; bg: string };

export const APPS: App[] = [
  { id: 'track', emoji: '⏱️', label: 'Timers', bg: '#2f9e6e' },
  { id: 'good', emoji: '✨', label: 'Deeds', bg: '#b8860b' },
  { id: 'tasks', emoji: '📜', label: 'Quests', bg: '#b4532a' },
  { id: 'habits', emoji: '🔁', label: 'Habits', bg: '#2b7fc4' },
  { id: 'notes', emoji: '💡', label: 'Notes', bg: '#a8871c' },
  { id: 'hero', emoji: '🛡️', label: 'Hero', bg: '#7c4ddb' },
  { id: 'gear', emoji: '🎒', label: 'Gear', bg: '#8a5a3c' },
  { id: 'trophies', emoji: '🏆', label: 'Trophies', bg: '#9c6f12' },
  { id: 'fight', emoji: '⚔️', label: 'Fight', bg: '#b3263a' },
  { id: 'town', emoji: '🏘️', label: 'Town', bg: '#3d6b8f' },
  { id: 'home', emoji: '🏡', label: 'Home', bg: '#4f8a3a' },
  { id: 'stats', emoji: '📊', label: 'Stats', bg: '#3b5bdb' },
  { id: 'armory', emoji: '🗡️', label: 'Armory', bg: '#6b7280' },
  { id: 'shop', emoji: '🏪', label: 'Shop', bg: '#c2410c' },
  { id: 'pets', emoji: '🐾', label: 'Pets', bg: '#0f766e' },
];
const byId = new Map(APPS.map((a) => [a.id, a]));
/** how many icons from the top of the home screen also sit in the dock */
export const DOCK_SIZE = 4;

/** the user's icon order: saved order first, then any page it doesn't know yet */
export function useAppOrder(): App[] {
  const saved = useStore((s) => s.settings.appOrder);
  return useMemo(() => {
    const ids = (saved ?? []).filter((id): id is PageTab => byId.has(id as PageTab));
    for (const a of APPS) if (!ids.includes(a.id)) ids.push(a.id);
    return ids.map((id) => byId.get(id)!);
  }, [saved]);
}

/** red numbers and 'new' dots per page */
export function useAppBadges(): { count: Partial<Record<PageTab, number>>; isNew: (t: PageTab) => boolean } {
  const statPoints = useStore((s) => s.hero.statPoints);
  const codex = useCodexAlerts();
  const ups = useGearUpgrades();
  const world = useWorldAlerts();
  const home = useHomeAlerts();
  const overdue = useStore((s) => s.tasks.filter((t) => !t.done && !t.parentId && t.due !== undefined && t.due < Date.now()).length);
  const seen = useStore((s) => s.settings.seen) ?? OLD_PAGES;
  return { count: { hero: statPoints, gear: codex + ups, town: world, home, tasks: overdue }, isNew: (t) => !seen.includes(t) };
}

function Icon({ app, badge, fresh, size = 60 }: { app: App; badge?: number; fresh?: boolean; size?: number }) {
  return (
    <span className="app-icon" style={{ background: app.bg, width: size, height: size }}>
      <span className="app-emoji" style={{ fontSize: size * 0.48 }}>
        {app.emoji}
      </span>
      {badge ? <i className="app-badge">{badge}</i> : fresh ? <i className="app-new" /> : null}
    </span>
  );
}

/** inside a page: the way back to the home screen plus the first few icons */
export function Dock() {
  const tab = useStore((s) => s.tab);
  const setTab = useStore((s) => s.setTab);
  const order = useAppOrder();
  const { count, isNew } = useAppBadges();
  return (
    <nav className="dock">
      <button onClick={() => (haptic.tap(), setTab('launcher'))} aria-label="All apps">
        <span className="app-icon all-apps">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <rect x="4" y="4" width="6" height="6" rx="1.5" />
            <rect x="14" y="4" width="6" height="6" rx="1.5" />
            <rect x="4" y="14" width="6" height="6" rx="1.5" />
            <rect x="14" y="14" width="6" height="6" rx="1.5" />
          </svg>
        </span>
        <span className="dock-label">All apps</span>
      </button>
      {order.slice(0, DOCK_SIZE).map((a) => (
        <button key={a.id} className={tab === a.id ? 'on' : ''} onClick={() => (haptic.tap(), setTab(a.id))}>
          <Icon app={a} badge={count[a.id]} fresh={isNew(a.id)} size={44} />
          <span className="dock-label">{a.label}</span>
        </button>
      ))}
    </nav>
  );
}

function HeroWidget() {
  const hero = useStore((s) => s.hero);
  const setTab = useStore((s) => s.setTab);
  const need = xpToNext(hero.level);
  return (
    <button className="widget hero-widget" onClick={() => (haptic.tap(), setTab('hero'))}>
      <span className="lvl-badge">{hero.level}</span>
      <span className="grow hero-widget-main">
        <span className="row between">
          <b>
            {hero.name} <span className="muted small">· {titleFor(hero.level)}</span>
          </b>
          <span className="gold-pill">🪙 {hero.gold}</span>
        </span>
        <Bar value={hero.xp} max={need} color="linear-gradient(90deg,#8b5cf6,#ec4899)" height={7} />
        <span className="small muted">
          {hero.xp} / {need} XP to level {hero.level + 1}
        </span>
      </span>
    </button>
  );
}

function TimerWidget() {
  const running = useStore((s) => s.running);
  const activities = useStore((s) => s.activities);
  const breaks = useStore((s) => s.breaks);
  const setTab = useStore((s) => s.setTab);
  const now = useNow();
  const r = running[0];
  const a = r && activities.find((x) => x.id === r.activityId);
  const brk = breaks[0];
  return (
    <button className={`widget timer-widget ${a ? 'live' : ''}`} onClick={() => (haptic.tap(), setTab('track'))}>
      {a ? (
        <>
          <span className="widget-kicker">Running{running.length > 1 ? ` · ${running.length} timers` : ''}</span>
          <span className="widget-big">{fmtClock(now - r.start)}</span>
          <span className="widget-sub">
            {a.emoji} {a.name}
          </span>
        </>
      ) : brk && (brk.fired || brk.endsAt <= now) ? (
        <>
          <span className="widget-kicker">Break timer</span>
          <span className="widget-big">⏰</span>
          <span className="widget-sub">Break time! Tap to do a deed</span>
        </>
      ) : brk ? (
        <>
          <span className="widget-kicker">Break timer</span>
          <span className="widget-big">{fmtClock(Math.max(0, brk.endsAt - now))}</span>
          <span className="widget-sub">until your break</span>
        </>
      ) : (
        <>
          <span className="widget-kicker">Timers</span>
          <span className="widget-big">⏱️</span>
          <span className="widget-sub">Nothing running. Tap to start one</span>
        </>
      )}
    </button>
  );
}

function RewardsWidget() {
  const list = useRewards();
  const [open, setOpen] = useState(false);
  return (
    <>
      <button className={`widget rewards-widget ${list.length ? 'has' : ''}`} onClick={() => (haptic.tap(), setOpen(true))}>
        <span className="widget-kicker">Rewards waiting</span>
        <span className="widget-big">{list.length || '🎁'}</span>
        <span className="widget-sub">{list.length ? list.map((r) => r.text).slice(0, 2).join(', ') : 'All caught up'}</span>
      </button>
      {open && createPortal(<RewardsSheet onClose={() => setOpen(false)} />, document.body)}
    </>
  );
}

function QuestsWidget() {
  const tasks = useStore((s) => s.tasks);
  const setTab = useStore((s) => s.setTab);
  const end = addDays(startOfDay(), 1);
  const due = tasks.filter((t) => !t.done && !t.parentId && t.due !== undefined && t.due < end).sort((a, b) => a.due! - b.due!);
  const next = due.find((t) => t.due! >= Date.now()) ?? due[0];
  return (
    <button className="widget quests-widget" onClick={() => (haptic.tap(), setTab('tasks'))}>
      {due.length ? (
        <>
          <span>
            <b>
              {due.length} quest{due.length > 1 ? 's' : ''}
            </b>{' '}
            due today
          </span>
          {next && (
            <span className="muted small ellipsis">
              Next: {next.title}
              {new Date(next.due!).getHours() || new Date(next.due!).getMinutes() ? `, ${fmtTime(next.due!)}` : ''}
            </span>
          )}
        </>
      ) : (
        <span>
          <b>No quests due today</b> <span className="muted small">· tap to plan one</span>
        </span>
      )}
    </button>
  );
}

/** long-press an icon to start arranging; drag to move; Done to finish */
function AppGrid() {
  const order = useAppOrder();
  const setTab = useStore((s) => s.setTab);
  const { count, isNew } = useAppBadges();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<PageTab[] | null>(null);
  const [dragId, setDragId] = useState<PageTab | null>(null);
  const press = useRef<{ t: number; x: number; y: number; id: PageTab } | null>(null);
  const grid = useRef<HTMLDivElement>(null);
  // a short press counts as a tap; the page opens on the click that follows, so that click is used up
  // here instead of landing on whatever the new page draws under the finger (a habit's checkbox)
  const tapped = useRef<PageTab | null>(null);
  const ids = draft ?? order.map((a) => a.id);

  const save = (next: PageTab[]) => useStore.setState((s) => ({ settings: { ...s.settings, appOrder: next } }));
  const finish = () => {
    if (draft) save(draft);
    setDraft(null);
    setEditing(false);
    setDragId(null);
  };
  useEffect(() => () => {
    if (press.current) clearTimeout(press.current.t);
  }, []);

  const startEdit = (id: PageTab) => {
    haptic.good();
    setEditing(true);
    setDraft(order.map((a) => a.id));
    setDragId(id);
  };
  const onDown = (e: React.PointerEvent, id: PageTab) => {
    if (editing) {
      setDragId(id);
      setDraft(ids);
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      return;
    }
    const t = window.setTimeout(() => {
      press.current = null;
      startEdit(id);
    }, 450);
    press.current = { t, x: e.clientX, y: e.clientY, id };
  };
  const onMove = (e: React.PointerEvent) => {
    const p = press.current;
    if (p && Math.hypot(e.clientX - p.x, e.clientY - p.y) > 10) {
      clearTimeout(p.t);
      press.current = null;
    }
    if (!editing || !dragId || !grid.current) return;
    // which cell is under the finger?
    const cells = [...grid.current.querySelectorAll<HTMLElement>('[data-app]')];
    const over = cells.find((c) => {
      const r = c.getBoundingClientRect();
      return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
    });
    const target = over?.dataset.app as PageTab | undefined;
    if (!target || target === dragId) return;
    const next = ids.filter((x) => x !== dragId);
    next.splice(ids.indexOf(target), 0, dragId);
    haptic.tap();
    setDraft(next);
  };
  const onUp = (id: PageTab) => {
    const p = press.current;
    tapped.current = p && !editing ? id : null;
    if (p) {
      clearTimeout(p.t);
      press.current = null;
    }
    setDragId(null);
  };
  const onClick = (id: PageTab) => {
    if (tapped.current !== id) return;
    tapped.current = null;
    haptic.tap();
    setTab(id);
  };

  return (
    <>
      <div className={`app-grid ${editing ? 'arranging' : ''}`} ref={grid} data-noswipe>
        {ids.map((id, i) => {
          const a = byId.get(id)!;
          return (
            <button
              key={id}
              data-app={id}
              className={`app-cell ${dragId === id ? 'dragging' : ''} ${editing && i < DOCK_SIZE ? 'in-dock' : ''}`}
              aria-label={a.label}
              onPointerDown={(e) => onDown(e, id)}
              onPointerMove={onMove}
              onPointerUp={() => onUp(id)}
              onClick={() => onClick(id)}
              onPointerCancel={() => (press.current && clearTimeout(press.current.t), (press.current = null), setDragId(null))}
              onContextMenu={(e) => e.preventDefault()}
            >
              <Icon app={a} badge={count[id]} fresh={isNew(id)} />
              <span className="app-label">{a.label}</span>
            </button>
          );
        })}
      </div>
      {editing ? (
        <div className="arrange-bar">
          <span className="small muted">Drag icons to move them. The first {DOCK_SIZE} are also your dock.</span>
          <button className="btn primary" onClick={finish}>
            Done
          </button>
        </div>
      ) : (
        <div className="hint">Hold an icon to rearrange</div>
      )}
    </>
  );
}

export function Launcher() {
  const today = new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });
  return (
    <div className="screen launcher">
      <div className="row between launcher-top">
        <h1 className="launcher-date">{today}</h1>
        <TopActions />
      </div>
      <UpdateCard />
      <HeroWidget />
      <div className="widget-row">
        <TimerWidget />
        <RewardsWidget />
      </div>
      <QuestsWidget />
      <AppGrid />
    </div>
  );
}
