// A wide landscape vista for each zone: a sky in the zone's colors, three silhouette layers with a rim of light,
// and the landmark that zone is known for. Drawn on a 320x100 canvas, deterministic per zone.
import { useId, type ReactNode } from 'react';
import { mix } from './kit';

const W = 320;
const H = 100;
const INK = '#07060c';

function rng(seed: number) {
  let s = seed * 9301 + 49297;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}
const f = (n: number) => Math.round(n * 10) / 10;

/** a ridge line from left to right, closed to the bottom */
function ridge(r: () => number, y: number, amp: number, step: number, sharp = false): string {
  let d = `M0 ${H} L0 ${f(y + (r() - 0.5) * amp)}`;
  for (let x = step; x <= W + step; x += step) {
    const yy = y + (r() - 0.5) * amp * 2;
    if (sharp) d += ` L${f(x)} ${f(yy)}`;
    else d += ` Q${f(x - step / 2)} ${f(yy - amp * 0.6)} ${f(x)} ${f(yy)}`;
  }
  return d + ` L${W} ${H}Z`;
}
const peak = (x: number, base: number, w: number, h: number) => `M${f(x - w)} ${base} L${f(x - w * 0.15)} ${f(base - h * 0.9)} L${f(x)} ${f(base - h)} L${f(x + w * 0.2)} ${f(base - h * 0.85)} L${f(x + w)} ${base}Z`;
const tree = (x: number, base: number, s: number) =>
  `M${f(x - 1.2 * s)} ${base} L${f(x - 1.2 * s)} ${f(base - 6 * s)} Q${f(x - 7 * s)} ${f(base - 7 * s)} ${f(x - 5 * s)} ${f(base - 12 * s)} Q${f(x - 6 * s)} ${f(base - 18 * s)} ${f(x)} ${f(base - 18 * s)} Q${f(x + 6 * s)} ${f(base - 18 * s)} ${f(x + 5 * s)} ${f(base - 12 * s)} Q${f(x + 7 * s)} ${f(base - 7 * s)} ${f(x + 1.2 * s)} ${f(base - 6 * s)} L${f(x + 1.2 * s)} ${base}Z`;
const pine = (x: number, base: number, s: number) => `M${f(x - 5 * s)} ${base} L${f(x)} ${f(base - 20 * s)} L${f(x + 5 * s)} ${base}Z`;
const rect = (x: number, y: number, w: number, h: number) => `M${f(x)} ${f(y)} L${f(x + w)} ${f(y)} L${f(x + w)} ${f(y + h)} L${f(x)} ${f(y + h)}Z`;
const crystal = (x: number, base: number, w: number, h: number, lean = 0) => `M${f(x - w)} ${base} L${f(x - w * 0.8 + lean)} ${f(base - h * 0.8)} L${f(x + lean)} ${f(base - h)} L${f(x + w * 0.8 + lean)} ${f(base - h * 0.8)} L${f(x + w)} ${base}Z`;
const star = (x: number, y: number, s: number) => `M${f(x)} ${f(y - s)} L${f(x + s * 0.25)} ${f(y - s * 0.25)} L${f(x + s)} ${f(y)} L${f(x + s * 0.25)} ${f(y + s * 0.25)} L${f(x)} ${f(y + s)} L${f(x - s * 0.25)} ${f(y + s * 0.25)} L${f(x - s)} ${f(y)} L${f(x - s * 0.25)} ${f(y - s * 0.25)}Z`;
const circle = (x: number, y: number, r: number) => `M${f(x - r)} ${f(y)} A${r} ${r} 0 1 0 ${f(x + r)} ${f(y)} A${r} ${r} 0 1 0 ${f(x - r)} ${f(y)}Z`;
const gear = (x: number, y: number, r: number) => {
  let d = '';
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const rr = i % 2 ? r : r * 1.28;
    const a2 = a + Math.PI / 16;
    d += `${i ? 'L' : 'M'}${f(x + Math.cos(a) * rr)} ${f(y + Math.sin(a) * rr)} L${f(x + Math.cos(a2) * rr)} ${f(y + Math.sin(a2) * rr)} `;
  }
  return d + 'Z';
};

interface Scene {
  sky: [string, string];
  /** sun / moon: [x, y, r] */
  orb?: [number, number, number];
  stars?: boolean;
  far: string;
  mid: string;
  near: string;
  extra?: (u: (k: string) => string, c: string) => ReactNode;
}

