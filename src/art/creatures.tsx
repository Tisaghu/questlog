// Monsters and bosses in the lit-silhouette style. Each creature is an archetype (slime, golem, dragon...)
// tuned by colors and features, drawn on a 200 x 200 canvas lit from the upper right.
import type { ReactNode } from 'react';
import type { Cls } from './pose';
import type { VSlot } from './hero';
import { enemyX, figure } from './Avatar';
import { S, Edge, Seam, Rivets, MatDefs, Lit, useArt, ellipse, spark, xf, frame, mix, light, dark, f1, tierMat, type Art, type Material, type Pt } from './kit';

export type Arche = 'automaton' | 'heap' | 'slime' | 'goblin' | 'imp' | 'bat' | 'toad' | 'robed' | 'kraken' | 'jelly' | 'golem' | 'bird' | 'wraith' | 'wisp' | 'brute' | 'dragon' | 'wyrm' | 'eye' | 'serpent' | 'whale' | 'shark' | 'knight' | 'beast' | 'crab' | 'beetle' | 'spider' | 'skeleton';
export interface Spec {
  k: Arche;
  /** main color */
  c: string;
  /** accent / glow color */
  g?: string;
  /** features */
  f?: string[];
  /** drawn like a hero: class, gear tier, weapon kind, empty slots */
  h?: { cls: Cls; t: number; wk?: number; no?: VSlot[] };
}

export const BLK = '#020203';
type Tex = Material['tex'];
let mk = 0;
export function body(c: string, tex: Tex = 'hammer'): Material {
  return { name: 'cr' + c.slice(1) + tex, c: [mix(c, '#000000', 0.82), mix(c, '#000000', 0.45), c, mix(c, '#ffffff', 0.45)], tex, band: 0 };
}

export interface C {
  a: Art;
  s: Spec;
  m: Material;
  m2: Material;
  g: string;
  has: (f: string) => boolean;
  glows: ReactNode[];
  mats: Material[];
}
export const gl = (c: C, n: ReactNode) => {
  c.glows.push(<g key={'cg' + mk++}>{n}</g>);
  return n;
};
export const eyes = (c: C, pts: Pt[], r = 3, col?: string) => (
  <g>
    {pts.map(([x, y], i) => (
      <circle key={i} cx={x} cy={y} r={r + 1.2} fill={BLK} />
    ))}
    {gl(
      c,
      <g filter={c.a.url('glow')}>
        {pts.map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r={r} fill={col ?? c.g} />
        ))}
      </g>,
    )}
  </g>
);
const slit = (c: C, x: number, y: number, w: number, tilt = 0) => gl(c, <path d={`M${x - w} ${y - tilt} L${x + w} ${y + tilt}`} stroke={c.g} strokeWidth="2.4" strokeLinecap="round" filter={c.a.url('glow')} />);
export const crown = (c: C, cx: number, top: number, w: number) => (
  <g>
    <S a={c.a} d={`M${cx - w} ${top + 12} L${cx - w - 2} ${top} L${cx - w / 2} ${top + 7} L${cx} ${top - 6} L${cx + w / 2} ${top + 7} L${cx + w + 2} ${top} L${cx + w} ${top + 12}Z`} m={tierMat(6)} />
    {gl(c, <circle cx={cx} cy={top + 6} r="2.2" fill={c.g} filter={c.a.url('glow')} />)}
  </g>
);
export const horns = (c: C, cx: number, y: number, spread: number, len: number, m: Material = tierMat(9)) => (
  <g>
    {[-1, 1].map((s) => (
      <S key={s} a={c.a} d={`M${cx + s * spread} ${y} Q${cx + s * (spread + len * 0.6)} ${y - len * 0.3} ${cx + s * (spread + len * 0.5)} ${y - len} Q${cx + s * (spread + len * 0.2)} ${y - len * 0.4} ${cx + s * (spread - 6)} ${y - 2}Z`} m={m} sw={1} />
    ))}
  </g>
);
export const wingD = (s: number, cx: number, y: number, span: number, h: number) => {
  const p = (x: number, yy: number) => `${f1(cx + s * x)} ${f1(y + yy)}`;
  return `M${p(4, 0)} Q${p(span * 0.4, -h)} ${p(span, -h * 0.9)} L${p(span * 0.92, -h * 0.4)} Q${p(span * 0.8, -h * 0.2)} ${p(span * 0.74, -h * 0.05)} Q${p(span * 0.6, -h * 0.2)} ${p(span * 0.5, h * 0.08)} Q${p(span * 0.36, -h * 0.08)} ${p(span * 0.26, h * 0.2)} Q${p(span * 0.14, h * 0.06)} ${p(4, h * 0.3)}Z`;
};
export const wings = (c: C, cx: number, y: number, span: number, h: number, m: Material = c.m2) => (
  <g>
    {[-1, 1].map((s) => (
      <g key={s}>
        <S a={c.a} d={wingD(s, cx, y, span, h)} m={m} />
        <path d={`M${f1(cx + s * 4)} ${y} L${f1(cx + s * span)} ${f1(y - h * 0.9)} M${f1(cx + s * span * 0.4)} ${f1(y - h * 0.62)} L${f1(cx + s * span * 0.5)} ${f1(y + h * 0.08)} M${f1(cx + s * span * 0.7)} ${f1(y - h * 0.8)} L${f1(cx + s * span * 0.74)} ${f1(y - h * 0.05)}`} stroke={BLK} strokeWidth="1.4" fill="none" opacity="0.8" />
      </g>
    ))}
  </g>
);
export const fangs = (cx: number, y: number, w: number, n = 2) => (
  <g>
    {Array.from({ length: n }, (_, i) => {
      const x = cx - w + (2 * w * (i + 0.5)) / n;
      return <path key={i} d={`M${f1(x - 1.6)} ${y} L${f1(x)} ${y + 5} L${f1(x + 1.6)} ${y}Z`} fill="#eee6d6" stroke={BLK} strokeWidth="0.5" />;
    })}
  </g>
);
export const tentacle = (x0: number, y0: number, x1: number, y1: number, curl: number, w0: number) => {
  const mx = (x0 + x1) / 2 + curl;
  const my = (y0 + y1) / 2;
  const cx = x1 + (curl > 0 ? 7 : -7);
  return `M${f1(x0 - w0)} ${f1(y0)} Q${f1(mx - w0 * 0.7)} ${f1(my)} ${f1(x1 - 2)} ${f1(y1)} Q${f1(cx)} ${f1(y1 + 4)} ${f1(cx)} ${f1(y1 - 5)} Q${f1(cx - (curl > 0 ? 3 : -3))} ${f1(y1 - 8)} ${f1(x1 + 2)} ${f1(y1 - 4)} Q${f1(mx + w0 * 0.7)} ${f1(my)} ${f1(x0 + w0)} ${f1(y0)}Z`;
};

