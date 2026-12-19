import { useMemo, useRef, useState, type ReactNode } from 'react';
import { RewardsSheet, useRewards } from '../components/Hub';
import { BANK_RATE, isScheduled, todayLimit, useStore } from '../store';
import type { Activity, StatKey } from '../types';
import { ACTIVITY_COLORS, STAT_INFO, daysInMonth, monthlyGoal, weeklyGoal } from '../game';
import { haptic } from '../native';
import { DAY, MIN, addDays, dayKey, fmtClock, fmtDateTime, fmtDur, fmtTime, minutesByDay, minutesIn, startOfDay, startOfMonth, startOfWeek, uid } from '../time';
import { Bar, Chips, Ring, Sheet, useNow } from '../components/ui';
import { AppLinkField, UsageAccessWarning } from '../components/AppLinker';
import { SleepCard } from '../components/Sleep';
import { StopOnAppsField } from '../components/AppLinker';
import { PcLiveRow } from '../components/PcLink';
import { PinCard } from '../components/Pin';
import { compare, dataStart, dayStreak, diffText, toneIcon, withRunning } from '../insights';

function useLongPress(onLong: () => void, onTap: () => void) {
  const t = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const fired = useRef(false);
  const start = useRef<{ x: number; y: number } | null>(null);
  const cancel = () => {
    clearTimeout(t.current);
    start.current = null;
  };
  return {
    onPointerDown: (e: React.PointerEvent) => {
      fired.current = false;
      start.current = { x: e.clientX, y: e.clientY };
      clearTimeout(t.current);
      t.current = setTimeout(() => {
        fired.current = true;
        haptic.heavy();
        onLong();
      }, 450);
    },
    // a little finger wobble is fine; only a real drag/scroll cancels
    onPointerMove: (e: React.PointerEvent) => {
      if (start.current && Math.hypot(e.clientX - start.current.x, e.clientY - start.current.y) > 14) cancel();
    },
    onPointerUp: () => {
      const wasDown = !!start.current;
      cancel();
      if (wasDown && !fired.current) onTap();
    },
    onPointerCancel: cancel,
    onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
  };
}

function ActivityTile({ a, onOpen }: { a: Activity; onOpen: () => void }) {
  const running = useStore((s) => s.running.find((r) => r.activityId === a.id));
  const sessions = useStore((s) => s.sessions);
  const toggle = useStore((s) => s.toggleTimer);
  const now = useNow(running ? 1000 : 30000);
  const t0 = startOfDay();
  const logged = useMemo(() => minutesIn(sessions, t0, t0 + DAY, a.id), [sessions, a.id, t0]);
  const live = running ? Math.max(0, ((running.stopAt ?? now) - Math.max(running.start, t0)) / MIN) : 0;
  const today = logged + live;
  const boosts = useStore((s) => s.limitBoosts);
  const target = a.kind === 'bad' ? todayLimit({ limitBoosts: boosts }, a) : (a.dailyTarget ?? 0);
  const press = useLongPress(onOpen, () => {
    if (running) haptic.tap();
    else a.kind === 'good' ? haptic.good() : haptic.tap();
    toggle(a.id);
  });
  const over = a.kind === 'bad' && target && today > target;
  const streak = useMemo(() => (a.kind === 'good' ? dayStreak(sessions, a) : { n: 0, today: false }), [sessions, a]);
  return (
    <button className={`tile ${a.kind} ${running ? 'running' : ''} ${over ? 'over' : ''}`} style={{ ['--c' as string]: a.color }} {...press}>
      <Ring value={today} max={target || 1} color={a.kind === 'bad' ? (over ? '#ef4444' : '#f97316') : a.color} size={58} stroke={5}>
        <span className="tile-emoji">{a.emoji}</span>
      </Ring>
      {streak.n >= 2 && (
        <span className={`tile-streak ${streak.today ? '' : 'at-risk'}`} title={streak.today ? `${streak.n} days in a row` : `${streak.n}-day streak: keep it alive today`}>
          🔥{streak.n}
        </span>
      )}
      <div className="tile-name">{a.name}</div>
      {running ? (
        <div className="tile-clock">{fmtClock((running.stopAt ?? now) - running.start)}</div>
      ) : (
        <div className="tile-sub">
          {fmtDur(today)}
          {target ? ` / ${fmtDur(target)}` : ''}
        </div>
      )}
      <div className="tile-state">{running?.stopAt ? '⏸ review' : running ? '■ tap to stop' : '▶ tap to start'}</div>
      <span
        className="tile-more"
        aria-label="More"
        onPointerDown={(e) => e.stopPropagation()}
        onPointerMove={(e) => e.stopPropagation()}
        onPointerUp={(e) => e.stopPropagation()}
        onClick={(e) => {
          // on click, not pointer-up: the click that follows would otherwise land on the sheet it opens
          e.stopPropagation();
          haptic.tap();
          onOpen();
        }}
      >
        <span>⋯</span>
      </span>
    </button>
  );
}

