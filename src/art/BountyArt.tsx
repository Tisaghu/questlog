// Bounty icons: small lit glyphs in place of the bounty emoji (keyed by the emoji the bounty already has)
import { useId, type ReactNode } from 'react';

const K = '#0b0a10';

export function BountyArt({ e, size = 30 }: { e: string; size?: number }) {
  const u = 'bn' + useId().replace(/[^a-zA-Z0-9]/g, '');
  const lin = (id: string, a: string, b: string) => (
    <linearGradient id={u + id} x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stopColor={a} />
      <stop offset="1" stopColor={b} />
    </linearGradient>
  );
  const F = (id: string) => `url(#${u}${id})`;
  let body: ReactNode;
  switch (e) {
    case '⚔️': // crossed swords
      body = (
        <g>
          <defs>{lin('s', '#f1f5f9', '#64748b')}{lin('g', '#fde68a', '#b45309')}</defs>
          {[1, -1].map((s) => (
            <g key={s} transform={`translate(18 18) scale(${s} 1) rotate(45)`}>
              <path d="M-2 4 L-2 -14 L0 -17 L2 -14 L2 4Z" fill={F('s')} stroke={K} strokeWidth="0.9" />
              <path d="M-6 4 L6 4 L6 6.4 L-6 6.4Z" fill={F('g')} stroke={K} strokeWidth="0.8" />
              <path d="M-1.4 6.4 L1.4 6.4 L1.4 12 L-1.4 12Z" fill="#78350f" stroke={K} strokeWidth="0.7" />
              <circle cx="0" cy="13.4" r="1.8" fill={F('g')} stroke={K} strokeWidth="0.6" />
            </g>
          ))}
        </g>
      );
      break;
    case '🛡️': // a heater shield
      body = (
        <g>
          <defs>{lin('m', '#93c5fd', '#1e3a8a')}{lin('r', '#fde68a', '#a16207')}</defs>
          <path d="M18 3 L31 8 Q31 24 18 33 Q5 24 5 8Z" fill={F('r')} stroke={K} strokeWidth="1" />
          <path d="M18 6.5 L28 10 Q28 22.6 18 29.6 Q8 22.6 8 10Z" fill={F('m')} stroke={K} strokeWidth="0.8" />
          <path d="M18 9 L18 27 M10 15 L26 15" stroke="#fde68a" strokeWidth="2" />
          <path d="M10 10 Q12 8 16 8" stroke="#fff" strokeWidth="1" fill="none" opacity="0.6" />
        </g>
      );
      break;
    case '💥': // a burst striking a target
      body = (
        <g>
          <defs>
            <radialGradient id={u + 'b'} cx="0.5" cy="0.5" r="0.6">
              <stop offset="0" stopColor="#fef9c3" />
              <stop offset="0.5" stopColor="#f97316" />
              <stop offset="1" stopColor="#b91c1c" />
            </radialGradient>
          </defs>
          <path
            d={Array.from({ length: 16 }, (_, i) => {
              const an = (i / 16) * Math.PI * 2 - Math.PI / 2;
              const r = i % 2 ? 7 : i % 4 ? 13 : 16;
              return `${i ? 'L' : 'M'}${(18 + Math.cos(an) * r).toFixed(1)} ${(18 + Math.sin(an) * r).toFixed(1)}`;
            }).join(' ') + 'Z'}
            fill={F('b')}
            stroke={K}
            strokeWidth="1"
          />
          <circle cx="18" cy="18" r="3.4" fill="#fff7ed" />
        </g>
      );
      break;
    case '✨': // a quill making a mark
      body = (
        <g>
          <defs>{lin('f', '#f5f3ff', '#a78bfa')}</defs>
          <path d="M30 3 Q16 8 11 24 L14 25 Q22 12 30 3Z" fill={F('f')} stroke={K} strokeWidth="0.9" />
          <path d="M30 3 Q20 12 12.5 24.5" stroke="#6d28d9" strokeWidth="0.8" fill="none" />
          <path d="M11 24 L8 31 L14 25Z" fill="#1f2937" stroke={K} strokeWidth="0.7" />
          <path d="M4 32 Q10 28 16 31 Q22 34 28 30" stroke="#fbbf24" strokeWidth="1.6" fill="none" strokeLinecap="round" />
          <path d="M6 8 L7 10.5 L9.5 11.5 L7 12.5 L6 15 L5 12.5 L2.5 11.5 L5 10.5Z" fill="#fde047" />
        </g>
      );
      break;
    case '🔁':
    case '🌟': // two arrows turning around a sprout: a habit kept
      body = (
        <g>
          <path d="M8 14 A11 11 0 0 1 27 10" stroke={K} strokeWidth="4.4" fill="none" strokeLinecap="round" />
          <path d="M8 14 A11 11 0 0 1 27 10" stroke="#4ade80" strokeWidth="2.6" fill="none" strokeLinecap="round" />
          <path d="M28 22 A11 11 0 0 1 9 26" stroke={K} strokeWidth="4.4" fill="none" strokeLinecap="round" />
          <path d="M28 22 A11 11 0 0 1 9 26" stroke="#4ade80" strokeWidth="2.6" fill="none" strokeLinecap="round" />
          <path d="M24 5 L30 10 L23 13Z M12 31 L6 26 L13 23Z" fill="#4ade80" stroke={K} strokeWidth="0.8" />
          <path d="M18 24 L18 15" stroke="#166534" strokeWidth="1.4" />
          <path d="M18 17 Q13 16 13 12 Q17 12 18 17Z M18 15 Q23 14 23 10 Q19 10 18 15Z" fill={e === '🌟' ? '#fde047' : '#86efac'} stroke={K} strokeWidth="0.6" />
        </g>
      );
      break;
    case '📜': // a sealed scroll
      body = (
        <g>
          <defs>{lin('p', '#fef3c7', '#d6c08f')}</defs>
          <path d="M8 6 L27 6 L27 28 Q27 32 23 32 L8 32 Q4 32 4 28 L4 10 Q4 6 8 6Z" fill={F('p')} stroke={K} strokeWidth="1" />
          <path d="M27 6 Q32 6 32 10 L27 10" fill={F('p')} stroke={K} strokeWidth="0.9" />
          <path d="M9 12 L22 12 M9 16 L22 16 M9 20 L18 20" stroke="#92400e" strokeWidth="1" opacity="0.7" />
          <circle cx="21" cy="26" r="3.6" fill="#dc2626" stroke={K} strokeWidth="0.8" />
          <path d="M19.6 26 L21 24.4 L22.4 26 L21 27.6Z" fill="#fca5a5" />
        </g>
      );
      break;
    case '😴': // a crescent moon with z's
      body = (
        <g>
          <defs>{lin('m', '#fef9c3', '#eab308')}</defs>
          <path d="M20 6 Q8 8 8 20 Q8 32 22 32 Q12 28 12 19 Q12 10 20 6Z" fill={F('m')} stroke={K} strokeWidth="1" />
          <path d="M20 10 L26 10 L20 16 L26 16 M27 3 L31 3 L27 7 L31 7" stroke="#a5b4fc" strokeWidth="1.6" fill="none" strokeLinejoin="round" />
        </g>
      );
      break;
    default: // ⭐ and anything else: a lit star
      body = (
        <g>
          <defs>{lin('s', '#fef9c3', '#f59e0b')}</defs>
          <path d="M18 3 L22.3 12.6 L32.8 13.6 L24.9 20.6 L27.2 31 L18 25.6 L8.8 31 L11.1 20.6 L3.2 13.6 L13.7 12.6Z" fill={F('s')} stroke={K} strokeWidth="1" strokeLinejoin="round" />
          <path d="M14 13 L18 7" stroke="#fff" strokeWidth="1.2" opacity="0.7" strokeLinecap="round" />
        </g>
      );
  }
  return (
    <svg className="bounty-art" viewBox="0 0 36 36" width={size} height={size} aria-hidden>
      {body}
    </svg>
  );
}
