import type { Activity, Running, Session } from './types';
import { DAY, addDays, dayKey, fmtDur, minutesByDay, minutesIn, startOfDay, startOfMonth, startOfWeek } from './time';

export type Tone = 'win' | 'slip' | 'even';
export type Period = 'today' | 'yesterday' | 'week' | 'month' | 'lastweek';

export interface Row {
  key: string;
  emoji: string;
  name: string;
  kind: 'good' | 'bad';
  cur: number;
  base: number;
  tone: Tone;
  diff: number;
  pct: number | null;
}

export interface Comparison {
  ready: boolean;
  /** "your usual by now", "last week at this point"… */
  baseLabel: string;
  rows: Row[];
  totals: Row[];
  wins: number;
  slips: number;
}

const MIN_DAYS = 3;

/** first day we have data for (so the app's install date doesn't count as a zero day before you started) */
export function dataStart(sessions: Session[], installedAt: number): number {
  let t = installedAt;
  for (const s of sessions) if (s.start < t) t = s.start;
  return startOfDay(t);
}

/** sessions + running timers as if stopped now */
export function withRunning(sessions: Session[], running: Running[], now = Date.now()): Session[] {
  return running.length ? [...sessions, ...running.map((r) => ({ id: 'run-' + r.activityId, activityId: r.activityId, start: r.start, end: r.stopAt ?? now }))] : sessions;
}

export function judge(kind: 'good' | 'bad', cur: number, base: number): Pick<Row, 'tone' | 'diff' | 'pct'> {
  const diff = cur - base;
  const threshold = Math.max(10, base * 0.15);
  let tone: Tone = 'even';
  if (Math.abs(diff) >= threshold) tone = (kind === 'good') === diff > 0 ? 'win' : 'slip';
  return { tone, diff, pct: base > 0 ? Math.round((diff / base) * 100) : null };
}

/** "45m more than usual", "1h less than usual", "about the same as usual" */
export function diffText(r: Pick<Row, 'tone' | 'diff' | 'pct'> & { cur?: number; base?: number }, against = 'usual'): string {
  if (r.cur !== undefined && r.base !== undefined && r.cur < 1 && r.base >= 1) return `none (${against}: ${fmtDur(r.base)})`;
  if (r.tone === 'even') return `about the same as ${against}`;
  const pct = r.pct !== null && Math.abs(r.pct) >= 5 && Math.abs(r.pct) < 1000 ? ` (${r.diff > 0 ? '+' : ''}${r.pct}%)` : '';
  return `${fmtDur(Math.abs(r.diff))} ${r.diff > 0 ? 'more' : 'less'} than ${against}${pct}`;
}

export const toneIcon = (t: Tone, kind: 'good' | 'bad') => (t === 'win' ? (kind === 'good' ? '📈' : '👍') : t === 'slip' ? (kind === 'good' ? '📉' : '⚠️') : '➖');

type Win = [number, number];

function windows(period: Period, start: number, now: number): { cur: Win; bases: Win[]; label: string } {
  const t0 = startOfDay(now);
  if (period === 'today' || period === 'yesterday') {
    const day0 = period === 'today' ? t0 : addDays(t0, -1);
    const span = period === 'today' ? now - t0 : DAY;
    const bases: Win[] = [];
    for (let i = 1; i <= 14; i++) {
      const d = addDays(day0, -i);
      if (d >= start) bases.push([d, d + span]);
    }
    return { cur: [day0, day0 + span], bases, label: period === 'today' ? 'usual by now' : 'your usual day' };
  }
  if (period === 'week' || period === 'lastweek') {
    const w0 = period === 'week' ? startOfWeek(now) : addDays(startOfWeek(now), -7);
    const span = period === 'week' ? now - w0 : 7 * DAY;
    const bases: Win[] = [];
    for (let i = 1; i <= 4; i++) {
      const w = addDays(w0, -7 * i);
      if (w >= start) bases.push([w, w + span]);
    }
    const label = period === 'week' ? (bases.length > 1 ? 'recent weeks at this point' : 'last week at this point') : bases.length > 1 ? 'your usual week' : 'the week before';
    return { cur: [w0, w0 + span], bases, label };
  }
  // month to date vs previous months to the same day
  const m0 = startOfMonth(now);
  const span = now - m0;
  const bases: Win[] = [];
  let m = m0;
  for (let i = 1; i <= 3; i++) {
    m = startOfMonth(addDays(m, -1));
    const next = startOfMonth(addDays(m, 32));
    if (m >= start) bases.push([m, Math.min(next, m + span)]);
  }
  return { cur: [m0, now], bases, label: bases.length > 1 ? 'recent months at this point' : 'last month at this point' };
}

