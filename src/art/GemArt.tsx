// Gems: small faceted stones lit from the upper right, light enough to sit inline in text.
// Quality 0..5 changes the cut: rough chip, simple cut, then more facets, a sparkle and finally a glow.
import { useId } from 'react';
import { mix } from './kit';
import { parseGem, GEMS, type GemId, type GemType } from '../gems';

const CUTS: string[][] = [
  // 0 rough chip
  ['M5 13 L8 5 L15 4 L19 10 L16 18 L8 19Z'],
  // 1 simple cushion
  ['M6 6 L18 6 L20 12 L18 18 L6 18 L4 12Z', 'M8 8 L16 8 L16 16 L8 16Z'],
  // 2 hexagon cut
  ['M12 3 L20 8 L20 16 L12 21 L4 16 L4 8Z', 'M12 7 L16 9.5 L16 14.5 L12 17 L8 14.5 L8 9.5Z'],
  // 3 octagon step cut
  ['M8 3 L16 3 L21 8 L21 16 L16 21 L8 21 L3 16 L3 8Z', 'M9.5 7 L14.5 7 L17 9.5 L17 14.5 L14.5 17 L9.5 17 L7 14.5 L7 9.5Z'],
  // 4 brilliant (top view)
  ['M12 2 L19 5 L22 12 L19 19 L12 22 L5 19 L2 12 L5 5Z', 'M12 7 L16 8.5 L17 12 L16 15.5 L12 17 L8 15.5 L7 12 L8 8.5Z'],
  // 5 radiant star cut
  ['M12 1.5 L15 6 L21 5 L19 11 L22.5 15 L17 17 L16 22.5 L12 19.5 L8 22.5 L7 17 L1.5 15 L5 11 L3 5 L9 6Z', 'M12 7 L15 9 L16 12.5 L14 16 L10 16 L8 12.5 L9 9Z'],
];

export function GemArt({ id, type, q = 2, size = 18 }: { id?: GemId; type?: GemType; q?: number; size?: number }) {
  const u = 'gm' + useId().replace(/[^a-zA-Z0-9]/g, '');
  const p = id ? parseGem(id) : undefined;
  const info = p?.info ?? (type ? GEMS[type] : undefined);
  const qq = Math.max(0, Math.min(5, p?.q ?? q));
  const c = info?.color ?? '#a5b4fc';
  const [outer, inner] = CUTS[qq];
  return (
    <svg className="gem-art" viewBox="0 0 24 24" width={size} height={size} aria-hidden>
      <defs>
        <linearGradient id={`${u}b`} x1="1" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={mix(c, '#ffffff', 0.55)} />
          <stop offset="0.45" stopColor={c} />
          <stop offset="1" stopColor={mix(c, '#000000', 0.7)} />
        </linearGradient>
        <linearGradient id={`${u}t`} x1="1" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={mix(c, '#ffffff', 0.8)} />
          <stop offset="1" stopColor={mix(c, '#000000', 0.25)} />
        </linearGradient>
        {qq >= 5 && (
          <radialGradient id={`${u}g`}>
            <stop offset="0" stopColor={c} stopOpacity="0.7" />
            <stop offset="1" stopColor={c} stopOpacity="0" />
          </radialGradient>
        )}
      </defs>
      {qq >= 5 && <circle cx="12" cy="12" r="12" fill={`url(#${u}g)`} />}
      <path d={outer} fill={`url(#${u}b)`} stroke="#020203" strokeWidth="0.9" strokeLinejoin="round" />
      {inner && <path d={inner} fill={`url(#${u}t)`} stroke="#02020399" strokeWidth="0.5" strokeLinejoin="round" />}
      {qq >= 2 && <path d={qq >= 4 ? 'M12 2 L12 7 M22 12 L17 12 M12 22 L12 17 M2 12 L7 12 M19 5 L16 8.5 M5 19 L8 15.5' : 'M12 3 L12 7 M20 8 L16 9.5 M4 16 L8 14.5'} stroke="#ffffff" strokeOpacity="0.28" strokeWidth="0.6" />}
      <path d="M14 7.5 L16.5 8.6" stroke="#fff" strokeOpacity="0.85" strokeWidth="1.1" strokeLinecap="round" />
      {qq >= 3 && <path d="M18.5 3.5 L19.2 5.3 L21 6 L19.2 6.7 L18.5 8.5 L17.8 6.7 L16 6 L17.8 5.3Z" fill="#fff" opacity="0.9" />}
    </svg>
  );
}
