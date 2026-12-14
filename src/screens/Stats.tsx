import { useMemo, useState } from 'react';
import { habitStreak, isScheduled, useStore } from '../store';
import { DAY, addDays, dayKey, fmtDur, minutesByDay, minutesIn, startOfDay, startOfWeek } from '../time';
import { Chips } from '../components/ui';
import { fmtDeedTotal, tallyDeeds } from '../deeds';
import { compare, dataStart, diffText, toneIcon, withRunning, type Period, type Row } from '../insights';

export function Stats() {
  const sessions = useStore((s) => s.sessions);
  const activities = useStore((s) => s.activities);
  const tasks = useStore((s) => s.tasks);
  const habits = useStore((s) => s.habits);
  const xpByDay = useStore((s) => s.xpByDay);
  const deedLog = useStore((s) => s.deedLog);
  const hero = useStore((s) => s.hero);
  const tasksDone = useStore((s) => s.tasksDoneCount);
  const [range, setRange] = useState<7 | 30>(7);

  const data = useMemo(() => {
    const kind = new Map(activities.map((a) => [a.id, a.kind]));
    const goodDay = minutesByDay(sessions, (s) => kind.get(s.activityId) === 'good');
    const badDay = minutesByDay(sessions, (s) => kind.get(s.activityId) === 'bad');
    const t0 = startOfDay();
    const days = Array.from({ length: range }, (_, i) => {
      const d = addDays(t0, i - range + 1);
      const k = dayKey(d);
      return { d, k, good: goodDay.get(k) ?? 0, bad: badDay.get(k) ?? 0, xp: xpByDay[k] ?? 0 };
    });
    const from = addDays(t0, -range + 1);
    const perActivity = activities
      .filter((a) => !a.archived)
      .map((a) => ({ a, m: minutesIn(sessions, from, t0 + DAY, a.id), prev: minutesIn(sessions, addDays(from, -range), from, a.id) }))
      .filter((x) => x.m > 0 || x.prev > 0)
      .sort((x, y) => y.m - x.m);
    const sum = (f: (d: (typeof days)[number]) => number) => days.reduce((t, d) => t + f(d), 0);
    const goodTotal = [...goodDay.values()].reduce((a, b) => a + b, 0);
    const badTotal = [...badDay.values()].reduce((a, b) => a + b, 0);
    const bestXpDay = Math.max(0, ...Object.values(xpByDay));
    const bestGoodDay = Math.max(0, ...goodDay.values());
    const w0 = startOfWeek();
    const goodWeek = minutesIn(sessions.filter((s) => kind.get(s.activityId) === 'good'), w0, w0 + 7 * DAY);
    const goodLastWeek = minutesIn(sessions.filter((s) => kind.get(s.activityId) === 'good'), w0 - 7 * DAY, w0);
    const tasksToday = tasks.filter((t) => t.done && (t.doneAt ?? 0) >= t0).length;
    const habitsDueToday = habits.filter((h) => !h.archived && isScheduled(h, t0));
    const habitsDone = habitsDueToday.filter((h) => h.completions[dayKey(t0)]).length;
    return {
      days,
      perActivity,
      goodSum: sum((d) => d.good),
      badSum: sum((d) => d.bad),
      xpSum: sum((d) => d.xp),
      goodTotal,
      badTotal,
      bestXpDay,
      bestGoodDay,
      goodWeek,
      goodLastWeek,
      tasksToday,
      habitsDone,
      habitsDue: habitsDueToday.length,
      deedsToday: deedLog.filter((d) => d.at >= t0).length,
      bestStreak: Math.max(0, ...habits.map((h) => Math.max(h.bestStreak, habitStreak(h)))),
    };
  }, [sessions, activities, tasks, habits, xpByDay, deedLog, range]);

  const max = Math.max(1, ...data.days.map((d) => Math.max(d.good, d.bad)));
  const weekDelta = data.goodLastWeek ? Math.round(((data.goodWeek - data.goodLastWeek) / data.goodLastWeek) * 100) : null;

  return (
    <div className="screen">
      <div className="card">
        <h3>Today</h3>
        <div className="stat-grid three">
          <div className="stat">
            <div className="stat-v xp">{xpByDay[dayKey()] ?? 0}</div>
            <div className="small muted">XP earned</div>
          </div>
          <div className="stat">
            <div className="stat-v">✅ {data.tasksToday}</div>
            <div className="small muted">tasks done</div>
          </div>
          <div className="stat">
            <div className="stat-v">
              🔁 {data.habitsDone}/{data.habitsDue}
            </div>
            <div className="small muted">habits</div>
          </div>
          <div className="stat">
            <div className="stat-v good">{fmtDur(data.days[data.days.length - 1]?.good ?? 0)}</div>
            <div className="small muted">good time</div>
          </div>
          <div className="stat">
            <div className="stat-v bad">{fmtDur(data.days[data.days.length - 1]?.bad ?? 0)}</div>
            <div className="small muted">time sinks</div>
          </div>
          <div className="stat">
            <div className="stat-v">⏰ {data.deedsToday}</div>
            <div className="small muted">good deeds</div>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="row between">
          <h3>Good vs bad</h3>
          <Chips options={[{ value: 7 as const, label: '7d' }, { value: 30 as const, label: '30d' }]} value={range} onChange={setRange} />
        </div>
        <div className={`chart ${range === 30 ? 'dense' : ''}`}>
          {data.days.map((d) => (
            <div key={d.k} className="chart-col">
              <div className="chart-bars">
                <div className="cbar good" style={{ height: `${(d.good / max) * 100}%` }} />
                <div className="cbar bad" style={{ height: `${(d.bad / max) * 100}%` }} />
              </div>
              <span className="chart-label">{range === 7 ? new Date(d.d).toLocaleDateString([], { weekday: 'short' }) : new Date(d.d).getDate() % 5 === 0 ? new Date(d.d).getDate() : ''}</span>
            </div>
          ))}
        </div>
        <div className="row between small">
          <span className="good">■ {fmtDur(data.goodSum)} good</span>
          <span className="bad">■ {fmtDur(data.badSum)} time sinks</span>
          <span className="xp">{data.xpSum} XP</span>
        </div>
        {weekDelta !== null && (
          <div className={`trend ${weekDelta >= 0 ? 'up' : 'down'}`}>
            {weekDelta >= 0 ? '📈' : '📉'} Good time this week is {Math.abs(weekDelta)}% {weekDelta >= 0 ? 'ahead of' : 'behind'} last week
          </div>
        )}
      </div>

      <VsUsualCard />

      <div className="card">
        <h3>By activity ({range}d)</h3>
        {data.perActivity.length === 0 && <p className="muted">No time tracked yet.</p>}
        {data.perActivity.map(({ a, m, prev }) => {
          const delta = prev ? Math.round(((m - prev) / prev) * 100) : null;
          const better = a.kind === 'good' ? (delta ?? 0) >= 0 : (delta ?? 0) <= 0;
          return (
            <div key={a.id} className="act-row">
              <span>{a.emoji}</span>
              <div className="grow">
                <div className="row between">
                  <b>{a.name}</b>
                  <span>
                    {fmtDur(m)}
                    {delta !== null && <small className={better ? 'good' : 'bad'}> {delta >= 0 ? '▲' : '▼'}{Math.abs(delta)}%</small>}
                  </span>
                </div>
                <div className="bar" style={{ height: 6 }}>
                  <div className="bar-fill" style={{ width: `${(m / Math.max(1, data.perActivity[0].m)) * 100}%`, background: a.color }} />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <DeedStats />

      <div className="card">
        <h3>Lifetime & records</h3>
        <div className="stat-grid">
          <div className="stat">
            <div className="stat-v good">{fmtDur(data.goodTotal, true)}</div>
            <div className="small muted">good time, all time</div>
          </div>
          <div className="stat">
            <div className="stat-v bad">{fmtDur(data.badTotal, true)}</div>
            <div className="small muted">time sinks, all time</div>
          </div>
          <div className="stat">
            <div className="stat-v">{hero.totalXp.toLocaleString()}</div>
            <div className="small muted">total XP</div>
          </div>
          <div className="stat">
            <div className="stat-v">{tasksDone}</div>
            <div className="small muted">tasks completed</div>
          </div>
          <div className="stat">
            <div className="stat-v">{data.bestXpDay}</div>
            <div className="small muted">best XP day</div>
          </div>
          <div className="stat">
            <div className="stat-v">{fmtDur(data.bestGoodDay)}</div>
            <div className="small muted">best good day</div>
          </div>
          <div className="stat">
            <div className="stat-v">🔥 {data.bestStreak}</div>
            <div className="small muted">best habit streak</div>
          </div>
          <div className="stat">
            <div className="stat-v">⚔️ {hero.bossesDefeated}</div>
            <div className="small muted">bosses defeated</div>
          </div>
        </div>
      </div>
    </div>
  );
}


function DeedStats() {
  const deedLog = useStore((s) => s.deedLog);
  const rows = useMemo(() => {
    const t0 = startOfDay();
    const today = tallyDeeds(deedLog, t0);
    const week = tallyDeeds(deedLog, startOfWeek());
    const all = [...tallyDeeds(deedLog).values()].sort((a, b) => b.times - a.times);
    // best single day per deed
    const best = new Map<string, number>();
    const byDay = new Map<string, Map<string, number>>();
    for (const l of deedLog) {
      const k = dayKey(l.at);
      if (!byDay.has(k)) byDay.set(k, new Map());
      for (const t of tallyDeeds([l]).values()) byDay.get(k)!.set(t.key, (byDay.get(k)!.get(t.key) ?? 0) + t.total);
    }
    for (const m of byDay.values()) for (const [key, v] of m) best.set(key, Math.max(best.get(key) ?? 0, v));
    return all.map((t) => ({ t, today: today.get(t.key)?.total ?? 0, week: week.get(t.key)?.total ?? 0, best: best.get(t.key) ?? 0 }));
  }, [deedLog]);
  if (!rows.length) return null;
  return (
    <div className="card">
      <h3>Good deeds</h3>
      <div className="deed-table">
        <span />
        <span className="small muted">Today</span>
        <span className="small muted">Week</span>
        <span className="small muted">All time</span>
        {rows.map(({ t, today, week, best }) => (
          <div key={t.key} className="deed-trow">
            <span className="deed-name">
              {t.emoji} {t.unit}
              <small className="muted">{t.counted ? ` · best day ${best}` : ' (times)'}</small>
            </span>
            <b className={today ? 'good' : 'muted'}>{today}</b>
            <b>{week}</b>
            <b className="xp">{t.total.toLocaleString()}</b>
          </div>
        ))}
      </div>
      <div className="small muted" style={{ marginTop: 8 }}>
        Lifetime: {rows.map((r) => fmtDeedTotal(r.t)).slice(0, 3).join(' · ')}
      </div>
    </div>
  );
}

function VsUsualCard() {
  const sessions = useStore((s) => s.sessions);
  const running = useStore((s) => s.running);
  const activities = useStore((s) => s.activities);
  const installedAt = useStore((s) => s.installedAt);
  const [period, setPeriod] = useState<Period>('today');
  const c = useMemo(
    () => compare(activities, withRunning(sessions, running), dataStart(sessions, installedAt), period),
    [activities, sessions, running, installedAt, period],
  );
  const row = (r: Row, bold = false) => (
    <div key={r.key} className={`vs-row ${r.tone} ${bold ? 'total' : ''}`}>
      <span>{toneIcon(r.tone, r.kind)}</span>
      <span className="grow">
        {r.emoji} {r.name}
        <div className="small muted">
          {fmtDur(r.cur)} vs {fmtDur(r.base)}
        </div>
      </span>
      <span className="small right">{diffText(r, 'usual')}</span>
    </div>
  );
  return (
    <div className="card">
      <h3>Compared to usual</h3>
      <Chips
        options={[
          { value: 'today' as Period, label: 'Today' },
          { value: 'yesterday' as Period, label: 'Yesterday' },
          { value: 'week' as Period, label: 'This week' },
          { value: 'month' as Period, label: 'This month' },
        ]}
        value={period}
        onChange={setPeriod}
      />
      {!c.ready ? (
        <p className="muted small">Not enough history yet. Keep tracking and comparisons will appear here.</p>
      ) : (
        <>
          <div className="small muted" style={{ margin: '8px 0' }}>
            vs {c.baseLabel} · <span className="good">{c.wins} better</span> · <span className="bad">{c.slips} worse</span>
          </div>
          {c.totals.map((r) => row(r, true))}
          {c.rows.map((r) => row(r))}
        </>
      )}
    </div>
  );
}
