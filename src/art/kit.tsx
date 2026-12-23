// Shared art kit for the "lit silhouette" style: lighting, materials, textures and shape helpers.
// Everything is lit from the upper right: the figure fades into shadow on the left and a thin
// rim of colored light traces its lit edge. Glowing bits are drawn again on top of the shadow.
import { createContext, useContext, useId, type ReactNode } from 'react';

/** item icons: the body, hair and plain clothes render as a dark mannequin so the item stands out */
export const GhostCtx = createContext(false);
export const GHOST: Material = { name: 'ghost', c: ['#040306', '#0b0a10', '#16141d', '#25222e'], tex: 'bone', band: 0 };

export type Pt = [number, number];

// ---------------- colors ----------------
export const hex = (h: string) => {
  const s = h.length === 4 ? '#' + [...h.slice(1)].map((c) => c + c).join('') : h;
  return [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16));
};
export const mix = (a: string, b: string, t: number) => {
  const A = hex(a);
  const B = hex(b);
  return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join('');
};
export const dark = (c: string, t: number) => mix(c, '#000000', t);
export const light = (c: string, t: number) => mix(c, '#ffffff', t);

// ---------------- materials (one per gear tier) ----------------
export type Tex = 'wood' | 'hammer' | 'brush' | 'polish' | 'gold' | 'crystal' | 'glass' | 'bone' | 'rune' | 'star' | 'sun' | 'void' | 'prism';
export interface Material {
  name: string;
  /** shadow, body, lit, highlight */
  c: [string, string, string, string];
  tex: Tex;
  /** emissive accent (veins, runes, gems) */
  glow?: string;
  /** shape band: 0 plain, 1 refined, 2 ornate */
  band: 0 | 1 | 2;
}
export const TIER_MAT: Material[] = [
  { name: 'Wooden', c: ['#140b05', '#3b2613', '#7a5330', '#b88a5a'], tex: 'wood', band: 0 },
  { name: 'Copper', c: ['#150904', '#4a2414', '#9a5634', '#e3a47a'], tex: 'hammer', band: 0 },
  { name: 'Bronze', c: ['#140c03', '#4d3412', '#a5772e', '#ecc77d'], tex: 'hammer', band: 0 },
  { name: 'Iron', c: ['#08090b', '#23262c', '#5d636d', '#a7aeb8'], tex: 'brush', band: 0 },
  { name: 'Steel', c: ['#07080b', '#262c35', '#6f7b8a', '#d3dbe5'], tex: 'brush', band: 1 },
  { name: 'Silver', c: ['#0a0b0e', '#363c46', '#9ea8b6', '#f4f7fb'], tex: 'polish', band: 1 },
  { name: 'Golden', c: ['#140d02', '#5a3f0c', '#c2922c', '#ffe7a1'], tex: 'gold', band: 1 },
  { name: 'Mithril', c: ['#03090c', '#163844', '#4fa9bd', '#c9f6ff'], tex: 'crystal', glow: '#86dcec', band: 1 },
  { name: 'Obsidian', c: ['#030205', '#120d1c', '#2e2342', '#8b6bc4'], tex: 'glass', glow: '#a855f7', band: 2 },
  { name: 'Dragonbone', c: ['#100c07', '#4a4030', '#b5a684', '#f4ecd6'], tex: 'bone', glow: '#f97316', band: 2 },
  { name: 'Runic', c: ['#03060f', '#14254f', '#3d63c9', '#bcd3ff'], tex: 'rune', glow: '#60a5fa', band: 2 },
  { name: 'Starforged', c: ['#06040e', '#2a1f55', '#7a64d4', '#e9e0ff'], tex: 'star', glow: '#c4b5fd', band: 2 },
  { name: 'Celestial', c: ['#0f0c04', '#5b4c1c', '#d9c06a', '#fffbe0'], tex: 'sun', glow: '#fef08a', band: 2 },
  { name: 'Void', c: ['#030108', '#120626', '#3b1660', '#e879f9'], tex: 'void', glow: '#ec4899', band: 2 },
  { name: 'Eternal', c: ['#0d0d12', '#5d6070', '#d7dbe8', '#ffffff'], tex: 'prism', glow: '#ffffff', band: 2 },
  { name: 'Abyssal', c: ['#010807', '#0b2e2c', '#1f7a72', '#8ff5e6'], tex: 'glass', glow: '#2dd4bf', band: 2 },
  { name: 'Seraphic', c: ['#140a0c', '#6b3a44', '#e8b4bc', '#fff1f3'], tex: 'polish', glow: '#fecdd3', band: 2 },
  { name: 'Primordial', c: ['#0a0503', '#2a140a', '#6b3a1e', '#ffb36b'], tex: 'hammer', glow: '#fb923c', band: 2 },
  { name: 'Mythic', c: ['#02100a', '#0b3d2a', '#1f9a6a', '#fde68a'], tex: 'crystal', glow: '#34d399', band: 2 },
  { name: 'Ascendant', c: ['#05041a', '#25236b', '#7c83e8', '#e0e7ff'], tex: 'star', glow: '#a5b4fc', band: 2 },
  { name: 'Transcendent', c: ['#14110a', '#7a6a3a', '#f2e6b8', '#ffffff'], tex: 'prism', glow: '#fef3c7', band: 2 },
];
/** a material for a tier; tiers past the list keep the top one */
export const tierMat = (t: number) => TIER_MAT[Math.max(0, Math.min(TIER_MAT.length - 1, t))];
/** a fabric / leather material from an item's color (class looks: robes, hides, leathers, capes) */
/** a tier metal tinted toward a color (named gear), keeping its texture and darkest shadow */
export function tintMat(m: Material, c: string, k = 0.3): Material {
  return { ...m, name: m.name + 't' + c.replace('#', ''), c: [m.c[0], mix(m.c[1], c, k * 1.1), mix(m.c[2], c, k), mix(m.c[3], c, k * 0.5)] };
}

