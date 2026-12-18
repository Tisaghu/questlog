// Homestead buildings, drawn: textured, lit from the upper right, and visibly growing level by level (1-5).
// Each building is drawn around (0, 0) = the middle of its front at ground level; callers translate it into place.
// Animated bits use classes (h-smoke, h-sway, h-cart, h-glint, h-flag) on inner groups only, never on a group
// that also has a transform attribute (CSS transforms would replace it).
import type { ReactNode } from 'react';

export type HomeBuildingId = 'house' | 'garden' | 'mine' | 'vault' | 'library' | 'yard' | 'stable' | 'forge' | 'jeweler' | 'trophy';

const INK = '#1a120b';

/** shared gradients and textures; include once in every svg that draws buildings */
export function HomeDefs() {
  return (
    <defs>
      {/* light from the upper right: darker left side, a soft highlight on the right */}
      <linearGradient id="h-shade" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#000" stopOpacity="0.34" />
        <stop offset="0.5" stopColor="#000" stopOpacity="0.06" />
        <stop offset="1" stopColor="#fff" stopOpacity="0.14" />
      </linearGradient>
      <linearGradient id="h-ao" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0.6" stopColor="#000" stopOpacity="0" />
        <stop offset="1" stopColor="#000" stopOpacity="0.28" />
      </linearGradient>
      <linearGradient id="h-glass" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#bfdbfe" />
        <stop offset="0.55" stopColor="#3b5b8a" />
        <stop offset="1" stopColor="#1e3355" />
      </linearGradient>
      <linearGradient id="h-lit" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#fff7c2" />
        <stop offset="1" stopColor="#f59e0b" />
      </linearGradient>
      <radialGradient id="h-glow">
        <stop offset="0" stopColor="#fde68a" stopOpacity="0.55" />
        <stop offset="1" stopColor="#fde68a" stopOpacity="0" />
      </radialGradient>
      <radialGradient id="h-fire">
        <stop offset="0" stopColor="#fff1a8" />
        <stop offset="0.45" stopColor="#fb923c" />
        <stop offset="1" stopColor="#7c2d12" />
      </radialGradient>
      <linearGradient id="h-tunnel" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#0c0a09" />
        <stop offset="1" stopColor="#292524" />
      </linearGradient>
      <linearGradient id="h-gold" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#fef3c7" />
        <stop offset="0.45" stopColor="#fbbf24" />
        <stop offset="1" stopColor="#92400e" />
      </linearGradient>
      <linearGradient id="h-water" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#7dd3fc" />
        <stop offset="1" stopColor="#0369a1" />
      </linearGradient>
      <pattern id="h-planks" width="40" height="5" patternUnits="userSpaceOnUse">
        <path d="M0 4.6 H40 M13 0 V4.6 M31 0 V4.6" stroke="#000" strokeOpacity="0.22" strokeWidth="0.6" />
        <path d="M0 0.4 H40" stroke="#fff" strokeOpacity="0.08" strokeWidth="0.5" />
      </pattern>
      <pattern id="h-brick" width="10" height="6" patternUnits="userSpaceOnUse">
        <path d="M0 5.7 H10 M0 2.85 H10 M2.5 0 V2.85 M7.5 2.85 V5.7" stroke="#000" strokeOpacity="0.2" strokeWidth="0.55" />
      </pattern>
      <pattern id="h-stone" width="16" height="11" patternUnits="userSpaceOnUse">
        <path d="M0 5 Q4 4 7 5.5 T16 5 M7 5.5 V11 M3 0 V5 M12 0 V5.2 M0 11 H16" fill="none" stroke="#000" strokeOpacity="0.22" strokeWidth="0.6" />
        <path d="M1 1.5 Q3 1 5 1.6" fill="none" stroke="#fff" strokeOpacity="0.12" strokeWidth="0.5" />
      </pattern>
      <pattern id="h-shingle" width="8" height="5" patternUnits="userSpaceOnUse">
        <path d="M0 5 Q2 2.4 4 5 Q6 2.4 8 5" fill="none" stroke="#000" strokeOpacity="0.28" strokeWidth="0.6" />
      </pattern>
      <pattern id="h-thatch" width="3" height="7" patternUnits="userSpaceOnUse">
        <path d="M0.8 0 L1.4 7 M2.2 0 L2.5 7" stroke="#5b3a12" strokeOpacity="0.35" strokeWidth="0.45" />
      </pattern>
      <pattern id="h-tile" width="6" height="4" patternUnits="userSpaceOnUse">
        <path d="M0 3.8 H6 M3 0 V3.8" stroke="#000" strokeOpacity="0.25" strokeWidth="0.5" />
      </pattern>
      <pattern id="h-soil" width="7" height="4" patternUnits="userSpaceOnUse">
        <circle cx="2" cy="1.5" r="0.5" fill="#000" opacity="0.25" />
        <circle cx="5.5" cy="3" r="0.4" fill="#fff" opacity="0.12" />
      </pattern>
    </defs>
  );
}

// ---------------- helpers ----------------
const R = (x: number, y: number, w: number, h: number) => `M${x} ${y} h${w} v${h} h${-w}Z`;

type Tex = 'planks' | 'brick' | 'stone' | 'shingle' | 'thatch' | 'tile' | 'soil';
/** a lit, textured face: base colour, texture, side shading, outline */
function F({ d, c, tex, sw = 0.8, ao }: { d: string; c: string; tex?: Tex; sw?: number; ao?: boolean }) {
  return (
    <g>
      <path d={d} fill={c} />
      {tex && <path d={d} fill={`url(#h-${tex})`} />}
      <path d={d} fill="url(#h-shade)" />
      {ao && <path d={d} fill="url(#h-ao)" />}
      <path d={d} fill="none" stroke={INK} strokeOpacity="0.6" strokeWidth={sw} strokeLinejoin="round" />
    </g>
  );
}

/** ground shadow */
const Shadow = ({ w, dy = 1 }: { w: number; dy?: number }) => <ellipse cx="0" cy={dy} rx={w * 0.62} ry="4.2" fill="#000" opacity="0.22" />;