function scene(z: number, c: string): Scene {
  const r = rng(z + 3);
  const top = mix(INK, c, 0.18);
  const low = mix(INK, c, 0.55);
  const base: Scene = { sky: [top, low], far: ridge(r, 62, 8, 40), mid: ridge(r, 76, 6, 30), near: ridge(r, 90, 4, 24) };
  switch (z) {
    case 0: // Mossy Hollow: rolling hills and round trees
      return { ...base, orb: [250, 34, 12], near: ridge(r, 88, 3, 40) + [20, 60, 110, 200, 270, 300].map((x, i) => tree(x, 92, 1 + (i % 3) * 0.25)).join(' ') };
    case 1: // Sunken Ruins: water and broken columns
      return {
        ...base,
        orb: [70, 30, 10],
        mid: [60, 90, 120, 210, 240].map((x, i) => rect(x, 52 + (i % 3) * 8, 8, 60) + ' ' + rect(x - 3, 50 + (i % 3) * 8, 14, 4)).join(' ') + ' ' + rect(84, 46, 46, 5),
        near: `M0 ${H} L0 84 Q40 80 80 84 T160 84 T240 84 T320 84 L320 ${H}Z`,
        extra: (_, cc) => <path d="M10 88 L60 88 M100 92 L170 92 M210 87 L300 87" stroke={cc} strokeWidth="0.8" opacity="0.5" />,
      };
    case 2: // Ashen Peaks: volcano with a lava glow
      return {
        ...base,
        far: peak(240, 80, 60, 50) + ' ' + peak(60, 80, 50, 34),
        mid: `M60 ${H} L120 38 L132 34 L144 38 L210 ${H}Z`,
        extra: (_, cc) => (
          <g>
            <path d="M126 36 Q124 22 132 10 Q136 24 140 36Z" fill={cc} opacity="0.55" />
            <path d="M132 36 L128 52 L134 64 L130 80" stroke={cc} strokeWidth="1.6" fill="none" opacity="0.9" />
            {[0, 1, 2, 3, 4].map((i) => <circle key={i} cx={110 + i * 12} cy={14 + (i % 2) * 6} r="1.2" fill="#9ca3af" opacity="0.5" />)}
          </g>
        ),
      };
    case 3: // Frostveil: sharp snow peaks
      return {
        ...base,
        far: peak(80, 80, 50, 52) + ' ' + peak(190, 80, 64, 62) + ' ' + peak(290, 80, 44, 44),
        extra: () => <path d="M190 18 L178 34 L186 31 L192 36 L198 30 L206 34Z M80 28 L70 40 L78 38 L84 42 L90 38Z" fill="#f0f9ff" opacity="0.85" />,
        near: ridge(r, 90, 3, 30) + [30, 44, 260, 278, 300].map((x, i) => pine(x, 92, 1 + (i % 2) * 0.3)).join(' '),
      };
    case 4: // Clockwork City: towers and gears
      return {
        ...base,
        mid: [40, 70, 110, 150, 190, 240, 280].map((x, i) => rect(x, 40 + ((i * 17) % 30), 22, 70)).join(' ') + ' ' + gear(130, 42, 10) + ' ' + gear(258, 46, 8),
        extra: (_, cc) => (
          <g fill={cc} opacity="0.75">
            {[44, 75, 115, 155, 195, 245, 285].map((x, i) => (
              <rect key={i} x={x + 4} y={52 + ((i * 17) % 30)} width="3" height="3" />
            ))}
          </g>
        ),
      };
    case 5: // Shadowmere: swamp and dead trees
      return {
        ...base,
        orb: [220, 28, 9],
        near: `M0 ${H} L0 88 Q80 84 160 88 T320 88 L320 ${H}Z ` + [40, 150, 270].map((x) => `M${x - 2} 90 L${x - 1} 50 L${x - 12} 38 L${x - 1} 46 L${x} 34 L${x + 2} 46 L${x + 12} 40 L${x + 2} 52 L${x + 2} 90Z`).join(' '),
        extra: () => <path d="M0 74 Q80 66 160 74 T320 72" stroke="#e0e7ff" strokeWidth="6" fill="none" opacity="0.08" />,
      };
    case 6: // Skyreach: clouds and floating islands
      return {
        ...base,
        far: '',
        mid: `M70 50 L120 50 L104 74 L92 66 L86 78Z M200 34 L262 34 L244 60 L230 52 L220 66Z`,
        near: `M0 ${H} L0 86 Q20 74 40 84 Q60 72 84 84 Q110 74 130 86 Q160 76 190 86 Q220 74 250 84 Q280 76 320 84 L320 ${H}Z`,
        orb: [40, 26, 10],
        extra: () => <path d="M70 50 L120 50 M200 34 L262 34" stroke="#e0f2fe" strokeWidth="1.2" opacity="0.6" />,
      };
    case 7: // Void Gate: a portal ring and floating rocks
      return {
        ...base,
        stars: true,
        mid: `M100 ${H} L120 60 L200 60 L220 ${H}Z ` + crystal(60, 40, 8, 10) + ' ' + crystal(260, 30, 6, 8),
        extra: (u, cc) => (
          <g>
            <ellipse cx="160" cy="40" rx="26" ry="30" fill={u('portal')} />
            <ellipse cx="160" cy="40" rx="26" ry="30" fill="none" stroke={cc} strokeWidth="3" />
          </g>
        ),
      };
    case 8: // Crystal Depths: cave ceiling and crystal spires
      return {
        ...base,
        sky: [INK, mix(INK, c, 0.35)],
        far: 'M0 0 L320 0 L320 10 ' + Array.from({ length: 16 }, (_, i) => `L${f(310 - i * 20)} ${10 + ((i * 7) % 14)} L${f(300 - i * 20)} 8`).join(' ') + ' L0 10Z',
        mid: [40, 90, 160, 230, 280].map((x, i) => crystal(x, 100, 10 + (i % 2) * 6, 50 + (i % 3) * 12, i % 2 ? 4 : -4)).join(' '),
        extra: (_, cc) => <g fill={cc} opacity="0.5">{[40, 160, 280].map((x) => <path key={x} d={crystal(x, 96, 3, 40)} />)}</g>,
      };
    case 9: // Dragonspine: jagged spine ridges and a dragon in flight
      return {
        ...base,
        far: ridge(r, 50, 18, 16, true),
        extra: () => <path d="M220 28 L232 22 L240 26 L250 16 L248 28 L258 30 L246 32 L240 30 L232 34Z" fill={INK} />,
      };
    case 10: // The Astral Sea: stars over a glassy sea
      return { ...base, stars: true, orb: [240, 30, 14], far: '', mid: '', near: `M0 ${H} L0 80 L320 80 L320 ${H}Z`, extra: (_, cc) => <path d="M240 82 L240 98" stroke={cc} strokeWidth="6" opacity="0.4" /> };
    case 11: // The Last Citadel: a castle on a hill
      return {
        ...base,
        mid: `M60 ${H} Q160 50 260 ${H}Z ` + rect(130, 30, 60, 40) + ' ' + rect(122, 18, 14, 52) + ' ' + rect(184, 18, 14, 52) + ' ' + rect(152, 6, 16, 40) + ' M150 6 L160 -6 L170 6Z',
        orb: [60, 26, 10],
        extra: (_, cc) => <rect x="157" y="20" width="6" height="8" fill={cc} />,
      };
    case 12: // The Shattered Coast: cliffs, sea and a wreck
      return {
        ...base,
        far: `M0 ${H} L0 40 L30 36 L50 50 L70 ${H}Z`,
        mid: `M0 ${H} L0 80 L320 80 L320 ${H}Z`,
        near: `M180 84 L250 84 L240 92 L190 92Z M214 84 L216 46 L218 84Z M216 50 L236 66 L216 66Z`,
        orb: [270, 34, 11],
        extra: (_, cc) => <path d="M70 84 L130 84 M260 88 L310 88" stroke={cc} strokeWidth="0.8" opacity="0.6" />,
      };
    case 13: // The Mirage Dunes: dunes and pyramids under a big sun
      return {
        ...base,
        orb: [80, 34, 16],
        far: `M180 80 L220 40 L260 80Z M240 80 L268 54 L296 80Z`,
        mid: `M0 ${H} L0 82 Q60 64 130 80 Q200 92 260 76 Q300 70 320 78 L320 ${H}Z`,
        near: `M0 ${H} L0 94 Q100 86 200 94 T320 92 L320 ${H}Z`,
      };
    case 14: // The Tangled Wilds: canopy and hanging vines
      return {
        ...base,
        far: 'M0 0 L320 0 L320 16 ' + Array.from({ length: 14 }, (_, i) => `Q${f(310 - i * 23)} ${26 + (i % 3) * 4} ${f(298 - i * 23)} 16`).join(' ') + ' L0 16Z',
        near: ridge(r, 88, 4, 20) + [20, 90, 170, 230, 300].map((x, i) => tree(x, 94, 1.3 + (i % 2) * 0.3)).join(' '),
        extra: () => <g stroke={INK} strokeWidth="1.4" fill="none">{[40, 120, 200, 280].map((x) => <path key={x} d={`M${x} 18 Q${x + 4} 40 ${x - 2} 60`} />)}</g>,
      };
    case 15: // The Gilded Foundry: factories and chimneys
      return {
        ...base,
        sky: [mix(INK, '#fbbf24', 0.15), mix(INK, '#fbbf24', 0.45)],
        mid: rect(30, 50, 90, 60) + ' ' + rect(50, 22, 10, 40) + ' ' + rect(80, 30, 10, 30) + ' ' + rect(180, 44, 110, 60) + ' ' + rect(200, 16, 12, 40) + ' ' + rect(250, 26, 10, 30) + ' ' + gear(150, 70, 12),
        extra: () => <g fill="#e5e7eb" opacity="0.18">{[55, 85, 206, 255].map((x, i) => <circle key={x} cx={x + 4} cy={14 + (i % 2) * 6} r={7} />)}</g>,
      };
    case 16: // The Dreamsea: floating islands, a huge moon
      return {
        ...base,
        stars: true,
        orb: [160, 42, 26],
        far: '',
        mid: `M40 40 L90 40 Q80 60 64 66 Q52 60 40 40Z M230 28 L290 28 Q276 52 258 58 Q244 50 230 28Z`,
        near: `M0 ${H} L0 86 Q80 80 160 86 T320 86 L320 ${H}Z`,
      };
    default: // The Dawnspire: one great spire with sunrise rays
      return {
        ...base,
        orb: [160, 92, 30],
        mid: `M146 ${H} L152 20 L160 0 L168 20 L174 ${H}Z M136 70 L184 70 L180 76 L140 76Z`,
        extra: (_, cc) => (
          <g stroke={cc} strokeWidth="2" opacity="0.25">
            {[-60, -35, -12, 12, 35, 60].map((a) => (
              <path key={a} d={`M160 92 L${f(160 + Math.sin((a * Math.PI) / 180) * 160)} ${f(92 - Math.cos((a * Math.PI) / 180) * 160)}`} />
            ))}
          </g>
        ),
      };
  }
}