export function compare(acts: Activity[], sessions: Session[], start: number, period: Period, now = Date.now()): Comparison {
  const { cur, bases, label } = windows(period, start, now);
  const needed = period === 'today' || period === 'yesterday' ? MIN_DAYS : 1;
  const ready = bases.length >= needed;
  const avg = (filter: (s: Session) => boolean) => {
    const ss = sessions.filter(filter);
    const c = minutesIn(ss, cur[0], cur[1]);
    const b = bases.length ? bases.reduce((t, [a, z]) => t + minutesIn(ss, a, z), 0) / bases.length : 0;
    return [c, b] as const;
  };
  const rows: Row[] = [];
  for (const a of acts) {
    if (a.archived) continue;
    const [c, b] = avg((s) => s.activityId === a.id);
    if (c < 1 && b < 1) continue;
    rows.push({ key: a.id, emoji: a.emoji, name: a.name, kind: a.kind, cur: c, base: b, ...judge(a.kind, c, b) });
  }
  const kind = new Map(acts.map((a) => [a.id, a.kind]));
  const totals: Row[] = (['good', 'bad'] as const).map((k) => {
    const [c, b] = avg((s) => kind.get(s.activityId) === k);
    return { key: 'all-' + k, emoji: k === 'good' ? '⚔️' : '💀', name: k === 'good' ? 'All good time' : 'All time sinks', kind: k, cur: c, base: b, ...judge(k, c, b) };
  });
  rows.sort((x, y) => (x.tone === y.tone ? Math.abs(y.diff) - Math.abs(x.diff) : x.tone === 'win' ? -1 : y.tone === 'win' ? 1 : x.tone === 'slip' ? -1 : 1));
  return {
    ready,
    baseLabel: label,
    rows: ready ? rows : [],
    totals: ready ? totals : [],
    wins: ready ? rows.filter((r) => r.tone === 'win').length : 0,
    slips: ready ? rows.filter((r) => r.tone === 'slip').length : 0,
  };
}

/** one-line verdict for an activity right now (used when stopping a timer) */
export function activityNowLine(a: Activity, sessions: Session[], start: number, now = Date.now()): string | null {
  const c = compare([a], sessions, start, 'today', now);
  const r = c.rows[0];
  if (!c.ready || !r) return null;
  const icon = toneIcon(r.tone, a.kind);
  if (r.tone === 'even') return `${icon} Right around your usual ${a.name} by this time`;
  return `${icon} ${fmtDur(Math.abs(r.diff))} ${r.diff > 0 ? 'more' : 'less'} ${a.name} than you usually have by now`;
}

export function activityWeekLine(a: Activity, sessions: Session[], start: number, now = Date.now()): string | null {
  const c = compare([a], sessions, start, 'week', now);
  const r = c.rows[0];
  if (!c.ready || !r || r.tone === 'even') return null;
  return `${toneIcon(r.tone, a.kind)} This week: ${diffText(r, c.baseLabel)}`;
}

/** days in a row an activity hit its daily goal (or 5+ min with no goal). Today counts once it's met;
 *  until then the streak from yesterday is still alive, and `today` says whether it's been kept yet. */
export function dayStreak(sessions: Session[], a: { id: string; dailyTarget?: number }): { n: number; today: boolean } {
  const need = a.dailyTarget || 5;
  const byDay = minutesByDay(sessions, (x) => x.activityId === a.id);
  let t = startOfDay();
  const today = (byDay.get(dayKey(t)) ?? 0) >= need;
  if (!today) t = addDays(t, -1);
  let n = 0;
  while ((byDay.get(dayKey(t)) ?? 0) >= need) {
    n++;
    t = addDays(t, -1);
  }
  return { n, today };
}
