// Small painted icons for crafting materials (in place of emoji)
import { useId, type ReactNode } from 'react';
import { MATS, type Cost } from '../crafting';
import { mix } from './kit';

const K = '#0b0a10';

/** one 24×24 drawing per material; `b` is the body gradient, `c` the material's color */
function shape(id: string, b: string, c: string): ReactNode {
  const hi = mix(c, '#ffffff', 0.6);
  const lo = mix(c, '#000000', 0.55);
  switch (id) {
    case 'ore':
      return (
        <g>
          <path d="M3 17 L6 8 L12 5 L19 8 L21 16 L15 21 L7 21Z" fill="#57534e" stroke={K} strokeWidth="1" />
          <path d="M6 8 L12 5 L14 10 L8 13Z" fill="#78716c" />
          <path d="M8 15 L12 12 L16 15 M13 8 L16 10" stroke={b} strokeWidth="2" fill="none" strokeLinecap="round" />
          <circle cx="16" cy="15" r="1.2" fill={hi} />
        </g>
      );
    case 'ink':
      return (
        <g>
          <path d="M8 9 L8 6 L16 6 L16 9 Q20 11 20 16 Q20 21 12 21 Q4 21 4 16 Q4 11 8 9Z" fill={b} stroke={K} strokeWidth="1" />
          <rect x="9" y="3" width="6" height="3.4" rx="1" fill="#78350f" stroke={K} strokeWidth="0.8" />
          <path d="M14 2 Q19 -1 21 4 Q17 3 15 6Z" fill="#e7e5e4" stroke={K} strokeWidth="0.6" />
          <path d="M7 13 Q8 11 10 11" stroke={hi} strokeWidth="1.2" fill="none" strokeLinecap="round" />
        </g>
      );
    case 'herb':
    case 'vine':
      return (
        <g>
          {id === 'vine' && <path d="M4 20 Q4 12 10 12 Q16 12 15 7 Q14 3 19 3" stroke="#3f6212" strokeWidth="1.6" fill="none" />}
          <path d={id === 'vine' ? 'M12 21 Q4 16 6 11 Q8 8 12 11 Q16 8 18 11 Q20 16 12 21Z' : 'M5 20 Q4 9 18 4 Q20 16 8 18Z'} fill={b} stroke={K} strokeWidth="1" />
          {id === 'herb' && <path d="M5 20 Q10 13 16 7" stroke={lo} strokeWidth="1" fill="none" />}
          {id === 'herb' && <path d="M9 15 L7 12 M12 12 L11 9 M11 14 L14 14" stroke={lo} strokeWidth="0.7" />}
          <path d={id === 'vine' ? 'M8 12 Q9 11 10 12' : 'M8 14 Q10 9 15 7'} stroke={hi} strokeWidth="0.9" fill="none" opacity="0.8" />
        </g>
      );
    case 'crystal':
    case 'prism':
      return (
        <g>
          {id === 'crystal' && <path d="M5 21 L3 13 L6 9 L9 14 L8 21Z" fill={b} stroke={K} strokeWidth="0.8" opacity="0.85" />}
          {id === 'crystal' && <path d="M15 21 L16 12 L19 9 L21 14 L19 21Z" fill={b} stroke={K} strokeWidth="0.8" opacity="0.85" />}
          <path d={id === 'prism' ? 'M12 2 L19 7 L19 17 L12 22 L5 17 L5 7Z' : 'M8 21 L8 9 L12 2 L16 9 L16 21Z'} fill={b} stroke={K} strokeWidth="1" />
          <path d={id === 'prism' ? 'M12 2 L12 22 M5 7 L12 12 L19 7' : 'M12 2 L12 21'} stroke={lo} strokeWidth="0.8" fill="none" />
          <path d={id === 'prism' ? 'M7 8 L11 5' : 'M10 8 L12 4'} stroke="#fff" strokeWidth="1.2" opacity="0.8" strokeLinecap="round" />
        </g>
      );
    case 'moss':
      return (
        <g>
          <path d="M10 13 L9 21 L14 21 L13 13Z" fill="#e7e5e4" stroke={K} strokeWidth="0.9" />
          <path d="M3 14 Q4 4 12 4 Q20 4 21 14 Q12 16 3 14Z" fill={b} stroke={K} strokeWidth="1" />
          <circle cx="8" cy="9" r="1.4" fill={hi} />
          <circle cx="14" cy="7" r="1.1" fill={hi} />
          <circle cx="17" cy="11" r="1" fill={hi} />
          <path d="M2 21 Q6 18 10 21 M14 21 Q18 18 22 21" stroke="#3f6212" strokeWidth="1.4" fill="none" />
        </g>
      );
    case 'pearl':
      return (
        <g>
          <path d="M3 11 Q4 2 12 2 Q20 2 21 11 Q12 9 3 11Z" fill="#d6d3d1" stroke={K} strokeWidth="1" />
          <path d="M12 3 L12 9.6 M7 4 L8 10 M17 4 L16 10 M4.5 7 L5 10.6 M19.5 7 L19 10.6" stroke="#78716c" strokeWidth="0.8" />
          <path d="M2 15 Q12 12 22 15 Q20 22 12 22 Q4 22 2 15Z" fill="#a8a29e" stroke={K} strokeWidth="1" />
          <path d="M12 21 L12 15 M7 20.5 L8 14.6 M17 20.5 L16 14.6" stroke="#78716c" strokeWidth="0.8" />
          <circle cx="12" cy="13" r="3.6" fill={b} stroke={K} strokeWidth="0.8" />
          <circle cx="10.8" cy="11.8" r="1.1" fill="#fff" />
        </g>
      );
    case 'ember':
      return (
        <g>
          <path d="M12 2 Q19 9 18 15 Q17 21 12 21 Q7 21 6 15 Q6 10 10 7 Q10 11 12 12 Q14 7 12 2Z" fill={b} stroke={K} strokeWidth="1" />
          <path d="M12 21 Q9 20 9 16 Q10 13 12 12 Q15 15 15 17 Q15 20 12 21Z" fill="#fde68a" />
        </g>
      );
    case 'frost':
      return (
        <g stroke={K} strokeWidth="0.8">
          <path d="M12 1 L15 9 L23 12 L15 15 L12 23 L9 15 L1 12 L9 9Z" fill={b} />
          <path d="M12 5 L12 19 M5 12 L19 12" stroke="#fff" strokeWidth="1" opacity="0.8" />
        </g>
      );
    case 'cog':
      return (
        <g>
          <path
            d={Array.from({ length: 8 }, (_, i) => {
              const a0 = (i / 8) * Math.PI * 2;
              const p = (r: number, da: number) => `${(12 + Math.cos(a0 + da) * r).toFixed(1)} ${(12 + Math.sin(a0 + da) * r).toFixed(1)}`;
              return `${i ? 'L' : 'M'}${p(7.5, -0.3)} L${p(10.5, -0.2)} L${p(10.5, 0.2)} L${p(7.5, 0.3)}`;
            }).join(' ') + 'Z'}
            fill={b}
            stroke={K}
            strokeWidth="1"
          />
          <circle cx="12" cy="12" r="3" fill={K} />
          <path d="M8 7 Q10 6 12 6" stroke={hi} strokeWidth="1" fill="none" />
        </g>
      );
    case 'shade':
    case 'void':
      return (
        <g>
          <circle cx="12" cy="12" r="9" fill={b} stroke={K} strokeWidth="1" />
          <path d={id === 'void' ? 'M12 12 Q12 8 15 8 Q19 9 18 13 Q17 18 12 18 Q6 17 6 12 Q6 5 13 4' : 'M5 9 Q12 13 19 8 M6 15 Q12 18 18 14'} stroke={id === 'void' ? '#fff' : hi} strokeWidth="1.3" fill="none" opacity="0.8" strokeLinecap="round" />
          {id === 'shade' && <circle cx="12" cy="12" r="3" fill={K} />}
        </g>
      );
    case 'feather':
      return (
        <g>
          <path d="M4 21 Q6 9 19 3 Q20 12 9 17Z" fill={b} stroke={K} strokeWidth="1" />
          <path d="M3 22 L17 6" stroke={lo} strokeWidth="1.1" />
          <path d="M9 15 L7 12 M12 12 L11 9 M11 15 L14 15 M14 11 L17 11" stroke={lo} strokeWidth="0.7" />
        </g>
      );
    case 'scale':
      return (
        <g>
          <path d="M12 22 Q3 16 4 6 Q12 2 20 6 Q21 16 12 22Z" fill={b} stroke={K} strokeWidth="1" />
          <path d="M12 6 L12 20" stroke={lo} strokeWidth="1" />
          <path d="M7 8 Q8 12 7 15" stroke={hi} strokeWidth="1.1" fill="none" />
        </g>
      );
    case 'star':
      return (
        <g>
          {[[6, 6, 2], [18, 18, 2.4], [19, 6, 1.6], [5, 18, 1.4]].map(([x, y, r], i) => (
            <path key={i} d={`M${x} ${y - r * 1.6} L${x + r * 0.4} ${y - r * 0.4} L${x + r * 1.6} ${y} L${x + r * 0.4} ${y + r * 0.4} L${x} ${y + r * 1.6} L${x - r * 0.4} ${y + r * 0.4} L${x - r * 1.6} ${y} L${x - r * 0.4} ${y - r * 0.4}Z`} fill={hi} />
          ))}
          <path d="M12 4 L14 10 L20 12 L14 14 L12 20 L10 14 L4 12 L10 10Z" fill={b} stroke={K} strokeWidth="0.9" />
        </g>
      );
    case 'sigil':
      return (
        <g>
          <circle cx="12" cy="12" r="9.5" fill={b} stroke={K} strokeWidth="1" />
          <circle cx="12" cy="12" r="6.5" fill="none" stroke={lo} strokeWidth="1" />
          <path d="M8 14 L8 9 L10 11 L12 8 L14 11 L16 9 L16 14Z" fill={lo} />
        </g>
      );
    case 'shard':
      return (
        <g>
          <path d="M12 21 Q3 18 4 10 Q6 4 12 3 Q18 4 20 10 Q21 18 12 21Z" fill={b} stroke={K} strokeWidth="1" />
          <path d="M12 21 L8 5 M12 21 L12 3 M12 21 L16 5 M12 21 L5 11 M12 21 L19 11" stroke={lo} strokeWidth="0.7" />
        </g>
      );
    case 'sandglass':
      return (
        <g>
          <rect x="5" y="2" width="14" height="2.6" rx="1" fill="#92400e" stroke={K} strokeWidth="0.8" />
          <rect x="5" y="19.4" width="14" height="2.6" rx="1" fill="#92400e" stroke={K} strokeWidth="0.8" />
          <path d="M7 4.6 L17 4.6 Q17 10 12 12 Q17 14 17 19.4 L7 19.4 Q7 14 12 12 Q7 10 7 4.6Z" fill="#e0f2fe" fillOpacity="0.35" stroke={K} strokeWidth="0.8" />
          <path d="M9 19 Q12 15 15 19Z M10 7 L14 7 Q13 10 12 11 Q11 10 10 7Z" fill={b} />
        </g>
      );
    case 'alloy':
      return (
        <g>
          <path d="M2 17 L6 10 L22 10 L18 17Z" fill={lo} stroke={K} strokeWidth="1" />
          <path d="M6 10 L9 6 L22 6 L22 10Z" fill={b} stroke={K} strokeWidth="1" />
          <path d="M2 17 L18 17 L18 20 L2 20Z" fill={mix(c, '#000000', 0.35)} stroke={K} strokeWidth="1" />
          <path d="M10 8 L19 8" stroke="#fff" strokeWidth="1" opacity="0.7" />
        </g>
      );
    case 'dream':
      return (
        <g>
          <rect x="6" y="3" width="12" height="3" rx="1" fill="#78350f" stroke={K} strokeWidth="0.8" />
          <rect x="6" y="18" width="12" height="3" rx="1" fill="#78350f" stroke={K} strokeWidth="0.8" />
          <rect x="7.5" y="6" width="9" height="12" fill={b} stroke={K} strokeWidth="0.8" />
          <path d="M7.5 9 L16.5 8 M7.5 12 L16.5 11 M7.5 15 L16.5 14" stroke={hi} strokeWidth="0.7" />
          <path d="M16.5 15 Q21 17 19 21" stroke={c} strokeWidth="0.9" fill="none" />
        </g>
      );
    case 'dawn':
      return (
        <g>
          {[-60, -30, 0, 30, 60].map((d) => {
            const r = (d * Math.PI) / 180;
            return <path key={d} d={`M${(12 + Math.sin(r) * 8).toFixed(1)} ${(15 - Math.cos(r) * 8).toFixed(1)} L${(12 + Math.sin(r) * 11).toFixed(1)} ${(15 - Math.cos(r) * 11).toFixed(1)}`} stroke={hi} strokeWidth="1.4" strokeLinecap="round" />;
          })}
          <path d="M5 15 Q5 8 12 8 Q19 8 19 15Z" fill={b} stroke={K} strokeWidth="1" />
          <path d="M2 15 L22 15 L22 20 Q12 18 2 20Z" fill="#1e1b4b" stroke={K} strokeWidth="0.8" />
        </g>
      );
    default:
      return <circle cx="12" cy="12" r="8" fill={b} stroke={K} strokeWidth="1" />;
  }
}