/** named gear: a shape style 1..8 from the item's name (plain gear is 0) */
/** the named shape of a worn item: set pieces share their set's look; upgrades (+N) don't change it */
export const itemStyle = (it: { tint?: string; name: string; set?: string; uid?: string; rarity?: string; look?: number }) =>
  it.look !== undefined ? it.look : it.tint ? styleOf(it.set ?? it.name.replace(/ \+\d+$/, '')) : it.uid && (it.rarity === 'rare' || it.rarity === 'epic' || it.rarity === 'legendary') ? styleOf(it.uid) : 0;
export function styleOf(name: string): number {
  const n = name.replace(/ \+\d+$/, '');
  let h = 7;
  for (let i = 0; i < n.length; i++) h = (h * 33 + n.charCodeAt(i)) >>> 0;
  return (h % 8) + 1;
}

export function clothMat(color: string, t: number): Material {
  const base = tierMat(t);
  // very pale cloth (celestial, eternal) is kept moody: shaded down and tinted by the tier's glow
  const [r, g, b] = hex(color);
  const lum = (0.3 * r + 0.59 * g + 0.11 * b) / 255;
  if (lum > 0.62) color = mix(mix(color, base.glow && base.glow !== '#ffffff' ? base.glow : '#9aa3b8', 0.35), '#000000', 0.45);
  return {
    name: 'cl' + color.slice(1),
    c: [mix(color, '#000', 0.78), mix(color, '#000', 0.4), mix(color, '#fff', 0.12), mix(color, '#fff', 0.45)],
    tex: t >= 13 ? 'void' : t >= 11 ? 'star' : 'wood',
    glow: base.glow,
    band: base.band,
  };
}

/** fabrics and natural materials used under / around the gear */
export const FABRIC = {
  leather: ['#0a0604', '#2a1a0d', '#5e3f22', '#9c7148'],
  darkleather: ['#050407', '#16141c', '#34303e', '#5e5868'],
  cloth: ['#070306', '#22101a', '#4a1f33', '#7a3a55'],
  under: ['#050409', '#14111b', '#2a2534', '#423b50'],
  fur: ['#0b0805', '#2c241a', '#6a5a44', '#a8977a'],
  bark: ['#0a0603', '#2a1b0e', '#55391c', '#7d5a33'],
  moss: ['#030803', '#12260e', '#2f5a22', '#6aa84a'],
} as const;

// ---------------- the canvas: one id per drawing, so several can share a page ----------------
export interface Art {
  /** unique prefix for this drawing's defs */
  u: string;
  /** url(#...) helper */
  url: (name: string) => string;
}
export function useArt(): Art {
  const raw = useId().replace(/[^a-zA-Z0-9]/g, '');
  const u = 'q' + raw;
  return { u, url: (n) => `url(#${u}-${n})` };
}