export function Track() {
  const activities = useStore((s) => s.activities);
  const [detail, setDetail] = useState<string | null>(null);
  const [editing, setEditing] = useState<Activity | null>(() => (import.meta.env.DEV && location.hash.includes('actedit') ? (location.hash.includes('actbad') ? useStore.getState().activities.find((x) => x.kind === 'bad')! : useStore.getState().activities[0]) : null));
  const list = activities.filter((a) => !a.archived).sort((a, b) => a.order - b.order);
  const good = list.filter((a) => a.kind === 'good');
  const bad = list.filter((a) => a.kind === 'bad');
  const newActivity = (kind: 'good' | 'bad'): Activity => ({
    id: uid(),
    name: '',
    emoji: kind === 'good' ? '⭐' : '⚠️',
    color: kind === 'good' ? '#22c55e' : '#ef4444',
    kind,
    stat: kind === 'good' ? 'STR' : 'VIT',
    maxMin: 120,
    order: activities.length,
  });

  return (
    <div className="screen">
      <UsageAccessWarning />
      <PcLiveRow />
      <TodaySummary />
      <PinCard />
      <div className="section-head">
        <h2>⚔️ Good quests</h2>
        <button className="btn tiny ghost" onClick={() => setEditing(newActivity('good'))}>
          + Add
        </button>
      </div>
      <div className="tiles">
        {good.map((a) => (
          <ActivityTile key={a.id} a={a} onOpen={() => setDetail(a.id)} />
        ))}
      </div>

      <BreakCard />

      <div className="section-head">
        <h2>💀 Time sinks</h2>
        <button className="btn tiny ghost" onClick={() => setEditing(newActivity('bad'))}>
          + Add
        </button>
      </div>
      <div className="tiles">
        {bad.map((a) => (
          <ActivityTile key={a.id} a={a} onOpen={() => setDetail(a.id)} />
        ))}
      </div>
      <p className="hint">Tap to start or stop · long-press or ⋯ for stats, manual logging and history</p>

      <VsUsual />
      <SleepCard />
      <TimeBank />

      {detail && (
        <ActivityDetail
          id={detail}
          onClose={() => setDetail(null)}
          onEdit={(a) => {
            setDetail(null);
            setEditing(a);
          }}
        />
      )}
      {editing && <ActivityEditor initial={editing} onClose={() => setEditing(null)} />}
    </div>
  );
}

