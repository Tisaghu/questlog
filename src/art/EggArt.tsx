// Pet eggs by rarity: a speckled egg, a glowing blue one, a golden mythic one
import { useId } from 'react';
import { mix } from './kit';

const LOOK = {
  common: { c: '#e7dcc8', spots: '#a8906a', glow: undefined },
  rare: { c: '#60a5fa', spots: '#dbeafe', glow: '#60a5fa' },
  mythic: { c: '#fbbf24', spots: '#fff7d6', glow: '#fbbf24' },
} as const;

export function EggArt({ rarity, size = 36 }: { rarity: 'common' | 'rare' | 'mythic'; size?: number }) {
  const u = 'eg' + useId().replace(/[^a-zA-Z0-9]/g, '');
  const l = LOOK[rarity] ?? LOOK.common;
  return (
    <svg className="egg-art" viewBox="0 0 32 36" width={size} height={size * 1.12} aria-hidden>
      <defs>
        <radialGradient id={`${u}b`} cx="0.35" cy="0.3" r="0.85">
          <stop offset="0" stopColor={mix(l.c, '#ffffff', 0.6)} />
          <stop offset="0.6" stopColor={l.c} />
          <stop offset="1" stopColor={mix(l.c, '#000000', 0.45)} />
        </radialGradient>
        {l.glow && (
          <radialGradient id={`${u}g`}>
            <stop offset="0" stopColor={l.glow} stopOpacity="0.55" />
            <stop offset="1" stopColor={l.glow} stopOpacity="0" />
          </radialGradient>
        )}
      </defs>
      {l.glow && <circle cx="16" cy="20" r="16" fill={`url(#${u}g)`} />}
      <path d="M16 3 Q27 3 27 20 Q27 33 16 33 Q5 33 5 20 Q5 3 16 3Z" fill={`url(#${u}b)`} stroke="#0b0a10" strokeWidth="1.2" />
      {[[11, 13, 1.8], [20, 18, 2.4], [13, 25, 1.5], [21, 27, 1.2], [17, 9, 1.1]].map(([x, y, r], i) => (
        <circle key={i} cx={x} cy={y} r={r} fill={l.spots} opacity="0.75" />
      ))}
      {rarity === 'rare' && <path d="M8 21 L12 18 L16 22 L20 18 L24 21" stroke="#dbeafe" strokeWidth="1.2" fill="none" opacity="0.8" />}
      {rarity === 'mythic' && (
        <g fill="#fff">
          <path d="M26 6 l1 2.5 2.5 1 -2.5 1 -1 2.5 -1 -2.5 -2.5 -1 2.5 -1Z" />
          <path d="M5 9 l0.7 1.6 1.6 0.7 -1.6 0.7 -0.7 1.6 -0.7 -1.6 -1.6 -0.7 1.6 -0.7Z" />
        </g>
      )}
      <path d="M10 9 Q12 5 15 5" stroke="#fff" strokeWidth="1.4" fill="none" opacity="0.7" strokeLinecap="round" />
    </svg>
  );
}