/** gradient + texture defs for a set of materials and fabrics */
/** `lift` (0..1) brightens the shadow side, for small art that must stay readable */
export function MatDefs({ a, mats, rim, w, h, y = 0, x = 0, lift = 0 }: { a: Art; mats: Material[]; rim: string; w: number; h: number; y?: number; x?: number; lift?: number }) {
  const sh = 1 - lift;
  const u = a.u;
  const seen = new Set<string>();
  const list = mats.filter((m) => (seen.has(m.name) ? false : (seen.add(m.name), true)));
  return (
    <defs>
      {/* light sweep: dark on the left, lit on the right */}
      <linearGradient id={`${u}-litG`} x1="0" x2="1" y1="0.2" y2="0">
        <stop offset="0" stopColor="#fff" stopOpacity="0" />
        <stop offset="0.45" stopColor="#fff" stopOpacity="0.3" />
        <stop offset="0.8" stopColor="#fff" stopOpacity="1" />
      </linearGradient>
      <mask id={`${u}-lit`} maskUnits="userSpaceOnUse" x={x} y={y} width={w} height={h}>
        <rect x={x} y={y} width={w} height={h} fill={`url(#${u}-litG)`} />
      </mask>
      {/* whole-figure shadow */}
      <filter id={`${u}-black`}>
        <feColorMatrix values="0 0 0 0 .05  0 0 0 0 .04  0 0 0 0 .09  0 0 0 1 0" />
      </filter>
      <linearGradient id={`${u}-shadeG`} x1="0" x2="1">
        <stop offset="0.1" stopColor="#fff" stopOpacity={0.62 * sh} />
        <stop offset="0.38" stopColor="#fff" stopOpacity={0.46 * sh} />
        <stop offset="0.56" stopColor="#fff" stopOpacity={0.18 * sh} />
        <stop offset="0.74" stopColor="#fff" stopOpacity="0" />
      </linearGradient>
      <mask id={`${u}-shade`} maskUnits="userSpaceOnUse" x={x} y={y} width={w} height={h}>
        <rect x={x} y={y} width={w} height={h} fill={`url(#${u}-shadeG)`} />
      </mask>
      {/* rim light: a thin colored halo just outside the silhouette */}
      <filter id={`${u}-rim`} x="-10%" y="-10%" width="120%" height="120%">
        <feMorphology in="SourceAlpha" operator="dilate" radius="1.8" result="d" />
        <feFlood floodColor={rim} />
        <feComposite in2="d" operator="in" result="c" />
        <feComposite in="c" in2="SourceAlpha" operator="out" result="o" />
        <feGaussianBlur in="o" stdDeviation="1.3" result="b" />
        <feMerge>
          <feMergeNode in="b" />
          <feMergeNode in="o" />
        </feMerge>
      </filter>
      <linearGradient id={`${u}-rimG`} x1="0" x2="1">
        <stop offset="0.4" stopColor="#fff" stopOpacity="0" />
        <stop offset="0.62" stopColor="#fff" stopOpacity="1" />
      </linearGradient>
      <mask id={`${u}-rimM`} maskUnits="userSpaceOnUse" x={x} y={y} width={w} height={h}>
        <rect x={x} y={y} width={w} height={h} fill={`url(#${u}-rimG)`} />
      </mask>
      <filter id={`${u}-glow`} x="-80%" y="-80%" width="260%" height="260%">
        <feGaussianBlur stdDeviation="2.4" result="b" />
        <feMerge>
          <feMergeNode in="b" />
          <feMergeNode in="SourceGraphic" />
        </feMerge>
      </filter>
      <filter id={`${u}-soft`} x="-60%" y="-60%" width="220%" height="220%">
        <feGaussianBlur stdDeviation="7" />
      </filter>
      {/* vertical sheen used on metal */}
      <linearGradient id={`${u}-sheen`} x1="0" x2="0" y1="0" y2="1">
        <stop offset="0" stopColor="#fff" stopOpacity="0.2" />
        <stop offset="0.4" stopColor="#fff" stopOpacity="0" />
        <stop offset="1" stopColor="#000" stopOpacity="0.38" />
      </linearGradient>
      <linearGradient id={`${u}-edge`} x1="0" x2="1">
        <stop offset="0" stopColor="#fff" stopOpacity="0" />
        <stop offset="0.55" stopColor="#fff" stopOpacity="0.12" />
        <stop offset="1" stopColor="#fff" stopOpacity="0.9" />
      </linearGradient>
      <radialGradient id={`${u}-rivet`} cx="0.65" cy="0.35" r="0.7">
        <stop offset="0" stopColor="#eef3f9" />
        <stop offset="0.5" stopColor="#5b6573" />
        <stop offset="1" stopColor="#0a0c10" />
      </radialGradient>
      {/* fabrics */}
      {Object.entries(FABRIC).map(([k, c]) => (
        <Grad key={k} id={`${u}-f-${k}`} c={c as unknown as string[]} />
      ))}
      {/* materials */}
      {list.map((m) => (
        <Grad key={m.name} id={`${u}-m-${m.name}`} c={lift ? [mix(m.c[0], m.c[2], lift * 0.75), mix(m.c[1], m.c[2], lift * 0.8), mix(m.c[2], m.c[3], lift * 0.3), m.c[3]] : m.c} />
      ))}
      <pattern id={`${u}-mail`} width="3.2" height="2.6" patternUnits="userSpaceOnUse">
        <rect width="3.2" height="2.6" fill="#0a0b0f" />
        {[[1.6, 1.3], [0, 0], [3.2, 0], [0, 2.6], [3.2, 2.6]].map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r="1.05" fill="none" stroke="#8892a2" strokeWidth="0.5" />
        ))}
      </pattern>
      <pattern id={`${u}-scale`} width="5" height="4" patternUnits="userSpaceOnUse">
        <rect width="5" height="4" fill="#000" fillOpacity="0" />
        <path d="M0 0 Q2.5 4 5 0" fill="none" stroke="#fff" strokeOpacity="0.35" strokeWidth="0.5" />
      </pattern>
      <pattern id={`${u}-stars`} width="14" height="14" patternUnits="userSpaceOnUse">
        <circle cx="3" cy="4" r="0.6" fill="#fff" />
        <circle cx="10" cy="9" r="0.45" fill="#fff" />
        <circle cx="7" cy="12.5" r="0.35" fill="#fff" />
        <path d="M11 2 l.4 1 l1 .4 l-1 .4 l-.4 1 l-.4 -1 l-1 -.4 l1 -.4z" fill="#fff" />
      </pattern>
      <pattern id={`${u}-runes`} width="16" height="12" patternUnits="userSpaceOnUse">
        <path d="M2 2 L2 8 L5 5 M8 2 L11 8 M11 2 L8 8 M13 3 L15 3 L14 9" fill="none" stroke="#fff" strokeWidth="0.6" strokeLinecap="round" />
      </pattern>
      {/* texture filters: colored noise clipped to the shape it's applied to */}
      <TexFilter id={`${u}-t-wood`} freq=".03 1.1" oct={3} seed={3} rgb={[0.75, 0.5, 0.28]} a={0.6} cut={-0.14} />
      <TexFilter id={`${u}-t-hammer`} freq=".22" oct={2} seed={5} rgb={[1, 0.78, 0.6]} a={0.55} cut={-0.2} type="turbulence" />
      <TexFilter id={`${u}-t-brush`} freq=".02 1.7" oct={2} seed={2} rgb={[0.85, 0.9, 0.96]} a={0.5} cut={-0.18} />
      <TexFilter id={`${u}-t-polish`} freq=".01 .9" oct={1} seed={8} rgb={[1, 1, 1]} a={0.35} cut={-0.12} />
      <TexFilter id={`${u}-t-gold`} freq=".04 1.4" oct={2} seed={6} rgb={[1, 0.9, 0.55]} a={0.5} cut={-0.16} />
      <TexFilter id={`${u}-t-bone`} freq=".06" oct={3} seed={11} rgb={[0.25, 0.2, 0.15]} a={0.9} cut={-0.32} type="turbulence" />
      <TexFilter id={`${u}-t-void`} freq=".035" oct={4} seed={13} rgb={[0.95, 0.35, 0.85]} a={0.9} cut={-0.3} />
      <TexFilter id={`${u}-t-leather`} freq="1.3 .35" oct={3} seed={7} rgb={[0.6, 0.42, 0.24]} a={0.55} cut={-0.12} />
      <TexFilter id={`${u}-t-cloth`} freq=".9" oct={1} seed={4} rgb={[0.7, 0.4, 0.55]} a={0.32} cut={-0.08} type="turbulence" />
      <TexFilter id={`${u}-t-fur`} freq=".12 1.6" oct={3} seed={9} rgb={[0.9, 0.82, 0.66]} a={0.65} cut={-0.2} />
      <TexFilter id={`${u}-t-bark`} freq=".05 .8" oct={4} seed={12} rgb={[0.55, 0.38, 0.2]} a={0.75} cut={-0.2} type="turbulence" />
      <filter id={`${u}-dust`}>
        <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves={2} seed={9} />
        <feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 .06 0" />
        <feComposite in2="SourceGraphic" operator="in" />
      </filter>
    </defs>
  );
}