// =============================================================================================
// archetypes
// =============================================================================================
const A: Record<Arche, (c: C) => ReactNode> = {
  slime: (c) => {
    const { a } = c;
    const sleepy = c.has('sleepy');
    const d = 'M30 184 Q20 132 56 104 Q76 70 100 72 Q126 70 146 104 Q182 132 170 184 Q100 192 30 184Z';
    return (
      <g>
        <S a={a} d={d} m={c.m} />
        <path d={'M44 178 Q38 140 64 116 Q80 92 100 90'} stroke={dark(c.s.c, 0.5)} strokeWidth="5" fill="none" opacity="0.5" />
        <path d="M128 86 Q150 100 160 130" stroke="#fff" strokeWidth="4" fill="none" opacity="0.45" strokeLinecap="round" />
        <circle cx="146" cy="96" r="4" fill="#fff" opacity="0.65" />
        {[
          [70, 150, 6],
          [120, 160, 4],
          [96, 136, 3],
        ].map(([x, y, r], i) => (
          <circle key={i} cx={x} cy={y} r={r} fill="none" stroke={light(c.s.c, 0.5)} strokeWidth="1" opacity="0.5" />
        ))}
        {sleepy ? (
          <g>
            <path d="M74 120 Q82 126 90 120 M110 120 Q118 126 126 120" stroke={BLK} strokeWidth="3" fill="none" strokeLinecap="round" />
            {gl(c, <path d="M134 60 L146 60 L134 72 L146 72 M152 42 L160 42 L152 50 L160 50" stroke={c.g} strokeWidth="2.4" fill="none" strokeLinejoin="round" filter={a.url('glow')} />)}
          </g>
        ) : (
          eyes(c, [
            [82, 120],
            [118, 120],
          ], 5)
        )}
        <path d="M84 144 Q100 152 116 144" stroke={BLK} strokeWidth="2.4" fill="none" strokeLinecap="round" />
        {c.has('crown') && crown(c, 100, 56, 18)}
        {/* drips */}
        <path d="M60 184 Q62 192 58 196 Q54 192 56 184Z M140 184 Q142 194 138 198 Q134 192 136 184Z" fill={c.s.c} stroke={BLK} strokeWidth="0.8" />
      </g>
    );
  },
  goblin: (c) => {
    const { a } = c;
    const imp = c.s.k === 'imp' || c.has('stone');
    return (
      <g>
        {imp && wings(c, 100, 92, 70, 54)}
        {imp && <path d="M118 160 Q160 170 168 140 Q172 132 178 136 L170 142 Q160 182 118 172" fill={c.m.c[1]} stroke={BLK} strokeWidth="1" />}
        {/* legs */}
        <S a={a} d="M82 150 L72 182 L88 184 L94 156Z M118 150 L128 182 L112 184 L106 156Z" m={c.m} />
        {/* body */}
        <S a={a} d="M72 108 Q100 96 128 108 Q136 136 124 160 Q100 168 76 160 Q64 136 72 108Z" m={c.has('rags') ? c.m2 : c.m} fabric={c.has('rags') ? true : undefined} />
        {c.has('rags') && <path d="M76 160 L80 168 L86 160 L92 170 L98 160 L104 170 L110 160 L116 168 L124 160" fill={c.m2.c[1]} stroke={BLK} strokeWidth="0.8" />}
        {/* arms */}
        <S a={a} d="M74 112 Q58 128 56 150 L64 152 Q68 134 82 122Z" m={c.m} />
        <S a={a} d="M126 112 Q144 124 150 146 L142 150 Q136 132 120 122Z" m={c.m} />
        {/* head with long ears */}
        <S a={a} d="M70 72 L44 58 L62 84Z" m={c.m} />
        <S a={a} d="M130 72 L156 58 L138 84Z" m={c.m} />
        <S a={a} d="M70 76 Q70 50 100 48 Q130 50 130 76 Q130 100 100 106 Q70 100 70 76Z" m={c.m} />
        <Edge a={a} d="M118 54 Q130 62 128 84" w={1.4} />
        {imp && horns(c, 100, 56, 16, 22)}
        {eyes(c, [
          [88, 76],
          [112, 76],
        ], 3.4)}
        <path d="M86 92 Q100 98 114 92" stroke={BLK} strokeWidth="2" fill="none" />
        {fangs(100, 93, 10, 2)}
        {c.has('dagger') && (
          <g>
            <S a={a} d="M148 146 L152 148 L172 112 L170 110Z" m={tierMat(3)} sw={0.8} />
            <S a={a} d="M144 144 L156 150 L154 154 L142 148Z" m={tierMat(0)} sw={0.6} />
          </g>
        )}
        {c.has('fire') && gl(c, <path d="M56 150 Q48 134 56 124 Q58 134 64 132 Q62 144 56 150Z" fill={c.g} filter={a.url('glow')} />)}
      </g>
    );
  },
  imp: (c) => A.goblin(c),
  bat: (c) => {
    const { a } = c;
    return (
      <g>
        {wings(c, 100, 104, 92, 62)}
        <S a={a} d="M80 96 Q78 70 100 66 Q122 70 120 96 Q124 130 100 146 Q76 130 80 96Z" m={c.m} fabric="fur" />
        <S a={a} d="M84 76 L78 46 L94 68Z M116 76 L122 46 L106 68Z" m={c.m} />
        {eyes(c, [
          [91, 86],
          [109, 86],
        ], 3.2)}
        {fangs(100, 100, 6, 2)}
        <path d="M90 99 Q100 104 110 99" stroke={BLK} strokeWidth="1.6" fill="none" />
        {c.has('sleepy') && gl(c, <path d="M130 46 L140 46 L130 56 L140 56 M146 30 L153 30 L146 37 L153 37" stroke={c.g} strokeWidth="2.2" fill="none" strokeLinejoin="round" filter={a.url('glow')} />)}
        <path d="M92 146 L90 156 M108 146 L110 156" stroke={BLK} strokeWidth="2" />
      </g>
    );
  },
  toad: (c) => {
    const { a } = c;
    return (
      <g>
        <S a={a} d="M40 180 Q30 140 60 118 Q100 98 140 118 Q170 140 160 180 Q100 190 40 180Z" m={c.m} />
        <S a={a} d="M60 150 Q100 170 140 150 Q140 176 100 182 Q60 176 60 150Z" m={c.m2} />
        {/* eye bumps */}
        <S a={a} d={ellipse(72, 108, 15, 14)} m={c.m} />
        <S a={a} d={ellipse(128, 108, 15, 14)} m={c.m} />
        {eyes(c, [
          [72, 106],
          [128, 106],
        ], 6)}
        <path d="M72 100 L72 112 M128 100 L128 112" stroke={BLK} strokeWidth="2.2" />
        <path d="M54 136 Q100 154 146 136" stroke={BLK} strokeWidth="3" fill="none" />
        {[
          [62, 160],
          [86, 128],
          [134, 132],
          [146, 160],
          [110, 124],
        ].map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r={3} fill={dark(c.s.c, 0.3)} stroke={BLK} strokeWidth="0.6" />
        ))}
        {/* feet */}
        <S a={a} d="M36 176 L22 186 L34 184 L30 192 L44 184 L48 192 L52 180Z M164 176 L178 186 L166 184 L170 192 L156 184 L152 192 L148 180Z" m={c.m} />
        {c.has('lily') && <path d="M84 96 Q100 80 118 96 Q100 104 84 96Z" fill="#4d7c0f" stroke={BLK} strokeWidth="0.8" />}
      </g>
    );
  },
  robed: (c) => {
    const { a } = c;
    const ghost = c.has('ghost');
    const skull = c.has('skull');
    const hag = c.has('hag');
    const hem = ghost ? 'L132 168 L124 182 L116 170 L108 186 L100 172 L92 186 L84 170 L76 182 L68 168' : 'Q100 192 60 184';
    return (
      <g opacity={ghost ? 0.92 : 1}>
        {c.has('staff') && (
          <g>
            <S a={a} d="M150 40 L155 40 L157 186 L152 186Z" m={tierMat(0)} />
            {gl(c, <circle cx="152" cy="36" r="7" fill={c.g} filter={a.url('glow')} />)}
          </g>
        )}
        <S a={a} d={`M74 70 Q100 58 126 70 Q140 120 ${ghost ? 132 : 142} ${ghost ? 168 : 184} ${hem} Q60 120 74 70Z`} m={c.m2} fabric />
        <path d="M100 78 L100 180" stroke={BLK} strokeWidth="1.2" opacity="0.6" />
        <path d="M86 84 Q80 130 74 176 M116 84 Q122 130 128 176" stroke="#000" strokeWidth="2.6" opacity="0.35" fill="none" />
        {/* sleeves + hands */}
        <S a={a} d="M76 82 Q58 110 56 130 L72 134 Q76 110 88 92Z" m={c.m2} fabric />
        <S a={a} d="M124 82 Q142 108 146 128 L132 134 Q126 110 112 92Z" m={c.m2} fabric />
        <S a={a} d="M58 128 Q54 138 62 140 Q70 140 70 132Z" m={skull ? tierMat(9) : c.m} />
        <S a={a} d="M134 128 Q138 138 146 136 Q150 128 144 124Z" m={skull ? tierMat(9) : c.m} />
        {/* head */}
        {hag ? (
          <g>
            <S a={a} d="M84 56 Q84 34 100 32 Q116 34 116 56 Q116 72 100 76 Q84 72 84 56Z" m={c.m} />
            <S a={a} d="M100 52 L94 66 L102 64Z" m={c.m} />
            {eyes(c, [
              [93, 50],
              [107, 50],
            ], 2.4)}
            <S a={a} d="M60 40 Q100 26 140 40 Q100 48 60 40Z" m={c.m2} fabric />
            <S a={a} d="M80 38 Q86 16 98 4 Q104 0 116 8 Q106 10 110 22 Q114 30 120 38Z" m={c.m2} fabric />
          </g>
        ) : (
          <g>
            <S a={a} d="M76 72 Q72 34 100 26 Q128 34 124 72 Q100 80 76 72Z" m={c.m2} fabric />
            {skull ? (
              <g>
                <S a={a} d="M88 54 Q88 38 100 38 Q112 38 112 54 Q112 64 106 66 L106 72 L94 72 L94 66 Q88 64 88 54Z" m={tierMat(9)} />
                <path d="M93 51 L98 52 L97 56 L93 55Z M107 51 L102 52 L103 56 L107 55Z" fill={BLK} />
                <path d="M96 68 L96 72 M100 68 L100 72 M104 68 L104 72" stroke={BLK} strokeWidth="0.8" />
              </g>
            ) : (
              <path d="M86 46 Q86 36 100 36 Q114 36 114 46 L114 64 Q100 70 86 64Z" fill="#000" />
            )}
            {eyes(c, [
              [95, 53],
              [105, 53],
            ], 2.2)}
          </g>
        )}
        {c.has('crown') && crown(c, 100, 18, 14)}
        {c.has('comet') && gl(c, <path d={`${spark(100, 14, 9)} M100 14 L78 0`} fill={c.g} stroke={c.g} strokeWidth="1.6" filter={a.url('glow')} />)}
        {c.has('scroll') && (
          <g>
            <S a={a} d="M60 132 L102 140 L100 162 L58 154Z" m={tierMat(9)} sw={0.8} />
            <path d="M64 140 L96 146 M64 146 L94 152 M64 152 L88 156" stroke={c.g} strokeWidth="0.8" opacity="0.8" />
            <S a={a} d={ellipse(60, 143, 4, 12)} m={tierMat(0)} sw={0.6} />
          </g>
        )}
        {c.has('chains') && <path d="M70 120 Q100 140 132 118" stroke={tierMat(3).c[2]} strokeWidth="2" strokeDasharray="3 2" fill="none" />}
        {c.has('notes') &&
          gl(
            c,
            <g fill={c.g} stroke={c.g} filter={a.url('glow')}>
              <path d="M44 70 L44 54 L54 52 L54 66" fill="none" strokeWidth="1.6" />
              <circle cx="41" cy="70" r="3" />
              <circle cx="51" cy="66" r="3" />
              <path d="M154 60 L154 46" fill="none" strokeWidth="1.6" />
              <circle cx="151" cy="60" r="3" />
            </g>,
          )}
      </g>
    );
  },
  kraken: (c) => {
    const { a } = c;
    const n = 7;
    return (
      <g>
        {Array.from({ length: n }, (_, i) => {
          const u = i / (n - 1);
          const x0 = 70 + u * 60;
          const x1 = 20 + u * 160;
          const y1 = 176 - Math.abs(u - 0.5) * 50;
          return <S key={i} a={a} d={tentacle(x0, 116, x1, y1, (u - 0.5) * -40 + (i % 2 ? 16 : -16), 11)} m={c.m} />;
        })}
        {Array.from({ length: 9 }, (_, i) => (
          <circle key={i} cx={40 + i * 15} cy={170 - Math.abs(i - 4) * 6} r="1.8" fill={light(c.s.c, 0.4)} opacity="0.7" />
        ))}
        <S a={a} d="M60 110 Q54 50 100 34 Q146 50 140 110 Q120 128 100 126 Q80 128 60 110Z" m={c.m} />
        <Edge a={a} d="M124 46 Q140 66 138 100" w={1.6} />
        {[
          [82, 60, 6],
          [118, 70, 4],
          [96, 46, 3],
        ].map(([x, y, r], i) => (
          <circle key={i} cx={x} cy={y} r={r} fill={dark(c.s.c, 0.3)} stroke={BLK} strokeWidth="0.6" />
        ))}
        {eyes(c, [
          [84, 98],
          [116, 98],
        ], 5.5)}
        <path d="M78 98 L90 98 M110 98 L122 98" stroke={BLK} strokeWidth="2" />
        {c.has('clutter') && (
          <g>
            <S a={a} d="M150 120 L170 116 L172 132 L152 136Z" m={tierMat(0)} sw={0.8} />
            <S a={a} d="M26 140 L42 132 L48 146 L32 152Z" m={tierMat(1)} sw={0.8} />
          </g>
        )}
      </g>
    );
  },
  jelly: (c) => {
    const { a } = c;
    return (
      <g opacity="0.95">
        {Array.from({ length: 6 }, (_, i) => (
          <path key={i} d={`M${70 + i * 12} 110 Q${62 + i * 14 + (i % 2 ? 10 : -10)} 140 ${70 + i * 12} 170 Q${76 + i * 12} 184 ${66 + i * 12} 194`} stroke={c.s.c} strokeWidth="2.4" fill="none" opacity="0.8" />
        ))}
        <S a={a} d="M50 110 Q50 40 100 38 Q150 40 150 110 Q140 104 130 112 Q120 104 110 112 Q100 104 90 112 Q80 104 70 112 Q60 104 50 110Z" m={c.m} />
        {gl(c, <path d="M70 90 Q100 60 130 90" stroke={c.g} strokeWidth="1.6" fill="none" filter={a.url('glow')} opacity="0.8" />)}
        {gl(c, <circle cx="100" cy="76" r="10" fill={c.g} opacity="0.55" filter={a.url('glow')} />)}
        <path d="M118 50 Q138 60 142 86" stroke="#fff" strokeWidth="3" fill="none" opacity="0.4" strokeLinecap="round" />
      </g>
    );
  },
  automaton: (c) => {
    // a spindly clockwork figure: a clock-faced body on jointed limbs, a winding key on its back
    const { a, m } = c;
    const brass = tierMat(6);
    const joint = (x: number, y: number) => <S key={`j${x}-${y}`} a={a} d={ellipse(x, y, 5, 5)} m={brass} sw={0.8} />;
    const limb = (d: string) => <path d={d} stroke={BLK} strokeWidth="7" fill="none" strokeLinecap="round" />;
    const limbC = (d: string) => <path d={d} stroke={m.c[2]} strokeWidth="4.4" fill="none" strokeLinecap="round" />;
    const legs = 'M88 130 L80 158 L74 184 M112 130 L120 158 L126 184';
    const arms = 'M64 82 L40 104 L30 132 M136 82 L160 104 L170 132';
    const hands = c.has('hourglass');
    return (
      <g>
        {/* winding key */}
        <path d="M100 60 L100 46" stroke={BLK} strokeWidth="5" />
        <S a={a} d="M86 38 Q86 28 96 32 L100 40 L104 32 Q114 28 114 38 Q114 46 104 44 L100 42 L96 44 Q86 46 86 38Z" m={brass} sw={0.8} />
        {limb(legs)}
        {limbC(legs)}
        {limb(arms)}
        {limbC(arms)}
        {[[80, 158], [120, 158], [40, 104], [160, 104]].map(([x, y]) => joint(x, y))}
        <S a={a} d="M64 186 L84 186 L82 180 L68 180Z M116 186 L136 186 L132 180 L118 180Z" m={m} sw={0.8} />
        <S a={a} d="M22 130 L34 128 L38 140 L26 144Z M178 130 L166 128 L162 140 L174 144Z" m={m} sw={0.8} />
        {/* body: a round clock case */}
        <S a={a} d={ellipse(100, 98, 40, 40)} m={m} />
        <S a={a} d={ellipse(100, 98, 32, 32)} m={brass} />
        <circle cx="100" cy="98" r="28" fill="#f5f0e1" stroke={BLK} strokeWidth="1" />
        {Array.from({ length: 12 }, (_, i) => {
          const an = (i / 12) * Math.PI * 2;
          return <path key={i} d={`M${f1(100 + Math.cos(an) * 22)} ${f1(98 + Math.sin(an) * 22)} L${f1(100 + Math.cos(an) * (i % 3 ? 25 : 27))} ${f1(98 + Math.sin(an) * (i % 3 ? 25 : 27))}`} stroke={BLK} strokeWidth={i % 3 ? 1 : 2} />;
        })}
        <path d={hands ? 'M100 98 L100 76 M100 98 L114 106' : 'M100 98 L92 80 M100 98 L118 98'} stroke={BLK} strokeWidth="2.6" strokeLinecap="round" />
        {gl(c, <circle cx="100" cy="98" r="3.4" fill={c.g} filter={a.url('glow')} />)}
        {/* head: a small dome with a lens eye */}
        <S a={a} d="M84 62 Q84 44 100 44 Q116 44 116 62Z" m={m} />
        {eyes(c, [[100, 55]], 4)}
        {c.has('pipes') && <path d="M66 70 Q52 56 58 40 M134 70 Q148 56 142 40" stroke={tierMat(1).c[2]} strokeWidth="4" fill="none" />}
        {c.has('pipes') && gl(c, <path d="M58 38 Q52 28 60 20 M142 38 Q148 28 140 20" stroke="#e2e8f0" strokeWidth="3.4" fill="none" opacity="0.5" filter={a.url('glow')} />)}
        {hands && <S a={a} d="M150 60 L170 60 L162 74 L170 88 L150 88 L158 74Z" m={brass} sw={0.8} />}
        {hands && gl(c, <path d="M154 84 L166 84 L160 78Z" fill={c.g} filter={a.url('glow')} />)}
      </g>
    );
  },
  heap: (c) => {
    // a sleepy mound of blankets and cushions that won't let you get up
    const { a, m, m2 } = c;
    return (
      <g>
        <S a={a} d="M16 184 Q12 120 52 96 Q70 56 104 58 Q142 58 156 92 Q190 112 186 184Z" m={m} fabric />
        {/* blanket folds */}
        <path d="M40 120 Q60 150 50 184 M80 90 Q96 140 84 184 M124 86 Q114 140 128 184 M160 112 Q150 150 160 184" stroke={BLK} strokeWidth="2.4" fill="none" opacity="0.45" />
        <path d="M44 118 Q64 148 54 182 M128 88 Q118 140 132 182" stroke={m.c[3]} strokeWidth="1.2" fill="none" opacity="0.4" />
        {/* a fringe along the blanket's edge */}
        {Array.from({ length: 14 }, (_, i) => <path key={i} d={`M${24 + i * 12} 182 L${22 + i * 12} 192`} stroke={m.c[2]} strokeWidth="2" />)}
        {/* cushions */}
        <S a={a} d="M60 74 Q52 54 74 50 Q96 48 98 66 Q96 82 74 82 Q62 82 60 74Z" m={m2} fabric />
        <S a={a} d="M118 64 Q114 46 136 46 Q156 48 156 66 Q152 82 134 80 Q120 80 118 64Z" m={m2} fabric />
        {/* face peeking out */}
        <path d="M78 106 Q100 92 124 106 Q124 126 100 130 Q76 126 78 106Z" fill="#0b0a10" />
        {gl(c, <path d="M86 112 Q92 116 98 112 M104 112 Q110 116 116 112" stroke={c.g} strokeWidth="2.4" fill="none" strokeLinecap="round" filter={a.url('glow')} />)}
        <path d="M94 122 Q100 125 106 122" stroke={c.g} strokeWidth="1.4" fill="none" opacity="0.7" />
        {/* zzz */}
        {gl(c, <path d="M146 30 L156 30 L146 40 L156 40 M162 16 L170 16 L162 24 L170 24" stroke={c.g} strokeWidth="2" fill="none" filter={a.url('glow')} />)}
        {/* slippers */}
        <S a={a} d="M30 186 Q28 176 44 176 Q60 176 58 186Z M142 186 Q140 176 156 176 Q172 176 170 186Z" m={m2} fabric />
        {c.has('fur') && <S a={a} d="M30 178 Q44 170 58 178 M142 178 Q156 170 170 178" m={m2} fabric />}
      </g>
    );
  },
  golem: (c) => {
    const { a, m } = c;
    const glowCracks = c.has('magma') || c.has('crystal') || c.has('cosmic');
    const gears = c.has('gears');
    return (
      <g>
        {/* legs */}
        <S a={a} d="M70 140 L62 184 L92 184 L94 142Z M106 142 L108 184 L138 184 L130 140Z" m={m} />
        {/* torso */}
        <S a={a} d="M52 72 Q100 52 148 72 L142 140 Q100 152 58 140Z" m={m} />
        <Edge a={a} d="M142 76 L138 136" w={1.8} />
        {/* arms: huge fists */}
        <S a={a} d="M52 78 Q30 92 26 126 L44 132 Q48 108 62 96Z" m={m} />
        <S a={a} d="M148 78 Q170 92 174 126 L156 132 Q152 108 138 96Z" m={m} />
        <S a={a} d="M18 124 Q14 150 32 156 Q50 154 50 132 Q40 120 18 124Z" m={m} />
        <S a={a} d="M182 124 Q186 150 168 156 Q150 154 150 132 Q160 120 182 124Z" m={m} />
        {/* head sunk into the shoulders */}
        <S a={a} d="M82 66 Q80 40 100 36 Q120 40 118 66 Q100 74 82 66Z" m={m} />
        {gears ? (
          <g>
            <Rivets a={a} pts={[[60, 80], [140, 80], [62, 132], [138, 132], [100, 64]]} r={2} />
            <S a={a} d={ellipse(100, 104, 18, 18)} m={tierMat(6)} />
            {Array.from({ length: 8 }, (_, i) => {
              const an = (i * Math.PI) / 4;
              return <rect key={i} x={100 + Math.cos(an) * 19 - 3} y={104 + Math.sin(an) * 19 - 3} width="6" height="6" fill={tierMat(6).c[2]} stroke={BLK} strokeWidth="0.6" transform={`rotate(${(i * 45).toFixed(0)} ${f1(100 + Math.cos(an) * 19)} ${f1(104 + Math.sin(an) * 19)})`} />;
            })}
            <S a={a} d={ellipse(100, 104, 7, 7)} m={tierMat(3)} />
            {c.has('pipes') && <path d="M58 76 Q40 60 46 40 M142 76 Q160 60 154 40" stroke={tierMat(1).c[2]} strokeWidth="5" fill="none" />}
            {c.has('pipes') && gl(c, <path d="M46 38 Q40 26 48 18 M154 38 Q160 26 152 18" stroke="#e2e8f0" strokeWidth="4" fill="none" opacity="0.5" filter={a.url('glow')} />)}
          </g>
        ) : (
          <g>
            <Seam d="M70 84 L84 104 L76 124 M120 76 L112 98 L126 118 M98 120 L102 140" w={1.6} />
            {glowCracks && gl(c, <path d="M70 84 L84 104 L76 124 M120 76 L112 98 L126 118 M98 120 L102 140" stroke={c.g} strokeWidth="1.4" fill="none" filter={a.url('glow')} />)}
          </g>
        )}
        {c.has('crystal') &&
          [
            [60, 70, -20],
            [76, 62, -8],
            [134, 64, 14],
            [148, 74, 26],
          ].map(([x, y, t], i) => (
            <path key={i} d={xf('M-5 0 L0 -22 L5 0Z', frame(x, y, 1, t))} fill={c.g} opacity="0.85" stroke={BLK} strokeWidth="0.7" />
          ))}
        {c.has('cloud') &&
          [
            [40, 70, 16],
            [70, 52, 18],
            [130, 52, 18],
            [160, 70, 16],
          ].map(([x, y, r], i) => <S key={i} a={a} d={ellipse(x, y, r, r * 0.7)} m={c.m2} />)}
        {c.has('cosmic') && <path d="M52 72 Q100 52 148 72 L142 140 Q100 152 58 140Z" fill={a.url('stars')} opacity="0.8" />}
        {c.has('ice') && <path d="M60 70 L64 58 L68 70 M128 66 L132 52 L136 66" fill="#e0f2fe" stroke={BLK} strokeWidth="0.6" />}
        {eyes(c, [
          [93, 54],
          [107, 54],
        ], 2.8)}
        {c.has('lightning') && gl(c, <path d="M30 100 L22 120 L32 120 L24 142" stroke={c.g} strokeWidth="2" fill="none" filter={a.url('glow')} />)}
        {c.has('visor') && gl(c, <path d="M88 54 L112 54" stroke={c.g} strokeWidth="3" strokeLinecap="round" filter={a.url('glow')} />)}
      </g>
    );
  },
  bird: (c) => {
    const { a } = c;
    const fire = c.has('fire');
    return (
      <g>
        {/* tail */}
        <S a={a} d="M92 130 L72 192 L90 178 L100 196 L110 178 L128 192 L108 130Z" m={c.m2} />
        {wings(c, 100, 92, 94, 66, c.m)}
        {fire &&
          gl(
            c,
            <g fill={c.g} opacity="0.7" filter={a.url('glow')}>
              {[-1, 1].map((s) =>
                [0, 1, 2, 3].map((i) => {
                  const x = 100 + s * (40 + i * 14);
                  const y = 44 - i * 5;
                  return <path key={s + '-' + i} d={`M${x - 5} ${y + 10} Q${x - 6} ${y - 4} ${x + s * 4} ${y - 16 - i * 2} Q${x + s * 2} ${y - 4} ${x + 6} ${y + 10}Z`} />;
                }),
              )}
            </g>,
          )}
        <S a={a} d="M80 96 Q78 70 100 64 Q122 70 120 96 Q122 124 100 138 Q78 124 80 96Z" m={c.m} fabric="fur" />
        <S a={a} d="M86 70 Q86 48 100 44 Q114 48 114 70 Q100 78 86 70Z" m={c.m} />
        <S a={a} d="M100 62 L110 66 L100 76Z" m={tierMat(6)} sw={0.8} />
        {eyes(c, [
          [93, 58],
          [107, 58],
        ], 2.6)}
        {(c.has('crest') || fire) && <S a={a} d="M96 46 Q90 26 100 14 Q102 30 110 22 Q108 36 104 46Z" m={c.m2} />}
        {c.has('lightning') && gl(c, <path d="M40 120 L30 140 L42 140 L32 164 M160 116 L170 136 L158 136 L168 158" stroke={c.g} strokeWidth="2" fill="none" filter={a.url('glow')} />)}
        <path d="M92 136 L88 150 L84 152 M108 136 L112 150 L116 152" stroke={tierMat(6).c[2]} strokeWidth="2.4" fill="none" />
      </g>
    );
  },
  wraith: (c) => {
    const { a } = c;
    return (
      <g opacity="0.94">
        <S a={a} d="M70 70 Q66 30 100 22 Q134 30 130 70 Q146 120 150 160 L138 150 L134 176 L122 156 L114 186 L104 160 L96 192 L88 160 L80 182 L72 154 L60 170 L58 150 L50 160 Q56 116 70 70Z" m={c.m2} fabric />
        <path d="M86 40 Q86 32 100 32 Q114 32 114 40 L114 62 Q100 70 86 62Z" fill="#000" />
        {eyes(c, [
          [94, 50],
          [106, 50],
        ], 2.6)}
        {/* skeletal hands reaching */}
        <path d="M64 100 Q46 106 38 120 M38 120 L30 118 M38 120 L32 126 M38 120 L36 130 M136 100 Q154 106 162 120 M162 120 L170 118 M162 120 L168 126 M162 120 L164 130" stroke={tierMat(9).c[2]} strokeWidth="2.2" fill="none" strokeLinecap="round" />
        {c.has('chains') && <path d="M60 130 Q100 150 140 130" stroke={tierMat(3).c[2]} strokeWidth="2" strokeDasharray="3 2" fill="none" />}
        {c.has('ice') && gl(c, <path d="M76 150 L70 170 M124 150 L130 172 M100 150 L100 176" stroke={c.g} strokeWidth="1.4" filter={a.url('glow')} opacity="0.8" />)}
        {gl(c, <ellipse cx="100" cy="150" rx="40" ry="10" fill={c.g} opacity="0.15" filter={a.url('soft')} />)}
        {c.has('choir') &&
          [-1, 1].map((s) => (
            <g key={s} opacity="0.7">
              <S a={a} d={`M${100 + s * 56} 90 Q${100 + s * 54} 66 ${100 + s * 68} 62 Q${100 + s * 82} 66 ${100 + s * 80} 90 Q${100 + s * 86} 130 ${100 + s * 88} 150 L${100 + s * 50} 150 Q${100 + s * 52} 120 ${100 + s * 56} 90Z`} m={c.m2} fabric />
              {gl(c, <circle cx={100 + s * 68} cy={78} r="2" fill={c.g} filter={a.url('glow')} />)}
            </g>
          ))}
      </g>
    );
  },
  wisp: (c) => {
    const { a } = c;
    return (
      <g>
        {gl(c, <circle cx="100" cy="96" r="44" fill={c.g} opacity="0.18" filter={a.url('soft')} />)}
        {gl(c, <path d="M100 60 Q130 80 120 120 Q110 150 96 180 Q100 150 86 124 Q70 90 100 60Z" fill={c.s.c} opacity="0.7" filter={a.url('glow')} />)}
        {gl(c, <circle cx="100" cy="96" r="16" fill="#fff" opacity="0.9" filter={a.url('glow')} />)}
        {[0, 1, 2, 3, 4].map((i) => gl(c, <path key={i} d={spark(60 + i * 20, 60 + (i % 2) * 70, 4)} fill={c.g} filter={a.url('glow')} />))}
        <path d="M94 94 L96 98 M106 94 L104 98" stroke={BLK} strokeWidth="2" strokeLinecap="round" />
      </g>
    );
  },
  brute: (c) => {
    const { a, m } = c;
    const fur = c.has('fur');
    return (
      <g>
        <S a={a} d="M68 140 L60 184 L90 184 L92 144Z M108 144 L110 184 L140 184 L132 140Z" m={m} fabric={fur ? 'fur' : undefined} />
        <S a={a} d="M50 76 Q100 50 150 76 Q160 120 140 148 Q100 160 60 148 Q40 120 50 76Z" m={m} fabric={fur ? 'fur' : undefined} />
        <S a={a} d="M76 96 Q100 88 124 96 Q128 128 100 140 Q72 128 76 96Z" m={c.m2} />
        <S a={a} d="M50 82 Q24 100 22 150 L40 156 Q44 116 64 100Z" m={m} fabric={fur ? 'fur' : undefined} />
        <S a={a} d="M150 82 Q176 100 178 150 L160 156 Q156 116 136 100Z" m={m} fabric={fur ? 'fur' : undefined} />
        <S a={a} d="M18 148 Q16 172 32 174 Q46 170 44 152Z M182 148 Q184 172 168 174 Q154 170 156 152Z" m={c.m2} />
        <S a={a} d="M78 70 Q76 40 100 36 Q124 40 122 70 Q118 84 100 86 Q82 84 78 70Z" m={m} fabric={fur ? 'fur' : undefined} />
        <S a={a} d="M86 66 Q100 60 114 66 Q114 80 100 82 Q86 80 86 66Z" m={c.m2} />
        {eyes(c, [
          [92, 58],
          [108, 58],
        ], 2.6)}
        <path d="M86 54 L97 58 M114 54 L103 58" stroke={BLK} strokeWidth="2.4" />
        {fangs(100, 74, 8, 2)}
        {c.has('tusks') && <path d="M90 74 Q86 64 90 58 M110 74 Q114 64 110 58" stroke="#efe6d2" strokeWidth="3" fill="none" />}
        {c.has('hammer') && (
          <g>
            <S a={a} d="M168 60 L174 60 L176 170 L170 170Z" m={tierMat(0)} />
            <S a={a} d="M150 40 L192 40 L192 68 L150 68Z" m={tierMat(3)} />
            {gl(c, <path d="M152 64 L190 64" stroke={c.g} strokeWidth="2" filter={a.url('glow')} />)}
          </g>
        )}
        {c.has('ice') && <path d="M54 76 L58 62 L64 76 M136 74 L142 58 L146 74" fill="#e0f2fe" stroke={BLK} strokeWidth="0.6" />}
        {c.has('apron') && <S a={a} d="M80 110 L120 110 L126 158 L74 158Z" m="leather" fabric="leather" />}
      </g>
    );
  },
  dragon: (c) => {
    const { a, m } = c;
    const wingsOn = !c.has('nowings');
    return (
      <g>
        {wingsOn && wings(c, 104, 96, 92, 72, c.m2)}
        {/* tail */}
        <S a={a} d="M120 150 Q170 160 176 130 Q182 116 190 120 L184 124 Q182 176 118 168Z" m={m} />
        {/* body */}
        <S a={a} d="M70 110 Q100 92 132 108 Q148 140 130 168 Q100 180 74 168 Q58 140 70 110Z" m={m} />
        <path d="M80 120 Q100 130 120 120 M78 136 Q100 146 122 136 M80 152 Q100 160 120 152" stroke={c.m2.c[2]} strokeWidth="2" fill="none" opacity="0.7" />
        {/* legs */}
        <S a={a} d="M76 160 L66 186 L90 186 L90 168Z M124 160 L134 186 L110 186 L110 168Z" m={m} />
        {/* neck + head */}
        <S a={a} d="M86 112 Q80 80 92 60 L112 62 Q118 84 114 112Z" m={m} />
        <S a={a} d="M80 58 Q82 34 102 32 Q124 34 126 56 L136 68 Q120 74 102 72 Q84 72 80 58Z" m={m} />
        <Edge a={a} d="M112 36 Q124 42 126 56" w={1.4} />
        {horns(c, 103, 40, 12, 26)}
        {eyes(c, [
          [94, 50],
          [112, 50],
        ], 2.8)}
        <path d="M90 66 L134 66" stroke={BLK} strokeWidth="1.4" />
        {fangs(118, 66, 12, 3)}
        {c.has('fire') && gl(c, <path d="M136 66 Q160 60 176 70 Q160 72 172 84 Q152 76 138 72Z" fill={c.g} filter={a.url('glow')} opacity="0.9" />)}
        {c.has('ice') && gl(c, <path d="M136 66 Q160 62 176 70 Q160 74 136 70Z" fill={c.g} filter={a.url('glow')} opacity="0.7" />)}
        <path d="M96 30 L100 20 L104 30 M90 34 L92 26 L96 34" fill={c.m2.c[2]} stroke={BLK} strokeWidth="0.6" />
        {c.has('rider') && (
          <g>
            <S a={a} d="M96 96 L110 96 L112 116 L94 116Z" m={tierMat(4)} />
            <S a={a} d={ellipse(103, 90, 7, 7)} m={tierMat(4)} />
            {gl(c, <path d="M99 90 L107 90" stroke={c.g} strokeWidth="1.6" filter={a.url('glow')} />)}
            <path d="M114 100 L150 74" stroke={tierMat(4).c[2]} strokeWidth="2.4" />
          </g>
        )}
        {c.has('crest') && <path d="M84 70 L76 78 L84 84 L76 92 L86 96" stroke={c.g} strokeWidth="1.8" fill="none" />}
      </g>
    );
  },
  wyrm: (c) => {
    const { a, m } = c;
    return (
      <g>
        <S a={a} d="M40 180 Q20 150 50 132 Q90 112 70 92 Q54 74 80 60 L96 76 Q80 86 94 100 Q120 128 76 148 Q56 160 70 180Z" m={m} />
        <S a={a} d="M70 180 Q120 190 150 176 Q176 160 160 140 L148 152 Q150 170 110 172 Q80 172 70 180Z" m={m} />
        <path d="M50 160 Q70 150 80 140 M60 120 Q80 112 90 104" stroke={c.m2.c[2]} strokeWidth="2" fill="none" opacity="0.7" />
        <S a={a} d="M70 62 Q74 34 100 30 Q128 32 140 50 L152 60 Q134 70 112 70 Q86 76 70 62Z" m={m} />
        {horns(c, 96, 36, 10, 26)}
        {eyes(c, [
          [96, 46],
          [118, 46],
        ], 2.8)}
        {fangs(132, 62, 10, 3)}
        {c.has('ice') && <path d="M60 140 L52 128 L64 134 M46 160 L34 156 L46 166" fill="#e0f2fe" stroke={BLK} strokeWidth="0.6" />}
        {c.has('fins') && <S a={a} d="M60 100 Q40 90 34 70 Q52 80 66 84Z" m={c.m2} />}
        {c.has('crest') && <path d="M74 56 L66 48 L76 46 L70 36 L82 40" fill={c.g} stroke={BLK} strokeWidth="0.6" />}
      </g>
    );
  },
  eye: (c) => {
    const { a } = c;
    const screen = c.has('screen');
    const bell = c.has('bell');
    const mirror = c.has('mirror');
    return (
      <g>
        {!screen &&
          !mirror &&
          Array.from({ length: 6 }, (_, i) => {
            const u = i / 5;
            return <S key={i} a={a} d={tentacle(70 + u * 60, 130, 30 + u * 140, 186 - Math.abs(u - 0.5) * 30, (u - 0.5) * -30, 5)} m={c.m2} />;
          })}
        {screen ? (
          <g>
            <S a={a} d="M56 30 Q56 22 64 22 L136 22 Q144 22 144 30 L144 168 Q144 176 136 176 L64 176 Q56 176 56 168Z" m={tierMat(3)} />
            <path d="M64 32 L136 32 L136 160 L64 160Z" fill="#05040a" />
            {gl(c, <path d="M64 32 L136 32 L136 160 L64 160Z" fill={c.g} opacity="0.12" />)}
            {[44, 74, 104, 134].map((y) => gl(c, <path key={y} d={`M70 ${y} L130 ${y} L130 ${y + 20} L70 ${y + 20}Z`} fill="none" stroke={c.g} strokeWidth="1.2" filter={a.url('glow')} opacity="0.8" />))}
          </g>
        ) : bell ? (
          <g>
            <S a={a} d="M60 150 Q60 70 100 50 Q140 70 140 150 Q100 162 60 150Z" m={tierMat(6)} />
            <S a={a} d={ellipse(100, 160, 12, 10)} m={tierMat(6)} />
            <Seam d="M64 136 Q100 148 136 136" w={1.4} />
          </g>
        ) : mirror ? (
          <g>
            <S a={a} d={ellipse(100, 96, 54, 74)} m={tierMat(6)} />
            <path d={ellipse(100, 96, 44, 64)} fill="#0b1220" stroke={BLK} strokeWidth="1" />
            {gl(c, <path d="M70 60 L90 40 M78 82 L118 42" stroke={c.g} strokeWidth="2" opacity="0.6" filter={a.url('glow')} />)}
          </g>
        ) : (
          <S a={a} d={ellipse(100, 96, 56, 52)} m={c.m} />
        )}
        {/* the eye */}
        {!bell && <path d={ellipse(100, screen ? 96 : mirror ? 96 : 96, 30, 22)} fill="#e7e1d6" stroke={BLK} strokeWidth="1.4" />}
        {bell && <path d={ellipse(100, 106, 22, 16)} fill="#e7e1d6" stroke={BLK} strokeWidth="1.4" />}
        {gl(c, <circle cx="100" cy={bell ? 106 : 96} r={bell ? 11 : 15} fill={c.g} filter={a.url('glow')} />)}
        <path d={`M100 ${bell ? 96 : 82} L104 ${bell ? 106 : 96} L100 ${bell ? 116 : 110} L96 ${bell ? 106 : 96}Z`} fill={BLK} />
        {!screen && !bell && !mirror && <path d="M44 96 Q100 30 156 96" stroke={BLK} strokeWidth="2" fill="none" />}
      </g>
    );
  },
  serpent: (c) => {
    const { a, m } = c;
    const cloud = c.has('cloud');
    return (
      <g>
        <S a={a} d="M30 176 Q20 140 60 140 Q110 140 100 110 Q92 86 120 80 L130 96 Q112 98 118 114 Q132 156 64 160 Q44 162 48 176Z" m={m} />
        <S a={a} d="M48 176 Q90 190 140 178 Q172 168 168 150 L156 156 Q154 170 120 172 Q80 176 48 176Z" m={m} />
        <path d="M40 160 Q60 150 90 152 M100 126 Q106 112 112 104" stroke={c.m2.c[2]} strokeWidth="2" fill="none" opacity="0.7" />
        <S a={a} d="M108 84 Q112 56 136 52 Q160 54 168 72 L174 82 Q156 88 140 86 Q120 94 108 84Z" m={m} />
        {eyes(c, [
          [134, 66],
          [152, 66],
        ], 2.6)}
        <path d="M168 82 L178 90 L172 88 L176 96" stroke="#ef4444" strokeWidth="1.4" fill="none" />
        {c.has('hood') && <S a={a} d="M104 92 Q92 60 120 44 Q118 70 128 88Z" m={c.m2} />}
        {cloud &&
          [
            [40, 130, 18],
            [150, 120, 16],
            [80, 110, 12],
          ].map(([x, y, r], i) => <S key={i} a={a} d={ellipse(x, y, r, r * 0.6)} m={c.m2} op={0.7} />)}
        {c.has('runes') && gl(c, <path d="M60 168 L66 160 L72 168 M90 170 L90 160 M110 168 L116 160 L122 168" stroke={c.g} strokeWidth="1.4" fill="none" filter={a.url('glow')} />)}
      </g>
    );
  },
  whale: (c) => {
    const { a, m } = c;
    return (
      <g>
        <S a={a} d="M20 100 Q30 60 90 58 Q150 58 172 92 L190 70 Q196 90 186 104 Q196 118 190 136 L172 114 Q150 146 90 146 Q30 144 20 100Z" m={m} />
        <S a={a} d="M30 110 Q70 140 140 130 Q110 146 80 144 Q40 140 30 110Z" m={c.m2} />
        <Edge a={a} d="M60 62 Q120 56 160 84" w={2} />
        {eyes(c, [[52, 92]], 3.4)}
        <path d="M24 108 Q50 116 76 110" stroke={BLK} strokeWidth="1.8" fill="none" />
        <S a={a} d="M90 132 Q96 160 74 168 Q86 150 78 136Z" m={m} />
        {c.has('stars') && <path d="M20 100 Q30 60 90 58 Q150 58 172 92 L190 70 Q196 90 186 104 Q196 118 190 136 L172 114 Q150 146 90 146 Q30 144 20 100Z" fill={a.url('stars')} opacity="0.9" />}
        {c.has('stars') && gl(c, <path d="M70 80 L96 72 L120 84 L146 78" stroke={c.g} strokeWidth="1" fill="none" filter={a.url('glow')} opacity="0.8" />)}
        {c.has('storm') && gl(c, <path d="M90 30 L80 48 L92 48 L84 64" stroke={c.g} strokeWidth="2" fill="none" filter={a.url('glow')} />)}
        {c.has('cloud') &&
          [
            [40, 156, 18],
            [150, 156, 20],
            [100, 170, 14],
          ].map(([x, y, r], i) => <S key={i} a={a} d={ellipse(x, y, r, r * 0.6)} m={body('#e2e8f0')} op={0.75} />)}
      </g>
    );
  },
  shark: (c) => {
    const { a, m } = c;
    return (
      <g>
        <S a={a} d="M18 104 Q40 76 100 72 L120 40 L132 74 Q160 80 178 96 L196 76 L192 104 L198 132 L178 112 Q150 132 100 132 Q40 130 18 104Z" m={m} />
        <S a={a} d="M30 110 Q70 126 140 122 Q110 132 80 132 Q40 128 30 110Z" m={c.m2} />
        {eyes(c, [[48, 96]], 2.8)}
        <path d="M22 108 Q40 116 60 112" stroke={BLK} strokeWidth="1.6" fill="none" />
        {fangs(42, 110, 14, 4)}
        <path d="M70 96 L72 110 M76 94 L78 110 M82 94 L84 110" stroke={BLK} strokeWidth="1" />
        {c.has('comet') && gl(c, <path d="M178 96 Q190 80 200 70 M180 110 Q196 112 200 120" stroke={c.g} strokeWidth="3" fill="none" filter={a.url('glow')} opacity="0.7" />)}
        {c.has('comet') && <path d="M18 104 Q40 76 100 72 L120 40 L132 74 Q160 80 178 96 L196 76 L192 104 L198 132 L178 112 Q150 132 100 132 Q40 130 18 104Z" fill={a.url('stars')} opacity="0.6" />}
      </g>
    );
  },
  knight: (c) => {
    const { a, m } = c;
    const visor = c.g;
    return (
      <g>
        {c.has('cape') && <S a={a} d="M64 70 Q100 60 136 70 Q150 130 156 184 L44 184 Q50 130 64 70Z" m={c.m2} fabric />}
        <S a={a} d="M80 128 L74 182 L96 184 L98 134Z M102 134 L104 184 L126 182 L120 128Z" m={m} />
        <S a={a} d="M66 72 Q100 60 134 72 Q140 104 128 134 Q100 144 72 134 Q60 104 66 72Z" m={m} />
        <Seam d="M100 66 L100 138" w={1.2} />
        <Edge a={a} d="M130 78 Q136 104 126 130" w={1.6} />
        <S a={a} d="M48 66 Q50 54 72 56 L78 80 Q62 86 48 66Z M152 66 Q150 54 128 56 L122 80 Q138 86 152 66Z" m={m} />
        <S a={a} d="M54 80 L50 124 L64 126 L70 84Z M146 80 L150 124 L136 126 L130 84Z" m={m} />
        <S a={a} d="M80 56 Q80 26 100 22 Q120 26 120 56 L118 70 Q100 76 82 70Z" m={m} />
        <path d="M84 44 L116 44 L115 50 L85 50Z" fill="#000" />
        {gl(c, <path d="M88 47 L112 47" stroke={visor} strokeWidth="2.4" strokeLinecap="round" filter={a.url('glow')} />)}
        {c.has('horse') && <S a={a} d="M100 22 Q120 6 132 18 Q126 22 128 30 Q116 24 106 30Z" m={m} />}
        {c.has('plume') && <S a={a} d="M100 22 Q108 2 128 0 Q118 10 124 16 Q110 16 104 26Z" m={c.m2} fabric />}
        {c.has('crown') && crown(c, 100, 10, 14)}
        {c.has('horns') && horns(c, 100, 30, 14, 22, m)}
        {c.has('sword') && (
          <g>
            <S a={a} d="M150 60 L156 60 L155 130 L153 136 L151 130Z" m={tierMat(5)} />
            <S a={a} d="M142 128 L164 128 L162 134 L144 134Z" m={tierMat(6)} />
          </g>
        )}
        {c.has('shield') && (
          <g>
            <S a={a} d="M26 86 L66 86 Q68 130 46 152 Q24 130 26 86Z" m={m} />
            <path d="M46 92 L46 140 M32 106 L60 106" stroke={c.m2.c[2]} strokeWidth="4" />
            {gl(c, <circle cx="46" cy="106" r="3" fill={c.g} filter={a.url('glow')} />)}
          </g>
        )}
        {c.has('fire') && gl(c, <path d="M70 182 Q64 166 72 156 Q74 168 80 164 Q78 176 70 182Z M130 182 Q136 166 128 156 Q126 168 120 164 Q122 176 130 182Z" fill={c.g} filter={a.url('glow')} />)}
        {c.has('spear') && (
          <g>
            <S a={a} d="M154 10 L158 10 L158 184 L154 184Z" m={tierMat(0)} />
            <S a={a} d="M156 -4 Q164 10 158 20 L154 20 Q148 10 156 -4Z" m={tierMat(5)} />
          </g>
        )}
        {c.has('hat') && <S a={a} d="M70 30 Q100 6 130 30 Q140 34 146 28 Q138 42 100 38 Q62 42 54 28 Q60 34 70 30Z" m={body('#1a1a1a', 'wood')} />}
      </g>
    );
  },
  skeleton: (c) => {
    const { a } = c;
    const bone = tierMat(9);
    return (
      <g>
        <path d="M86 128 L80 182 M114 128 L120 182 M70 74 L56 128 M130 74 L146 120" stroke={BLK} strokeWidth="7" strokeLinecap="round" />
        <path d="M86 128 L80 182 M114 128 L120 182 M70 74 L56 128 M130 74 L146 120" stroke={bone.c[2]} strokeWidth="4.4" strokeLinecap="round" />
        <path d="M100 66 L100 128" stroke={BLK} strokeWidth="6" />
        <path d="M100 66 L100 128" stroke={bone.c[2]} strokeWidth="3.6" />
        {[76, 86, 96, 106].map((y) => (
          <path key={y} d={`M${76 + (y - 76) * 0.3} ${y} Q100 ${y + 6} ${124 - (y - 76) * 0.3} ${y}`} stroke={bone.c[2]} strokeWidth="2.6" fill="none" />
        ))}
        <S a={a} d="M84 120 Q100 112 116 120 L118 132 Q100 126 82 132Z" m={bone} />
        <S a={a} d="M84 48 Q84 26 100 24 Q116 26 116 48 Q116 60 110 62 L110 70 L90 70 L90 62 Q84 60 84 48Z" m={bone} />
        <path d="M90 44 L97 46 L96 52 L90 50Z M110 44 L103 46 L104 52 L110 50Z" fill={BLK} />
        {gl(c, <g filter={a.url('glow')}><circle cx="93" cy="48" r="1.8" fill={c.g} /><circle cx="107" cy="48" r="1.8" fill={c.g} /></g>)}
        <S a={a} d="M64 62 Q76 60 82 68 L72 76 Z M136 62 Q124 60 118 68 L128 76Z" m={c.m2} fabric />
        {c.has('sword') && (
          <g>
            <S a={a} d="M144 70 L150 70 L149 120 L147 124 L145 120Z" m={tierMat(3)} />
            <path d="M136 118 L158 118" stroke={tierMat(2).c[2]} strokeWidth="3" />
          </g>
        )}
        {c.has('weed') && <path d="M90 90 Q86 100 92 108 M110 100 Q116 110 110 120" stroke="#4d7c0f" strokeWidth="1.6" fill="none" />}
      </g>
    );
  },
  beast: (c) => {
    const { a, m } = c;
    return (
      <g>
        <path d="M150 130 Q180 120 186 96" stroke={BLK} strokeWidth={c.has('rattail') ? 4 : 9} fill="none" strokeLinecap="round" />
        <path d="M150 130 Q180 120 186 96" stroke={m.c[2]} strokeWidth={c.has('rattail') ? 2 : 6} fill="none" strokeLinecap="round" />
        <S a={a} d="M56 116 Q62 88 92 92 Q112 84 134 92 Q160 96 158 126 Q154 150 128 148 Q110 140 92 148 Q60 150 56 116Z" m={m} fabric="fur" />
        <path d="M80 100 Q72 120 80 140 M140 100 Q150 118 142 140" stroke="#000" strokeWidth="2" opacity="0.35" fill="none" />
        {[
          [70, 138, -6, 0.9],
          [92, 142, 2, 1],
          [128, 140, -4, 1],
          [148, 132, 6, 0.9],
        ].map(([x, y, lean, w], i) => (
          <S key={i} a={a} d={`M${x - 9 * w} ${y} Q${x - 10 * w + lean} ${y + 22} ${x - 4 + lean} ${y + 30} L${x - 5 + lean} 180 Q${x - 8 + lean} 186 ${x + 4 + lean} 186 L${x + 7 + lean} 182 L${x + 4 + lean} ${y + 28} Q${x + 9 * w + lean} ${y + 18} ${x + 9 * w} ${y}Z`} m={m} fabric="fur" />
        ))}
        <S a={a} d="M34 92 Q30 64 56 58 Q84 60 86 88 Q84 114 58 120 L22 116 Q6 110 6 102 Q14 94 34 92Z" m={m} fabric="fur" />
        {c.has('rattail') ? (
          <S a={a} d={`${ellipse(46, 58, 10, 11)} ${ellipse(70, 56, 10, 11)}`} m={m} />
        ) : (
          <S a={a} d="M42 64 L36 36 L58 58Z M66 60 L76 34 L80 64Z" m={m} />
        )}
        {eyes(c, [
          [44, 82],
          [64, 80],
        ], 2.8)}
        <path d="M10 106 L30 110" stroke={BLK} strokeWidth="1.6" />
        <circle cx="8" cy="101" r="2.6" fill={BLK} />
        {c.has('rattail') && <path d="M14 98 L0 92 M14 102 L0 102 M14 100 L2 96" stroke={light(c.s.c, 0.3)} strokeWidth="0.7" />}
        {fangs(22, 109, 6, 2)}
        {c.has('ice') && <path d="M70 88 L74 76 L80 88 M100 86 L104 72 L110 86 M130 90 L134 78 L140 90" fill="#e0f2fe" stroke={BLK} strokeWidth="0.6" />}
        {c.has('shadow') && gl(c, <path d="M48 112 Q60 84 110 86 Q160 88 160 124" stroke={c.g} strokeWidth="1.4" fill="none" filter={a.url('glow')} opacity="0.6" />)}
        {c.has('crown') && crown(c, 58, 34, 10)}
      </g>
    );
  },
  crab: (c) => {
    const { a, m } = c;
    return (
      <g>
        {[-1, 1].map((s) =>
          [0, 1, 2].map((i) => <path key={s + '-' + i} d={`M${100 + s * 30} ${130 + i * 8} Q${100 + s * (56 + i * 6)} ${126 + i * 10} ${100 + s * (66 + i * 8)} ${178}`} stroke={BLK} strokeWidth="5" fill="none" strokeLinecap="round" />),
        )}
        {[-1, 1].map((s) =>
          [0, 1, 2].map((i) => <path key={'c' + s + '-' + i} d={`M${100 + s * 30} ${130 + i * 8} Q${100 + s * (56 + i * 6)} ${126 + i * 10} ${100 + s * (66 + i * 8)} ${178}`} stroke={m.c[2]} strokeWidth="3" fill="none" strokeLinecap="round" />),
        )}
        <S a={a} d="M44 130 Q50 92 100 88 Q150 92 156 130 Q140 154 100 156 Q60 154 44 130Z" m={m} />
        <Edge a={a} d="M120 92 Q148 100 154 126" w={1.6} />
        {[-1, 1].map((s) => (
          <g key={s}>
            <path d={`M${100 + s * 40} 108 Q${100 + s * 64} 90 ${100 + s * 66} 70`} stroke={BLK} strokeWidth="8" fill="none" />
            <path d={`M${100 + s * 40} 108 Q${100 + s * 64} 90 ${100 + s * 66} 70`} stroke={m.c[2]} strokeWidth="5" fill="none" />
            <S a={a} d={`M${100 + s * 54} 72 Q${100 + s * 56} 40 ${100 + s * 76} 36 Q${100 + s * 92} 44 ${100 + s * 86} 62 L${100 + s * 74} 56 Q${100 + s * 78} 66 ${100 + s * 82} 70 Q${100 + s * 72} 82 ${100 + s * 54} 72Z`} m={m} />
          </g>
        ))}
        <path d="M90 92 L86 74 M110 92 L114 74" stroke={BLK} strokeWidth="2" />
        {eyes(c, [
          [86, 72],
          [114, 72],
        ], 3)}
      </g>
    );
  },
  beetle: (c) => {
    const { a, m } = c;
    return (
      <g>
        {[-1, 1].map((s) =>
          [0, 1, 2].map((i) => <path key={s + '-' + i} d={`M${100 + s * 24} ${110 + i * 22} L${100 + s * 52} ${116 + i * 22} L${100 + s * 60} ${150 + i * 12}`} stroke={BLK} strokeWidth="3.4" fill="none" />),
        )}
        <S a={a} d="M60 110 Q60 60 100 56 Q140 60 140 110 Q140 170 100 178 Q60 170 60 110Z" m={m} />
        <Seam d="M100 60 L100 176" w={1.6} />
        <Edge a={a} d="M118 62 Q138 80 138 110" w={1.6} />
        {c.has('magma') && gl(c, <path d="M76 90 L86 110 L78 130 M124 84 L116 106 L126 128 M100 150 L94 170" stroke={c.g} strokeWidth="1.6" fill="none" filter={a.url('glow')} />)}
        <S a={a} d="M80 58 Q80 36 100 34 Q120 36 120 58Z" m={c.m2} />
        <S a={a} d="M92 36 Q86 16 96 6 Q100 20 104 36Z" m={c.m2} />
        {eyes(c, [
          [90, 48],
          [110, 48],
        ], 2.6)}
      </g>
    );
  },
  spider: (c) => {
    const { a, m } = c;
    return (
      <g>
        {[-1, 1].map((s) =>
          [0, 1, 2, 3].map((i) => (
            <g key={s + '-' + i}>
              <path d={`M${100 + s * 16} ${104 + i * 6} Q${100 + s * (50 + i * 6)} ${70 + i * 12} ${100 + s * (70 + i * 6)} ${176 - (3 - i) * 4}`} stroke={BLK} strokeWidth="5" fill="none" strokeLinecap="round" />
              <path d={`M${100 + s * 16} ${104 + i * 6} Q${100 + s * (50 + i * 6)} ${70 + i * 12} ${100 + s * (70 + i * 6)} ${176 - (3 - i) * 4}`} stroke={m.c[2]} strokeWidth="3" fill="none" strokeLinecap="round" />
            </g>
          )),
        )}
        <S a={a} d={ellipse(100, 140, 30, 32)} m={m} />
        <S a={a} d={ellipse(100, 98, 20, 18)} m={m} />
        {c.has('gears') && (
          <g>
            <S a={a} d={ellipse(100, 140, 14, 14)} m={tierMat(6)} />
            <Rivets a={a} pts={[[84, 126], [116, 126], [100, 164]]} r={1.6} />
          </g>
        )}
        {eyes(c, [
          [92, 94],
          [108, 94],
          [96, 86],
          [104, 86],
        ], 2)}
      </g>
    );
  },
};

