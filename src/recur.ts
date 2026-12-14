import type { Repeat, Task } from './types';
import { addDays, startOfDay } from './time';

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function addMonths(t: number, n: number, dom?: number): number {
  const d = new Date(t);
  const day = dom ?? d.getDate();
  d.setDate(1);
  d.setMonth(d.getMonth() + n);
  const dim = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  d.setDate(Math.min(day, dim));
  return d.getTime();
}

/** one step forward from t */
export function step(r: Repeat, t: number): number {
  const every = Math.max(1, r.every);
  if (r.unit === 'week' && r.weekdays?.length) {
    let x = addDays(t, 1);
    for (let i = 0; i < 8; i++, x = addDays(x, 1)) if (r.weekdays.includes(new Date(x).getDay())) return x;
    return addDays(t, 7);
  }
  if (r.unit === 'day') return addDays(t, every);
  if (r.unit === 'week') return addDays(t, 7 * every);
  if (r.unit === 'month') return addMonths(t, every, r.dom);
  return addMonths(t, 12 * every, r.dom);
}

/** pins a monthly/yearly rule to its day of the month */
export function anchored(r: Repeat, due?: number): Repeat {
  if ((r.unit !== 'month' && r.unit !== 'year') || due === undefined) return r;
  const d = new Date(due);
  const day = d.getDate();
  const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  // keep the remembered day only when this date was squeezed to the end of a short month; otherwise follow the due date (so editing it moves the rule too)
  return { ...r, dom: r.dom && r.dom > day && day === last ? r.dom : day };
}

export const SHOW_BEFORE_DEFAULT = 3;

/** a repeating quest that isn't close yet stays out of the Active list */
export function tuckedAway(t: Task, now = Date.now()): boolean {
  if (!t.repeat || t.due === undefined || t.done || t.parentId) return false;
  const days = t.showBefore ?? SHOW_BEFORE_DEFAULT;
  if (days < 0) return false;
  const showFrom = startOfDay(t.due) - days * 86_400_000;
  return now < showFrom;
}

/** next due after completing an occurrence due at `due` (skips past occurrences if overdue) */
export function nextOccurrence(r: Repeat, due: number, now = Date.now()): number {
  let t = step(r, due);
  for (let i = 0; i < 2000 && t <= now; i++) t = step(r, t);
  return t;
}

/** first date on/after today that matches the rule, at the given minute of day */
export function firstOccurrence(r: Repeat, minuteOfDay: number): number {
  const base = startOfDay() + minuteOfDay * 60_000;
  if (r.unit === 'week' && r.weekdays?.length) {
    for (let i = 0; i < 7; i++) {
      const t = addDays(base, i);
      if (r.weekdays.includes(new Date(t).getDay()) && t > Date.now()) return t;
    }
    return step(r, base);
  }
  return base > Date.now() ? base : step(r, base);
}

/** projected future occurrences of an open recurring task within [from, to) (excluding its current due) */
export function projected(t: Task, from: number, to: number): number[] {
  if (!t.repeat || !t.due || t.done) return [];
  const out: number[] = [];
  let x = step(t.repeat, t.due);
  for (let i = 0; i < 400 && x < to; i++, x = step(t.repeat, x)) if (x >= from) out.push(x);
  return out;
}

export function repeatLabel(r: Repeat): string {
  const n = Math.max(1, r.every);
  if (r.unit === 'week' && r.weekdays?.length) {
    const w = [...r.weekdays].sort();
    if (w.join() === '1,2,3,4,5') return 'Weekdays';
    if (w.length === 7) return 'Daily';
    return (w.length === 1 ? 'Every ' : '') + w.map((d) => DAY_NAMES[d]).join(', ');
  }
  const names = { day: ['Daily', 'days'], week: ['Weekly', 'weeks'], month: ['Monthly', 'months'], year: ['Yearly', 'years'] }[r.unit];
  return n === 1 ? names[0] : `Every ${n} ${names[1]}`;
}

const DAY_RX: Record<string, number> = { sun: 0, mon: 1, tue: 2, wed: 3, thu: 4, fri: 5, sat: 6 };

/** pulls "every …"/"daily"/… out of quick-add text */
export function parseRepeat(text: string): { text: string; repeat?: Repeat } {
  let repeat: Repeat | undefined;
  const dayWord = '(?:sun|mon|tue|tues|wed|thu|thur|thurs|fri|sat)(?:day|nesday|rsday|urday|sday)?';
  const rx = new RegExp(
    `\\s(?:(daily|weekly|monthly|yearly|annually)|every\\s+(?:(weekday|weekend|day|week|month|year)|(\\d+)\\s+(days?|weeks?|months?|years?)|(other)\\s+(day|week|month)|(${dayWord}(?:(?:\\s*(?:,|and|&)\\s*|\\s+)${dayWord})*)))\\b`,
    'i',
  );
  const out = text.replace(rx, (_m, simple, unitWord, num, numUnit, other, otherUnit, days) => {
    const unitOf = (u: string) => (u.toLowerCase().startsWith('d') ? 'day' : u.toLowerCase().startsWith('w') ? 'week' : u.toLowerCase().startsWith('m') ? 'month' : 'year') as Repeat['unit'];
    if (simple) repeat = { unit: unitOf(simple.replace(/^annually$/i, 'year').replace(/ly$/i, '').replace(/^dai$/i, 'day')), every: 1 };
    else if (unitWord) {
      const u = unitWord.toLowerCase();
      if (u === 'weekday') repeat = { unit: 'week', every: 1, weekdays: [1, 2, 3, 4, 5] };
      else if (u === 'weekend') repeat = { unit: 'week', every: 1, weekdays: [0, 6] };
      else repeat = { unit: unitOf(u), every: 1 };
    } else if (num) repeat = { unit: unitOf(numUnit), every: Number(num) };
    else if (other) repeat = { unit: unitOf(otherUnit), every: 2 };
    else if (days) {
      const wd = [...new Set((days as string).toLowerCase().match(/sun|mon|tue|wed|thu|fri|sat/g)!.map((d) => DAY_RX[d]))].sort();
      repeat = { unit: 'week', every: 1, weekdays: wd };
    }
    return '';
  });
  return { text: out, repeat };
}