function Grad({ id, c }: { id: string; c: readonly string[] }) {
  return (
    <linearGradient id={id} x1="0" x2="1">
      <stop offset="0" stopColor={c[0]} />
      <stop offset="0.5" stopColor={c[1]} />
      <stop offset="0.84" stopColor={c[2]} />
      <stop offset="0.95" stopColor={c[3]} />
      <stop offset="1" stopColor={c[1]} />
    </linearGradient>
  );
}

function TexFilter({ id, freq, oct, seed, rgb, a, cut, type = 'fractalNoise' }: { id: string; freq: string; oct: number; seed: number; rgb: number[]; a: number; cut: number; type?: 'fractalNoise' | 'turbulence' }) {
  return (
    <filter id={id} x="0" y="0" width="100%" height="100%">
      <feTurbulence type={type} baseFrequency={freq} numOctaves={oct} seed={seed} />
      <feColorMatrix values={`0 0 0 0 ${rgb[0]}  0 0 0 0 ${rgb[1]}  0 0 0 0 ${rgb[2]}  0 0 0 ${a} ${cut}`} />
      <feComposite in2="SourceGraphic" operator="in" />
    </filter>
  );
}

// ---------------- drawing a surface ----------------
export type Surface = Material | keyof typeof FABRIC | 'skin' | 'hair' | 'mail' | 'black';
const FABRIC_TEX: Partial<Record<keyof typeof FABRIC, string>> = { leather: 'leather', darkleather: 'leather', cloth: 'cloth', under: 'cloth', fur: 'fur', bark: 'bark', moss: 'fur' };