// =============================================================================================
// who is who
// =============================================================================================
export const CREATURES: Record<string, Spec> = {
  // ---- Epic Quest bosses (named after your own big projects) ----
  Behemoth: { k: 'brute', c: '#7a3a2a', g: '#fca5a5', f: ['fur', 'tusks'] },
  Hydra: { k: 'wyrm', c: '#2f6b3a', g: '#fde047', f: ['crest', 'fins'] },
  Colossus: { k: 'golem', c: '#5a5560', g: '#fbbf24', f: ['visor'] },
  Leviathan: { k: 'whale', c: '#1e4a6b', g: '#67e8f9', f: ['storm'] },
  Wyrm: { k: 'wyrm', c: '#7a2a2a', g: '#fb923c', f: ['crest'] },
  Golem: { k: 'golem', c: '#4a4640', g: '#a3e635', f: ['crystal'] },
  Titan: { k: 'golem', c: '#6b7280', g: '#e0f2fe', f: ['lightning', 'cloud'] },
  Chimera: { k: 'beast', c: '#9a6a2a', g: '#fb923c', f: ['crown'] },
  Kraken: { k: 'kraken', c: '#5a1f4a', g: '#f472b6' },
  // ---- fourth monsters of every zone ----
  'Couch Beetles': { k: 'beetle', c: '#5b4a3a', g: '#bef264' },
  'Inkjellies': { k: 'jelly', c: '#1e3a8a', g: '#7dd3fc' },
  'Ash Wisps': { k: 'wisp', c: '#7c2d12', g: '#fb923c' },
  'Frostweb Spiders': { k: 'spider', c: '#5a7fa6', g: '#e0f2fe' },
  'Ping Bats': { k: 'bat', c: '#8a6a2a', g: '#fde047' },
  'Whisper Toads': { k: 'toad', c: '#3730a3', g: '#a5b4fc' },
  'Gale Sharks': { k: 'shark', c: '#3b5f8f', g: '#bae6fd' },
  'Null Wisps': { k: 'wisp', c: '#701a75', g: '#f0abfc' },
  'Mirror Crabs': { k: 'crab', c: '#155e75', g: '#a5f3fc' },
  'Ember Drakelings': { k: 'dragon', c: '#9a3412', g: '#fdba74', f: ['nowings'] },
  'Starlight Jellies': { k: 'jelly', c: '#4c1d95', g: '#e9d5ff' },
  'Siege Golems': { k: 'golem', c: '#57534e', g: '#fde047', f: ['visor'] },
  'Gullwing Harpies': { k: 'bird', c: '#115e59', g: '#99f6e4', f: ['crest'] },
  'Dust Djinn': { k: 'wisp', c: '#a16207', g: '#fde68a' },
  'Rootback Toads': { k: 'toad', c: '#3f6212', g: '#d9f99d', f: ['lily'] },
  'Rivet Spiders': { k: 'spider', c: '#64748b', g: '#e2e8f0', f: ['gears'] },
  'Pillow Slimes': { k: 'slime', c: '#7c3aed', g: '#ddd6fe', f: ['sleepy'] },
  'Sunrise Wyrms': { k: 'wyrm', c: '#9f1239', g: '#fecdd3', f: ['crest'] },
  // ---- Act II story bosses ----
  'The Siren of Someday': { k: 'robed', c: '#1f6f6a', g: '#5eead4', f: ['ghost', 'notes'] },
  'Driftwood Colossus': { k: 'golem', c: '#5a4632', g: '#2dd4bf', f: ['pipes'] },
  'Admiral Overcommit': { k: 'knight', c: '#134e4a', g: '#2dd4bf', h: { cls: 'rogue', t: 15, wk: 1 } },
  'The Mirage of Comparison': { k: 'eye', c: '#6b4a12', g: '#fbbf24', f: ['mirror'] },
  'The Riddling Sphinx': { k: 'beast', c: '#a0782e', g: '#fde047', f: ['crown'] },
  'The Hourglass Tyrant': { k: 'automaton', c: '#7a4a12', g: '#f59e0b', f: ['gears', 'visor', 'hourglass'] },
  'The Overwhelm Hydra': { k: 'wyrm', c: '#3f6212', g: '#a3e635', f: ['crest', 'fins'] },
  'Queen of Thorns': { k: 'robed', c: '#7f1d3a', g: '#fb7185', f: ['crown', 'staff'] },
  'The Rot Beneath': { k: 'slime', c: '#3f5212', g: '#bef264' },
  'The Perfectionist Engine': { k: 'automaton', c: '#6b7280', g: '#e2e8f0', f: ['gears', 'pipes', 'visor'] },
  'Lady Flawless': { k: 'knight', c: '#e2e8f0', g: '#f0f9ff', h: { cls: 'mage', t: 16, wk: 1 } },
  'The Endless Revision': { k: 'robed', c: '#475569', g: '#cbd5e1', f: ['scroll', 'notes'] },
  'The Daydream Leviathan': { k: 'whale', c: '#4c1d95', g: '#e9d5ff', f: ['stars'] },
  'Mother of Maybes': { k: 'spider', c: '#3b0764', g: '#d8b4fe' },
  'The Sandman Unbound': { k: 'wraith', c: '#4c1d95', g: '#c4b5fd', f: ['chains'] },
  'Herald of Yesterday': { k: 'knight', c: '#9f1239', g: '#fda4af', h: { cls: 'warrior', t: 17, wk: 3 } },
  'The Comfort Colossus': { k: 'heap', c: '#9f1239', g: '#fecdd3', f: ['fur'] },
  'Your Old Self': { k: 'knight', c: '#1e1b2e', g: '#ffffff', h: { cls: 'none', t: 19, wk: 0 } },
  // Act II dungeon bosses
  'The Broken Oath': { k: 'wraith', c: '#115e59', g: '#5eead4', f: ['chains'] },
  'The Sleepless Pharaoh': { k: 'skeleton', c: '#a16207', g: '#fde047', f: ['sword'] },
  'The Many-Mouthed Bloom': { k: 'kraken', c: '#9f1239', g: '#a3e635' },
  'Grand Inspector Vex': { k: 'knight', c: '#334155', g: '#e2e8f0', h: { cls: 'mage', t: 17, wk: 2 } },
  'The Dreamer Who Never Wakes': { k: 'slime', c: '#6d28d9', g: '#e9d5ff', f: ['sleepy', 'crown'] },
  'The Ouroboros of Habit': { k: 'serpent', c: '#9f1239', g: '#fda4af', f: ['runes'] },
  // Act II mobs
  'Riptide Sirens': { k: 'wraith', c: '#0f766e', g: '#5eead4' },
  'Shardback Crabs': { k: 'crab', c: '#0f766e', g: '#99f6e4' },
  'Wreck Ghouls': { k: 'skeleton', c: '#3f5f5a', g: '#5eead4', f: ['weed'] },
  'Mirage Stalkers': { k: 'beast', c: '#b08a3a', g: '#fde68a', f: ['shadow'] },
  'Scarab Swarms': { k: 'beetle', c: '#1e3a5f', g: '#fbbf24' },
  'Dune Wurms': { k: 'serpent', c: '#a0782e', g: '#fde047' },
  'Strangler Vines': { k: 'kraken', c: '#3f6212', g: '#bef264' },
  'Spore Hulks': { k: 'brute', c: '#5f4a32', g: '#a3e635' },
  'Thorn Panthers': { k: 'beast', c: '#2f4a1a', g: '#a3e635', f: ['shadow'] },
  'Polish Drones': { k: 'eye', c: '#64748b', g: '#e2e8f0' },
  'Gilded Sentinels': { k: 'golem', c: '#8a6a2a', g: '#fde68a', f: ['visor'] },
  'Inspector Wraiths': { k: 'wraith', c: '#475569', g: '#e2e8f0' },
  'Lullaby Moths': { k: 'bat', c: '#6d28d9', g: '#e9d5ff', f: ['sleepy'] },
  'Dream Eaters': { k: 'shark', c: '#3b0764', g: '#d8b4fe' },
  Sleepwalkers: { k: 'robed', c: '#4c1d95', g: '#c4b5fd', f: ['ghost'] },
  'Echoes of Yesterday': { k: 'wraith', c: '#3a3a44', g: '#fda4af' },
  'Comfort Golems': { k: 'heap', c: '#7f1d3a', g: '#fecdd3' },
  'Dawn Wardens': { k: 'knight', c: '#9f1239', g: '#fecdd3', h: { cls: 'warrior', t: 15, wk: 3 } },
  // story bosses
  'Slime of Sloth': { k: 'slime', c: '#3f9f62', g: '#bef264', f: ['sleepy', 'crown'] },
  'Goblin Procrastinator': { k: 'goblin', c: '#5f8f2e', g: '#facc15', f: ['dagger', 'rags'] },
  'The Snooze Bat': { k: 'bat', c: '#4c3d73', g: '#c4b5fd', f: ['sleepy'] },
  'Murk Toad': { k: 'toad', c: '#2f6b3a', g: '#fde047', f: ['lily'] },
  'Drowned Scrollkeeper': { k: 'robed', c: '#2b6a8f', g: '#7dd3fc', f: ['ghost', 'scroll'] },
  'Kraken of Clutter': { k: 'kraken', c: '#1f5f86', g: '#38bdf8', f: ['clutter'] },
  'Cinder Imp': { k: 'imp', c: '#a3361a', g: '#fb923c', f: ['fire'] },
  'Magma Golem': { k: 'golem', c: '#4a2620', g: '#f97316', f: ['magma'] },
  'Phoenix of Burnout': { k: 'bird', c: '#b4411c', g: '#fbbf24', f: ['fire'] },
  'Frost Wraith': { k: 'wraith', c: '#5a7fa6', g: '#bae6fd', f: ['ice', 'chains'] },
  'Yeti of Inertia': { k: 'brute', c: '#c9d6e3', g: '#7dd3fc', f: ['fur', 'ice'] },
  'Glacier Wyrm': { k: 'wyrm', c: '#4f8fae', g: '#a5f3fc', f: ['ice', 'fins'] },
  'Clockwork Distraction': { k: 'automaton', c: '#8a6a2a', g: '#fbbf24', f: ['gears', 'visor'] },
  'The Infinite Feed': { k: 'eye', c: '#2b2440', g: '#f472b6', f: ['screen'] },
  'Automaton Prime': { k: 'automaton', c: '#5b6676', g: '#38bdf8', f: ['gears', 'pipes', 'visor'] },
  'Shade of Doubt': { k: 'wraith', c: '#2b2a55', g: '#818cf8', f: ['chains'] },
  'Mire Hag': { k: 'robed', c: '#5f7f2e', g: '#a3e635', f: ['hag', 'staff'] },
  'Lich of Excuses': { k: 'robed', c: '#3b2f5a', g: '#c4b5fd', f: ['skull', 'crown', 'staff'] },
  'Storm Roc': { k: 'bird', c: '#3b5f8f', g: '#93c5fd', f: ['lightning', 'crest'] },
  'Sky Leviathan': { k: 'whale', c: '#3d6f96', g: '#bae6fd', f: ['storm', 'cloud'] },
  'Cloud Titan': { k: 'golem', c: '#9aa7b8', g: '#e0f2fe', f: ['cloud', 'lightning'] },
  'Void Watcher': { k: 'eye', c: '#3b1550', g: '#ec4899' },
  'Entropy Serpent': { k: 'serpent', c: '#5b1f6b', g: '#e879f9', f: ['runes', 'hood'] },
  'The Unmade King': { k: 'knight', c: '#4a4a52', g: '#fde047', f: ['crown', 'cape', 'sword'] , h: { cls: 'warrior', t: 13, wk: 0 } },
  'Prism Basilisk': { k: 'dragon', c: '#1f6f7a', g: '#67e8f9', f: ['nowings', 'crest'] },
  'The Hollow Choir': { k: 'wraith', c: '#3c5f73', g: '#67e8f9', f: ['choir'] },
  'Geode Colossus': { k: 'golem', c: '#3f4a5a', g: '#22d3ee', f: ['crystal'] },
  'Wyvern Matriarch': { k: 'dragon', c: '#7a2a2a', g: '#fca5a5', f: ['crest'] },
  'Ember Paladin': { k: 'knight', c: '#7a3a1a', g: '#fb923c', f: ['shield', 'fire', 'cape', 'plume'] , h: { cls: 'warrior', t: 9, wk: 2 } },
  'Ashfang the Elder': { k: 'dragon', c: '#6b1a1a', g: '#f97316', f: ['fire'] },
  'Star Leviathan': { k: 'whale', c: '#2e2466', g: '#c4b5fd', f: ['stars'] },
  'The Comet Queen': { k: 'robed', c: '#4c3d8f', g: '#ddd6fe', f: ['comet', 'crown'] },
  'Nebula Titan': { k: 'golem', c: '#3b2a7a', g: '#a78bfa', f: ['cosmic'] },
  'Captain of the Guard': { k: 'knight', c: '#6b6a5a', g: '#fde047', f: ['spear', 'shield', 'plume'] , h: { cls: 'warrior', t: 6, wk: 3 } },
  'The Doubt Knight': { k: 'knight', c: '#3a3a44', g: '#facc15', f: ['horse', 'sword'] , h: { cls: 'warrior', t: 8, wk: 0, no: ['cape'] } },
  'The Excuse King': { k: 'knight', c: '#5a4a2a', g: '#fef08a', f: ['crown', 'cape'] , h: { cls: 'warrior', t: 12, wk: 2 } },
  // dungeon bosses
  'Queen of Clutter': { k: 'beast', c: '#5a4a3a', g: '#f87171', f: ['rattail', 'crown'] },
  'The Drowned Archivist': { k: 'robed', c: '#24506e', g: '#67e8f9', f: ['ghost', 'scroll', 'chains'] },
  'Forgemaster Scorch': { k: 'brute', c: '#6a3a26', g: '#f97316', f: ['hammer', 'apron', 'tusks'] },
  'The Frozen Regret': { k: 'wraith', c: '#7fa6c9', g: '#e0f2fe', f: ['ice'] },
  'Notification Engine': { k: 'eye', c: '#6b5a2a', g: '#ef4444', f: ['bell'] },
  'The Hollow Matron': { k: 'robed', c: '#4a2f5a', g: '#d8b4fe', f: ['hag', 'staff'] },
  'Captain Galeheart': { k: 'knight', c: '#3a3a4a', g: '#93c5fd', f: ['hat', 'sword', 'cape'] , h: { cls: 'rogue', t: 10, wk: 1 } },
  'The Nameless Hunger': { k: 'kraken', c: '#2a1046', g: '#e879f9' },
  'The Mirror Tyrant': { k: 'eye', c: '#5a6a7a', g: '#67e8f9', f: ['mirror'] },
  'Old Ashfang': { k: 'dragon', c: '#5a1414', g: '#fb923c', f: ['fire'] },
  'The Tidecaller of Night': { k: 'serpent', c: '#1e2a66', g: '#a5b4fc', f: ['runes', 'hood'] },
  // mobs
  Slimes: { k: 'slime', c: '#3f9f62', g: '#bef264' },
  Goblins: { k: 'goblin', c: '#5f8f2e', g: '#facc15', f: ['dagger', 'rags'] },
  'Giant Rats': { k: 'beast', c: '#5a4a3a', g: '#f87171', f: ['rattail'] },
  'Drowned Skeletons': { k: 'skeleton', c: '#2b6a8f', g: '#7dd3fc', f: ['sword', 'weed'] },
  'Snapjaw Crabs': { k: 'crab', c: '#a3412a', g: '#fde047' },
  'Bog Eels': { k: 'serpent', c: '#2f5a3a', g: '#bef264' },
  'Fire Imps': { k: 'imp', c: '#a3361a', g: '#fb923c', f: ['fire'] },
  'Lava Beetles': { k: 'beetle', c: '#3a2020', g: '#f97316', f: ['magma'] },
  'Ash Harpies': { k: 'bird', c: '#4a3a3a', g: '#fb923c', f: ['crest'] },
  'Ice Wolves': { k: 'beast', c: '#9fb8cc', g: '#7dd3fc', f: ['ice'] },
  'Snow Sprites': { k: 'wisp', c: '#bae6fd', g: '#e0f2fe' },
  'Frost Trolls': { k: 'brute', c: '#5f7f96', g: '#a5f3fc', f: ['ice', 'tusks'] },
  'Rogue Automatons': { k: 'automaton', c: '#6b5a3a', g: '#facc15', f: ['gears', 'visor'] },
  'Gear Spiders': { k: 'spider', c: '#5a5a62', g: '#fbbf24', f: ['gears'] },
  'Steam Golems': { k: 'golem', c: '#5b6676', g: '#e2e8f0', f: ['gears', 'pipes'] },
  Wraiths: { k: 'wraith', c: '#3b3a5a', g: '#a5b4fc' },
  'Bog Witches': { k: 'robed', c: '#4f6b2a', g: '#a3e635', f: ['hag'] },
  'Shadow Cats': { k: 'beast', c: '#24202e', g: '#c084fc', f: ['shadow'] },
  'Storm Hawks': { k: 'bird', c: '#3b5f8f', g: '#93c5fd', f: ['lightning'] },
  'Cloud Serpents': { k: 'serpent', c: '#8aa0b8', g: '#e0f2fe', f: ['cloud'] },
  'Sky Pirates': { k: 'knight', c: '#3a3a4a', g: '#93c5fd', f: ['hat', 'sword'] , h: { cls: 'rogue', t: 4, wk: 1, no: ['cape'] } },
  'Void Spawn': { k: 'slime', c: '#3b1550', g: '#ec4899' },
  'Star Eaters': { k: 'kraken', c: '#2e2466', g: '#c4b5fd' },
  'Rift Horrors': { k: 'eye', c: '#3b1550', g: '#e879f9' },
  'Crystal Golems': { k: 'golem', c: '#3f4a5a', g: '#22d3ee', f: ['crystal'] },
  'Echo Bats': { k: 'bat', c: '#2f4a5a', g: '#67e8f9' },
  'Prism Wisps': { k: 'wisp', c: '#a5f3fc', g: '#f0abfc' },
  Drakes: { k: 'dragon', c: '#7a3a2a', g: '#fb923c', f: ['fire'] },
  'Wyvern Riders': { k: 'dragon', c: '#6b2a2a', g: '#fca5a5', f: ['rider'] },
  'Ember Knights': { k: 'knight', c: '#7a3a1a', g: '#fb923c', f: ['fire', 'sword'] , h: { cls: 'warrior', t: 9, wk: 1, no: ['shield'] } },
  'Star Whales': { k: 'whale', c: '#2e2466', g: '#c4b5fd', f: ['stars'] },
  'Comet Sharks': { k: 'shark', c: '#3b3a7a', g: '#c4b5fd', f: ['comet'] },
  'Nebula Jellies': { k: 'jelly', c: '#7c3aed', g: '#f0abfc' },
  'Royal Guards': { k: 'knight', c: '#7a6a3a', g: '#fde047', f: ['spear', 'plume'] , h: { cls: 'warrior', t: 5, wk: 3 } },
  'Doubt Knights': { k: 'knight', c: '#3a3a44', g: '#facc15', f: ['horse', 'sword'] , h: { cls: 'warrior', t: 8, wk: 0, no: ['cape', 'shield'] } },
  Gargoyles: { k: 'imp', c: '#5a5a62', g: '#94a3b8', f: ['stone'] },
};

