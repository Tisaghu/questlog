// Your Shadow: a dark copy of your hero, fed by time-sink minutes. Each week your light (XP earned) fights its darkness.
export interface ShadowState {
  level: number;
  wins: number;
  losses: number;
  /** week (dayKey of its Monday) being fought */
  week?: string;
}

export const newShadow = (): ShadowState => ({ level: 1, wins: 0, losses: 0 });

/** darkness per time-sink minute */
export const darkPerMin = (lvl: number) => 2 + lvl * 0.4;
/** the shadow's base darkness each week (so you have to actually show up) */
export const darkBase = (lvl: number, heroLevel: number) => Math.round(120 + heroLevel * 6 + lvl * 40);

export function weekScore(sh: ShadowState, heroLevel: number, goodXp: number, sinkMin: number) {
  const dark = Math.round(darkBase(sh.level, heroLevel) + sinkMin * darkPerMin(sh.level));
  return { light: Math.round(goodXp), dark };
}

export const shadowName = (lvl: number) =>
  ['Shadow', 'Lurking Shadow', 'Hungry Shadow', 'Dark Reflection', 'Umbral Twin', 'Nightmare Self', 'The Unmade You'][Math.min(6, Math.floor((lvl - 1) / 2))];