/** a filled shape in a material, with the light sweep and its texture */
export function S({ a, d, m, sw = 1.2, skin, hair, op, fabric }: { a: Art; d: string; m: Surface; sw?: number; skin?: string; hair?: string; op?: number; fabric?: boolean | 'leather' | 'fur' | 'bark' }) {
  const ink = '#020203';
  const ghost = useContext(GhostCtx);
  if (ghost && typeof m === 'string' && m !== 'black') return <path d={d} fill="#0d0c12" stroke={ink} strokeWidth={sw} strokeLinejoin="round" />;
  if (m === 'black') return <path d={d} fill="#030205" stroke={ink} strokeWidth={sw} strokeLinejoin="round" />;
  if (m === 'skin' || m === 'hair') {
    const base = m === 'skin' ? (skin ?? '#c89a7b') : (hair ?? '#2a1d14');
    return (
      <g>
        <path d={d} fill={base} stroke={ink} strokeWidth={sw} strokeLinejoin="round" />
        <path d={d} fill={`url(#${a.u}-sheen)`} />
        {m === 'hair' && <path d={d} fill="#000" filter={a.url('t-brush')} opacity="0.6" />}
      </g>
    );
  }
  if (m === 'mail')
    return (
      <g>
        <path d={d} fill={a.url('mail')} stroke={ink} strokeWidth={sw} strokeLinejoin="round" />
        <path d={d} fill={`url(#${a.u}-sheen)`} />
      </g>
    );
  if (typeof m === 'string') {
    const tex = FABRIC_TEX[m];
    return (
      <g opacity={op}>
        <path d={d} fill={a.url('f-' + m)} stroke={ink} strokeWidth={sw} strokeLinejoin="round" />
        {tex && <path d={d} fill="#000" filter={a.url('t-' + tex)} mask={a.url('lit')} />}
      </g>
    );
  }
  // a gear material used as cloth (robes, hoods, capes): its colors, woven texture
  if (fabric)
    return (
      <g opacity={op}>
        <path d={d} fill={a.url('m-' + m.name)} stroke={ink} strokeWidth={sw} strokeLinejoin="round" />
        <path d={d} fill="#000" opacity={fabric === true ? 0.12 : 0.06} />
        <path d={d} fill="#000" filter={a.url('t-' + (fabric === true ? 'cloth' : fabric))} mask={a.url('lit')} />
        {(m.tex === 'star' || m.tex === 'void') && <path d={d} fill={a.url('stars')} opacity="0.7" />}
      </g>
    );
  // a gear material
  const t = m.tex;
  return (
    <g opacity={op}>
      <path d={d} fill={a.url('m-' + m.name)} stroke={ink} strokeWidth={sw} strokeLinejoin="round" />
      <path d={d} fill={a.url('sheen')} />
      {['wood', 'hammer', 'brush', 'polish', 'gold', 'bone', 'void'].includes(t) && <path d={d} fill="#000" filter={a.url('t-' + t)} mask={a.url('lit')} />}
      {t === 'brush' && <path d={d} fill="#000" filter={a.url('t-polish')} opacity="0.5" mask={a.url('lit')} />}
      {(t === 'crystal' || t === 'glass') && <path d={d} fill={a.url('scale')} opacity={t === 'glass' ? 0.5 : 0.8} mask={a.url('lit')} />}
      {(t === 'star' || t === 'void') && <path d={d} fill={a.url('stars')} opacity="0.85" />}
      {t === 'rune' && <path d={d} fill={a.url('runes')} opacity="0.25" />}
    </g>
  );
}

