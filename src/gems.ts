// Gems & sockets. Gems come from real actions (the stat you train), chests and bosses.
// Socket them into gear; three of a kind combine into the next quality. Removing a gem is free.
import type { StatKey } from './types';
import type { AffixKind } from './gear';

export type GemType = 'ruby' | 'sapphire' | 'emerald' | 'amethyst' | 'topaz' | 'diamond' | 'onyx';
/** a gem id: "<type>:<quality 0-5>" */
export type GemId = string;

export const GEM_QUALITIES = ['Chipped', 'Flawed', 'Polished', 'Flawless', 'Perfect', 'Radiant'];
export const GEM_MAXQ = GEM_QUALITIES.length - 1;

export interface GemInfo {
  name: string;
  emoji: string;
  color: string;
  /** stat gems add stat points */
  stat?: StatKey;
  /** bonus gems add a % bonus */
  k?: AffixKind;
  values: number[];
  from: string;
}

export const GEMS: Record<GemType, GemInfo> = {
  ruby: { name: 'Ruby', emoji: '🔴', color: '#ef4444', stat: 'STR', values: [2, 4, 7, 11, 16, 23], from: 'STR actions, chests, bosses' },
  sapphire: { name: 'Sapphire', emoji: '🔵', color: '#3b82f6', stat: 'INT', values: [2, 4, 7, 11, 16, 23], from: 'INT actions, chests, bosses' },
  emerald: { name: 'Emerald', emoji: '🟢', color: '#22c55e', stat: 'VIT', values: [2, 4, 7, 11, 16, 23], from: 'VIT actions, chests, bosses' },
  amethyst: { name: 'Amethyst', emoji: '🟣', color: '#a855f7', stat: 'WIS', values: [2, 4, 7, 11, 16, 23], from: 'WIS actions, chests, bosses' },
  topaz: { name: 'Topaz', emoji: '🟡', color: '#eab308', k: 'gold', values: [2, 3, 5, 7, 10, 14], from: 'bosses, dungeons, gold+ chests' },
  diamond: { name: 'Diamond', emoji: '⚪', color: '#e2e8f0', k: 'xp', values: [1, 2, 3, 4.5, 6.5, 9], from: 'bosses, dungeons, gold+ chests' },
  onyx: { name: 'Onyx', emoji: '⚫', color: '#475569', k: 'boss', values: [3, 5, 8, 12, 17, 24], from: 'bosses, dungeons, gold+ chests' },
};
export const GEM_TYPES = Object.keys(GEMS) as GemType[];
export const STAT_GEM: Record<StatKey, GemType> = { STR: 'ruby', INT: 'sapphire', VIT: 'emerald', WIS: 'amethyst' };
export const BONUS_GEMS: GemType[] = ['topaz', 'diamond', 'onyx'];

export const gemId = (t: GemType, q: number): GemId => `${t}:${q}`;
export function parseGem(id: GemId): { t: GemType; q: number; info: GemInfo } | undefined {
  const [t, q] = id.split(':');
  const info = GEMS[t as GemType];
  if (!info) return undefined;
  return { t: t as GemType, q: Math.max(0, Math.min(GEM_MAXQ, Number(q) || 0)), info };
}
export function gemName(id: GemId) {
  const g = parseGem(id);
  return g ? `${GEM_QUALITIES[g.q]} ${g.info.name}` : id;
}
export function gemText(id: GemId) {
  const g = parseGem(id);
  if (!g) return '';
  const v = g.info.values[g.q];
  if (g.info.stat) return `+${v} ${g.info.stat}`;
  return g.info.k === 'xp' ? `+${v}% XP` : g.info.k === 'gold' ? `+${v}% gold` : `+${v}% boss damage`;
}
export const gemEmoji = (id: GemId) => parseGem(id)?.info.emoji ?? '💠';

/** gold to fuse 3 gems of quality q into one of q+1 */
export const combineCost = (q: number) => 15 * (q + 1) * (q + 1);

/** chance a real action with this base XP finds a chipped gem of the stat it trains */
export const actionGemChance = (baseXp: number) => Math.min(0.12, 0.015 + baseXp * 0.0012);

/** sockets a fresh drop gets */
export function rollSockets(rarityIdx: number, rnd = Math.random): number {
  if (rarityIdx <= 1) return rnd() < 0.08 ? 1 : 0;
  if (rarityIdx === 2) return rnd() < 0.35 ? 1 : 0;
  if (rarityIdx === 3) return 1 + (rnd() < 0.25 ? 1 : 0);
  return 1 + (rnd() < 0.5 ? 1 : 0);
}
export const MAX_SOCKETS = 3;

/** quality of a gem found somewhere that "rates" r (0 = early zone, grows slowly) */
export function rollGemQuality(base: number, rnd = Math.random) {
  let q = base;
  if (rnd() < 0.3) q++;
  if (rnd() < 0.08) q++;
  return Math.max(0, Math.min(GEM_MAXQ - 1, q));
}
