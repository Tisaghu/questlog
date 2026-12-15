// Homestead decorations, drawn flat to match the scene. Each is drawn in a ~16-wide box whose
// origin is the bottom-center (where it stands on the grass), scaled to `s`.
import type { ReactNode } from 'react';

const K = '#1f1a17';
const W = 0.5; // outline width in local units

function body(id: string): ReactNode {
  switch (id) {
    case 'flowers':
      return (
        <g>
          <path d="M-8 0 Q0 -3 8 0Z" fill="#5b3a1e" />
          {[-6, -2, 2, 6].map((dx, i) => (
            <g key={dx}>
              <path d={`M${dx} 0 L${dx} -5`} stroke="#3f7d20" strokeWidth="0.8" />
              {[0, 72, 144, 216, 288].map((d) => (
                <circle key={d} cx={dx + Math.cos((d * Math.PI) / 180) * 1.3} cy={-6 + Math.sin((d * Math.PI) / 180) * 1.3} r="1.1" fill={['#f472b6', '#facc15', '#a78bfa', '#fb7185'][i]} />
              ))}
              <circle cx={dx} cy={-6} r="0.7" fill="#fff7ed" />
            </g>
          ))}
        </g>
      );
    case 'fountain':
      return (
        <g>
          <path d="M-8 0 L-7 -4 L7 -4 L8 0Z" fill="#cbd5e1" stroke={K} strokeWidth={W} />
          <path d="M-6 -4 Q0 -2.6 6 -4" fill="none" stroke="#38bdf8" strokeWidth="1.4" />
          <path d="M-1 -4 L-1 -10 L1 -10 L1 -4Z" fill="#cbd5e1" stroke={K} strokeWidth={W} />
          <path d="M-4 -10 L4 -10 L3 -11.6 L-3 -11.6Z" fill="#cbd5e1" stroke={K} strokeWidth={W} />
          <path d="M0 -12 Q-4 -16 -5 -10 M0 -12 Q4 -16 5 -10 M0 -12 L0 -16" stroke="#7dd3fc" strokeWidth="0.8" fill="none" />
        </g>
      );
    case 'windmill':
      return (
        <g>
          <path d="M-4 0 L-2.6 -14 L2.6 -14 L4 0Z" fill="#e7e5e4" stroke={K} strokeWidth={W} />
          <path d="M-3 -14 L0 -17 L3 -14Z" fill="#b91c1c" stroke={K} strokeWidth={W} />
          <path d="M-1 0 L-1 -3 L1 -3 L1 0Z" fill="#78350f" />
          <g className="mill-sails" style={{ transformOrigin: '0px -13px' }}>
            {[0, 90, 180, 270].map((d) => (
              <path key={d} d="M0 -13 L1.2 -22 L-1.2 -22Z" fill="#fef3c7" stroke={K} strokeWidth={W} transform={`rotate(${d + 20} 0 -13)`} />
            ))}
          </g>
          <circle cx="0" cy="-13" r="0.9" fill={K} />
        </g>
      );
    case 'campfire':
      return (
        <g>
          <path d="M-6 0 L5 -2.4 M-5 -2.4 L6 0" stroke="#78350f" strokeWidth="1.6" strokeLinecap="round" />
          <path className="fire-flicker" d="M0 -11 Q4 -6 3 -2 Q0 0 -3 -2 Q-4 -6 0 -11Z" fill="#f97316" />
          <path d="M0 -7.5 Q2 -4.6 1.4 -2.4 Q0 -1.4 -1.4 -2.4 Q-2 -4.6 0 -7.5Z" fill="#fde047" />
          {[-6, -2, 3, 6].map((dx, i) => (
            <circle key={dx} cx={dx} cy={-0.6} r="1" fill={i % 2 ? '#a8a29e' : '#78716c'} />
          ))}
        </g>
      );
    case 'statue':
      return (
        <g>
          <path d="M-5 0 L-5 -4 L5 -4 L5 0Z" fill="#a8a29e" stroke={K} strokeWidth={W} />
          <path d="M-2.6 -4 L-2 -12 L2 -12 L2.6 -4Z" fill="#d6d3d1" stroke={K} strokeWidth={W} />
          <circle cx="0" cy="-13.8" r="2" fill="#d6d3d1" stroke={K} strokeWidth={W} />
          <path d="M2 -11 L6 -19" stroke="#d6d3d1" strokeWidth="1.2" />
          <path d="M5.4 -20 L6.6 -18 L8 -24Z" fill="#e7e5e4" stroke={K} strokeWidth={W} />
          <path d="M-2 -11 L-4 -7" stroke="#d6d3d1" strokeWidth="1.2" />
        </g>
      );
    case 'dragon':
      return (
        <g>
          <path d="M-8 0 Q-9 -6 -3 -8 Q2 -10 6 -7 L9 -6 L7 -4 L9 -2 L5 -1 Q2 0 -8 0Z" fill="#f5f5f4" stroke={K} strokeWidth={W} />
          <path d="M-3 -8 Q-7 -14 -4 -17 Q-4 -12 -1 -9Z M1 -9 Q0 -15 4 -17 Q2 -12 3 -8.6Z" fill="#e7e5e4" stroke={K} strokeWidth={W} />
          <circle cx="0" cy="-5" r="1.4" fill={K} />
          <path d="M5 -3 L5.6 -1.4 M7 -3.4 L7.4 -1.8" stroke={K} strokeWidth="0.5" />
        </g>
      );
    case 'banners':
      return (
        <g>
          {[-5, 0, 5].map((dx, i) => (
            <g key={dx}>
              <path d={`M${dx} 0 L${dx} -16`} stroke="#57534e" strokeWidth="0.8" />
              <path d={`M${dx} -16 L${dx + 4} -14.6 L${dx} -13 L${dx + 4} -11.6 L${dx} -10Z`} fill={['#ef4444', '#3b82f6', '#22c55e'][i]} stroke={K} strokeWidth="0.3" />
            </g>
          ))}
        </g>
      );
    case 'lanterns':
      return (
        <g>
          <path d="M-8 0 L-8 -13 M8 0 L8 -13 M-8 -12 Q0 -8 8 -12" stroke="#57534e" strokeWidth="0.7" fill="none" />
          {[-4, 0, 4].map((dx) => (
            <g key={dx}>
              <ellipse cx={dx} cy={-9.4 + Math.abs(dx) * -0.2} rx="1.8" ry="2.2" fill="#f97316" stroke={K} strokeWidth="0.3" />
              <ellipse cx={dx} cy={-9.4 + Math.abs(dx) * -0.2} rx="0.8" ry="1.2" fill="#fde68a" />
            </g>
          ))}
        </g>
      );
    case 'pethouse':
      return (
        <g>
          <path d="M-6 0 L-6 -6 L6 -6 L6 0Z" fill="#b45309" stroke={K} strokeWidth={W} />
          <path d="M-7.6 -5.6 L0 -11 L7.6 -5.6Z" fill="#7c2d12" stroke={K} strokeWidth={W} />
          <path d="M-2 0 L-2 -3 Q0 -5 2 -3 L2 0Z" fill={K} />
          <path d="M-5 -2 L-3 -2 M3 -2 L5 -2" stroke="#78350f" strokeWidth="0.4" />
        </g>
      );
    case 'totem':
      return (
        <g>
          <path d="M-2.6 0 L-2.6 -16 L2.6 -16 L2.6 0Z" fill="#57534e" stroke={K} strokeWidth={W} />
          <path d="M-2.6 -16 L-6 -14 L-2.6 -12 M2.6 -16 L6 -14 L2.6 -12" fill="#44403c" stroke={K} strokeWidth={W} />
          {[-13, -7, -2].map((y, i) => (
            <g key={y}>
              <circle cx="-1" cy={y} r="0.6" fill={i ? '#fde047' : '#a78bfa'} />
              <circle cx="1" cy={y} r="0.6" fill={i ? '#fde047' : '#a78bfa'} />
              <path d={`M-1.2 ${y + 2} L1.2 ${y + 2}`} stroke={K} strokeWidth="0.5" />
            </g>
          ))}
        </g>
      );
    case 'anchor':
      return (
        <g>
          <path d="M0 -15 L0 -2 M-3 -12 L3 -12" stroke="#475569" strokeWidth="1.4" strokeLinecap="round" />
          <circle cx="0" cy="-16" r="1.4" fill="none" stroke="#475569" strokeWidth="1" />
          <path d="M-6 -6 Q-6 0 0 -1 Q6 0 6 -6" stroke="#475569" strokeWidth="1.4" fill="none" />
          <path d="M-7.4 -5 L-6 -7.6 L-4.6 -5Z M7.4 -5 L6 -7.6 L4.6 -5Z" fill="#475569" />
          <path d="M-3 -2 Q0 0 4 -1.6" stroke="#65a30d" strokeWidth="0.8" fill="none" />
        </g>
      );
    case 'hourglass':
      return (
        <g>
          <path d="M-5 0 L5 0 L5 -1.6 L-5 -1.6Z M-5 -16 L5 -16 L5 -17.6 L-5 -17.6Z" fill="#a16207" stroke={K} strokeWidth={W} />
          <path d="M-4 -1.6 Q-4 -6 0 -8.8 Q4 -6 4 -1.6Z M-4 -16 Q-4 -11.6 0 -8.8 Q4 -11.6 4 -16Z" fill="#e0f2fe" fillOpacity="0.7" stroke={K} strokeWidth={W} />
          <path d="M-3 -1.6 Q0 -4.6 3 -1.6Z M-2 -14 Q0 -12 2 -14Z M0 -8.8 L0 -2.6" fill="#fbbf24" stroke="#fbbf24" strokeWidth="0.4" />
          <path d="M-4.6 -1.6 L-4.6 -16 M4.6 -1.6 L4.6 -16" stroke="#a16207" strokeWidth="0.8" />
        </g>
      );
    case 'bigtree':
      return (
        <g>
          <path d="M-1 0 L-0.8 -6 L0.8 -6 L1 0Z" fill="#78350f" />
          <circle cx="0" cy="-9" r="5" fill="#16a34a" stroke={K} strokeWidth={W} />
          <circle cx="-3" cy="-7" r="3" fill="#22c55e" />
          <path d="M0 -10.6 Q-1.4 -12 -2 -10.6 Q-2 -9 0 -7.6 Q2 -9 2 -10.6 Q1.4 -12 0 -10.6Z" fill="#fb7185" />
        </g>
      );
    case 'lectern':
      return (
        <g>
          <path d="M-1 0 L-1 -7 L1 -7 L1 0Z M-4 0 L4 0 L3 -1 L-3 -1Z" fill="#78350f" stroke={K} strokeWidth={W} />
          <path d="M-5 -7 L5 -9 L5 -10 L-5 -8Z" fill="#92400e" stroke={K} strokeWidth={W} />
          <path d="M-4.6 -8.4 Q-2 -10.4 0 -9.2 Q2 -11 4.6 -10" fill="#fef3c7" stroke={K} strokeWidth="0.4" />
        </g>
      );
    case 'elitehead':
      return (
        <g>
          <path d="M-0.6 0 L-0.6 -8 L0.6 -8 L0.6 0Z" fill="#78350f" />
          <path d="M-4 -10 Q-4 -15 0 -15 Q4 -15 4 -10 L2.6 -8 L2.6 -6.6 L-2.6 -6.6 L-2.6 -8Z" fill="#f5f5f4" stroke={K} strokeWidth={W} />
          <circle cx="-1.6" cy="-10.4" r="1.1" fill={K} />
          <circle cx="1.6" cy="-10.4" r="1.1" fill={K} />
          <path d="M-4 -13 Q-7 -15 -6 -18 M4 -13 Q7 -15 6 -18" stroke="#e7e5e4" strokeWidth="1" fill="none" />
        </g>
      );
    case 'sunstone':
      return (
        <g>
          <path d="M-4 0 L-3 -12 Q0 -15 3 -12 L4 0Z" fill="#a8a29e" stroke={K} strokeWidth={W} />
          <circle cx="0" cy="-8" r="2.4" fill="#fbbf24" />
          {Array.from({ length: 8 }, (_, i) => {
            const an = (i / 8) * Math.PI * 2;
            return <path key={i} d={`M${(Math.cos(an) * 3).toFixed(2)} ${(-8 + Math.sin(an) * 3).toFixed(2)} L${(Math.cos(an) * 4.4).toFixed(2)} ${(-8 + Math.sin(an) * 4.4).toFixed(2)}`} stroke="#fbbf24" strokeWidth="0.6" />;
          })}
        </g>
      );
  }
  return null;
}

/** a decoration standing at (x, y), about `s` px tall */
export function DecorArt({ id, x, y, s, fallback }: { id: string; x: number; y: number; s: number; fallback: string }) {
  const b = body(id);
  if (!b)
    return (
      <text x={x} y={y} fontSize={s} textAnchor="middle">
        {fallback}
      </text>
    );
  const u = s / 14;
  return <g transform={`translate(${x} ${y}) scale(${u.toFixed(3)})`}>{b}</g>;
}

/** a decoration as a stand-alone icon (for lists) */
export function DecorIcon({ id, size = 32, fallback }: { id: string; size?: number; fallback: string }) {
  const b = body(id);
  if (!b) return <span>{fallback}</span>;
  return (
    <svg viewBox="-12 -24 24 26" width={size} height={size} aria-hidden>
      {b}
    </svg>
  );
}
