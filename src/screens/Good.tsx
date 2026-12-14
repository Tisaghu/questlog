import { useMemo, useState } from 'react';
import { useStore } from '../store';
import { haptic } from '../native';
import { addDays, dayKey, fmtTime, startOfDay } from '../time';
import { neglectBonus, parseDeed, parseDuration, tallyDeeds } from '../deeds';
import { AddDeedSheet, DeedEditorSheet } from '../components/DeedEditor';

export function Good() {
  return (
    <div className="screen">
      <h2 className="screen-title">✨ Deeds</h2>
      <GoodGrid />
      <Week />
      <TodayLog />
    </div>
  );
}

function Week() {
  const deedLog = useStore((s) => s.deedLog);
  const days = useMemo(() => {
    const out: { key: string; label: string; n: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = addDays(startOfDay(), -i);
      out.push({ key: dayKey(d), label: i === 0 ? 'Today' : new Date(d).toLocaleDateString(undefined, { weekday: 'short' }), n: 0 });
    }
    const idx = new Map(out.map((x, i) => [x.key, i]));
    for (const l of deedLog) {
      const i = idx.get(dayKey(l.at));
      if (i !== undefined) out[i].n++;
    }
    return out;
  }, [deedLog]);
  const max = Math.max(1, ...days.map((d) => d.n));
  const total = days.reduce((a, d) => a + d.n, 0);
  return (
    <div className="card">
      <div className="row between">
        <h3 className="gt-title">Last 7 days</h3>
        <span className="small muted">{total} total</span>
      </div>
      <div className="gt-week">
        {days.map((d) => (
          <div key={d.key} className="gt-day">
            <span className="small">{d.n || ''}</span>
            <div className="gt-bar" style={{ height: `${(d.n / max) * 60 + 4}px`, opacity: d.n ? 1 : 0.25 }} />
            <span className="small muted">{d.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function TodayLog() {
  const deedLog = useStore((s) => s.deedLog);
  const undoDeed = useStore((s) => s.undoDeed);
  const today = useMemo(() => deedLog.filter((l) => l.at >= startOfDay()).sort((a, b) => b.at - a.at), [deedLog]);
  if (!today.length) return null;
  return (
    <div className="card">
      <h3 className="gt-title">Today</h3>
      {today.map((l) => (
        <div key={l.id} className="row between gt-log">
          <span>
            {l.emoji} {l.text}
          </span>
          <span className="row gap">
            <span className="small muted">{fmtTime(l.at)}</span>
            <button className="btn tiny ghost" onClick={() => confirm(`Remove "${l.text}" at ${fmtTime(l.at)}?`) && undoDeed(l.id)}>
              ✕
            </button>
          </span>
        </div>
      ))}
    </div>
  );
}

function GoodGrid() {
  const deeds = useStore((s) => s.deeds);
  const deedLog = useStore((s) => s.deedLog);
  const quickLog = useStore((s) => s.quickLog);
  const [editing, setEditing] = useState(() => import.meta.env.DEV && location.hash.includes('deededit'));
  const [adding, setAdding] = useState(() => import.meta.env.DEV && location.hash.includes('deedadd'));
  const [bump, setBump] = useState<{ id: string; n: number } | null>(null);
  const today = useMemo(() => tallyDeeds(deedLog, startOfDay()), [deedLog]);
  const todayCount = useMemo(() => deedLog.filter((d) => d.at >= startOfDay()).length, [deedLog]);
  return (
    <div className="card good-things">
      <div className="row between">
        <div>
          <h3 className="gt-title">Tap each time you do one</h3>
          <div className="small muted">{todayCount} deed{todayCount === 1 ? '' : 's'} today · ones you haven’t done lately give bonus XP</div>
        </div>
        <button className="btn tiny ghost" onClick={() => setEditing(true)}>
          ✏️ Edit
        </button>
      </div>
      <div className="gt-grid">
        {deeds.map((d) => {
          const p = parseDeed(d.text);
          const t = today.get(p.key);
          return (
            <button
              key={d.id + (bump?.id === d.id ? bump.n : '')}
              className={`gt-btn ${t ? 'has' : ''} ${bump?.id === d.id ? 'bump' : ''}`}
              onClick={() => {
                haptic.good();
                const secs = parseDuration(d.text);
                if (secs) return useStore.getState().startDeedTimer(d, secs);
                quickLog(d);
                setBump({ id: d.id, n: (bump?.n ?? 0) + 1 });
              }}
            >
              <span className="gt-emoji">{d.emoji}</span>
              <span className="gt-name">{d.text}</span>
              {t && <span className="gt-count">{p.counted ? t.total : `×${t.times}`}</span>}
              {parseDuration(d.text) && <span className="gt-timed">⏱</span>}
              {(() => {
                const nb = neglectBonus(deedLog, d.text);
                return nb.pct > 0 && !t ? <span className="gt-bonus">+{nb.pct}% XP</span> : null;
              })()}
            </button>
          );
        })}
        <button className="gt-btn add" onClick={() => setAdding(true)}>
          <span className="gt-emoji">＋</span>
          <span className="gt-name">Add your own</span>
        </button>
      </div>
      {editing && <DeedEditorSheet onClose={() => setEditing(false)} />}
      {adding && <AddDeedSheet onClose={() => setAdding(false)} />}
    </div>
  );
}