function TodaySummary() {
  const sessions = useStore((s) => s.sessions);
  const activities = useStore((s) => s.activities);
  const xpByDay = useStore((s) => s.xpByDay);
  const running = useStore((s) => s.running);
  const now = useNow(15000);
  const t0 = startOfDay();
  const kind = new Map(activities.map((a) => [a.id, a.kind]));
  let good = 0;
  let bad = 0;
  for (const s of sessions) {
    const m = minutesIn([s], t0, t0 + DAY);
    if (!m) continue;
    if (kind.get(s.activityId) === 'good') good += m;
    else bad += m;
  }
  for (const r of running) {
    const m = Math.max(0, ((r.stopAt ?? now) - Math.max(r.start, t0)) / MIN);
    if (kind.get(r.activityId) === 'good') good += m;
    else bad += m;
  }
  return (
    <div className="card today-hub">
      <div className="today-card">
        <div>
          <div className="big-num good">{fmtDur(good)}</div>
          <div className="small">good today</div>
        </div>
        <div>
          <div className="big-num bad">{fmtDur(bad)}</div>
          <div className="small">wasted today</div>
        </div>
        <div>
          <div className="big-num xp">{xpByDay[dayKey()] ?? 0}</div>
          <div className="small">XP today</div>
        </div>
      </div>
      <TodayNext />
    </div>
  );
}

/** what's next today: restart your last timer, the next due quest, habits left, rewards to collect */
function TodayNext() {
  const sessions = useStore((s) => s.sessions);
  const activities = useStore((s) => s.activities);
  const running = useStore((s) => s.running);
  const tasks = useStore((s) => s.tasks);
  const habits = useStore((s) => s.habits);
  const { setTab, setOpenItem, startTimer } = useStore.getState();
  const rewards = useRewards();
  const [showRewards, setShowRewards] = useState(false);
  const now = useNow(60_000);
  const t0 = startOfDay(now);
  // the good activity you timed most recently (not one that's running)
  const last = useMemo(() => {
    for (let i = sessions.length - 1; i >= 0; i--) {
      const a = activities.find((x) => x.id === sessions[i].activityId);
      if (a && a.kind === 'good' && !a.archived) return a;
    }
  }, [sessions, activities]);
  const again = last && !running.some((r) => r.activityId === last.id) ? last : undefined;
  const next = tasks
    .filter((t) => !t.done && !t.parentId && t.due !== undefined && t.due < t0 + DAY)
    .sort((a, b) => a.due! - b.due!)[0];
  const todays = habits.filter((h) => !h.archived && isScheduled(h, now));
  const left = todays.filter((h) => !h.completions[dayKey(now)]).length;
  const rows: ReactNode[] = [];
  if (again)
    rows.push(
      <button key="again" className="today-row" onClick={() => (haptic.good(), startTimer(again.id))}>
        <span>▶</span>
        <span className="grow">
          Start <b>{again.emoji} {again.name}</b> again
        </span>
      </button>,
    );
  if (next)
    rows.push(
      <button key="quest" className="today-row" onClick={() => (haptic.tap(), setTab('tasks'), setOpenItem(next.id))}>
        <span>📜</span>
        <span className="grow ellipsis">
          <b>{next.title}</b>
        </span>
        <span className={`small ${next.due! < now ? 'danger-text' : 'muted'}`}>{next.due! < now ? 'overdue' : fmtTime(next.due!)}</span>
      </button>,
    );
  if (todays.length)
    rows.push(
      <button key="habits" className="today-row" onClick={() => (haptic.tap(), setTab('habits'))}>
        <span>{left ? '🔁' : '✅'}</span>
        <span className="grow">{left ? `${left} habit${left > 1 ? 's' : ''} left today` : 'All habits done today'}</span>
        <span className="muted">›</span>
      </button>,
    );
  if (rewards.length)
    rows.push(
      <button key="rewards" className="today-row gold" onClick={() => (haptic.tap(), setShowRewards(true))}>
        <span>🎁</span>
        <span className="grow">
          {rewards.length === 1 ? rewards[0].text : `${rewards.length} kinds of rewards waiting`}
        </span>
        <span className="muted">›</span>
      </button>,
    );
  if (!rows.length) return null;
  return (
    <div className="today-next">
      {rows}
      {showRewards && <RewardsSheet onClose={() => setShowRewards(false)} />}
    </div>
  );
}