/** a monster or boss portrait; name is a boss or mob name; falls back to a generic wraith */
/** whether a name has its own drawn creature (others fall back to a generic wraith) */
export const hasCreature = (name: string) => !!CREATURES[name.replace(/\s+(II|III|IV|V|VI|∞)$/, '')];

export function Creature({ name, size = 96, color, ring = true }: { name: string; size?: number; color?: string; ring?: boolean }) {
  const a = useArt();
  const base = name.replace(/\s+(II|III|IV|V|VI|∞)$/, '');
  const s: Spec = CREATURES[base] ?? { k: 'wraith', c: color ?? '#4a4a5a', g: color ?? '#a5b4fc' };
  if (s.h) return <HeroCreature a={a} s={s} size={size} ring={ring} />;
  const tex: Tex = s.k === 'golem' || s.k === 'brute' ? 'hammer' : s.k === 'dragon' || s.k === 'wyrm' || s.k === 'serpent' ? 'crystal' : s.k === 'knight' ? 'brush' : s.k === 'slime' || s.k === 'jelly' ? 'glass' : 'bone';
  const m = body(s.c, tex);
  const m2 = body(mix(s.c, s.g ?? '#ffffff', 0.35), s.k === 'knight' ? 'brush' : 'hammer');
  const c: C = { a, s, m, m2, g: s.g ?? '#ffffff', has: (f) => !!s.f?.includes(f), glows: [], mats: [] };
  const fig = A[s.k](c);
  const rim = s.g ?? color ?? '#ffffff';
  const mats = [m, m2, body('#e2e8f0'), body('#1a1a1a', 'wood'), ...[0, 1, 2, 3, 4, 5, 6, 9].map(tierMat)];
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width={size} height={size} className="creature">
      <MatDefs a={a} mats={mats} rim={rim} w={200} h={200} />
      <defs>
        <radialGradient id={`${a.u}-bg`} cx="0.5" cy="0.45" r="0.5">
          <stop offset="0" stopColor={rim} stopOpacity="0.3" />
          <stop offset="0.6" stopColor={rim} stopOpacity="0.06" />
          <stop offset="1" stopColor={rim} stopOpacity="0" />
        </radialGradient>
      </defs>
      {ring && <circle cx="100" cy="100" r="98" fill={`url(#${a.u}-bg)`} />}
      <ellipse cx="100" cy="188" rx="64" ry="6" fill="#000" opacity="0.6" filter={a.url('soft')} />
      <Lit a={a} glows={<g>{c.glows}</g>}>
        {fig}
      </Lit>
    </svg>
  );
}

