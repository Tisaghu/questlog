import { TimeField } from '../components/Pickers';
import { useOpenItem } from '../components/Hub';
import { useState } from 'react';
import { habitStreak, isScheduled, streakMult, useStore } from '../store';
import type { Habit } from '../types';
import { haptic } from '../native';
import { addDays, dayKey, startOfDay, startOfWeek, uid } from '../time';
import { Empty, Ring, Sheet, StatPick } from '../components/ui';
import { guessStat } from '../game';

const DOW = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const HABIT_EMOJI = ['💧', '🧘', '🏃', '📖', '🛏️', '🦷', '💊', '🥗', '✍️', '🙏', '🚿', '🌞', '🧹', '📵', '🎹', '🗣️'];

export function Habits() {
  const allHabits = useStore((s) => s.habits);
  const habits = allHabits.filter((h) => !h.archived);
  const [editing, setEditing] = useState<Habit | null>(null);
  const [detail, setDetail] = useState<string | null>(null);
  useOpenItem(setDetail);
  const today = startOfDay();
  const dueToday = habits.filter((h) => isScheduled(h, today));
  const doneToday = dueToday.filter((h) => h.completions[dayKey(today)]).length;
  // completed habits leave the list (after a short moment to see the check) and come back tomorrow
  const [fading, setFading] = useState<string[]>([]);
  const [showDone, setShowDone] = useState(false);
  const isDone = (h: Habit) => !!h.completions[dayKey(today)];
  const open = habits.filter((h) => !isDone(h) || fading.includes(h.id));
  const finished = habits.filter((h) => isDone(h) && !fading.includes(h.id));
  const onDone = (id: string) => {
    setFading((f) => [...f, id]);
    setTimeout(() => setFading((f) => f.filter((x) => x !== id)), 900);
  };
  const blank = (): Habit => ({ id: uid(), name: '', emoji: '💧', days: [], completions: {}, createdAt: Date.now(), bestStreak: 0 });

  return (
    <div className="screen">
      <div className="habit-header">
        <Ring value={doneToday} max={dueToday.length || 1} size={78} stroke={8} color={doneToday === dueToday.length && dueToday.length ? '#22c55e' : '#8b5cf6'}>
          <b>
            {doneToday}/{dueToday.length}
          </b>
        </Ring>
        <div>
          <h2>Daily habits</h2>
          <div className="muted small">
            {dueToday.length === 0 ? 'Nothing scheduled today' : doneToday === dueToday.length ? '🎉 All done today!' : `${dueToday.length - doneToday} left today${dueToday.length >= 2 ? ` · finish all for +${15 + dueToday.length * 10} bonus XP` : ''}`}
          </div>
        </div>
        <button className="btn primary" onClick={() => setEditing(blank())}>
          + New
        </button>
      </div>
      {habits.length === 0 && (
        <Empty icon="🌱" text="Build a habit. Small daily wins compound.">
          <button className="btn primary" onClick={() => setEditing(blank())}>
            Create your first habit
          </button>
        </Empty>
      )}
      {open.map((h) => (
        <HabitCard key={h.id} h={h} fading={fading.includes(h.id)} onDone={() => onDone(h.id)} onOpen={() => setDetail(h.id)} />
      ))}
      {finished.length > 0 && (
        <>
          <button className="btn ghost done-toggle" onClick={() => setShowDone((v) => !v)}>
            ✓ Done today ({finished.length}) {showDone ? '▴' : '▾'}
          </button>
          {showDone && finished.map((h) => <HabitCard key={h.id} h={h} onOpen={() => setDetail(h.id)} />)}
        </>
      )}
      {editing && <HabitEditor initial={editing} onClose={() => setEditing(null)} />}
      {detail && <HabitDetail id={detail} onClose={() => setDetail(null)} onEdit={(h) => (setDetail(null), setEditing(h))} />}
    </div>
  );
}

function HabitCard({ h, onOpen, onDone, fading }: { h: Habit; onOpen: () => void; onDone?: () => void; fading?: boolean }) {
  const toggle = useStore((s) => s.toggleHabit);
  const [pop, setPop] = useState(false);
  const today = startOfDay();
  const k = dayKey(today);
  const done = !!h.completions[k];
  const scheduled = isScheduled(h, today);
  const streak = habitStreak(h);
  const week = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6));
  const tap = () => {
    if (!done) {
      setPop(true);
      haptic.good();
      setTimeout(() => setPop(false), 700);
      onDone?.();
    } else haptic.tap();
    toggle(h.id);
  };
  return (
    <div className={`habit-card ${done ? 'done' : ''} ${!scheduled ? 'off' : ''} ${fading ? 'leaving' : ''}`}>
      <div className="habit-info" onClick={onOpen}>
        <div className="habit-name">
          <span className="habit-emoji">{h.emoji}</span> {h.name}
        </div>
        <div className="habit-week">
          {week.map((d) => {
            const dk = dayKey(d);
            const c = h.completions[dk];
            const sch = isScheduled(h, d);
            return (
              <span
                key={dk}
                className={`dot ${c ? 'on' : sch && d < today ? 'miss' : ''} ${d === today ? 'today' : ''} ${!sch ? 'rest' : ''}`}
                onClick={(e) => {
                  e.stopPropagation();
                  if (d !== today) toggle(h.id, dk);
                }}
              >
                {DOW[new Date(d).getDay()]}
              </span>
            );
          })}
        </div>
      </div>
      <div className="habit-side">
        <div className={`streak ${streak >= 7 ? 'hot' : ''}`}>
          🔥 {streak}
          {streak > 0 && <small>x{streakMult(streak).toFixed(2)}</small>}
        </div>
        <button className={`habit-check ${done ? 'on' : ''} ${pop ? 'pop' : ''}`} onClick={tap}>
          {done ? '✓' : scheduled ? '' : '·'}
        </button>
      </div>
    </div>
  );
}

