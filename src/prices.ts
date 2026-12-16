// Prices that grow gently with your level, because gold income grows with level too
// (chests, bosses and town quests pay more as you level). About ×2 at level 100, ×3 at level 200.
export const priceScale = (level: number) => 1 + Math.max(0, level - 1) / 100;
export const scaled = (gold: number, level: number) => Math.round(gold * priceScale(level));
