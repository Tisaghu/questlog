// The supply stall (Shop page): timber and the basic building materials, always in stock, never cheap.
// Each bundle bought costs 15% more than the last one that day; prices reset at midnight.
import { scaled } from './prices';

export type StallId = 'timber' | 'herb' | 'ore' | 'ink' | 'crystal';
export interface StallItem {
  id: StallId;
  n: number;
  base: number;
}
export const STALL: StallItem[] = [
  { id: 'timber', n: 5, base: 500 },
  { id: 'herb', n: 10, base: 350 },
  { id: 'ore', n: 10, base: 350 },
  { id: 'ink', n: 10, base: 350 },
  { id: 'crystal', n: 10, base: 350 },
];
export const STALL_STEP = 1.15;

/** price of the next bundle, given how many were bought today */
export const stallPrice = (it: StallItem, boughtToday: number, level: number) => scaled(it.base * Math.pow(STALL_STEP, boughtToday), level);
