// Cached-image versions of creature and pet portraits, for long lists (bestiary, boss lists).
import { CachedArt, svgUrl } from './ItemArt';
import { Creature } from './creatures';
import { PetArt } from './pets';

export function CreatureIcon({ name, size = 44, fallback, ring = false }: { name: string; size?: number; fallback?: string; ring?: boolean }) {
  const k = `cr|${name}|${ring ? 1 : 0}`;
  return <CachedArt k={k} make={() => svgUrl(k, () => <Creature name={name} size={100} ring={ring} />)} size={size} fallback={fallback} className="creature-ico" />;
}

export function PetIcon({ sp, stage, size = 44, fallback }: { sp: string; stage: number; size?: number; fallback?: string }) {
  const k = `pet|${sp}|${stage}`;
  return <CachedArt k={k} make={() => svgUrl(k, () => <PetArt sp={sp} stage={stage} size={100} ring={false} />)} size={size} fallback={fallback} className="creature-ico" />;
}