function BreakCard() {
  const breaks = useStore((s) => s.breaks);
  const lastMin = useStore((s) => s.lastBreakMin);
  const activities = useStore((s) => s.activities);
  const deedLog = useStore((s) => s.deedLog);
  const { startBreak, cancelBreak, setBreakPrompt } = useStore.getState();
  const [open, setOpen] = useState(false);
  const [mins, setMins] = useState(lastMin);
  const [link, setLink] = useState<string>('');
  const [repeat, setRepeat] = useState(true);
  const now = useNow(1000);
  const todayDeeds = deedLog.filter((d) => d.at >= startOfDay()).length;
  const bad = activities.filter((a) => !a.archived && a.kind === 'bad');

  return (
    <div className="card break-card">
      <div className="row between">
        <div>
          <h3>⏰ Break timer</h3>
          <div className="small muted">
            {todayDeeds} deed{todayDeeds === 1 ? '' : 's'} today
          </div>
        </div>
        {!breaks.length && (
          <button className="btn primary" onClick={() => setOpen(true)}>
            Start
          </button>
        )}
      </div>
      {breaks.map((b) => {
        const a = activities.find((x) => x.id === b.linkedActivityId);
        const left = b.endsAt - now;
        return (
          <div key={b.id} className="break-active">
            <Bar value={now - b.startedAt} max={b.endsAt - b.startedAt} color="linear-gradient(90deg,#f59e0b,#ef4444)" height={10} />
            <div className="row between">
              <span className="break-clock">{b.fired ? 'Time’s up!' : fmtClock(left)}</span>
              <span className="small muted">
                {b.durationMin}m{a ? ` · ${a.emoji} ${a.name}` : ''}
                {b.repeat ? ' · 🔁' : ''}
              </span>
              <span className="row gap">
                {b.fired && (
                  <button className="btn tiny primary" onClick={() => setBreakPrompt(b.id)}>
                    Log deed
                  </button>
                )}
                <button className="btn tiny ghost danger-text" onClick={() => cancelBreak(b.id)}>
                  ✕ Cancel
                </button>
              </span>
            </div>
          </div>
        );
      })}
      {breaks.length > 0 && (
        <button className="btn tiny ghost" style={{ marginTop: 8 }} onClick={() => setOpen(true)}>
          + another timer
        </button>
      )}
      <Sheet open={open} onClose={() => setOpen(false)} title="Break timer">
        <p className="muted">When it goes off, stop and do a deed.</p>
        <Chips
          options={[5, 10, 15, 20, 30, 45, 60].map((m) => ({ value: m, label: `${m}m` }))}
          value={mins}
          onChange={setMins}
        />
        <label className="field">
          <span>Custom minutes</span>
          <input type="number" inputMode="numeric" value={mins} onChange={(e) => setMins(Math.max(1, Number(e.target.value)))} />
        </label>
        <label className="field">
          <span>Also start tracking</span>
          <select value={link} onChange={(e) => setLink(e.target.value)}>
            <option value="">Nothing</option>
            {bad.map((a) => (
              <option key={a.id} value={a.id}>
                {a.emoji} {a.name}
              </option>
            ))}
          </select>
        </label>
        <label className="check-row">
          <input type="checkbox" checked={repeat} onChange={(e) => setRepeat(e.target.checked)} />
          Repeat after each deed
        </label>
        <button
          className="btn big primary"
          onClick={() => {
            startBreak(mins, link || undefined, repeat);
            haptic.tap();
            setOpen(false);
          }}
        >
          Start {mins}-minute timer
        </button>
      </Sheet>
    </div>
  );
}