/** a crafting material's icon */
export function MatArt({ id, size = 18 }: { id: string; size?: number }) {
  const u = 'mt' + useId().replace(/[^a-zA-Z0-9]/g, '');
  const c = MATS[id as keyof typeof MATS]?.color ?? '#a5b4fc';
  return (
    <svg className="mat-art" viewBox="0 0 24 24" width={size} height={size} aria-hidden>
      <defs>
        <linearGradient id={u} x1="0.2" y1="0" x2="0.8" y2="1">
          <stop offset="0" stopColor={mix(c, '#ffffff', 0.45)} />
          <stop offset="0.5" stopColor={c} />
          <stop offset="1" stopColor={mix(c, '#000000', 0.5)} />
        </linearGradient>
      </defs>
      {shape(id, `url(#${u})`, c)}
    </svg>
  );
}

/** a material amount: icon then number */
export function MatAmt({ id, n, size = 16 }: { id: string; n: number | string; size?: number }) {
  return (
    <span className="mat-amt" title={MATS[id as keyof typeof MATS]?.name}>
      <MatArt id={id} size={size} />
      {n}
    </span>
  );
}

/** a crafting cost with drawn material icons */
export function CostView({ cost }: { cost: Cost }) {
  return (
    <span className="cost-view">
      {Object.entries(cost.mats).map(([k, n]) => (
        <MatAmt key={k} id={k} n={n as number} />
      ))}
      {cost.shards ? <span className="mat-amt">💎 {cost.shards}</span> : null}
      {cost.gold ? <span className="mat-amt">🪙 {cost.gold}</span> : null}
    </span>
  );
}
