// Stat glyphs: a gauntleted fist (STR), an open tome (INT), a living heart (VIT), a seeing crystal (WIS)
import { useId } from 'react';
import type { StatKey } from '../types';

const K = '#0b0a10';

export function StatArt({ stat, size = 30 }: { stat: StatKey; size?: number }) {
  const u = 'st' + useId().replace(/[^a-zA-Z0-9]/g, '');
  const g = (id: string, a: string, b: string) => (
    <linearGradient id={u + id} x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stopColor={a} />
      <stop offset="1" stopColor={b} />
    </linearGradient>
  );
  let body;
  if (stat === 'STR')
    body = (
      <g>
        <defs>{g('m', '#e5e7eb', '#6b7280')}{g('c', '#fca5a5', '#b91c1c')}</defs>
        {/* gauntlet cuff */}
        <path d="M10 26 L22 26 L23 34 L9 34Z" fill={`url(#${u}c)`} stroke={K} strokeWidth="1" />
        {/* fist */}
        <path d="M8 14 Q8 9 13 9 L24 9 Q29 9 29 14 L29 20 Q29 26 23 26 L11 26 Q8 26 8 22Z" fill={`url(#${u}m)`} stroke={K} strokeWidth="1.1" />
        <path d="M13 9 L13 16 M18 9 L18 16 M23 9 L23 16" stroke={K} strokeWidth="0.9" />
        <path d="M8 18 Q14 16 20 19 L20 22" stroke={K} strokeWidth="1" fill="none" />
        <path d="M11 11 L14 11 M16 11 L19 11" stroke="#fff" strokeWidth="1" opacity="0.7" />
        <path d="M3 8 L6 10 M2 15 L6 15 M4 21 L7 19" stroke="#f87171" strokeWidth="1.4" strokeLinecap="round" />
      </g>
    );
  else if (stat === 'INT')
    body = (
      <g>
        <defs>{g('p', '#f5f0e1', '#c9bd9a')}{g('c', '#93c5fd', '#1d4ed8')}</defs>
        <path d="M18 12 Q10 8 3 10 L3 30 Q10 28 18 32Z" fill={`url(#${u}p)`} stroke={K} strokeWidth="1" />
        <path d="M18 12 Q26 8 33 10 L33 30 Q26 28 18 32Z" fill={`url(#${u}p)`} stroke={K} strokeWidth="1" />
        <path d="M3 30 Q10 28 18 32 Q26 28 33 30 L33 33 Q26 31 18 35 Q10 31 3 33Z" fill={`url(#${u}c)`} stroke={K} strokeWidth="1" />
        <path d="M6 15 Q11 14 15 16 M6 19 Q11 18 15 20 M6 23 Q10 22 14 24 M21 16 Q25 14 30 15 M21 20 Q25 18 30 19" stroke="#78716c" strokeWidth="0.9" fill="none" />
        <path d="M24 4 L25.4 8 L29.5 8 L26.2 10.4 L27.4 14.4 L24 12 L20.6 14.4 L21.8 10.4 L18.5 8 L22.6 8Z" fill="#60a5fa" stroke={K} strokeWidth="0.7" transform="translate(1 -2) scale(0.95)" />
      </g>
    );
  else if (stat === 'VIT')
    body = (
      <g>
        <defs>
          <radialGradient id={u + 'h'} cx="0.35" cy="0.3" r="0.8">
            <stop offset="0" stopColor="#fda4af" />
            <stop offset="0.55" stopColor="#e11d48" />
            <stop offset="1" stopColor="#7f1d1d" />
          </radialGradient>
        </defs>
        <path d="M18 33 Q4 24 4 14 Q4 6 11 6 Q16 6 18 11 Q20 6 25 6 Q32 6 32 14 Q32 24 18 33Z" fill={`url(#${u}h)`} stroke={K} strokeWidth="1.1" />
        {/* a sprouting leaf: vitality that grows */}
        <path d="M18 11 Q16 4 20 1 Q24 4 20 9Z" fill="#65a30d" stroke={K} strokeWidth="0.7" />
        <path d="M9 13 Q10 9 13 9" stroke="#fff" strokeWidth="1.4" fill="none" opacity="0.7" strokeLinecap="round" />
        <path d="M8 19 L13 19 L15 15 L18 23 L20 18 L28 18" stroke="#fff1f2" strokeWidth="1.3" fill="none" strokeLinejoin="round" opacity="0.85" />
      </g>
    );
  else
    body = (
      <g>
        <defs>
          <radialGradient id={u + 'o'} cx="0.35" cy="0.3" r="0.8">
            <stop offset="0" stopColor="#f5d0fe" />
            <stop offset="0.5" stopColor="#a855f7" />
            <stop offset="1" stopColor="#3b0764" />
          </radialGradient>
          {g('b', '#fcd34d', '#92400e')}
        </defs>
        <path d="M9 30 L27 30 L30 35 L6 35Z" fill={`url(#${u}b)`} stroke={K} strokeWidth="1" />
        <circle cx="18" cy="17" r="13" fill={`url(#${u}o)`} stroke={K} strokeWidth="1.1" />
        <path d="M10 17 Q18 10 26 17 Q18 24 10 17Z" fill="#fdf4ff" stroke={K} strokeWidth="0.8" />
        <circle cx="18" cy="17" r="3.4" fill="#581c87" />
        <circle cx="19" cy="16" r="1.1" fill="#fff" />
        <path d="M9 11 Q11 7 15 6" stroke="#fff" strokeWidth="1.3" fill="none" opacity="0.6" strokeLinecap="round" />
      </g>
    );
  return (
    <svg className="stat-art" viewBox="0 0 36 36" width={size} height={size} aria-hidden>
      {body}
    </svg>
  );
}