/** a thin bright line along a lit edge */
export const Edge = ({ a, d, w = 1, op = 1 }: { a: Art; d: string; w?: number; op?: number }) => <path d={d} fill="none" stroke={a.url('edge')} strokeWidth={w} strokeLinecap="round" opacity={op} />;
/** a dark seam / engraving */
export const Seam = ({ d, w = 1, op = 1 }: { d: string; w?: number; op?: number }) => <path d={d} fill="none" stroke="#020203" strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" opacity={op} />;
export const Stitch = ({ d, c = '#c9a77a' }: { d: string; c?: string }) => <path d={d} fill="none" stroke={c} strokeWidth="0.6" strokeDasharray="1.6 1.4" opacity="0.75" />;
export const Rivets = ({ a, pts, r = 1.3 }: { a: Art; pts: Pt[]; r?: number }) => (
  <g>
    {pts.map(([x, y], i) => (
      <circle key={i} cx={x} cy={y} r={r} fill={a.url('rivet')} />
    ))}
  </g>
);
/** an engraved / glowing line in a material's accent */
export const Glow = ({ a, d, c, w = 1, fill }: { a: Art; d: string; c: string; w?: number; fill?: boolean }) =>
  fill ? <path d={d} fill={c} filter={a.url('glow')} /> : <path d={d} fill="none" stroke={c} strokeWidth={w} strokeLinecap="round" filter={a.url('glow')} />;

// ---------------- the lighting pipeline ----------------
/** draws a figure with shadow + rim light, then its glowing bits on top */
export function Lit({ a, children, glows }: { a: Art; children: ReactNode; glows?: ReactNode }) {
  return (
    <g>
      <use href={`#${a.u}-fig`} filter={a.url('rim')} mask={a.url('rimM')} />
      <g id={`${a.u}-fig`}>{children}</g>
      <use href={`#${a.u}-fig`} filter={a.url('black')} mask={a.url('shade')} />
      {glows}
    </g>
  );
}