function ActivityDetail({ id, onClose, onEdit }: { id: string; onClose: () => void; onEdit: (a: Activity) => void }) {
  const a = useStore((s) => s.activities.find((x) => x.id === id));
  const all = useStore((s) => s.sessions);
  const { logManual, deleteSession } = useStore.getState();
  const [custom, setCustom] = useState('');
  const sessions = useMemo(() => all.filter((s) => s.activityId === id), [all, id]);
  const st = useMemo(() => {
    const now = Date.now();
    const byDay = minutesByDay(sessions, () => true);
    const t0 = startOfDay();
    const weeks = new Map<number, number>();
    for (const s of sessions) {
      const w = startOfWeek(s.start);
      weeks.set(w, (weeks.get(w) ?? 0) + (s.end - s.start) / MIN);
    }
    let goalStreak = 0;
    if (a?.dailyTarget && a.kind === 'good') {
      let t = t0;
      if ((byDay.get(dayKey(t)) ?? 0) < a.dailyTarget) t = addDays(t, -1);
      while ((byDay.get(dayKey(t)) ?? 0) >= a.dailyTarget) {
        goalStreak++;
        t = addDays(t, -1);
      }
    }
    const last14 = Array.from({ length: 14 }, (_, i) => {
      const d = addDays(t0, i - 13);
      return { d, m: byDay.get(dayKey(d)) ?? 0 };
    });
    return {
      today: minutesIn(sessions, t0, now + 1),
      week: minutesIn(sessions, startOfWeek(), now + 1),
      month: minutesIn(sessions, startOfMonth(), now + 1),
      all: sessions.reduce((t, s) => t + (s.end - s.start) / MIN, 0),
      bestDay: Math.max(0, ...byDay.values()),
      bestWeek: Math.max(0, ...weeks.values()),
      longest: Math.max(0, ...sessions.filter((s) => !s.manual).map((s) => (s.end - s.start) / MIN)),
      count: sessions.length,
      goalStreak,
      last14,
    };
  }, [sessions, a]);
  if (!a) return null;
  const max14 = Math.max(1, a.dailyTarget ?? 0, ...st.last14.map((x) => x.m));
  const log = (m: number) => {
    logManual(a.id, m);
    a.kind === 'good' ? haptic.good() : haptic.bad();
    onClose();
  };
  return (
    <Sheet open onClose={onClose} title={`${a.emoji} ${a.name}`}>
      <div className="stat-grid">
        <Stat label="Today" v={fmtDur(st.today)} />
        <Stat label={weeklyGoal(a) ? `This week (goal ${fmtDur(weeklyGoal(a)!)})` : 'This week'} v={fmtDur(st.week)} />
        <Stat label={monthlyGoal(a) ? `This month (goal ${fmtDur(monthlyGoal(a)!)})` : 'This month'} v={fmtDur(st.month)} />
        <Stat label="All time" v={fmtDur(st.all)} />
        <Stat label="Best day" v={fmtDur(st.bestDay)} />
        <Stat label="Best week" v={fmtDur(st.bestWeek)} />
        <Stat label="Longest session" v={fmtDur(st.longest)} />
        {a.kind === 'good' && a.dailyTarget ? <Stat label="Goal streak" v={`🔥 ${st.goalStreak}`} /> : <Stat label="Sessions" v={String(st.count)} />}
      </div>
      <div className="mini-chart">
        {st.last14.map((x) => (
          <div key={x.d} className="mini-col" title={fmtDur(x.m)}>
            <div className="mini-bar" style={{ height: `${(x.m / max14) * 100}%`, background: a.color }} />
            <span>{new Date(x.d).toLocaleDateString([], { weekday: 'narrow' })}</span>
          </div>
        ))}
        {a.dailyTarget ? <div className="mini-target" style={{ bottom: `calc(${(a.dailyTarget / max14) * 100}% * 0.82 + 14px)` }} /> : null}
      </div>

      <h3>{a.kind === 'good' ? 'Forgot to start the timer? Add a chunk' : 'Log time you forgot to track'}</h3>
      <div className="chips">
        {[5, 15, 30, 45, 60, 90].map((m) => (
          <button key={m} className={`chip ${a.kind === 'good' ? 'good' : 'bad'}`} onClick={() => log(m)}>
            +{m}m
          </button>
        ))}
      </div>
      <div className="row gap">
        <input className="grow" type="number" inputMode="numeric" placeholder="Custom minutes" value={custom} onChange={(e) => setCustom(e.target.value)} />
        <button className="btn" disabled={!Number(custom)} onClick={() => log(Number(custom))}>
          Add
        </button>
      </div>

      <h3>History</h3>
      <div className="history">
        {sessions.length === 0 && <p className="muted">No sessions yet.</p>}
        {[...sessions]
          .sort((x, y) => y.start - x.start)
          .slice(0, 40)
          .map((s) => (
            <div key={s.id} className="history-row">
              <span>{fmtDateTime(s.start)}</span>
              <b>{fmtDur((s.end - s.start) / MIN)}</b>
              {s.manual && <span className="small muted">manual</span>}
              {s.auto && <span className="small muted">{s.pc ? '🖥️' : '📱'} {s.app ?? 'auto'}</span>}
              <button className="btn tiny ghost" onClick={() => confirm(s.rw?.xp ? `Delete this session? Its ${s.rw.xp} XP and ${s.rw.gold ?? 0} gold will be taken back (loot is kept).` : 'Delete this session?') && deleteSession(s.id)}>
                ✕
              </button>
            </div>
          ))}
      </div>
      <button className="btn ghost" onClick={() => onEdit(a)}>
        ✏️ Edit activity
      </button>
    </Sheet>
  );
}

