import { HOUR, MIN, addDays, dayKey, startOfDay } from './time';

export interface SleepNight {
  id: string;
  /** day key of the morning you woke up */
  day: string;
  start: number;
  end: number;
  /** minutes awake in the middle of the night (phone use) */
  awakeMin: number;
  /** when "Going to bed" was tapped */
  bedAt?: number;
}

/** what the phone suggests; the user confirms or nudges it */
export interface SleepEstimate {
  start: number;
  end: number;
  awakeMin: number;
  bedAt?: number;
  /** last phone use before sleep (if after going to bed) */
  lastUse?: number;
  /** first real phone use in the morning */
  firstUse?: number;
  /** short screen checks during the night */
  blips: number;
  /** learned "time to fall asleep" already added to start */
  lagMin: number;
  /** usage access was available, so the times come from the phone */
  fromPhone: boolean;
}

export const DEFAULT_SLEEP_GOAL = 480;
/** screen-on periods shorter than this are glances (checking the time), not being awake */
const GLANCE = 3 * MIN;
/** screen-on periods closer than this are one session of use */
const JOIN = 2 * MIN;
/** an off period at least this long counts as sleep */
const SLEEP_GAP = 45 * MIN;
/** waking in the night for up to this long still belongs to the same night */
const NIGHT_WAKE = 90 * MIN;


/** periods the screen was on in [from, to] */
export async function screenUse(from: number, to: number): Promise<[number, number][] | null> {
  const { isNative } = await import('./native');
  if (!isNative) return null;
  try {
    const { events } = await (await import('./usage')).getScreenEvents(from, to);
    const out: [number, number][] = [];
    let onAt: number | null = null;
    for (const e of events.sort((a, b) => a.at - b.at)) {
      if (e.on) onAt ??= e.at;
      else if (onAt !== null) {
        out.push([onAt, e.at]);
        onAt = null;
      }
    }
    if (onAt !== null) out.push([onAt, to]);
    return out;
  } catch {
    return null;
  }
}

/**
 * Work out last night's sleep from screen use.
 * - glances under 3 minutes are ignored (counted as brief wakes)
 * - the longest screen-off stretch of 45m+ is the core of the night; neighbouring stretches join it when
 *   you were only up for a few minutes in between (bathroom, checking the phone)
 * - with a bedtime tap, sleep can't start before it
 */
export function estimateSleep(use: [number, number][] | null, from: number, to: number, bedAt?: number, lagMin = 0): SleepEstimate | null {
  const begin = bedAt ?? from;
  if (!use) {
    if (!bedAt || to - bedAt < 2 * HOUR) return null;
    const start = Math.min(bedAt + lagMin * MIN, to - HOUR);
    return { start, end: to, awakeMin: 0, bedAt, blips: 0, lagMin: start > bedAt ? lagMin : 0, fromPhone: false };
  }
  // join nearby screen-on periods into sessions, then split glances from real use
  const joined: [number, number][] = [];
  for (const [a, b] of use.filter(([a, b]) => b > begin && a < to).sort((x, y) => x[0] - y[0])) {
    const last = joined[joined.length - 1];
    if (last && a - last[1] <= JOIN) last[1] = Math.max(last[1], b);
    else joined.push([Math.max(a, begin), Math.min(b, to)]);
  }
  const real = joined.filter(([a, b]) => b - a >= GLANCE);
  const glances = joined.filter(([a, b]) => b - a < GLANCE);
  // screen-off gaps between real use (the window edges count as edges)
  const gaps: { a: number; b: number }[] = [];
  let cursor = begin;
  for (const [a, b] of real) {
    if (a > cursor) gaps.push({ a: cursor, b: a });
    cursor = Math.max(cursor, b);
  }
  if (to > cursor) gaps.push({ a: cursor, b: to });
  const sleepGaps = gaps.filter((g) => g.b - g.a >= SLEEP_GAP);
  if (!sleepGaps.length) return null;
  let core = sleepGaps.reduce((x, y) => (y.b - y.a > x.b - x.a ? y : x));
  let i0 = gaps.indexOf(core);
  let i1 = i0;
  // grow the night across short wakes
  while (i0 > 0 && gaps[i0 - 1].b - gaps[i0 - 1].a >= SLEEP_GAP && gaps[i0].a - gaps[i0 - 1].b <= NIGHT_WAKE) i0--;
  while (i1 < gaps.length - 1 && gaps[i1 + 1].b - gaps[i1 + 1].a >= SLEEP_GAP && gaps[i1 + 1].a - gaps[i1].b <= NIGHT_WAKE) i1++;
  core = { a: gaps[i0].a, b: gaps[i1].b };
  let awake = 0;
  for (let i = i0; i < i1; i++) awake += gaps[i + 1].a - gaps[i].b;
  // morning: a quick look at the phone that isn't followed by more sleep is waking up, not a night glance
  const inside = glances.filter(([a]) => a > core.a && a < core.b).sort((x, y) => x[0] - y[0]);
  let wake = core.b;
  for (let i = inside.length - 1; i >= 0 && wake - inside[i][1] < SLEEP_GAP; i--) wake = inside[i][0];
  const morningUse = wake < core.b || core.b < to;
  core = { a: core.a, b: wake };
  // still "asleep" right now with no morning use yet: nothing to end the night on
  const ended = morningUse || to - core.a >= 3 * HOUR;
  if (!ended || core.b - core.a - awake < 90 * MIN) return null;
  const lastUse = core.a > begin ? core.a : undefined;
  // fell asleep with the phone down (e.g. TV): add the learned time it usually takes to drop off
  const lag = !lastUse && bedAt ? lagMin : 0;
  const start = core.a + lag * MIN;
  return {
    start,
    end: core.b,
    awakeMin: Math.round(awake / MIN),
    bedAt,
    lastUse,
    firstUse: morningUse ? core.b : undefined,
    blips: glances.filter(([a]) => a > core.a && a < core.b).length,
    lagMin: lag,
    fromPhone: true,
  };
}

/** minutes asleep */
export const sleptMin = (n: { start: number; end: number; awakeMin: number }) => Math.max(0, Math.round((n.end - n.start) / MIN - n.awakeMin));

/** the usual extra time between lying down (phone away) and falling asleep, learned from your corrections */
export function learnedLag(lags: number[] | undefined): number {
  const l = (lags ?? []).slice(-7);
  if (l.length < 2) return 0;
  const sorted = [...l].sort((a, b) => a - b);
  return Math.max(0, Math.round(sorted[Math.floor(sorted.length / 2)] / 5) * 5);
}

/** look for last night's sleep: from bedtime (or 6pm yesterday) until now */
export async function findLastNight(bedAt: number | undefined, lags: number[] | undefined, now = Date.now()): Promise<SleepEstimate | null> {
  const from = bedAt ?? addDays(startOfDay(now), -1) + 18 * HOUR;
  const use = await screenUse(from - HOUR, now);
  return estimateSleep(use, from, now, bedAt, learnedLag(lags));
}

/** the morning check: should Questlog ask about last night? */
export function shouldAsk(s: { nights?: SleepNight[]; sleepAsked?: string; bedAt?: number }, now = Date.now()): boolean {
  const h = new Date(now).getHours();
  const today = dayKey(now);
  if (s.sleepAsked === today || s.nights?.some((n) => n.day === today)) return false;
  // never at night (opening the app at 2am isn't morning), and give a bedtime tap at least 3h
  if (h < 4 || h >= 14) return false;
  return !s.bedAt || now - s.bedAt >= 3 * HOUR;
}
