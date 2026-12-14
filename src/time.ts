import type { Session } from './types';

export const MIN = 60_000;
export const HOUR = 60 * MIN;
export const DAY = 24 * HOUR;

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

export function dayKey(t: number | Date = Date.now()): string {
  const d = new Date(t);
  const m = d.getMonth() + 1;
  const day = d.getDate();
  return `${d.getFullYear()}-${m < 10 ? '0' : ''}${m}-${day < 10 ? '0' : ''}${day}`;
}

export function startOfDay(t: number = Date.now()): number {
  const d = new Date(t);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

/** Monday-based week start */
export function startOfWeek(t: number = Date.now()): number {
  const d = new Date(startOfDay(t));
  const dow = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - dow);
  return d.getTime();
}

export function startOfMonth(t: number = Date.now()): number {
  const d = new Date(startOfDay(t));
  d.setDate(1);
  return d.getTime();
}

export function addDays(t: number, n: number): number {
  const d = new Date(t);
  d.setDate(d.getDate() + n);
  return d.getTime();
}

export function keyToDate(k: string): Date {
  const [y, m, d] = k.split('-').map(Number);
  return new Date(y, m - 1, d);
}

/** minutes of overlap of sessions with [from, to) */
export function minutesIn(sessions: Session[], from: number, to: number, activityId?: string): number {
  let ms = 0;
  for (const s of sessions) {
    if (activityId && s.activityId !== activityId) continue;
    const a = Math.max(s.start, from);
    const b = Math.min(s.end, to);
    if (b > a) ms += b - a;
  }
  return ms / MIN;
}

/** map dayKey -> minutes, for an activity (or predicate) */
export function minutesByDay(sessions: Session[], filter: (s: Session) => boolean): Map<string, number> {
  const out = new Map<string, number>();
  for (const s of sessions) {
    if (!filter(s)) continue;
    let a = s.start;
    while (a < s.end) {
      const next = Math.min(s.end, addDays(startOfDay(a), 1));
      const k = dayKey(a);
      out.set(k, (out.get(k) ?? 0) + (next - a) / MIN);
      a = next;
    }
  }
  return out;
}

export function fmtDur(minutes: number, short = false): string {
  const m = Math.round(minutes);
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  const r = m % 60;
  if (short && h >= 10) return `${h}h`;
  return r ? `${h}h ${r}m` : `${h}h`;
}

export function fmtClock(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const pad = (n: number) => (n < 10 ? '0' : '') + n;
  return h ? `${h}:${pad(m)}:${pad(sec)}` : `${m}:${pad(sec)}`;
}

export function fmtTime(t: number): string {
  return new Date(t).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

export function fmtDate(t: number): string {
  const today = startOfDay();
  const d = startOfDay(t);
  if (d === today) return 'Today';
  if (d === addDays(today, 1)) return 'Tomorrow';
  if (d === addDays(today, -1)) return 'Yesterday';
  return new Date(t).toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });
}

export function fmtDateTime(t: number): string {
  return `${fmtDate(t)} ${fmtTime(t)}`;
}

/** "2026-12-13T14:30" for datetime-local inputs */
export function toLocalInput(t?: number): string {
  if (!t) return '';
  const d = new Date(t);
  const off = d.getTimezoneOffset() * MIN;
  return new Date(t - off).toISOString().slice(0, 16);
}

export function fromLocalInput(v: string): number | undefined {
  if (!v) return undefined;
  const t = new Date(v).getTime();
  return isNaN(t) ? undefined : t;
}

export function hashId(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (Math.imul(31, h) + s.charCodeAt(i)) | 0;
  return Math.abs(h) % 1_000_000_000 + 1;
}