export function ZoneScene({ zone, color, height = 84 }: { zone: number; color: string; height?: number }) {
  const id = useId().replace(/:/g, '');
  const u = (k: string) => `url(#${id}${k})`;
  const s = scene(zone, color);
  const r = rng(zone + 99);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice" width="100%" height={height} xmlns="http://www.w3.org/2000/svg" style={{ display: 'block' }}>
      <defs>
        <linearGradient id={id + 'sky'} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={s.sky[0]} />
          <stop offset="1" stopColor={s.sky[1]} />
        </linearGradient>
        <radialGradient id={id + 'orb'}>
          <stop offset="0" stopColor="#fffbea" />
          <stop offset="0.5" stopColor={mix('#fffbea', color, 0.4)} />
          <stop offset="1" stopColor={color} stopOpacity="0" />
        </radialGradient>
        <radialGradient id={id + 'portal'}>
          <stop offset="0" stopColor="#000" />
          <stop offset="0.7" stopColor={mix(INK, color, 0.4)} />
          <stop offset="1" stopColor={color} />
        </radialGradient>
        <linearGradient id={id + 'fade'} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0.6" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.5" />
        </linearGradient>
      </defs>
      <rect width={W} height={H} fill={u('sky')} />
      {s.stars &&
        Array.from({ length: 40 }, (_, i) => <circle key={i} cx={f(r() * W)} cy={f(r() * H * 0.7)} r={f(0.4 + r() * 0.8)} fill="#fff" opacity={f(0.3 + r() * 0.6)} />)}
      {s.stars && <path d={star(40, 20, 3) + ' ' + star(290, 14, 2.4)} fill="#fff" opacity="0.8" />}
      {s.orb && (
        <g>
          <circle cx={s.orb[0]} cy={s.orb[1]} r={s.orb[2] * 2.4} fill={u('orb')} opacity="0.5" />
          <path d={circle(s.orb[0], s.orb[1], s.orb[2])} fill={mix('#fffbea', color, 0.25)} />
        </g>
      )}
      {s.far && <path d={s.far} fill={mix(INK, color, 0.3)} />}
      {s.mid && <path d={s.mid} fill={mix(INK, color, 0.14)} stroke={mix(INK, color, 0.5)} strokeWidth="0.6" />}
      {s.extra?.(u, color)}
      {s.near && <path d={s.near} fill={INK} stroke={mix(INK, color, 0.4)} strokeWidth="0.6" />}
      <rect width={W} height={H} fill={u('fade')} />
    </svg>
  );
}