/** a framed window: blue glass by day, warm and glowing at night */
function Win({ x, y, w = 6, h = 7, night, arch, round }: { x: number; y: number; w?: number; h?: number; night: boolean; arch?: boolean; round?: boolean }) {
  const glass = night ? 'url(#h-lit)' : 'url(#h-glass)';
  if (round)
    return (
      <g>
        {night && <circle cx={x} cy={y} r={w * 1.6} fill="url(#h-glow)" />}
        <circle cx={x} cy={y} r={w / 2 + 0.9} fill="#3b2a1a" />
        <circle cx={x} cy={y} r={w / 2} fill={glass} />
        <path d={`M${x - w / 2} ${y} H${x + w / 2} M${x} ${y - w / 2} V${y + w / 2}`} stroke="#3b2a1a" strokeWidth="0.6" />
      </g>
    );
  const top = arch ? `M${x} ${y + w / 2} A${w / 2} ${w / 2} 0 0 1 ${x + w} ${y + w / 2} V${y + h} H${x}Z` : R(x, y, w, h);
  return (
    <g>
      {night && <ellipse cx={x + w / 2} cy={y + h / 2} rx={w * 1.5} ry={h * 1.3} fill="url(#h-glow)" />}
      <path d={top} fill={glass} stroke="#3b2a1a" strokeWidth="1.1" />
      <path d={`M${x + w / 2} ${y + (arch ? 1 : 0)} V${y + h} M${x} ${y + h * 0.5} H${x + w}`} stroke="#3b2a1a" strokeWidth="0.55" />
      {!night && <path d={`M${x + 1} ${y + h - 1.2} L${x + w * 0.45} ${y + 1.2}`} stroke="#fff" strokeOpacity="0.5" strokeWidth="0.6" />}
      <rect x={x - 0.8} y={y + h} width={w + 1.6} height="1.3" fill="#6b4a2b" />
    </g>
  );
}

/** a wooden door with an arched top */
function Door({ x, w = 7, h = 11, c = '#6b4423', night }: { x: number; w?: number; h?: number; c?: string; night?: boolean }) {
  const d = `M${x - w / 2} 0 V${-h + w / 2} A${w / 2} ${w / 2} 0 0 1 ${x + w / 2} ${-h + w / 2} V0Z`;
  return (
    <g>
      <F d={d} c={c} tex="planks" sw={0.7} />
      <circle cx={x + w * 0.25} cy={-h * 0.42} r="0.6" fill="#fcd34d" />
      {night && <path d={`M${x - w / 2} 0 h${w}`} stroke="#fde68a" strokeWidth="0.8" opacity="0.6" />}
    </g>
  );
}

/** a gable roof over a wall of width w whose top is at y */
function Gable({ w, y, rise, c, tex = 'shingle', over = 4 }: { w: number; y: number; rise: number; c: string; tex?: Tex; over?: number }) {
  const d = `M${-w / 2 - over} ${y + 1} L0 ${y - rise} L${w / 2 + over} ${y + 1}Z`;
  return (
    <g>
      <F d={d} c={c} tex={tex} />
      <path d={`M${-w / 2 - over} ${y + 1} H${w / 2 + over}`} stroke="#000" strokeOpacity="0.35" strokeWidth="1.6" />
    </g>
  );
}

/** chimney with rising smoke */
function Chimney({ x, y, h = 10, dark, c = '#9a6b4b' }: { x: number; y: number; h?: number; dark?: boolean; c?: string }) {
  return (
    <g>
      <F d={R(x - 3, y - h, 6, h)} c={c} tex="brick" sw={0.6} />
      <rect x={x - 3.8} y={y - h - 1.6} width="7.6" height="2" fill="#57534e" />
      <Smoke x={x} y={y - h - 3} dark={dark} />
    </g>
  );
}
export function Smoke({ x, y, dark }: { x: number; y: number; dark?: boolean }) {
  return (
    <g pointerEvents="none">
      {[0, 1, 2].map((i) => (
        <circle key={i} className="h-smoke" style={{ animationDelay: `${i * 1.4}s` }} cx={x} cy={y} r="2.6" fill={dark ? '#6b6560' : '#eef0f3'} />
      ))}
    </g>
  );
}

/** a small pennant on a pole that flutters */
function Flag({ x, y, h = 10, c = '#ef4444' }: { x: number; y: number; h?: number; c?: string }) {
  return (
    <g>
      <line x1={x} y1={y} x2={x} y2={y - h} stroke="#3f3f46" strokeWidth="0.9" />
      <g className="h-flag">
        <path d={`M${x} ${y - h} l8 2.4 l-8 2.6Z`} fill={c} stroke={INK} strokeOpacity="0.4" strokeWidth="0.4" />
      </g>
    </g>
  );
}

const Sparkle = ({ x, y, r = 2.4, d = 0, c = '#fef08a' }: { x: number; y: number; r?: number; d?: number; c?: string }) => (
  <path className="h-glint" style={{ animationDelay: `${d}s` }} d={`M${x} ${y - r} L${x + r * 0.28} ${y - r * 0.28} L${x + r} ${y} L${x + r * 0.28} ${y + r * 0.28} L${x} ${y + r} L${x - r * 0.28} ${y + r * 0.28} L${x - r} ${y} L${x - r * 0.28} ${y - r * 0.28}Z`} fill={c} />
);

function Crystal({ x, y, s = 1, c = '#a78bfa', d = 0 }: { x: number; y: number; s?: number; c?: string; d?: number }) {
  return (
    <g>
      <path d={`M${x} ${y} l${-2.2 * s} ${-3 * s} l${2.2 * s} ${-5 * s} l${2.2 * s} ${5 * s}Z`} fill={c} stroke={INK} strokeOpacity="0.5" strokeWidth="0.4" />
      <path d={`M${x} ${y} l0 ${-8 * s} l${2.2 * s} ${5 * s}Z`} fill="#fff" opacity="0.35" />
      <Sparkle x={x + 1.5 * s} y={y - 7 * s} r={1.8 * s} d={d} c="#fff" />
    </g>
  );
}

