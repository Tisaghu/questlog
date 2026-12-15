// Treasure chests, drawn in the lit-silhouette style: 0 wooden, 1 silver, 2 gold, 3 epic.
import { useId } from 'react';

const LOOK = [
  { wood: ['#3a2210', '#6b4220', '#9a6534'], band: ['#2a2a30', '#5b5b66', '#9a9aa8'], gem: '', glow: '' },
  { wood: ['#2a1c14', '#5a3a24', '#84583a'], band: ['#4a5260', '#a8b4c4', '#eef2f8'], gem: '#7dd3fc', glow: '' },
  { wood: ['#2a0f12', '#6b1f24', '#a3343a'], band: ['#6b4a10', '#e0a92a', '#fff0b0'], gem: '#f43f5e', glow: '#fbbf24' },
  { wood: ['#160c2a', '#3b1f6b', '#6b3fb0'], band: ['#6b4a10', '#f5c542', '#fffbe0'], gem: '#e879f9', glow: '#c084fc' },
];

export function ChestArt({ tier, size = 48, open = false }: { tier: number; size?: number; open?: boolean }) {
  const t = Math.max(0, Math.min(3, tier));
  const L = LOOK[t];
  const id = useId().replace(/:/g, '');
  const u = (k: string) => `url(#${id}${k})`;
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} xmlns="http://www.w3.org/2000/svg" style={{ display: 'block', overflow: 'visible' }}>
      <defs>
        <linearGradient id={id + 'w'} x1="0" y1="0" x2="1" y2="0.3">
          <stop offset="0" stopColor={L.wood[0]} />
          <stop offset="0.55" stopColor={L.wood[1]} />
          <stop offset="1" stopColor={L.wood[2]} />
        </linearGradient>
        <linearGradient id={id + 'b'} x1="0" y1="0" x2="1" y2="0.4">
          <stop offset="0" stopColor={L.band[0]} />
          <stop offset="0.6" stopColor={L.band[1]} />
          <stop offset="1" stopColor={L.band[2]} />
        </linearGradient>
        <radialGradient id={id + 'g'}>
          <stop offset="0" stopColor={L.glow || '#000'} stopOpacity={L.glow ? 0.55 : 0} />
          <stop offset="1" stopColor={L.glow || '#000'} stopOpacity="0" />
        </radialGradient>
        <radialGradient id={id + 'j'} cx="0.35" cy="0.35">
          <stop offset="0" stopColor="#fff" />
          <stop offset="0.35" stopColor={L.gem || '#fff'} />
          <stop offset="1" stopColor="#000" />
        </radialGradient>
      </defs>
      {L.glow && <ellipse cx="32" cy="36" rx="34" ry="28" fill={u('g')} />}
      {/* shadow */}
      <ellipse cx="32" cy="56" rx="24" ry="3.2" fill="#000" opacity="0.45" />
      {/* body */}
      <path d="M10 30 L54 30 L52 55 L12 55Z" fill={u('w')} stroke="#0b0910" strokeWidth="1.4" strokeLinejoin="round" />
      {/* planks */}
      <path d="M11 38 L53 38 M11.6 46.5 L52.4 46.5" stroke="#0b0910" strokeWidth="0.8" opacity="0.7" />
      {/* lid */}
      {open ? (
        <>
          <path d="M10 30 L54 30 L56 18 Q32 10 8 18Z" fill="#050308" stroke="#0b0910" strokeWidth="1.4" />
          <path d="M14 28 Q32 18 50 28" stroke={L.glow || '#fde68a'} strokeWidth="3" fill="none" opacity="0.9" />
          <path d="M8 18 Q32 6 56 18 L58 8 Q32 -4 6 8Z" fill={u('w')} stroke="#0b0910" strokeWidth="1.4" />
        </>
      ) : (
        <path d="M9 30 L55 30 L55 22 Q55 12 32 11 Q9 12 9 22Z" fill={u('w')} stroke="#0b0910" strokeWidth="1.4" strokeLinejoin="round" />
      )}
      {!open && <path d="M14 21 Q32 13 50 21" stroke="#0b0910" strokeWidth="0.8" fill="none" opacity="0.6" />}
      {/* bands */}
      {[16, 48].map((x) => (
        <path key={x} d={open ? `M${x - 3} 30 L${x + 3} 30 L${x + 3} 55 L${x - 3} 55Z` : `M${x - 3} ${x < 32 ? 14.5 : 14.5} L${x + 3} ${x < 32 ? 13.4 : 15.6} L${x + 3} 55 L${x - 3} 55Z`} fill={u('b')} stroke="#0b0910" strokeWidth="1" />
      ))}
      <path d="M9.5 29 L54.5 29 L54.5 32.4 L9.5 32.4Z" fill={u('b')} stroke="#0b0910" strokeWidth="1" />
      {t >= 2 && <path d="M11.4 52 L52.6 52 L52.4 55 L11.6 55Z" fill={u('b')} stroke="#0b0910" strokeWidth="0.8" />}
      {/* corner studs */}
      {[
        [16, 36],
        [16, 50],
        [48, 36],
        [48, 50],
      ].map(([x, y]) => (
        <circle key={`${x}${y}`} cx={x} cy={y} r="1.1" fill={L.band[2]} stroke="#0b0910" strokeWidth="0.4" />
      ))}
      {/* lock */}
      <path d="M27 29 L37 29 L37 39 Q32 43 27 39Z" fill={u('b')} stroke="#0b0910" strokeWidth="1.1" />
      {L.gem ? <circle cx="32" cy="34" r="2.8" fill={u('j')} stroke="#0b0910" strokeWidth="0.6" /> : <path d="M31 33 L33 33 L32.6 37 L31.4 37Z" fill="#0b0910" />}
      {/* rim light */}
      <path d="M54 30 L52 55" stroke={L.band[2]} strokeWidth="0.9" opacity="0.55" />
      {!open && <path d="M42 13 Q55 15 55 24" stroke={L.band[2]} strokeWidth="0.9" fill="none" opacity="0.5" />}
      {t === 3 && (
        <g fill="#fffbe0">
          <path d="M8 10 L9 13 L12 14 L9 15 L8 18 L7 15 L4 14 L7 13Z" opacity="0.9" />
          <path d="M57 26 L57.7 28 L60 28.6 L57.7 29.2 L57 31 L56.3 29.2 L54 28.6 L56.3 28Z" opacity="0.8" />
        </g>
      )}
    </svg>
  );
}