function HabitDetail({ id, onClose, onEdit }: { id: string; onClose: () => void; onEdit: (h: Habit) => void }) {
  const h = useStore((s) => s.habits.find((x) => x.id === id));
  const toggle = useStore((s) => s.toggleHabit);
  if (!h) return null;
  const weeks = 12;
  const start = addDays(startOfWeek(), -(weeks - 1) * 7);
  const total = Object.keys(h.completions).length;
  const streak = habitStreak(h);
  let scheduled = 0;
  let hit = 0;
  for (let t = Math.max(start, startOfDay(h.createdAt)); t <= startOfDay(); t = addDays(t, 1)) {
    if (!isScheduled(h, t)) continue;
    scheduled++;
    if (h.completions[dayKey(t)]) hit++;
  }
  return (
    <Sheet open onClose={onClose} title={`${h.emoji} ${h.name}`}>
      <div className="stat-grid">
        <div className="stat">
          <div className="stat-v">🔥 {streak}</div>
          <div className="small muted">Current streak</div>
        </div>
        <div className="stat">
          <div className="stat-v">🏆 {Math.max(h.bestStreak, streak)}</div>
          <div className="small muted">Best streak</div>
        </div>
        <div className="stat">
          <div className="stat-v">{total}</div>
          <div className="small muted">Total check-ins</div>
        </div>
        <div className="stat">
          <div className="stat-v">{scheduled ? Math.round((hit / scheduled) * 100) : 0}%</div>
          <div className="small muted">12-week rate</div>
        </div>
      </div>
      <div className="heatmap">
        {Array.from({ length: weeks }, (_, w) => (
          <div key={w} className="heat-col">
            {Array.from({ length: 7 }, (_, d) => {
              const t = addDays(start, w * 7 + d);
              const k = dayKey(t);
              const future = t > startOfDay();
              return (
                <span
                  key={d}
                  className={`heat ${h.completions[k] ? 'on' : ''} ${future ? 'future' : ''} ${!isScheduled(h, t) ? 'rest' : ''}`}
                  onClick={() => !future && toggle(h.id, k)}
                />
              );
            })}
          </div>
        ))}
      </div>
      <p className="small muted">Tap a square to fix a past day.</p>
      <button className="btn ghost" onClick={() => onEdit(h)}>
        ✏️ Edit habit
      </button>
    </Sheet>
  );
}

function HabitEditor({ initial, onClose }: { initial: Habit; onClose: () => void }) {
  const [h, setH] = useState(initial);
  const exists = useStore((s) => s.habits.some((x) => x.id === initial.id));
  const { saveHabit, deleteHabit } = useStore.getState();
  const up = (p: Partial<Habit>) => setH((x) => ({ ...x, ...p }));
  const toggleDay = (d: number) => up({ days: h.days.includes(d) ? h.days.filter((x) => x !== d) : [...h.days, d].sort() });
  return (
    <Sheet open onClose={onClose} title={exists ? 'Edit habit' : 'New habit'}>
      <label className="field">
        <span>Habit</span>
        <input value={h.name} autoFocus={!exists} placeholder="e.g. Drink 2L water" onChange={(e) => up({ name: e.target.value })} />
      </label>
      <div className="emoji-pick">
        {HABIT_EMOJI.map((e) => (
          <button key={e} className={h.emoji === e ? 'on' : ''} onClick={() => up({ emoji: e })}>
            {e}
          </button>
        ))}
        <input className="emoji-input" value={h.emoji} onChange={(e) => up({ emoji: e.target.value.slice(0, 4) })} />
      </div>
      <h3>Repeat</h3>
      <div className="chips">
        <button className={`chip ${h.days.length === 0 ? 'on' : ''}`} onClick={() => up({ days: [] })}>
          Every day
        </button>
        {DOW.map((d, i) => (
          <button key={i} className={`chip round ${h.days.includes(i) ? 'on' : ''}`} onClick={() => toggleDay(i)}>
            {d}
          </button>
        ))}
      </div>
      <StatPick value={h.stat} auto={guessStat(h.name, 'VIT')} onChange={(stat) => up({ stat })} />
      <label className="field">
        <span>Reminder time (optional)</span>
        <TimeField value={h.remindTime} onChange={(remindTime) => up({ remindTime })} placeholder="No reminder" title="🔔 Reminder time" clearable />
      </label>
      <button
        className="btn big primary"
        disabled={!h.name.trim()}
        onClick={() => {
          saveHabit({ ...h, name: h.name.trim() });
          onClose();
        }}
      >
        Save
      </button>
      {exists && (
        <button className="btn ghost danger-text" onClick={() => confirm(`Delete ${h.name}?`) && (deleteHabit(h.id), onClose())}>
          Delete habit
        </button>
      )}
    </Sheet>
  );
}
