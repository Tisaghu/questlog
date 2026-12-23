// Top-bar shortcuts: rewards waiting, search, settings. Reachable from every screen.
import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { useStore, type Tab } from '../store';
import { haptic } from '../native';
import { Sheet } from './ui';
import { useCodexAlerts } from './Gear';
import { useHomeAlerts } from './Home';
import { useTownAlerts } from './Town';
import { useWorldAlerts } from './World';
import { SettingsSheet } from '../screens/Hero';

export type Reward = { key: string; icon: string; text: string; where: string; tab: Tab; open?: string };

/** everything that's ready to collect or spend, with where to find it */
export function useRewards(): Reward[] {
  const statPoints = useStore((s) => s.hero.statPoints);
  const chests = useStore((s) => (s.hero.chests ?? []).reduce((a, x) => a + x, 0));
  const codex = useCodexAlerts();
  const town = useTownAlerts();
  const world = useWorldAlerts();
  const home = useHomeAlerts();
  const bounties = Math.max(0, world - chests - town);
  const out: Reward[] = [];
  if (statPoints) out.push({ key: 'sp', icon: '✨', text: `${statPoints} stat point${statPoints > 1 ? 's' : ''} to spend`, where: 'Hero', tab: 'hero', open: 'spend' });
  if (chests) out.push({ key: 'ch', icon: '🎁', text: `${chests} chest${chests > 1 ? 's' : ''} to open`, where: 'World → Town', tab: 'town' });
  if (bounties) out.push({ key: 'bo', icon: '🎯', text: `${bounties} bount${bounties > 1 ? 'ies' : 'y'} to claim`, where: 'World → Town', tab: 'town' });
  if (town) out.push({ key: 'tq', icon: '📜', text: `${town} town reward${town > 1 ? 's' : ''} ready`, where: 'World → Town', tab: 'town' });
  if (home) out.push({ key: 'ho', icon: '🏡', text: `${home} building${home > 1 ? 's are' : ' is'} full`, where: 'World → Home', tab: 'home' });
  if (codex) out.push({ key: 'cx', icon: '📖', text: `${codex} collection reward${codex > 1 ? 's' : ''}`, where: 'Hero → Gear', tab: 'gear' });
  return out;
}

export function RewardsSheet({ onClose }: { onClose: () => void }) {
  const list = useRewards();
  const setTab = useStore((s) => s.setTab);
  return (
    <Sheet open onClose={onClose} title="🎁 Rewards waiting">
      {!list.length && <p className="muted center">All caught up. Nothing to collect right now.</p>}
      <div className="hub-list">
        {list.map((r) => (
          <button key={r.key} className="hub-row" onClick={() => (haptic.tap(), setTab(r.tab), r.open && useStore.getState().setOpenItem(r.open), onClose())}>
            <span className="hub-icon">{r.icon}</span>
            <span className="grow">
              <b>{r.text}</b>
              <small className="muted">{r.where}</small>
            </span>
            <span className="muted">›</span>
          </button>
        ))}
      </div>
    </Sheet>
  );
}

type Hit = { key: string; icon: string; text: string; sub: string; tab: Tab; id?: string };

/** search quests, habits, notes, deeds and activities; tapping a result jumps to it */
export function SearchSheet({ onClose }: { onClose: () => void }) {
  const [q, setQ] = useState('');
  const tasks = useStore((s) => s.tasks);
  const habits = useStore((s) => s.habits);
  const notes = useStore((s) => s.notes);
  const deeds = useStore((s) => s.deeds);
  const activities = useStore((s) => s.activities);
  const setTab = useStore((s) => s.setTab);
  const hits = useMemo(() => {
    const n = q.trim().toLowerCase();
    if (n.length < 2) return [];
    const has = (t?: string) => !!t && t.toLowerCase().includes(n);
    const out: Hit[] = [];
    for (const t of tasks)
      if (has(t.title) || has(t.notes)) out.push({ key: 't' + t.id, icon: t.done ? '✅' : '📜', text: t.title, sub: t.done ? 'Done quest' : 'Quest', tab: 'tasks', id: t.id });
    for (const h of habits) if (!h.archived && has(h.name)) out.push({ key: 'h' + h.id, icon: h.emoji, text: h.name, sub: 'Habit', tab: 'habits', id: h.id });
    for (const x of notes) if (has(x.text)) out.push({ key: 'n' + x.id, icon: '💡', text: x.text.split('\n')[0].slice(0, 80), sub: 'Note', tab: 'notes', id: x.id });
    for (const d of deeds) if (has(d.text)) out.push({ key: 'd' + d.id, icon: d.emoji, text: d.text, sub: 'Deed', tab: 'good' });
    for (const a of activities) if (!a.archived && has(a.name)) out.push({ key: 'a' + a.id, icon: a.emoji, text: a.name, sub: a.kind === 'good' ? 'Timer' : 'Time sink', tab: 'track' });
    // open items before finished ones
    return out.sort((a, b) => Number(a.icon === '✅') - Number(b.icon === '✅')).slice(0, 40);
  }, [q, tasks, habits, notes, deeds, activities]);
  const go = (h: Hit) => {
    haptic.tap();
    setTab(h.tab);
    onClose();
    if (h.id) useStore.getState().setOpenItem(h.id);
  };
  return (
    <Sheet open onClose={onClose} title="🔍 Search">
      <input autoFocus className="big-input" placeholder="Quests, habits, notes, deeds…" value={q} onChange={(e) => setQ(e.target.value)} />
      {q.trim().length >= 2 && !hits.length && <p className="muted center">Nothing matches “{q.trim()}”.</p>}
      <div className="hub-list">
        {hits.map((h) => (
          <button key={h.key} className="hub-row" onClick={() => go(h)}>
            <span className="hub-icon">{h.icon}</span>
            <span className="grow">
              <b>{h.text}</b>
              <small className="muted">{h.sub}</small>
            </span>
            <span className="muted">›</span>
          </button>
        ))}
      </div>
    </Sheet>
  );
}

/** screens call this to open the item search picked, once */
export function useOpenItem(open: (id: string) => void) {
  const id = useStore((s) => s.openItem);
  useEffect(() => {
    if (!id) return;
    useStore.getState().setOpenItem(null);
    open(id);
  }, [id]);
}

/** the three round buttons on the right of the top strip */
export function TopActions() {
  const [open, setOpen] = useState<'rewards' | 'search' | 'settings' | null>(() =>
    import.meta.env.DEV && location.hash.includes('rewards') ? 'rewards' : null,
  );
  const n = useRewards().length;
  const btn = (id: typeof open, icon: string, label: string, badge = 0) => (
    <button
      className="top-act"
      aria-label={label}
      onClick={(e) => {
        e.stopPropagation();
        haptic.tap();
        setOpen(id);
      }}
    >
      {icon}
      {badge > 0 && <i className="badge">{badge}</i>}
    </button>
  );
  return (
    <div className="top-acts" onClick={(e) => e.stopPropagation()}>
      {btn('rewards', '🎁', 'Rewards waiting', n)}
      {btn('search', '🔍', 'Search')}
      {btn('settings', '⚙️', 'Settings')}
      {/* sheets go to the page root: inside the sticky header they'd sit under the bottom tab bar */}
      {open &&
        createPortal(
          <>
            {open === 'rewards' && <RewardsSheet onClose={() => setOpen(null)} />}
            {open === 'search' && <SearchSheet onClose={() => setOpen(null)} />}
            {open === 'settings' && <SettingsSheet onClose={() => setOpen(null)} />}
          </>,
          document.body,
        )}
    </div>
  );
}