function Stat({ label, v }: { label: string; v: string }) {
  return (
    <div className="stat">
      <div className="stat-v">{v}</div>
      <div className="small muted">{label}</div>
    </div>
  );
}

const EMOJIS = ['🏋️', '🏃', '🚴', '🧘', '📚', '🎯', '💻', '🎸', '🎨', '✍️', '🧹', '🍳', '🗣️', '🧠', '🌳', '🏊', '🥊', '🎮', '📱', '📺', '🍿', '🛋️', '🍺', '🎲'];

function ActivityEditor({ initial, onClose }: { initial: Activity; onClose: () => void }) {
  const [a, setA] = useState<Activity>(initial);
  const { saveActivity, deleteActivity } = useStore.getState();
  const exists = useStore((s) => s.activities.some((x) => x.id === initial.id));
  const up = (p: Partial<Activity>) => setA((x) => ({ ...x, ...p }));
  return (
    <Sheet open onClose={onClose} title={exists ? 'Edit activity' : a.kind === 'good' ? 'New good activity' : 'New time sink'}>
      <label className="field">
        <span>Name</span>
        <input value={a.name} autoFocus={!exists} onChange={(e) => up({ name: e.target.value })} placeholder="e.g. Guitar practice" />
      </label>
      <div className="emoji-pick">
        {EMOJIS.map((e) => (
          <button key={e} className={a.emoji === e ? 'on' : ''} onClick={() => up({ emoji: e })}>
            {e}
          </button>
        ))}
        <input className="emoji-input" value={a.emoji} onChange={(e) => up({ emoji: e.target.value.slice(0, 4) })} />
      </div>
      <Chips options={[{ value: 'good', label: '⚔️ Good' }, { value: 'bad', label: '💀 Bad' }]} value={a.kind} onChange={(kind) => up({ kind })} />
      {a.kind === 'good' && (
        <label className="field">
          <span>Trains stat</span>
          <Chips
            options={(Object.keys(STAT_INFO) as StatKey[]).map((k) => ({ value: k, label: `${STAT_INFO[k].icon} ${k}` }))}
            value={a.stat}
            onChange={(stat) => up({ stat })}
          />
        </label>
      )}
      <div className="color-pick">
        {ACTIVITY_COLORS.map((c) => (
          <button key={c} className={a.color === c ? 'on' : ''} style={{ background: c }} onClick={() => up({ color: c })} />
        ))}
      </div>
      <div className="row gap">
        <label className="field grow">
          <span>{a.kind === 'good' ? 'Daily goal (min)' : 'Daily limit (min)'}</span>
          <input type="number" inputMode="numeric" value={a.dailyTarget ?? ''} onChange={(e) => up({ dailyTarget: Number(e.target.value) || undefined })} />
          {a.kind === 'bad' && (
            <small className="muted">
              {a.dailyTarget
                ? `Your free allowance: up to ${fmtDur(a.dailyTarget)} a day costs nothing. Only time over it hurts your hero.`
                : 'Set an allowance: time under it is free, and only time over it hurts your hero.'}
            </small>
          )}
        </label>
      </div>
      {a.kind === 'good' && (
        <label className="field">
          <span>Weekly goal (min)</span>
          <div className="row gap">
            <input
              className="grow"
              type="number"
              inputMode="numeric"
              value={a.weeklyTarget ?? ''}
              placeholder={a.dailyTarget ? `${a.dailyTarget * 7} (auto: 7 × daily)` : 'Set a daily goal first'}
              onChange={(e) => up({ weeklyTarget: Number(e.target.value) || undefined })}
            />
            {a.dailyTarget ? (
              [5, 3].map((d) => (
                <button key={d} className={`chip ${a.weeklyTarget === a.dailyTarget! * d ? 'on' : ''}`} onClick={() => up({ weeklyTarget: a.dailyTarget! * d })}>
                  {d} days
                </button>
              ))
            ) : null}
          </div>
          <small className="muted">
            {a.weeklyTarget
              ? `Custom: ${fmtDur(a.weeklyTarget)}/week.`
              : a.dailyTarget
                ? `Auto: ${fmtDur(a.dailyTarget * 7)}/week (your daily goal every day). Type a number or tap a chip to change it.`
                : 'Leave empty to use 7 × your daily goal.'}
            {a.weeklyTarget ? (
              <button className="btn tiny ghost" onClick={() => up({ weeklyTarget: undefined })}>
                use auto
              </button>
            ) : null}
          </small>
        </label>
      )}
      {a.kind === 'good' && (
        <label className="field">
          <span>Monthly goal (min)</span>
          <div className="row gap">
            <input
              className="grow"
              type="number"
              inputMode="numeric"
              value={a.monthlyTarget ?? ''}
              placeholder={weeklyGoal(a) ? `${monthlyGoal({ ...a, monthlyTarget: undefined })} (auto)` : 'Set a daily goal first'}
              onChange={(e) => up({ monthlyTarget: Number(e.target.value) || undefined })}
            />
            {a.monthlyTarget ? (
              <button className="btn tiny ghost" onClick={() => up({ monthlyTarget: undefined })}>
                use auto
              </button>
            ) : null}
          </div>
          <small className="muted">
            {a.monthlyTarget
              ? `Custom: ${fmtDur(a.monthlyTarget)}/month.`
              : weeklyGoal(a)
                ? `Auto: your weekly goal × ${daysInMonth()} days ÷ 7 = ${fmtDur(monthlyGoal({ ...a, monthlyTarget: undefined })!)} this month. Adjusts to each month's length.`
                : 'Leave empty to work it out from your weekly goal.'}
          </small>
        </label>
      )}
      <AppLinkField a={a} onChange={(autoApps) => up({ autoApps })} />
      {a.kind === 'good' && <StopOnAppsField a={a} onChange={(stopOnApps) => up({ stopOnApps: stopOnApps || undefined })} />}
      <label className="field">
        <span>"Still going?" reminder after (min)</span>
        <input type="number" inputMode="numeric" value={a.maxMin} onChange={(e) => up({ maxMin: Math.max(5, Number(e.target.value) || 120) })} />
      </label>
      <button
        className="btn big primary"
        disabled={!a.name.trim()}
        onClick={() => {
          saveActivity({ ...a, name: a.name.trim() });
          onClose();
        }}
      >
        Save
      </button>
      {exists && (
        <button
          className="btn ghost danger-text"
          onClick={() => {
            if (confirm(`Remove ${a.name}? History is kept.`)) {
              deleteActivity(a.id);
              onClose();
            }
          }}
        >
          Remove activity
        </button>
      )}
    </Sheet>
  );
}