function Horse({ x, y, flip, c = '#8b5a2b' }: { x: number; y: number; flip?: boolean; c?: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -1 : 1} 1)`}>
      <ellipse cx="0" cy="0" rx="2.4" ry="0.9" fill="#000" opacity="0.2" transform="translate(0 0.5)" />
      <path d="M-5 -1 V-6 M-3.4 -1 V-6 M3 -1 V-6 M4.6 -1 V-6" stroke={c} strokeWidth="1.2" strokeLinecap="round" />
      <ellipse cx="0" cy="-7" rx="6.2" ry="3.2" fill={c} stroke={INK} strokeOpacity="0.5" strokeWidth="0.5" />
      <path d="M4 -8 L7.5 -13 L10.5 -12 L9.5 -10 L7.4 -9.6 L6 -6.5Z" fill={c} stroke={INK} strokeOpacity="0.5" strokeWidth="0.5" />
      <path d="M5 -9 L7.2 -13.4" stroke="#3b2414" strokeWidth="1.2" />
      <g className="h-sway">
        <path d="M-6 -8 Q-9 -6 -8.4 -2.6" stroke="#3b2414" strokeWidth="1.3" fill="none" strokeLinecap="round" />
      </g>
      <ellipse cx="0" cy="-8.4" rx="4.8" ry="1.2" fill="#fff" opacity="0.1" />
    </g>
  );
}

/** a little sprout / cabbage / sunflower / berry bush */
function Plant({ x, y, kind, d }: { x: number; y: number; kind: number; d: number }) {
  return (
    <g>
      <g className="h-sway" style={{ animationDelay: `${d}s` }}>
        {kind === 0 && <path d={`M${x} ${y} V${y - 3} M${x} ${y - 2.4} q-2.6 -2 -3.4 -0.4 q1.6 1.4 3.4 0.4 M${x} ${y - 3} q2.6 -2.2 3.4 -0.4 q-1.6 1.4 -3.4 0.4`} stroke="#3f8a35" strokeWidth="0.7" fill="#5cbf4a" />}
        {kind === 1 && (
          <g>
            <circle cx={x} cy={y - 2.4} r="2.8" fill="#86c95a" stroke="#2f6b2a" strokeWidth="0.5" />
            <path d={`M${x - 1.6} ${y - 2.6} q1.6 -1.8 3.2 0`} stroke="#2f6b2a" strokeWidth="0.45" fill="none" />
          </g>
        )}
        {kind === 2 && (
          <g>
            <path d={`M${x} ${y} V${y - 9}`} stroke="#3f8a35" strokeWidth="0.8" />
            <path d={`M${x} ${y - 4} q-2.6 -1 -3 0.8 q2 0.6 3 -0.8`} fill="#5cbf4a" />
            <circle cx={x} cy={y - 10} r="2.7" fill="#facc15" stroke="#a16207" strokeWidth="0.5" />
            <circle cx={x} cy={y - 10} r="1.1" fill="#78350f" />
          </g>
        )}
        {kind === 3 && (
          <g>
            <circle cx={x} cy={y - 2.8} r="3.2" fill="#3f8a35" stroke="#24521f" strokeWidth="0.5" />
            {[[-1.2, -3.4], [1.4, -2.2], [0.2, -1.2]].map(([dx, dy], i) => (
              <circle key={i} cx={x + dx} cy={y + dy} r="0.75" fill="#ef4444" />
            ))}
          </g>
        )}
      </g>
    </g>
  );
}

// ---------------- buildings ----------------
function House({ lv, night }: { lv: number; night: boolean }) {
  if (lv <= 1)
    return (
      <g>
        <Shadow w={46} />
        <F d={R(-18, -8, 36, 8)} c="#9ca3af" tex="stone" ao />
        <F d={R(-17, -24, 34, 16)} c="#e8d3a8" tex="planks" ao />
        <Gable w={34} y={-24} rise={18} c="#d4a24c" tex="thatch" over={5} />
        <Chimney x={10} y={-30} h={8} c="#a8a29e" />
        <Door x={-6} night={night} />
        <Win x={4} y={-19} night={night} />
      </g>
    );
  if (lv === 2)
    return (
      <g>
        <Shadow w={56} />
        <F d={R(-24, -7, 48, 7)} c="#9ca3af" tex="stone" ao />
        <F d={R(-22, -28, 44, 21)} c="#efdcb4" tex="planks" ao />
        <Gable w={44} y={-28} rise={19} c="#b91c1c" />
        <Chimney x={13} y={-34} h={11} />
        <Door x={0} night={night} />
        <Win x={-17} y={-22} night={night} />
        <Win x={10} y={-22} night={night} />
        <rect x="-18" y="-13.5" width="8" height="2" fill="#7c5a3a" />
        {[-16.5, -14, -11.5].map((x, i) => <circle key={i} cx={x} cy={-14.2} r="1.1" fill={['#f472b6', '#facc15', '#f87171'][i]} />)}
      </g>
    );
  // two storeys from level 3
  const W = lv >= 5 ? 58 : 50;
  return (
    <g>
      <Shadow w={lv >= 4 ? 84 : 60} />
      {lv === 4 && (
        <g transform="translate(-36 0)">
          <F d={R(-12, -24, 24, 24)} c="#efdcb4" tex="planks" ao />
          <Gable w={24} y={-24} rise={12} c={lv >= 5 ? '#6d28d9' : '#b91c1c'} over={3} />
          <Win x={-3} y={-17} night={night} />
        </g>
      )}
      {lv >= 5 &&
        [-1, 1].map((sd) => (
          <g key={sd} transform={`translate(${sd * (W / 2 + 7)} 0)`}>
            <F d={R(-6, -50, 12, 50)} c="#e7e5e4" tex="stone" ao />
            <F d="M-8 -50 L0 -66 L8 -50Z" c="#6d28d9" tex="shingle" />
            <Win x={-2.5} y={-42} w={5} h={7} night={night} arch />
            <Flag x={0} y={-66} h={8} c="#fbbf24" />
          </g>
        ))}
      <F d={R(-W / 2 - 1, -8, W + 2, 8)} c="#a8a29e" tex="stone" ao />
      <F d={R(-W / 2, -44, W, 36)} c={lv >= 5 ? '#f5ead3' : '#efdcb4'} tex={lv >= 5 ? 'stone' : 'planks'} ao />
      <path d={`M${-W / 2} -26 H${W / 2}`} stroke="#7c5a3a" strokeWidth="1.4" />
      <Gable w={W} y={-44} rise={22} c={lv >= 4 ? '#6d28d9' : '#b91c1c'} />
      <Chimney x={W / 2 - 10} y={-52} h={12} />
      {/* porch */}
      <F d={`M-10 -17 L0 -23 L10 -17Z`} c={lv >= 4 ? '#6d28d9' : '#b91c1c'} tex="shingle" sw={0.6} />
      <path d="M-8.5 -17 V0 M8.5 -17 V0" stroke="#7c5a3a" strokeWidth="1.2" />
      <Door x={0} night={night} />
      {[-W / 2 + 6, W / 2 - 13].map((x) => <Win key={x} x={x} y={-19} night={night} />)}
      {[-W / 2 + 6, -3.5, W / 2 - 13].map((x) => <Win key={x} x={x} y={-39} w={7} h={8} night={night} arch={lv >= 4} />)}
      {lv >= 4 && <Win x={0} y={-56} w={6} night={night} round />}
      {lv >= 5 && <path d={`M-9 -27 H9`} stroke="#57534e" strokeWidth="1.6" />}
      {lv >= 3 && <Flag x={0} y={-66} h={9} c={lv >= 5 ? '#fbbf24' : '#ef4444'} />}
    </g>
  );
}

function Garden({ lv }: { lv: number }) {
  const rows = Math.min(4, 1 + lv);
  const W = 50 + Math.min(lv, 4) * 3;
  return (
    <g>
      <Shadow w={W + 6} dy={2} />
      <F d={`M${-W / 2} 2 L${-W / 2 + 6} -22 H${W / 2 - 6} L${W / 2} 2Z`} c="#7a5532" tex="soil" sw={0.6} />
      {Array.from({ length: rows }, (_, r) => {
        const y = -18 + (r * 18) / Math.max(1, rows - 1 || 1) + (rows === 1 ? 9 : 0);
        const inset = 6 - (r * 5) / Math.max(1, rows);
        const n = 5 + Math.min(lv, 3);
        return (
          <g key={r}>
            <path d={`M${-W / 2 + inset} ${y + 1.4} H${W / 2 - inset}`} stroke="#5b3d22" strokeWidth="2.2" strokeLinecap="round" />
            {Array.from({ length: n }, (_, i) => {
              const x = -W / 2 + inset + 3 + (i * (W - 2 * inset - 6)) / (n - 1);
              const kind = lv >= 5 && r === 0 && i % 2 ? 2 : r === rows - 1 && lv >= 3 ? 3 : (r + lv) % 2;
              return <Plant key={i} x={x} y={y + 1} kind={kind} d={(i * 0.37 + r) % 2} />;
            })}
          </g>
        );
      })}
      {/* little fence along the front */}
      <path d={`M${-W / 2 - 2} 2.5 H${W / 2 + 2}`} stroke="#8b5e34" strokeWidth="1" />
      {Array.from({ length: 9 }, (_, i) => <path key={i} d={`M${-W / 2 - 2 + (i * (W + 4)) / 8} 4.5 V-1.5`} stroke="#8b5e34" strokeWidth="1.3" />)}
      {lv >= 2 && (
        <g transform={`translate(${-W / 2 - 4} -6)`}>
          <F d="M-4 0 H4 L3 -6 H-3Z" c="#64748b" sw={0.6} />
          <path d="M-3 -6 Q0 -9 3 -6" stroke="#475569" strokeWidth="0.8" fill="none" />
        </g>
      )}
      {lv >= 3 && (
        <g transform={`translate(${W / 2 + 2} -2)`}>
          <path d="M-9 0 V-11 L0 -18 L9 -11 V0Z" fill="#dbeafe" opacity="0.55" stroke="#e0f2fe" strokeWidth="0.9" />
          <path d="M0 -18 V0 M-9 -11 H9 M-9 -5.5 H9" stroke="#e0f2fe" strokeWidth="0.6" />
          <Plant x={-4} y={-0.5} kind={3} d={0.4} />
          <Plant x={4} y={-0.5} kind={1} d={1} />
        </g>
      )}
      {lv >= 4 && (
        <g transform="translate(-4 -24)">
          <path d="M0 0 V-14 M-6 -10 H6" stroke="#7c5a3a" strokeWidth="1.2" />
          <g className="h-sway">
            <path d="M-6 -10 L-7 -5 M6 -10 L7 -5" stroke="#d4a24c" strokeWidth="1.2" />
            <circle cx="0" cy="-16" r="2.6" fill="#e8c27a" stroke="#7c5a3a" strokeWidth="0.5" />
            <path d="M-3.4 -17.6 H3.4 L2 -20 H-2Z" fill="#7c3f1d" />
            <path d="M-3 -10 H3 L2.4 -4 H-2.4Z" fill="#2563eb" />
          </g>
        </g>
      )}
    </g>
  );
}

function Mine({ lv, night }: { lv: number; night: boolean }) {
  const H = 34 + lv * 4;
  const W = 30 + lv * 1.6;
  return (
    <g>
      <Shadow w={W * 2} />
      <F d={`M${-W} 0 Q${-W * 0.7} ${-H * 0.9} ${-W * 0.1} ${-H} Q${W * 0.55} ${-H * 1.02} ${W} 0Z`} c="#8a817a" tex="stone" ao />
      <path d={`M${-W * 0.5} ${-H * 0.7} Q${-W * 0.2} ${-H * 0.92} ${W * 0.2} ${-H * 0.85}`} stroke="#fff" strokeOpacity="0.15" strokeWidth="2" fill="none" />
      {/* timber-framed entrance */}
      <path d="M-11 0 V-15 Q0 -24 11 -15 V0Z" fill="url(#h-tunnel)" />
      {night && <ellipse cx="0" cy="-6" rx="9" ry="7" fill="url(#h-glow)" />}
      <path d="M-12 0 V-17 M12 0 V-17" stroke="#7c5a3a" strokeWidth="2.6" />
      <path d="M-14 -17.5 H14" stroke="#6b4a2b" strokeWidth="3" />
      {/* rails */}
      <path d="M-5 0 L-9 9 M5 0 L9 9" stroke="#57534e" strokeWidth="0.9" />
      {[1.5, 4.5, 7.5].map((y) => <path key={y} d={`M${-6 - y * 0.4} ${y} H${6 + y * 0.4}`} stroke="#7c5a3a" strokeWidth="1" />)}
      {lv >= 2 && (
        <g className="h-cart">
          <g transform="translate(16 2)">
            <F d="M-6 -6 H6 L4.6 0 H-4.6Z" c="#57534e" sw={0.6} />
            <path d="M-4.4 -6.6 Q-2 -9 0 -7 Q2 -9.4 4.6 -6.6Z" fill={lv >= 4 ? '#a78bfa' : '#a8a29e'} stroke={INK} strokeOpacity="0.5" strokeWidth="0.4" />
            <circle cx="-3" cy="0.6" r="1.4" fill="#292524" />
            <circle cx="3" cy="0.6" r="1.4" fill="#292524" />
          </g>
        </g>
      )}
      {lv >= 1 && (
        <g>
          <path d="M-14 -17.5 V-21" stroke="#44403c" strokeWidth="0.6" />
          <rect x="-15.6" y="-25" width="3.2" height="4" rx="0.8" fill={night ? '#fde047' : '#fbbf24'} stroke={INK} strokeWidth="0.4" />
          {night && <circle cx="-14" cy="-23" r="6" fill="url(#h-glow)" />}
        </g>
      )}
      {lv >= 3 && (
        <g>
          <path d="M14 -17.5 V-21" stroke="#44403c" strokeWidth="0.6" />
          <rect x="12.4" y="-25" width="3.2" height="4" rx="0.8" fill={night ? '#fde047' : '#fbbf24'} stroke={INK} strokeWidth="0.4" />
          <g transform="translate(-24 0)">
            <F d="M-6 0 L-4 -5 H4 L6 0Z" c="#78716c" tex="stone" sw={0.5} />
            <path d="M-3 -5 L-1.6 -7 L0 -5 L1.8 -7.4 L3 -5" fill="#a8a29e" stroke={INK} strokeOpacity="0.4" strokeWidth="0.4" />
          </g>
        </g>
      )}
      {lv >= 4 && (
        <g>
          <Crystal x={-W * 0.55} y={-H * 0.42} s={1.1} d={0} />
          <Crystal x={W * 0.5} y={-H * 0.5} s={0.9} c="#67e8f9" d={0.8} />
          <Crystal x={W * 0.15} y={-H * 0.8} s={0.8} d={1.5} />
        </g>
      )}
      {lv >= 5 && (
        <g transform={`translate(${W * 0.45} ${-H * 0.62})`}>
          <path d="M-6 8 L0 -10 L6 8 M-4 2 H4" stroke="#6b4a2b" strokeWidth="1.4" fill="none" />
          <path d="M0 -10 H12 V-2" stroke="#6b4a2b" strokeWidth="1.2" fill="none" />
          <circle cx="0" cy="-10" r="2" fill="#57534e" />
          <g className="h-sway">
            <path d="M12 -2 V4" stroke="#44403c" strokeWidth="0.5" />
            <rect x="9.6" y="4" width="4.8" height="3.6" fill="#7c5a3a" />
          </g>
        </g>
      )}
    </g>
  );
}

function Vault({ lv, night }: { lv: number; night: boolean }) {
  const W = 34 + lv * 3;
  const H = 22 + lv * 2;
  return (
    <g>
      <Shadow w={W + 8} />
      <F d={R(-W / 2 - 2, -5, W + 4, 5)} c="#78716c" tex="stone" ao />
      <F d={R(-W / 2, -H, W, H - 5)} c="#d6d3d1" tex="brick" ao />
      {/* crenellations */}
      <F d={`M${-W / 2 - 2} ${-H} h${W + 4} v-4 ${Array.from({ length: Math.floor((W + 4) / 6) }, () => 'h-3 v-3 h-3 v3').join(' ')} Z`} c="#a8a29e" tex="stone" sw={0.6} />
      {/* iron door */}
      <F d="M-7 -5 V-16 A7 7 0 0 1 7 -16 V-5Z" c="#57534e" sw={0.8} />
      {[-4, 0, 4].map((x) => [-8, -12].map((y) => <circle key={`${x}${y}`} cx={x} cy={y} r="0.6" fill="#d6d3d1" />))}
      <circle cx="0" cy="-15" r="2.6" fill="none" stroke="#fbbf24" strokeWidth="0.8" />
      {lv >= 2 && [-W / 2 + 5, W / 2 - 10].map((x) => <Win key={x} x={x} y={-H + 6} w={5} h={6} night={night} />)}
      {lv >= 3 &&
        [-W / 2 + 2, W / 2 - 6].map((x) => (
          <g key={x}>
            <F d={R(x, -H, 4, H - 5)} c="#f5f5f4" sw={0.5} />
            <rect x={x - 0.8} y={-H} width="5.6" height="1.6" fill="#e7e5e4" />
          </g>
        ))}
      {lv >= 4 && (
        <g>
          <F d={`M-11 ${-H - 7} A11 10 0 0 1 11 ${-H - 7}Z`} c="#fbbf24" sw={0.7} />
          <path d={`M-11 ${-H - 7} A11 10 0 0 1 11 ${-H - 7}Z`} fill="url(#h-gold)" opacity="0.7" />
          <path d={`M0 ${-H - 17} V${-H - 21}`} stroke="#92400e" strokeWidth="0.8" />
          <circle cx="0" cy={-H - 22} r="1.4" fill="#fde68a" />
        </g>
      )}
      {lv >= 5 && (
        <g transform={`translate(${W / 2 + 4} 0)`}>
          {[[0, 0], [3, 0], [1.5, -1.6], [-2.6, 0]].map(([x, y], i) => (
            <ellipse key={i} cx={x} cy={y - 1} rx="2.2" ry="1" fill="url(#h-gold)" stroke="#92400e" strokeWidth="0.3" />
          ))}
          <Sparkle x={2} y={-6} r={2} d={0.5} />
        </g>
      )}
    </g>
  );
}

function Library({ lv, night }: { lv: number; night: boolean }) {
  const W = 34 + lv * 3;
  const H = 22 + lv * 2;
  const domeH = 12 + lv * 2.5;
  return (
    <g>
      <Shadow w={W + (lv >= 3 ? 24 : 6)} />
      {lv >= 3 && (
        <g transform={`translate(${W / 2 + 7} 0)`}>
          <F d={R(-8, -16, 16, 16)} c="#ddd6fe" tex="stone" ao />
          <F d="M-10 -16 L0 -23 L10 -16Z" c="#3b82f6" tex="tile" sw={0.6} />
          <Win x={-3} y={-12} w={6} h={7} night={night} />
        </g>
      )}
      <F d={R(-W / 2 - 1, -5, W + 2, 5)} c="#a8a29e" tex="stone" ao />
      <F d={R(-W / 2, -H, W, H - 5)} c="#e0e7ff" tex="stone" ao />
      <F d={`M${-W / 2 + 2} ${-H} A${W / 2 - 2} ${domeH} 0 0 1 ${W / 2 - 2} ${-H}Z`} c="#2563eb" tex="tile" />
      {[-0.5, 0, 0.5].map((k) => (
        <path key={k} d={`M${k * (W - 4)} ${-H} Q${k * (W - 4) * 0.6} ${-H - domeH * 0.8} 0 ${-H - domeH}`} stroke="#bfdbfe" strokeWidth="0.6" fill="none" opacity="0.7" />
      ))}
      {lv >= 4 && (
        <g>
          <F d={R(-3, -H - domeH - 6, 6, 6)} c="#e0e7ff" sw={0.5} />
          <path d={`M-4 ${-H - domeH - 6} L0 ${-H - domeH - 11} L4 ${-H - domeH - 6}Z`} fill="#fbbf24" stroke={INK} strokeOpacity="0.4" strokeWidth="0.4" />
          {night && <circle cx="0" cy={-H - domeH - 3} r="6" fill="url(#h-glow)" />}
        </g>
      )}
      <Door x={0} w={7} h={11} c="#1e3a8a" night={night} />
      {[-W / 2 + 4, W / 2 - 10].map((x) => <Win key={x} x={x} y={-H + 5} w={6} h={9} night={night} arch />)}
      {lv >= 2 && <Win x={0} y={-H + 1} w={6} night={night} round />}
      {/* a stack of books by the door */}
      <g transform={`translate(${-W / 2 - 4} 0)`}>
        {['#dc2626', '#16a34a', '#2563eb', '#ca8a04'].slice(0, 1 + Math.min(3, lv)).map((c, i) => (
          <rect key={i} x={-3 + (i % 2) * 0.6} y={-2.2 * (i + 1)} width="6" height="2.1" fill={c} stroke={INK} strokeOpacity="0.4" strokeWidth="0.3" />
        ))}
      </g>
      {lv >= 5 && (
        <g transform={`translate(${-W / 2 + 2} ${-H})`}>
          <path d="M0 0 L-4 -4" stroke="#57534e" strokeWidth="0.8" />
          <path d="M-2 -1 L-9 -8" stroke="#78350f" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="-9.2" cy="-8.2" r="1.2" fill="#93c5fd" />
        </g>
      )}
    </g>
  );
}

function Stable({ lv, night }: { lv: number; night: boolean }) {
  const W = 32 + lv * 3;
  const H = 18 + lv * 2;
  return (
    <g>
      <Shadow w={W + (lv >= 2 ? 28 : 8)} />
      {lv >= 2 && (
        <g>
          {/* paddock fence */}
          <path d={`M${W / 2} -4 H${W / 2 + 26} M${W / 2} -8 H${W / 2 + 26}`} stroke="#8b5e34" strokeWidth="0.9" />
          {[0, 1, 2, 3].map((i) => <path key={i} d={`M${W / 2 + 2 + i * 8} 1 V-10`} stroke="#8b5e34" strokeWidth="1.3" />)}
          <Horse x={W / 2 + 13} y={0} c="#8b5a2b" />
          {lv >= 4 && <Horse x={W / 2 + 21} y={2} flip c="#e7e5e4" />}
        </g>
      )}
      <F d={R(-W / 2, -H, W, H)} c="#b4462b" tex="planks" ao />
      {/* gambrel roof */}
      <F d={`M${-W / 2 - 3} ${-H + 1} L${-W / 2 + 2} ${-H - 9} L0 ${-H - 15} L${W / 2 - 2} ${-H - 9} L${W / 2 + 3} ${-H + 1}Z`} c="#5b2314" tex="shingle" />
      <path d={`M${-W / 2 + 0.5} ${-H} H${W / 2 - 0.5}`} stroke="#f5f5f4" strokeWidth="1" opacity="0.7" />
      {/* big X door */}
      <F d={R(-7, -13, 14, 13)} c="#7f2a18" tex="planks" sw={0.6} />
      <path d="M-7 -13 L7 0 M7 -13 L-7 0" stroke="#f5f5f4" strokeWidth="1" opacity="0.85" />
      <path d="M-7 -13 H7 V0 H-7Z" fill="none" stroke="#f5f5f4" strokeWidth="1" opacity="0.85" />
      {/* hay loft */}
      <F d={R(-3, -H - 7, 6, 5)} c="#3b1a10" sw={0.5} />
      <path d={`M-2.6 ${-H - 2.4} q1.3 -2.4 2.6 0 q1.3 -2.6 2.6 0`} stroke="#eab308" strokeWidth="0.8" fill="none" />
      {lv >= 3 && (
        <g transform={`translate(${-W / 2 - 6} 0)`}>
          <F d="M-5 0 V-5 H5 V0Z" c="#e6b84a" tex="thatch" sw={0.5} />
          <path d="M-5 -2.5 H5" stroke="#a16207" strokeWidth="0.5" />
        </g>
      )}
      {lv >= 3 && (
        <g transform={`translate(0 ${-H - 15})`}>
          <path d="M0 0 V-6" stroke="#3f3f46" strokeWidth="0.7" />
          <g className="h-flag">
            <path d="M-3.6 -6 H3.6 M2 -7.4 L3.6 -6 L2 -4.6" stroke="#3f3f46" strokeWidth="0.7" fill="none" />
          </g>
        </g>
      )}
      {lv >= 5 && [-W / 2 + 3, W / 2 - 9].map((x) => <Win key={x} x={x} y={-H + 4} w={6} h={5} night={night} />)}
    </g>
  );
}

function Forge({ lv, night }: { lv: number; night: boolean }) {
  const W = 30 + lv * 3;
  const H = 18 + lv * 2;
  return (
    <g>
      <Shadow w={W + 16} />
      <F d={R(-W / 2, -H, W, H)} c="#57534e" tex="stone" ao />
      <F d={`M${-W / 2 - 3} ${-H + 1} L0 ${-H - 10} L${W / 2 + 3} ${-H + 1}Z`} c="#292524" tex="tile" />
      <Chimney x={W / 2 - 8} y={-H - 3} h={12 + lv * 2} dark c="#44403c" />
      {night && <circle cx={W / 2 - 8} cy={-H - 18 - lv * 2} r="5" fill="#f97316" opacity="0.35" />}
      {/* open furnace mouth */}
      <path d="M-8 0 V-9 Q0 -15 8 -9 V0Z" fill="url(#h-fire)" />
      <ellipse className="h-glint" cx="0" cy="-4" rx="5" ry="3" fill="#fde68a" opacity="0.6" />
      {night && <ellipse cx="0" cy="-5" rx="18" ry="12" fill="#f97316" opacity="0.18" />}
      {lv >= 2 && (
        <g transform={`translate(${-W / 2 - 8} 0)`}>
          <path d="M-2 0 V-3 H2 V0Z" fill="#44403c" />
          <path d="M-5 -3 H5 L4 -5.6 H-3 Q-5.4 -5 -5 -3Z" fill="#3f3f46" stroke={INK} strokeOpacity="0.5" strokeWidth="0.4" />
          <path d="M-3.4 -5.4 L-4.6 -5" stroke="#9ca3af" strokeWidth="0.4" />
        </g>
      )}
      {lv >= 3 && (
        <g transform={`translate(${W / 2 + 5} 0)`}>
          <path d="M-4 0 V-12 M4 0 V-12 M-5 -10 H5" stroke="#6b4a2b" strokeWidth="1.2" />
          <path d="M-2 -10 V-2 M0 -10 V-3 M2 -10 V-1.6" stroke="#cbd5e1" strokeWidth="0.9" />
        </g>
      )}
      {lv >= 4 && <Win x={-W / 2 + 3} y={-H + 4} w={5} h={5} night />}
      {lv >= 5 && <Flag x={-W / 2 + 4} y={-H - 4} h={12} c="#f97316" />}
    </g>
  );
}

function Jeweler({ lv, night }: { lv: number; night: boolean }) {
  const W = 28 + lv * 3;
  const H = 18 + lv * 2;
  return (
    <g>
      <Shadow w={W + 6} />
      <F d={R(-W / 2, -H, W, H)} c="#ede9fe" tex="brick" ao />
      <Gable w={W} y={-H} rise={12 + lv} c="#7e22ce" over={3} />
      {/* striped awning */}
      <g>
        <path d={`M${-W / 2 + 2} -12 H${W / 2 - 2} L${W / 2 - 0.5} -8 H${-W / 2 + 0.5}Z`} fill="#f5f3ff" stroke={INK} strokeOpacity="0.4" strokeWidth="0.5" />
        {Array.from({ length: Math.floor((W - 4) / 4) }, (_, i) => (
          <path key={i} d={`M${-W / 2 + 2 + i * 4} -12 h2 l0.4 4 h-2Z`} fill="#a855f7" />
        ))}
      </g>
      <Door x={-W / 4} w={6} h={8} c="#4c1d95" night={night} />
      <Win x={W / 4 - 4} y={-7.5} w={8} h={6} night={night} />
      {/* hanging gem sign */}
      <path d={`M${W / 2} -15 h5 M${W / 2 + 4} -15 v2`} stroke="#3f3f46" strokeWidth="0.6" />
      <g className="h-flag">
        <path d={`M${W / 2 + 4} -13 l-2.4 2.4 l2.4 3 l2.4 -3Z`} fill="#c084fc" stroke={INK} strokeOpacity="0.5" strokeWidth="0.4" />
      </g>
      {lv >= 3 && <Crystal x={0} y={-H - 11 - lv} s={1.1} c="#e879f9" d={0.3} />}
      {lv >= 5 && (
        <g>
          <Crystal x={-W / 2 + 3} y={-H} s={0.8} c="#67e8f9" d={1} />
          <Crystal x={W / 2 - 3} y={-H} s={0.8} c="#fda4af" d={1.6} />
        </g>
      )}
      {lv >= 4 && <Sparkle x={-W / 4} y={-H - 4} r={2} d={0.9} c="#f5d0fe" />}
    </g>
  );
}

function Trophy({ lv, night }: { lv: number; night: boolean }) {
  const W = 34 + lv * 3;
  const H = 20 + lv * 2;
  const cols = Math.min(6, 2 + lv);
  return (
    <g>
      <Shadow w={W + 8} />
      <F d={R(-W / 2 - 3, -4, W + 6, 4)} c="#d6d3d1" tex="stone" ao />
      <F d={R(-W / 2, -H, W, H - 4)} c="#fdf6e3" tex="stone" ao />
      {Array.from({ length: cols }, (_, i) => {
        const x = -W / 2 + 2 + (i * (W - 7)) / (cols - 1);
        return (
          <g key={i}>
            <F d={R(x, -H + 1, 3, H - 5)} c="#fffbeb" sw={0.4} />
          </g>
        );
      })}
      <F d={`M${-W / 2 - 3} ${-H} L0 ${-H - 10 - lv} L${W / 2 + 3} ${-H}Z`} c="#f3e8cf" tex="stone" />
      <path d={`M${-W / 2 - 3} ${-H} H${W / 2 + 3}`} stroke="#d97706" strokeWidth="1.2" />
      <Door x={0} w={7} h={11} c="#92400e" night={night} />
      {/* golden cup on top */}
      <g transform={`translate(0 ${-H - 10 - lv})`}>
        <path d="M-3.2 -6 H3.2 Q3 -2 0 -1.4 Q-3 -2 -3.2 -6Z M-1 -1.4 H1 V0 H-1Z M-2.2 0 H2.2 V1 H-2.2Z" fill="url(#h-gold)" stroke="#92400e" strokeWidth="0.4" />
        <path d="M-3.2 -5.2 Q-5 -5 -4 -3 M3.2 -5.2 Q5 -5 4 -3" stroke="#d97706" strokeWidth="0.6" fill="none" />
        <Sparkle x={2.6} y={-6.4} r={1.8} d={0.2} />
      </g>
      {lv >= 4 &&
        [-1, 1].map((sd) => (
          <g key={sd}>
            <path d={`M${sd * (W / 2 - 7)} ${-H + 2} v10 l-2.4 -2 l-2.4 2 v-10Z`} transform={`translate(${sd > 0 ? 2.4 : 2.4} 0)`} fill="#b91c1c" stroke="#fbbf24" strokeWidth="0.4" />
          </g>
        ))}
      {lv >= 5 && <Flag x={W / 2 + 2} y={-H} h={12} c="#fbbf24" />}
    </g>
  );
}

function Yard({ lv }: { lv: number }) {
  const rx = 26 + lv * 2;
  return (
    <g>
      <ellipse cx="0" cy="-4" rx={rx} ry="11" fill="#d9bd8c" stroke="#a8875a" strokeWidth="0.8" />
      <ellipse cx="0" cy="-4" rx={rx} ry="11" fill="url(#h-soil)" />
      {/* rope fence posts around the back */}
      {Array.from({ length: 7 }, (_, i) => {
        const a = Math.PI + (i * Math.PI) / 6;
        const x = Math.cos(a) * rx;
        const y = -4 + Math.sin(a) * 11;
        return <path key={i} d={`M${x} ${y} v-6`} stroke="#7c5a3a" strokeWidth="1.2" />;
      })}
      <path d={`M${-rx} -10 Q0 ${-26} ${rx} -10`} stroke="#c9a66b" strokeWidth="0.6" fill="none" />
      {/* target */}
      <g transform={`translate(${-rx * 0.45} -6)`}>
        <path d="M-2 4 L0 -2 L2 4" stroke="#6b4a2b" strokeWidth="0.9" fill="none" />
        {[6, 4.4, 2.8, 1.2].map((r, i) => (
          <circle key={r} cx="0" cy="-4" r={r} fill={i % 2 ? '#fff' : '#dc2626'} stroke={INK} strokeOpacity="0.4" strokeWidth="0.3" />
        ))}
      </g>
      {/* straw training dummies */}
      {Array.from({ length: Math.min(3, Math.ceil(lv / 2)) }, (_, i) => (
        <g key={i} transform={`translate(${rx * 0.1 + i * 11} ${-3 + (i % 2) * 3})`}>
          <path d="M0 0 V-12 M-5 -9 H5" stroke="#7c5a3a" strokeWidth="1.2" />
          <g className="h-sway" style={{ animationDelay: `${i * 0.5}s` }}>
            <ellipse cx="0" cy="-9" rx="2.8" ry="3.6" fill="#e6b84a" stroke="#a16207" strokeWidth="0.4" />
            <circle cx="0" cy="-13.6" r="2" fill="#e6b84a" stroke="#a16207" strokeWidth="0.4" />
          </g>
        </g>
      ))}
      {lv >= 3 && (
        <g transform={`translate(${rx * 0.75} -8)`}>
          <path d="M-4 4 V-6 M4 4 V-6 M-5 -4 H5" stroke="#6b4a2b" strokeWidth="1" />
          <path d="M-2 -4 V3 M0 -4 V2 M2 -4 V3.4" stroke="#cbd5e1" strokeWidth="0.8" />
        </g>
      )}
      {lv >= 5 && (
        <g transform={`translate(0 ${-14})`}>
          <F d={`M${-rx * 0.6} -2 H${rx * 0.6} L${rx * 0.5} -8 H${-rx * 0.5}Z`} c="#a16207" tex="planks" sw={0.5} />
          {[-1, 0, 1].map((k) => <Flag key={k} x={k * rx * 0.45} y={-8} h={8} c={['#ef4444', '#3b82f6', '#22c55e'][k + 1]} />)}
        </g>
      )}
    </g>
  );
}

/** an empty plot: pegged-out ground with a rope and a little sign */
export function EmptyPlot({ icon }: { icon: ReactNode }) {
  return (
    <g opacity="0.92">
      <path d="M-20 0 L-14 -12 H14 L20 0Z" fill="#a17a4b" opacity="0.55" />
      <path d="M-20 0 L-14 -12 H14 L20 0Z" fill="url(#h-soil)" />
      {[[-20, 0], [-14, -12], [14, -12], [20, 0]].map(([x, y], i) => (
        <path key={i} d={`M${x} ${y} v-4`} stroke="#7c5a3a" strokeWidth="1.2" />
      ))}
      <path d="M-20 -3.6 L-14 -15.6 H14 L20 -3.6 Z" fill="none" stroke="#e7d3a6" strokeWidth="0.5" strokeDasharray="1.6 1" />
      <g transform="translate(9 -4)">
        <path d="M0 0 V-14" stroke="#6b4423" strokeWidth="1.6" />
        <F d={R(-9, -24, 18, 11)} c="#c9a66b" tex="planks" sw={0.6} />
        <g transform="translate(0 -15.5)">{icon}</g>
      </g>
    </g>
  );
}

export function HomeBuilding({ id, lv, night }: { id: HomeBuildingId; lv: number; night: boolean }) {
  const l = Math.max(1, Math.min(5, lv));
  switch (id) {
    case 'house':
      return <House lv={l} night={night} />;
    case 'garden':
      return <Garden lv={l} />;
    case 'mine':
      return <Mine lv={l} night={night} />;
    case 'vault':
      return <Vault lv={l} night={night} />;
    case 'library':
      return <Library lv={l} night={night} />;
    case 'stable':
      return <Stable lv={l} night={night} />;
    case 'forge':
      return <Forge lv={l} night={night} />;
    case 'jeweler':
      return <Jeweler lv={l} night={night} />;
    case 'trophy':
      return <Trophy lv={l} night={night} />;
    case 'yard':
      return <Yard lv={l} />;
  }
}

// ---------------- scenery: fuller ground and a bit of life ----------------
type Pt = { x: number; y: number };

/** stone paths from the main road to each built building, a pond, flower patches, rocks and bushes */
export function SceneDetails({ built, night }: { built: Pt[]; night: boolean }) {
  const pathC = night ? '#6b5a3e' : '#c9a66b';
  return (
    <g>
      {built.map((p, i) => {
        const sy = Math.max(178, p.y + 6);
        const sx = 186;
        if (Math.abs(p.x - sx) < 24) return null;
        const d = `M${sx} ${sy} Q${(sx + p.x) / 2} ${sy + 4} ${p.x} ${p.y + 5}`;
        return (
          <g key={i}>
            <path d={d} stroke={pathC} strokeWidth="7" fill="none" strokeLinecap="round" opacity="0.75" />
            <path d={d} stroke="#fff" strokeOpacity="0.18" strokeWidth="2.4" fill="none" strokeDasharray="3 4" strokeLinecap="round" />
          </g>
        );
      })}
      {/* pond */}
      <g transform="translate(330 240)">
        <ellipse cx="0" cy="1.5" rx="21" ry="8" fill="#000" opacity="0.15" />
        <ellipse cx="0" cy="0" rx="20" ry="7.4" fill="url(#h-water)" stroke="#5b7f4a" strokeWidth="1.4" />
        <g className="h-glint">
          <path d="M-10 -1.5 h7 M3 1.5 h8 M-4 3.5 h5" stroke="#e0f2fe" strokeWidth="0.7" strokeLinecap="round" />
        </g>
        <ellipse cx="-12" cy="2" rx="3.2" ry="1.3" fill="#4d9a3f" />
        <circle cx="-11" cy="1.4" r="0.9" fill="#f9a8d4" />
        {[[-19, -1], [-17, -3], [17, -2]].map(([x, y], i) => (
          <g key={i} className="h-sway" style={{ animationDelay: `${i * 0.6}s` }}>
            <path d={`M${x} ${y + 3} V${y - 6}`} stroke="#3f7a30" strokeWidth="0.9" />
            <ellipse cx={x} cy={y - 6} rx="0.9" ry="2" fill="#7c4a1e" />
          </g>
        ))}
      </g>
      {/* flower patches */}
      {[[118, 176], [252, 150], [28, 238], [118, 300], [276, 312], [212, 252], [320, 148], [52, 166]].map(([x, y], i) => (
        <g key={i}>
          {[[0, 0], [3, -1.4], [-2.6, -1], [1.2, 1.6], [-0.8, -2.6]].map(([dx, dy], j) => (
            <circle key={j} cx={x + dx} cy={y + dy} r={j === 4 ? 0.9 : 1.15} fill={['#f472b6', '#facc15', '#fff', '#a78bfa', '#fb7185'][(i + j) % 5]} opacity={night ? 0.55 : 1} />
          ))}
        </g>
      ))}
      {/* rocks and bushes */}
      {[[150, 268, 0], [262, 226, 1], [40, 290, 1], [300, 300, 0], [112, 238, 1]].map(([x, y, bush], i) =>
        bush ? (
          <g key={i}>
            <ellipse cx={x} cy={y + 1} rx="6" ry="1.6" fill="#000" opacity="0.18" />
            <circle cx={x - 2.6} cy={y - 2} r="3.4" fill="#3f8a3a" />
            <circle cx={x + 2.4} cy={y - 2.4} r="3.8" fill="#4a9e43" />
            <circle cx={x + 3.4} cy={y - 3.6} r="1.4" fill="#fff" opacity="0.15" />
          </g>
        ) : (
          <g key={i}>
            <path d={`M${x - 5} ${y} Q${x - 4} ${y - 5} ${x} ${y - 5} Q${x + 5} ${y - 4.4} ${x + 5} ${y}Z`} fill="#a8a29e" stroke={INK} strokeOpacity="0.35" strokeWidth="0.5" />
            <path d={`M${x - 5} ${y} Q${x - 4} ${y - 5} ${x} ${y - 5} Q${x + 5} ${y - 4.4} ${x + 5} ${y}Z`} fill="url(#h-shade)" />
          </g>
        ),
      )}
      {/* grass tufts */}
      {[[24, 214], [96, 192], [160, 210], [234, 206], [300, 226], [70, 262], [200, 312], [256, 280], [130, 150], [344, 262]].map(([x, y], i) => (
        <path key={i} d={`M${x - 2} ${y} l0.6 -3 M${x} ${y} l0 -3.8 M${x + 2} ${y} l-0.5 -2.8`} stroke={night ? '#24502f' : '#2f7d3a'} strokeWidth="0.7" strokeLinecap="round" />
      ))}
    </g>
  );
}

/** birds crossing the sky by day */
export function SkyLife({ night }: { night: boolean }) {
  if (night) return null;
  return (
    <g pointerEvents="none">
      {[
        [0, 48, 0],
        [-12, 54, 0.4],
        [-6, 42, 0.8],
      ].map(([dx, y, d], i) => (
        <g key={i} className="h-bird" style={{ animationDelay: `${-d * 3}s` }}>
          <path d={`M${dx} ${y} q2.4 -2.4 4.6 0 q2.2 -2.4 4.6 0`} stroke="#334155" strokeWidth="0.9" fill="none" strokeLinecap="round" />
        </g>
      ))}
    </g>
  );
}