// ---------------- shape helpers ----------------
/** a tapered limb from a to b: rounded ends, slight bulge */
export function limb(a: Pt, b: Pt, wa: number, wb: number, bulge = 0.12): string {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  const mx = (a[0] + b[0]) / 2;
  const my = (a[1] + b[1]) / 2;
  const wm = (wa + wb) / 2 + len * bulge * 0.18;
  const p = (x: number, y: number) => `${x.toFixed(1)} ${y.toFixed(1)}`;
  return [
    `M${p(a[0] + nx * wa, a[1] + ny * wa)}`,
    `Q${p(mx + nx * wm, my + ny * wm)} ${p(b[0] + nx * wb, b[1] + ny * wb)}`,
    `Q${p(b[0] + (dx / len) * wb * 0.9, b[1] + (dy / len) * wb * 0.9)} ${p(b[0] - nx * wb, b[1] - ny * wb)}`,
    `Q${p(mx - nx * wm, my - ny * wm)} ${p(a[0] - nx * wa, a[1] - ny * wa)}`,
    `Q${p(a[0] - (dx / len) * wa * 0.9, a[1] - (dy / len) * wa * 0.9)} ${p(a[0] + nx * wa, a[1] + ny * wa)}Z`,
  ].join(' ');
}

/** point at fraction t from a to b, pushed sideways by off */
export function along(a: Pt, b: Pt, t: number, off = 0): Pt {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len = Math.hypot(dx, dy) || 1;
  return [a[0] + dx * t + (-dy / len) * off, a[1] + dy * t + (dx / len) * off];
}
export const angle = (a: Pt, b: Pt) => (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI;

/** a band wrapped around a limb at fraction t (bracers, knee guards, cuffs) */
export function cuff(a: Pt, b: Pt, t0: number, t1: number, w0: number, w1: number): string {
  const p0 = along(a, b, t0);
  const p1 = along(a, b, t1);
  return limb(p0, p1, w0, w1, 0.02);
}

export const ellipse = (cx: number, cy: number, rx: number, ry: number) => `M${cx - rx} ${cy} A${rx} ${ry} 0 1 0 ${cx + rx} ${cy} A${rx} ${ry} 0 1 0 ${cx - rx} ${cy}Z`;
/** mirror a path's x around cx */
export const flip = (d: string, cx = 120) => d.replace(/(-?\d+\.?\d*) (-?\d+\.?\d*)/g, (_, x, y) => `${(2 * cx - +x).toFixed(1)} ${y}`);
/** a four-point sparkle */
export const spark = (x: number, y: number, r: number) => `M${x} ${y - r} L${x + r * 0.22} ${y - r * 0.22} L${x + r} ${y} L${x + r * 0.22} ${y + r * 0.22} L${x} ${y + r} L${x - r * 0.22} ${y + r * 0.22} L${x - r} ${y} L${x - r * 0.22} ${y - r * 0.22}Z`;

// ---------------- path transforms (absolute uppercase commands, no arcs) ----------------
export type Fn = (x: number, y: number) => Pt;
/** map every "x y" pair of a path through f */
export const xf = (d: string, f: Fn) =>
  d.replace(/(-?\d+\.?\d*) (-?\d+\.?\d*)/g, (_, x, y) => {
    const [a, b] = f(+x, +y);
    return `${a.toFixed(1)} ${b.toFixed(1)}`;
  });
/** a local drawing frame: origin at (ox, oy), scaled and rotated (degrees, clockwise) */
export const frame = (ox: number, oy: number, s = 1, deg = 0, sy = s): Fn => {
  const c = Math.cos((deg * Math.PI) / 180);
  const n = Math.sin((deg * Math.PI) / 180);
  return (x, y) => [ox + x * s * c - y * sy * n, oy + x * s * n + y * sy * c];
};
export const shift = (d: string, dx: number, dy: number) => xf(d, (x, y) => [x + dx, y + dy]);

/** a line along the lit (right-hand) side of a limb from a to b */
export function litSide(a: Pt, b: Pt, w: number, t0 = 0.12, t1 = 0.88): string {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len = Math.hypot(dx, dy) || 1;
  let nx = -dy / len;
  let ny = dx / len;
  if (nx < 0) (nx = -nx), (ny = -ny);
  const p = (t: number) => `${(a[0] + dx * t + nx * w).toFixed(1)} ${(a[1] + dy * t + ny * w).toFixed(1)}`;
  return `M${p(t0)} L${p(t1)}`;
}
/** a line across a limb at fraction t */
export function across(a: Pt, b: Pt, t: number, w: number, bow = 2): string {
  const p0 = along(a, b, t, -w);
  const p1 = along(a, b, t, w);
  const m = along(a, b, t + bow / (Math.hypot(b[0] - a[0], b[1] - a[1]) || 1));
  return `M${p0[0].toFixed(1)} ${p0[1].toFixed(1)} Q${m[0].toFixed(1)} ${m[1].toFixed(1)} ${p1[0].toFixed(1)} ${p1[1].toFixed(1)}`;
}
export const f1 = (n: number) => n.toFixed(1);

/** a heraldic device for named gear: chevron, sun, tree, star, crescent, flame, eye or wings */
export function emblemD(style: number, cx: number, cy: number, r: number): string {
  const p = (u: number, v: number) => `${f1(cx + u * r)} ${f1(cy + v * r)}`;
  switch (style) {
    case 1: // chevron
      return `M${p(-0.9, 0.2)} L${p(0, -0.6)} L${p(0.9, 0.2)} L${p(0.9, 0.6)} L${p(0, -0.2)} L${p(-0.9, 0.6)}Z`;
    case 2: // sun
      return Array.from({ length: 8 }, (_, i) => {
        const a1 = (i / 8) * Math.PI * 2, a2 = a1 + Math.PI / 8, a3 = a1 + Math.PI / 4;
        return `${i ? 'L' : 'M'}${p(Math.cos(a1) * 0.95, Math.sin(a1) * 0.95)} L${p(Math.cos(a2) * 0.5, Math.sin(a2) * 0.5)} L${p(Math.cos(a3) * 0.95, Math.sin(a3) * 0.95)}`;
      }).join(' ') + 'Z';
    case 3: // tree
      return `M${p(-0.12, 0.9)} L${p(-0.12, 0.2)} L${p(-0.7, 0.3)} L${p(-0.2, -0.1)} L${p(-0.6, -0.15)} L${p(0, -0.9)} L${p(0.6, -0.15)} L${p(0.2, -0.1)} L${p(0.7, 0.3)} L${p(0.12, 0.2)} L${p(0.12, 0.9)}Z`;
    case 4: // star
      return Array.from({ length: 10 }, (_, i) => {
        const an = (i / 10) * Math.PI * 2 - Math.PI / 2, rr = i % 2 ? 0.4 : 0.95;
        return `${i ? 'L' : 'M'}${p(Math.cos(an) * rr, Math.sin(an) * rr)}`;
      }).join(' ') + 'Z';
    case 5: // crescent
      return `M${p(0.2, -0.9)} Q${p(-1.1, -0.6)} ${p(-0.7, 0.5)} Q${p(-0.2, 1.1)} ${p(0.5, 0.7)} Q${p(-0.4, 0.6)} ${p(-0.4, -0.1)} Q${p(-0.3, -0.7)} ${p(0.2, -0.9)}Z`;
    case 6: // flame
      return `M${p(0, -1)} Q${p(0.7, -0.3)} ${p(0.55, 0.4)} Q${p(0.4, 0.95)} ${p(0, 0.95)} Q${p(-0.45, 0.95)} ${p(-0.55, 0.4)} Q${p(-0.6, -0.1)} ${p(-0.2, -0.35)} Q${p(-0.1, 0)} ${p(0.1, -0.1)} Q${p(0.25, -0.5)} ${p(0, -1)}Z`;
    case 7: // eye
      return `M${p(-1, 0)} Q${p(0, -0.85)} ${p(1, 0)} Q${p(0, 0.85)} ${p(-1, 0)}Z M${p(-0.3, 0)} Q${p(-0.3, 0.3)} ${p(0, 0.3)} Q${p(0.3, 0.3)} ${p(0.3, 0)} Q${p(0.3, -0.3)} ${p(0, -0.3)} Q${p(-0.3, -0.3)} ${p(-0.3, 0)}Z`;
    default: // wings
      return `M${p(0, 0.5)} Q${p(-0.4, -0.1)} ${p(-1, -0.5)} Q${p(-0.8, 0.1)} ${p(-0.9, 0.2)} Q${p(-0.5, 0.3)} ${p(-0.6, 0.5)} Q${p(-0.3, 0.5)} ${p(0, 0.8)} Q${p(0.3, 0.5)} ${p(0.6, 0.5)} Q${p(0.5, 0.3)} ${p(0.9, 0.2)} Q${p(0.8, 0.1)} ${p(1, -0.5)} Q${p(0.4, -0.1)} ${p(0, 0.5)}Z`;
  }
}