function VsUsual() {
  const sessions = useStore((s) => s.sessions);
  const running = useStore((s) => s.running);
  const activities = useStore((s) => s.activities);
  const installedAt = useStore((s) => s.installedAt);
  const now = useNow(60000);
  const [open, setOpen] = useState(false);
  const c = useMemo(
    () => compare(activities, withRunning(sessions, running, now), dataStart(sessions, installedAt), 'today', now),
    [activities, sessions, running, installedAt, now],
  );
  if (!c.ready)
    return <div className="vs-card muted small">📊 Tracking your usual… comparisons with your typical day start after 3 days.</div>;
  const notable = c.rows.filter((r) => r.tone !== 'even');
  const shown = open ? c.rows : notable.slice(0, 3);
  return (
    <div className="vs-card" onClick={() => setOpen(!open)}>
      <div className="row between">
        <b>Today vs your usual by now</b>
        <span className="small">
          <span className="good">✓{c.wins}</span> <span className="bad">✗{c.slips}</span> {open ? '▴' : '▾'}
        </span>
      </div>
      {shown.length === 0 && <div className="small muted">Right on your usual pace so far.</div>}
      {shown.map((r) => (
        <div key={r.key} className={`vs-row ${r.tone}`}>
          <span>{toneIcon(r.tone, r.kind)}</span>
          <span className="grow">
            {r.emoji} {r.name}
          </span>
          <span className="small">{diffText(r, 'usual')}</span>
        </div>
      ))}
    </div>
  );
}