export { dark, light };

/** knights, kings and pirates: drawn with the hero renderer, scaled into the 200 x 200 box */
function HeroCreature({ a, s, size, ring }: { a: Art; s: Spec; size: number; ring: boolean }) {
  const x = enemyX(a, { ...s.h!, cloth: s.c, eye: s.g ?? '#fff' });
  const { node, mats } = figure(x);
  const rim = s.g ?? '#ffffff';
  const k = 0.5;
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width={size} height={size} className="creature">
      <defs>
        <radialGradient id={`${a.u}-bg`} cx="0.5" cy="0.45" r="0.5">
          <stop offset="0" stopColor={rim} stopOpacity="0.3" />
          <stop offset="0.6" stopColor={rim} stopOpacity="0.06" />
          <stop offset="1" stopColor={rim} stopOpacity="0" />
        </radialGradient>
      </defs>
      {ring && <circle cx="100" cy="100" r="98" fill={`url(#${a.u}-bg)`} />}
      <ellipse cx="100" cy="188" rx="56" ry="6" fill="#000" opacity="0.6" />
      <g transform={`translate(${100 - 120 * k} ${190 - 350 * k}) scale(${k})`}>
        <MatDefs a={a} mats={mats} rim={rim} w={240} h={392} y={-30} />
        <Lit a={a} glows={<g>{x.glows}</g>}>
          {node}
        </Lit>
      </g>
    </svg>
  );
}
