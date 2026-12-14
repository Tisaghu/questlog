// Activity mastery: every good activity (including your own custom ones) levels up from the time you put into it.
// Perks are about that activity itself, so they work for anything: more XP from it, more materials, and a title.
import type { Activity, Session } from './types';
import { MIN } from './time';

export const MASTERY_MAX = 50;
/** total minutes needed to reach a mastery level */
export const masteryNeed = (lvl: number) => Math.round(30 * Math.pow(lvl, 1.6));

export function masteryLevel(minutes: number) {
  let l = 0;
  while (l < MASTERY_MAX && minutes >= masteryNeed(l + 1)) l++;
  return l;
}

export const RANKS: [level: number, name: string][] = [
  [1, 'Novice'],
  [5, 'Apprentice'],
  [10, 'Adept'],
  [20, 'Expert'],
  [30, 'Master'],
  [40, 'Grandmaster'],
  [50, 'Legend'],
];
export function rankName(lvl: number): string | undefined {
  let r: string | undefined;
  for (const [l, n] of RANKS) if (lvl >= l) r = n;
  return r;
}
export const masteryTitle = (a: Pick<Activity, 'name'>, lvl: number) => {
  const r = rankName(lvl);
  return r ? `${a.name} ${r}` : undefined;
};

/** +1% XP from this activity per mastery level, +5% materials per level */
export const masteryXpPct = (lvl: number) => lvl;
export const masteryMatPct = (lvl: number) => lvl * 5;

export function minutesOf(sessions: Session[], activityId: string) {
  let m = 0;
  for (const s of sessions) if (s.activityId === activityId) m += (s.end - s.start) / MIN;
  return m;
}

export function masteryOf(sessions: Session[], a: Activity) {
  const minutes = minutesOf(sessions, a.id);
  const level = masteryLevel(minutes);
  const cur = masteryNeed(level);
  const next = level >= MASTERY_MAX ? cur : masteryNeed(level + 1);
  return { minutes, level, cur, next, rank: rankName(level), title: masteryTitle(a, level) };
}
