// Painted icons for crafting recipes (in place of emoji)
import { useId, type ReactNode } from 'react';
import { mix } from './kit';

const K = '#0b0a10';

function flask(g: string, neck: 'round' | 'tall' | 'square', c: string): ReactNode {
  const body =
    neck === 'round'
      ? 'M13 4 L19 4 L19 11 Q27 14 27 21 Q27 29 16 29 Q5 29 5 21 Q5 14 13 11Z'
      : neck === 'tall'
        ? 'M14 3 L18 3 L18 13 L25 27 Q25 29 23 29 L9 29 Q7 29 7 27 L14 13Z'
        : 'M12 4 L20 4 L20 9 L24 11 L24 28 L8 28 L8 11 L12 9Z';
  const liquid =
    neck === 'round'
      ? 'M6 20 Q16 17 26 20 Q26 28 16 28 Q6 28 6 20Z'
      : neck === 'tall'
        ? 'M11 20 L21 20 L24.5 27 Q24 28 23 28 L9 28 Q8 28 7.5 27Z'
        : 'M9 17 L23 17 L23 27 L9 27Z';
  return (
    <g>
      <path d={body} fill="#e0f2fe" fillOpacity="0.25" stroke={K} strokeWidth="1.2" />
      <path d={liquid} fill={g} />
      <rect x={neck === 'tall' ? 13 : 12} y="1.5" width={neck === 'tall' ? 6 : 8} height="3.4" rx="1" fill="#92400e" stroke={K} strokeWidth="0.8" />
      <path d={neck === 'tall' ? 'M15 15 L12 22' : 'M9 15 Q8 18 9 21'} stroke="#fff" strokeWidth="1.3" opacity="0.6" strokeLinecap="round" fill="none" />
      <circle cx="19" cy="23" r="1.2" fill={mix(c, '#ffffff', 0.6)} />
      <circle cx="15" cy="25" r="0.8" fill={mix(c, '#ffffff', 0.6)} />
    </g>
  );
}