function TimeBank() {
  const bank = useStore((s) => s.timeBank ?? 0);
  const boosts = useStore((s) => s.limitBoosts);
  const activities = useStore((s) => s.activities);
  const sessions = useStore((s) => s.sessions);
  const [open, setOpen] = useState(() => import.meta.env.DEV && location.hash.includes('bank'));
  const sinks = activities.filter((a) => !a.archived && a.kind === 'bad' && a.dailyTarget);
  const t0 = startOfDay();
  const usedToday = Object.values(boosts?.[dayKey()] ?? {}).reduce((x, y) => x + y, 0);
  if (bank < 1 && !usedToday) return null;
  return (
    <>
      <div className="card bank-card" onClick={() => setOpen(true)}>
        <span className="bank-icon">🏦</span>
        <div className="grow">
          <b>{fmtDur(Math.floor(bank))} banked</b>
          <div className="small muted">
            {usedToday ? `${fmtDur(usedToday)} spent today · ` : ''}Earned from good time. Spend it to extend a time sink’s allowance.
          </div>
        </div>
        <button className="btn tiny primary">Use</button>
      </div>
      <Sheet open={open} onClose={() => setOpen(false)} title="🏦 Time bank">
        <p className="muted small">
          Every {BANK_RATE} minutes of good activity banks 1 minute. Spend it to raise a time sink’s allowance for today, so going a bit longer doesn’t cost HP.
        </p>
        <div className="bank-balance">{fmtDur(Math.floor(bank))}</div>
        {sinks.length === 0 && <div className="muted">Set a daily limit on a time sink first.</div>}
        {sinks.map((a) => {
          const lim = todayLimit({ limitBoosts: boosts }, a);
          const used = minutesIn(sessions, t0, t0 + DAY, a.id);
          const boost = boosts?.[dayKey()]?.[a.id] ?? 0;
          return (
            <div key={a.id} className="bank-row">
              <div className="row between">
                <span>
                  {a.emoji} <b>{a.name}</b>
                </span>
                <span className={`small ${used > lim ? 'danger-text' : 'muted'}`}>
                  {fmtDur(used)} / {fmtDur(lim)}
                  {boost ? ` (+${fmtDur(boost)} 🏦)` : ''}
                </span>
              </div>
              <div className="chips">
                {[15, 30, 60].map((m) => (
                  <button
                    key={m}
                    className="chip"
                    disabled={bank < m}
                    onClick={() => {
                      haptic.good();
                      useStore.getState().spendBank(a.id, m);
                    }}
                  >
                    +{fmtDur(m)}
                  </button>
                ))}
              </div>
            </div>
          );
        })}
        <small className="muted">Spent time only counts today. Time you’ve already gone over before spending still did its damage.</small>
      </Sheet>
    </>
  );
}
