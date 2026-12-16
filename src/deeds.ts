import type { DeedLog } from './types';

export interface DeedParts {
  /** reps/amount per log, e.g. 10 for "10 push-ups"; 1 when no number */
  count: number;
  /** what is counted, e.g. "push-ups"; the whole text when no number */
  unit: string;
  /** grouping key, e.g. "pushups" */
  key: string;
  /** true when the text started with a number (reps), false for "times done" */
  counted: boolean;
}

/** "10 push-ups" -> 10 × push-ups; "15x squats" -> 15 × squats; "Drink water" -> 1 × Drink water */
const TIME_UNIT = String.raw`(s|secs?|seconds?|m|mins?|minutes?)\b`;

/** seconds, if the deed names a duration: "Look away for 1 min", "Stretch for 2 minutes", "30 sec plank" */
export function parseDuration(text: string): number | undefined {
  const m = text.match(new RegExp(String.raw`(\d+(?:\.\d+)?)\s*` + TIME_UNIT, 'i'));
  if (!m) return undefined;
  const n = Number(m[1]);
  const secs = /^s/i.test(m[2]) ? n : n * 60;
  return secs >= 5 && secs <= 3 * 3600 ? Math.round(secs) : undefined;
}

/** "1 min", "30 sec", "1 min 30 sec" */
export function fmtDuration(secs: number): string {
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return [m && `${m} min`, s && `${s} sec`].filter(Boolean).join(' ') || '0 sec';
}

export function parseDeed(text: string): DeedParts {
  let m = text.trim().match(/^(\d+)\s*(?:x|×)?\s+(.+)$/i) ?? text.trim().match(/^(\d+)(?:x|×)\s*(.+)$/i);
  // "5 min meditation" is a duration, not 5 reps
  if (m && new RegExp('^' + TIME_UNIT, 'i').test(m[2])) m = null;
  const unit = (m ? m[2] : text).trim();
  const key = unit.toLowerCase().replace(/[^a-z0-9]/g, '') || unit.toLowerCase();
  return m ? { count: Number(m[1]), unit, key, counted: true } : { count: 1, unit, key, counted: false };
}

export interface DeedTotal {
  key: string;
  emoji: string;
  unit: string;
  counted: boolean;
  total: number; // reps (or times, when not counted)
  times: number; // how many logs
}

export function tallyDeeds(log: DeedLog[], from = 0, to = Infinity): Map<string, DeedTotal> {
  const out = new Map<string, DeedTotal>();
  for (const l of log) {
    if (l.at < from || l.at >= to) continue;
    const p = parseDeed(l.text);
    const cur = out.get(p.key) ?? { key: p.key, emoji: l.emoji, unit: p.unit, counted: p.counted, total: 0, times: 0 };
    cur.total += p.count;
    cur.times += 1;
    cur.emoji = l.emoji;
    cur.unit = p.unit;
    out.set(p.key, cur);
  }
  return out;
}

export const REP_MILESTONES = [100, 250, 500, 1000, 2500, 5000, 10000, 25000, 50000, 100000];
export const TIMES_MILESTONES = [10, 25, 50, 100, 250, 500, 1000, 2500];

/** "30 push-ups" / "3× Drink a glass of water" */
export function fmtDeedTotal(t: { total: number; unit: string; counted: boolean }): string {
  return t.counted ? `${t.total.toLocaleString()} ${t.unit}` : `${t.total}× ${t.unit}`;
}

/** "haven't done it in a while" XP bonus: +5%/day after 2 days, capped at +50%. Never done = +25%. */
// climbs slowly: nothing for 3 days, then +2% per day, topping out at +25% after ~2 weeks
export const NEGLECT = { graceDays: 3, perDay: 2, cap: 25, never: 5 };
export function neglectBonus(log: DeedLog[], text: string, now = Date.now()): { pct: number; days?: number } {
  const key = parseDeed(text).key;
  let last = 0;
  for (const l of log) if (l.at > last && parseDeed(l.text).key === key) last = l.at;
  if (!last) return { pct: NEGLECT.never };
  const days = Math.floor((now - last) / 86_400_000);
  const pct = Math.min(NEGLECT.cap, Math.max(0, days - NEGLECT.graceDays) * NEGLECT.perDay);
  return { pct, days };
}
