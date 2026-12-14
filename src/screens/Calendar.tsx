import { useMemo, useState } from 'react';
import { isScheduled, useStore } from '../store';
import type { Task } from '../types';
import { projected, repeatLabel } from '../recur';
import { haptic } from '../native';
import { DAY, MIN, addDays, dayKey, fmtDur, fmtTime, minutesIn, startOfDay, startOfMonth, startOfWeek } from '../time';

const WEEK = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

interface DayInfo {
  due: Task[];
  repeats: { task: Task; at: number }[];
  done: Task[];
}

export function Calendar({ onEdit }: { onEdit: (id: string) => void }) {
  const tasks = useStore((s) => s.tasks);
  const habits = useStore((s) => s.habits);
  const sessions = useStore((s) => s.sessions);
  const activities = useStore((s) => s.activities);
  const { toggleTask, toggleHabit, addTask } = useStore.getState();
  const [month, setMonth] = useState(() => startOfMonth());
  const [sel, setSel] = useState(() => startOfDay());
  const [text, setText] = useState('');
  const today = startOfDay();

  const gridStart = startOfWeek(month);
  const nextMonth = startOfMonth(addDays(month, 32));
  const gridEnd = addDays(startOfWeek(addDays(nextMonth, -1)), 7);
  const days: number[] = [];
  for (let t = gridStart; t < gridEnd; t = addDays(t, 1)) days.push(t);

  const info = useMemo(() => {
    const m = new Map<string, DayInfo>();
    const get = (t: number) => {
      const k = dayKey(t);
      if (!m.has(k)) m.set(k, { due: [], repeats: [], done: [] });
      return m.get(k)!;
    };
    for (const t of tasks) {
      if (!t.done && t.due !== undefined) get(t.due).due.push(t);
      if (t.done && t.doneAt && !t.parentId) get(t.doneAt).done.push(t);
      if (!t.done && t.repeat && !t.parentId) for (const at of projected(t, gridStart, gridEnd)) get(at).repeats.push({ task: t, at });
    }
    for (const d of m.values()) {
      d.due.sort((a, b) => a.due! - b.due!);
      d.repeats.sort((a, b) => a.at - b.at);
    }
    return m;
  }, [tasks, gridStart, gridEnd]);

  const empty: DayInfo = { due: [], repeats: [], done: [] };
  const selInfo = info.get(dayKey(sel)) ?? empty;
  const selHabits = habits.filter((h) => !h.archived && isScheduled(h, sel) && startOfDay(h.createdAt) <= sel);
  const kind = new Map(activities.map((a) => [a.id, a.kind]));
  const good = minutesIn(sessions.filter((s) => kind.get(s.activityId) === 'good'), sel, sel + DAY);
  const bad = minutesIn(sessions.filter((s) => kind.get(s.activityId) === 'bad'), sel, sel + DAY);

  const add = () => {
    if (!text.trim()) return;
    addTask(text, null, { due: sel + (23 * 60 + 59) * MIN });
    haptic.tap();
    setText('');
  };

  return (
    <>
      <div className="card cal">
        <div className="row between">
          <button className="btn tiny ghost" onClick={() => setMonth(startOfMonth(addDays(month, -1)))}>
            ◀
          </button>
          <b className="cal-title" onClick={() => (setMonth(startOfMonth()), setSel(today))}>
            {new Date(month).toLocaleDateString([], { month: 'long', year: 'numeric' })}
          </b>
          <button className="btn tiny ghost" onClick={() => setMonth(nextMonth)}>
            ▶
          </button>
        </div>
        <div className="cal-grid">
          {WEEK.map((w) => (
            <span key={w} className="cal-dow">
              {w[0]}
            </span>
          ))}
          {days.map((d) => {
            const i = info.get(dayKey(d)) ?? empty;
            const overdue = i.due.some((t) => t.due! < Date.now());
            const inMonth = d >= month && d < nextMonth;
            return (
              <button
                key={d}
                className={`cal-day ${inMonth ? '' : 'out'} ${d === today ? 'today' : ''} ${d === sel ? 'sel' : ''}`}
                onClick={() => setSel(d)}
              >
                <span className="cal-num">{new Date(d).getDate()}</span>
                <span className="cal-dots">
                  {i.due.slice(0, 3).map((t) => (
                    <i key={t.id} className={`cd ${overdue ? 'red' : 'due'}`} />
                  ))}
                  {i.repeats.slice(0, Math.max(0, 3 - i.due.length)).map((r) => (
                    <i key={r.task.id + r.at} className="cd rep" />
                  ))}
                  {i.done.length > 0 && <i className="cd done" />}
                </span>
              </button>
            );
          })}
        </div>
        <div className="cal-legend small muted">
          <span>
            <i className="cd due" /> due
          </span>
          <span>
            <i className="cd red" /> overdue
          </span>
          <span>
            <i className="cd rep" /> repeats
          </span>
          <span>
            <i className="cd done" /> done
          </span>
        </div>
      </div>

      <div className="card">
        <h3 style={{ marginTop: 0 }}>
          {sel === today ? 'Today' : new Date(sel).toLocaleDateString([], { weekday: 'long', month: 'short', day: 'numeric' })}
        </h3>
        <div className="row gap">
          <input className="grow" value={text} placeholder="Add a task due this day…" onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && add()} />
          <button className="btn primary" onClick={add} disabled={!text.trim()}>
            +
          </button>
        </div>

        {selInfo.due.map((t) => (
          <div key={t.id} className={`agenda-row ${t.due! < Date.now() ? 'overdue' : ''}`}>
            <button className={`check small ${t.difficulty}`} onClick={() => (haptic.good(), toggleTask(t.id))} />
            <span className="grow" onClick={() => onEdit(t.id)}>
              {t.parentId && <span className="muted">↳ </span>}
              {t.title}
              {t.repeat && <span className="pill purple"> 🔁 {repeatLabel(t.repeat)}</span>}
            </span>
            <span className="small muted">{fmtTime(t.due!)}</span>
          </div>
        ))}
        {selInfo.repeats.map((r) => (
          <div key={r.task.id + r.at} className="agenda-row ghost" onClick={() => onEdit(r.task.id)}>
            <span className="cd rep big" />
            <span className="grow">{r.task.title}</span>
            <span className="small muted">🔁 {fmtTime(r.at)}</span>
          </div>
        ))}
        {selInfo.done.map((t) => (
          <div key={t.id} className="agenda-row done" onClick={() => onEdit(t.id)}>
            <span className="check small on">✓</span>
            <span className="grow strike">{t.title}</span>
            <span className="small muted">{fmtTime(t.doneAt!)}</span>
          </div>
        ))}
        {selHabits.length > 0 && (
          <>
            <h3>Habits</h3>
            <div className="chips">
              {selHabits.map((h) => {
                const done = !!h.completions[dayKey(sel)];
                return (
                  <button key={h.id} className={`chip ${done ? 'good' : ''}`} disabled={sel > today} onClick={() => toggleHabit(h.id, dayKey(sel))}>
                    {done ? '✓' : '○'} {h.emoji} {h.name}
                  </button>
                );
              })}
            </div>
          </>
        )}
        {(good > 0 || bad > 0) && (
          <div className="row gap small" style={{ marginTop: 10 }}>
            <span className="good">⚔️ {fmtDur(good)} good</span>
            <span className="bad">💀 {fmtDur(bad)} time sinks</span>
          </div>
        )}
        {!selInfo.due.length && !selInfo.repeats.length && !selInfo.done.length && !selHabits.length && (
          <p className="muted small">Nothing scheduled.</p>
        )}
      </div>
    </>
  );
}
