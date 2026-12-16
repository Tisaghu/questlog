// The style shop: purely visual things bought with gold. No power, just collecting and showing off.
import { scaled } from './prices';

export type CosmeticKind = 'dye' | 'aura' | 'title' | 'theme';
export interface Cosmetic {
  id: string;
  kind: CosmeticKind;
  name: string;
  /** dye/aura color; title text; theme id */
  value: string;
  base: number;
  desc: string;
}

export const COSMETICS: Cosmetic[] = [
  // dyes: recolor the cloth of everything you wear (metal keeps its look)
  { id: 'dye:crimson', kind: 'dye', name: 'Crimson Dye', value: '#b91c1c', base: 2500, desc: 'Deep red cloth' },
  { id: 'dye:royal', kind: 'dye', name: 'Royal Blue Dye', value: '#1d4ed8', base: 2500, desc: 'Kingly blue cloth' },
  { id: 'dye:forest', kind: 'dye', name: 'Forest Dye', value: '#166534', base: 2500, desc: 'Woodland green cloth' },
  { id: 'dye:midnight', kind: 'dye', name: 'Midnight Dye', value: '#1e1b4b', base: 3500, desc: 'Almost-black indigo' },
  { id: 'dye:snow', kind: 'dye', name: 'Snow Dye', value: '#e5e7eb', base: 3500, desc: 'Bright white cloth' },
  { id: 'dye:rose', kind: 'dye', name: 'Rose Dye', value: '#db2777', base: 3500, desc: 'Bold pink cloth' },
  { id: 'dye:ember', kind: 'dye', name: 'Ember Dye', value: '#ea580c', base: 3500, desc: 'Glowing orange cloth' },
  { id: 'dye:gold', kind: 'dye', name: 'Cloth-of-Gold Dye', value: '#ca8a04', base: 9000, desc: 'Woven with gold thread' },
  // auras: a glow and drifting sparks around your hero
  { id: 'aura:ember', kind: 'aura', name: 'Ember Aura', value: '#f97316', base: 8000, desc: 'Drifting sparks' },
  { id: 'aura:frost', kind: 'aura', name: 'Frost Aura', value: '#7dd3fc', base: 8000, desc: 'A cold shimmer' },
  { id: 'aura:verdant', kind: 'aura', name: 'Verdant Aura', value: '#4ade80', base: 8000, desc: 'Green life around you' },
  { id: 'aura:arcane', kind: 'aura', name: 'Arcane Aura', value: '#c084fc', base: 12000, desc: 'Violet magic' },
  { id: 'aura:golden', kind: 'aura', name: 'Golden Aura', value: '#fde047', base: 25000, desc: 'Shine like a legend' },
  { id: 'aura:void', kind: 'aura', name: 'Void Aura', value: '#ec4899', base: 40000, desc: 'The stars bend toward you' },
  // titles
  { id: 'title:wealthy', kind: 'title', name: 'Title: the Wealthy', value: 'the Wealthy', base: 5000, desc: 'Shown under your name' },
  { id: 'title:patron', kind: 'title', name: 'Title: Patron of the Arts', value: 'Patron of the Arts', base: 9000, desc: 'Shown under your name' },
  { id: 'title:merchant', kind: 'title', name: 'Title: Merchant Prince', value: 'Merchant Prince', base: 15000, desc: 'Shown under your name' },
  { id: 'title:magnificent', kind: 'title', name: 'Title: the Magnificent', value: 'the Magnificent', base: 25000, desc: 'Shown under your name' },
  { id: 'title:hoard', kind: 'title', name: 'Title: Keeper of the Hoard', value: 'Keeper of the Hoard', base: 50000, desc: 'Shown under your name' },
  { id: 'title:golden', kind: 'title', name: 'Title: the Golden', value: 'the Golden', base: 100000, desc: 'Shown under your name' },
  // homestead themes
  { id: 'theme:autumn', kind: 'theme', name: 'Autumn Homestead', value: 'autumn', base: 10000, desc: 'Amber trees and falling leaves' },
  { id: 'theme:winter', kind: 'theme', name: 'Winter Homestead', value: 'winter', base: 10000, desc: 'Snowy ground and drifting flakes' },
  { id: 'theme:sakura', kind: 'theme', name: 'Blossom Homestead', value: 'sakura', base: 15000, desc: 'Pink blossoms on the breeze' },
  { id: 'theme:twilight', kind: 'theme', name: 'Twilight Homestead', value: 'twilight', base: 20000, desc: 'Violet dusk and fireflies' },
];
export const cosmeticById = (id: string | undefined) => COSMETICS.find((c) => c.id === id);
export const cosmeticPrice = (c: Cosmetic, level: number) => scaled(c.base, level);
export const COSMETIC_KINDS: { kind: CosmeticKind; label: string }[] = [
  { kind: 'dye', label: '🎨 Dyes' },
  { kind: 'aura', label: '✨ Auras' },
  { kind: 'title', label: '🏷️ Titles' },
  { kind: 'theme', label: '🏡 Home themes' },
];