function shape(id: string, g: (c: string) => string): ReactNode {
  switch (id) {
    case 'potion':
      return flask(g('#ef4444'), 'round', '#ef4444');
    case 'elixir':
      return flask(g('#60a5fa'), 'tall', '#60a5fa');
    case 'tonic':
      return (
        <g>
          {flask(g('#22c55e'), 'square', '#22c55e')}
          <path d="M16 12 Q13 9 14 12 Q11 12 14 14 Q12 17 16 15 Q20 17 18 14 Q21 12 18 12 Q19 9 16 12Z" fill="#bbf7d0" stroke={K} strokeWidth="0.5" />
        </g>
      );
    case 'battle':
      return (
        <g>
          <path d="M23 12 Q30 12 30 18 Q30 24 23 24" stroke={K} strokeWidth="4" fill="none" />
          <path d="M23 12 Q28 12 28 18 Q28 22 23 22" stroke="#a16207" strokeWidth="2.2" fill="none" />
          <path d="M5 9 L24 9 L23 29 L6 29Z" fill={g('#d97706')} stroke={K} strokeWidth="1.2" />
          <path d="M5 9 L24 9 L24 13 L5 13Z" fill="#78350f" stroke={K} strokeWidth="0.8" />
          <path d="M3 10 Q4 3 9 5 Q12 1 16 4 Q21 1 24 5 Q28 5 26 10Z" fill="#fef3c7" stroke={K} strokeWidth="1" />
          <path d="M9 16 L9 26 M14 16 L14 26 M19 16 L19 26" stroke="#78350f" strokeWidth="1" opacity="0.6" />
        </g>
      );
    case 'key':
      return (
        <g>
          <circle cx="10" cy="10" r="7" fill={g('#fbbf24')} stroke={K} strokeWidth="1.2" />
          <circle cx="10" cy="10" r="3" fill="#1c1917" stroke={K} strokeWidth="0.8" />
          <path d="M14.5 14.5 L27 27 L24 30 L22 28 L20 30 L18 28 L20 26 L12.5 18.5Z" fill={g('#fbbf24')} stroke={K} strokeWidth="1.2" />
          <path d="M6 7 Q8 5 11 5" stroke="#fff" strokeWidth="1" opacity="0.7" fill="none" />
        </g>
      );
    case 'treat':
      return (
        <g>
          <path d="M6 22 L20 8" stroke={K} strokeWidth="5.4" strokeLinecap="round" />
          <path d="M6 22 L20 8" stroke="#f5f5f4" strokeWidth="3.2" strokeLinecap="round" />
          <circle cx="4.5" cy="21" r="2.6" fill="#f5f5f4" stroke={K} strokeWidth="1" />
          <circle cx="7" cy="24" r="2.6" fill="#f5f5f4" stroke={K} strokeWidth="1" />
          <path d="M14 10 Q16 2 24 4 Q31 7 28 15 Q25 22 18 19 Q12 17 14 10Z" fill={g('#b45309')} stroke={K} strokeWidth="1.2" />
          <path d="M18 8 Q22 6 25 9" stroke="#fde68a" strokeWidth="1.2" fill="none" opacity="0.8" />
        </g>
      );
    case 'reroll':
      return (
        <g>
          <path d="M8 5 L26 5 Q29 5 29 8 Q29 11 26 11 L26 25 Q26 29 22 29 L6 29 Q3 29 3 26 Q3 23 6 23 L6 8 Q6 5 8 5Z" fill={g('#fde68a')} stroke={K} strokeWidth="1.2" />
          <path d="M6 23 L22 23 Q24 23 24 26 Q24 29 22 29" fill="#fcd34d" stroke={K} strokeWidth="0.9" />
          <path d="M10 10 L22 10 M10 14 L20 14 M10 18 L22 18" stroke="#92400e" strokeWidth="1.1" />
          <path d="M20 16 A4 4 0 1 1 16 12" stroke="#a855f7" strokeWidth="1.4" fill="none" />
        </g>
      );
    case 'egg':
      return (
        <g>
          <path d="M16 3 Q26 3 26 18 Q26 29 16 29 Q6 29 6 18 Q6 3 16 3Z" fill={g('#fde68a')} stroke={K} strokeWidth="1.2" />
          <circle cx="12" cy="14" r="2" fill="#a855f7" opacity="0.8" />
          <circle cx="20" cy="19" r="2.6" fill="#22d3ee" opacity="0.8" />
          <circle cx="14" cy="23" r="1.6" fill="#f472b6" opacity="0.8" />
          <circle cx="19" cy="10" r="1.3" fill="#22c55e" opacity="0.8" />
          <path d="M10 9 Q12 5 15 5" stroke="#fff" strokeWidth="1.3" fill="none" opacity="0.7" />
        </g>
      );
    case 'drill':
      return (
        <g>
          <path d="M4 6 L14 6 L14 14 L4 14Z" fill={g('#ef4444')} stroke={K} strokeWidth="1.2" />
          <path d="M14 8 L19 8 L19 12 L14 12Z" fill="#a8a29e" stroke={K} strokeWidth="1" />
          <path d="M19 7.5 L30 10 L19 12.5Z" fill={g('#cbd5e1')} stroke={K} strokeWidth="1" />
          <path d="M21 8 L22.5 12 M24.5 8.6 L26 11.6" stroke="#475569" strokeWidth="0.9" />
          <path d="M7 14 L7 26 Q7 28 9 28 L11 28 Q13 28 13 26 L13 14Z" fill="#292524" stroke={K} strokeWidth="1" />
          <circle cx="26" cy="24" r="4" fill="#a855f7" stroke={K} strokeWidth="1" />
          <circle cx="24.8" cy="22.8" r="1.1" fill="#fff" opacity="0.8" />
        </g>
      );
    case 'forge':
      return (
        <g>
          <path d="M3 18 L29 18 L29 21 Q24 21 22 24 L22 26 L25 29 L7 29 L10 26 L10 24 Q8 21 3 21Z" fill={g('#64748b')} stroke={K} strokeWidth="1.2" />
          <path d="M6 4 L20 16" stroke={K} strokeWidth="3.6" strokeLinecap="round" />
          <path d="M6 4 L20 16" stroke="#92400e" strokeWidth="2" strokeLinecap="round" />
          <path d="M2 7 L7 1 L11 5 L6 11Z" fill={g('#94a3b8')} stroke={K} strokeWidth="1" />
          <path d="M26 4 L12 16" stroke={K} strokeWidth="3.6" strokeLinecap="round" />
          <path d="M26 4 L12 16" stroke="#92400e" strokeWidth="2" strokeLinecap="round" />
          <path d="M30 7 L25 1 L21 5 L26 11Z" fill={g('#94a3b8')} stroke={K} strokeWidth="1" />
          <path d="M14 15 Q16 12 18 15" stroke="#f97316" strokeWidth="1.4" fill="none" />
        </g>
      );
    default:
      return null;
  }
}

export const RECIPE_ART = new Set(['potion', 'elixir', 'tonic', 'battle', 'key', 'treat', 'reroll', 'egg', 'drill', 'forge']);

/** a recipe's icon (falls back to its emoji when there is no drawing) */
export function RecipeArt({ id, size = 32, fallback }: { id: string; size?: number; fallback?: string }) {
  const u = 'rc' + useId().replace(/[^a-zA-Z0-9]/g, '');
  if (!RECIPE_ART.has(id)) return <>{fallback}</>;
  const grads: string[] = [];
  const g = (c: string) => {
    const i = grads.indexOf(c);
    if (i < 0) grads.push(c);
    return `url(#${u}${i < 0 ? grads.length - 1 : i})`;
  };
  const body = shape(id, g);
  return (
    <svg className="recipe-art" viewBox="0 0 32 32" width={size} height={size} aria-hidden>
      <defs>
        {grads.map((c, i) => (
          <linearGradient key={i} id={`${u}${i}`} x1="0.2" y1="0" x2="0.8" y2="1">
            <stop offset="0" stopColor={mix(c, '#ffffff', 0.45)} />
            <stop offset="0.55" stopColor={c} />
            <stop offset="1" stopColor={mix(c, '#000000', 0.45)} />
          </linearGradient>
        ))}
      </defs>
      {body}
    </svg>
  );
}
