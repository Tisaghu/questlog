// Weapons (16 kinds) and off-hands (shields, spellbook, nature orb, off-hand dagger), per tier.
import type { ReactNode } from 'react';
import { S, Edge, Seam, Stitch, Rivets, limb, ellipse, spark, xf, frame, light, dark, f1, tierMat, emblemD, mix, type Material, type Fn, type Pt } from './kit';
import { BLK, accent, gl, glowOf, type X, type G } from './hero';

const WOOD = tierMat(0);

/** shaft material: wood low, the tier's own material higher up */
const shaftOf = (w: G) => (w.t >= 8 ? w.m : WOOD);

// ============================================================================================
// planted weapons (warrior / classless with greatsword, axe, hammer): standing on the ground in front
// ============================================================================================
/** named greatswords: 1 flamberge, 2 broad, 3 leaf, 4 serrated, 5 slim (point down, centered on x 120) */
function bladeProfile(style: number, bw: number, top: number, tip: number): string {
  const L = tip - top;
  const n = 28;
  const half = (u: number) => {
    const taper = u > 0.86 ? (1 - u) / 0.14 : 1;
    if (style === 1) return bw * (1 + 0.32 * Math.sin(u * Math.PI * 9)) * taper;
    if (style === 2) return bw * 1.45 * (u > 0.8 ? (1 - u) / 0.2 : 1);
    if (style === 3) return bw * (0.85 + 0.55 * Math.sin(Math.min(1, u / 0.85) * Math.PI * 0.85)) * taper;
    if (style === 5) return bw * 0.72 * (u > 0.7 ? (1 - u) / 0.3 : 1);
    return bw * taper;
  };
  const right: string[] = [];
  const left: string[] = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    const y = top + u * L;
    const hw = half(u);
    const tooth = style === 4 && i % 2 === 1 && u < 0.85 ? 2.4 : 0;
    right.push(`${f1(120 + hw + tooth)} ${f1(y)}`);
    left.push(`${f1(120 - hw)} ${f1(y)}`);
  }
  return `M${right.join(' L')} L120 ${tip} L${left.reverse().join(' L')}Z`;
}

function greatsword(x: X, w: G, hy: number): ReactNode {
  const { a } = x;
  const t = w.t;
  const glow = glowOf(x, w);
  const bw = 4.6 + Math.min(3, t * 0.2);
  const g0 = hy + 12;
  const bTop = g0 + 8;
  const tip = 352;
  const flare = t >= 10 ? 3 : 0;
  const blade = w.style && w.style <= 5 ? bladeProfile(w.style, bw, bTop, tip) : `M${120 - bw - flare} ${bTop} L${120 + bw + flare} ${bTop} L${120 + bw} ${bTop + 16} L${120 + bw - 0.6} ${tip - 16} L120 ${tip} L${120 - bw + 0.6} ${tip - 16} L${120 - bw} ${bTop + 16}Z`;
  const gw = 20 + Math.min(10, t * 0.9);
  const guard =
    t >= 8
      ? `M${120 - gw} ${g0 - 8} Q${120 - gw + 6} ${g0 + 2} ${120 - 8} ${g0} L${120 - 6} ${g0 + 9} L${120 + 6} ${g0 + 9} L${120 + 8} ${g0} Q${120 + gw - 6} ${g0 + 2} ${120 + gw} ${g0 - 8} Q${120 + gw - 2} ${g0 + 8} ${120 + 10} ${g0 + 10} L${120 - 10} ${g0 + 10} Q${120 - gw + 2} ${g0 + 8} ${120 - gw} ${g0 - 8}Z`
      : t >= 4
        ? `M${120 - gw} ${g0 + 6} Q${120 - gw - 2} ${g0 - 2} ${120 - gw + 4} ${g0 - 2} L${120 + gw - 4} ${g0 - 2} Q${120 + gw + 2} ${g0 - 2} ${120 + gw} ${g0 + 6} L${120 + gw - 3} ${g0 + 8} L${120 - gw + 3} ${g0 + 8}Z`
        : `M${120 - gw} ${g0} L${120 + gw} ${g0} L${120 + gw - 1} ${g0 + 7} L${120 - gw + 1} ${g0 + 7}Z`;
  return (
    <g>
      <S a={a} d={blade} m={w.m} />
      <Seam d={`M120 ${bTop + 4} L120 ${tip - 20}`} w={0.9} />
      <Edge a={a} d={`M${120 + bw - 0.8} ${bTop + 6} L${120 + bw - 1.2} ${tip - 18}`} w={1} />
      {t >= 7 &&
        gl(
          x,
          <g stroke={glow} strokeWidth="0.9" fill="none" filter={a.url('glow')} opacity="0.9">
            {Array.from({ length: 6 }, (_, i) => {
              const y = bTop + 14 + i * 16;
              return <path key={i} d={`M118.4 ${y} L121.6 ${y + 3} L118.4 ${y + 6} M121.6 ${y + 8} L118.4 ${y + 10}`} />;
            })}
          </g>,
        )}
      <S a={a} d={guard} m={t >= 3 ? accent(w) : w.m} />
      <Edge a={a} d={`M${120 + 8} ${g0} L${120 + gw - 2} ${g0 + (t >= 8 ? -4 : 1)}`} w={0.9} />
      {/* grip, wrapped */}
      <S a={a} d={`M116.4 ${hy - 10} L123.6 ${hy - 10} L123.6 ${g0} L116.4 ${g0}Z`} m="leather" fabric="leather" />
      {[0, 1, 2, 3, 4].map((i) => (
        <path key={i} d={`M116.4 ${hy - 8 + i * 4.4} L123.6 ${hy - 5 + i * 4.4}`} stroke={BLK} strokeWidth="0.8" />
      ))}
      <S a={a} d={ellipse(120, hy - 15, t >= 6 ? 6.6 : 5.6, t >= 6 ? 6.6 : 5.6)} m={t >= 3 ? accent(w) : w.m} />
      {t >= 6 && gl(x, <circle cx="120" cy={hy - 15} r="2.8" fill={glow} filter={a.url('glow')} />)}
      {t >= 12 && gl(x, <path d={`M${120 + bw + 1} ${bTop + 10} L${120 + bw} ${tip - 20}`} stroke={glow} strokeWidth="1.4" filter={a.url('glow')} opacity="0.7" />)}
    </g>
  );
}

function plantedHaft(x: X, hy: number, w: G, bottom = 352): ReactNode {
  const { a } = x;
  const sh = shaftOf(w);
  return (
    <g>
      <S a={a} d={`M116.6 ${hy - 14} L123.4 ${hy - 14} L123.4 ${bottom} L116.6 ${bottom}Z`} m={sh} />
      {[0, 1, 2, 3].map((i) => (
        <path key={i} d={`M116.6 ${hy - 8 + i * 5} L123.4 ${hy - 5 + i * 5}`} stroke={BLK} strokeWidth="0.8" />
      ))}
      <S a={a} d={ellipse(120, hy - 17, 4.6, 4.6)} m={accent(w)} />
    </g>
  );
}

function axe(x: X, w: G, hy: number): ReactNode {
  const { a } = x;
  const t = w.t;
  const glow = glowOf(x, w);
  const top = 278 - Math.min(14, t);
  const st = w.style ?? 0;
  const R = 158 + Math.min(10, t * 0.8);
  // named axes: a bearded blade, a double crescent, a spiked top or a notched edge
  const bit =
    st === 1
      ? `M123 ${top + 6} Q${R} ${top - 6} ${R} ${top + 22} Q${R - 4} ${top + 44} ${R - 12} ${top + 80} Q${R - 22} ${top + 60} 123 ${top + 44}Z`
      : st === 4
        ? `M123 ${top + 6} Q${R} ${top - 6} ${R} ${top + 14} L${R - 6} ${top + 20} L${R} ${top + 28} L${R - 6} ${top + 36} L${R} ${top + 42} Q${R} ${top + 66} 123 ${top + 54}Z`
        : st === 5 // a long, thin dane-axe blade that sweeps down
          ? `M123 ${top + 4} Q${R - 6} ${top - 14} ${R + 4} ${top - 4} Q${R + 2} ${top + 40} ${R - 4} ${top + 92} Q${R - 16} ${top + 70} 123 ${top + 40}Z`
          : st === 6 // a wing-shaped blade with feather cuts
            ? `M123 ${top + 6} L${R + 4} ${top - 10} L${R - 4} ${top + 8} L${R + 2} ${top + 14} L${R - 6} ${top + 28} L${R} ${top + 34} L${R - 10} ${top + 46} Q${R - 30} ${top + 58} 123 ${top + 52}Z`
            : st === 7 // a moon blade with a hole
              ? `M123 ${top + 6} Q${R + 8} ${top - 8} ${R + 4} ${top + 28} Q${R + 8} ${top + 64} 123 ${top + 52}Z`
              : st === 8 // a squared executioner's blade
                ? `M123 ${top + 2} L${R + 2} ${top - 2} L${R + 6} ${top + 58} L123 ${top + 50}Z`
                : `M123 ${top + 6} Q${R} ${top - 6} ${R} ${top + 28} Q${R} ${top + 66} 123 ${top + 54}Z`;
  const back = t >= 4 || st === 2 ? `M117 ${top + 10} Q${240 - R} ${top} ${240 - R} ${top + 28} Q${240 - R} ${top + 58} 117 ${top + 50}Z` : `M117 ${top + 14} Q100 ${top + 20} 104 ${top + 30} Q100 ${top + 44} 117 ${top + 46}Z`;
  return (
    <g>
      {plantedHaft(x, hy, w)}
      <S a={a} d={back} m={w.m} />
      <S a={a} d={bit} m={w.m} />
      {st === 7 && <path d={ellipse(R - 14, top + 28, 6, 6)} fill="#05040a" stroke={BLK} strokeWidth="0.8" />}
      <Edge a={a} d={`M${R - 8} ${top + 2} Q${R + 2} ${top + 28} ${R - 4} ${top + 56}`} w={1.8} />
      <path d={`M${R - 4} ${top + 4} Q${R + 1} ${top + 28} ${R - 3} ${top + 56}`} stroke={light(w.m.c[3], 0.3)} strokeWidth="0.8" fill="none" opacity="0.6" />
      <S a={a} d={`M114 ${top + 8} L126 ${top + 8} L126 ${top + 52} L114 ${top + 52}Z`} m={accent(w)} sw={0.9} />
      <Rivets a={a} pts={[[120, top + 16], [120, top + 30], [120, top + 44]]} r={1.3} />
      {(t >= 8 || st === 3) && <S a={a} d={`M117 ${top + 8} L120 ${top - (st === 3 ? 34 : 18)} L123 ${top + 8}Z`} m={w.m} sw={0.8} />}
      {t >= 7 && gl(x, <path d={`M${R - 10} ${top + 10} Q${R - 4} ${top + 28} ${R - 9} ${top + 48}`} stroke={glow} strokeWidth="1.2" fill="none" filter={a.url('glow')} />)}
      {t >= 10 && gl(x, <path d={`M134 ${top + 22} L140 ${top + 28} L134 ${top + 34} M144 ${top + 20} L144 ${top + 36}`} stroke={glow} strokeWidth="1" fill="none" filter={a.url('glow')} />)}
    </g>
  );
}

function hammer(x: X, w: G, hy: number): ReactNode {
  const { a } = x;
  const t = w.t;
  const glow = glowOf(x, w);
  const st = w.style ?? 0;
  const hw = 22 + Math.min(8, t * 0.6);
  const top = 300 - Math.min(10, t * 0.8);
  const bot = 342;
  if (st === 1 || st === 2) {
    // named maces: a flanged round head, or a star of spikes
    const cy = (top + bot) / 2;
    const r = 20 + Math.min(6, t * 0.4);
    const n = st === 1 ? 8 : 10;
    let d = '';
    for (let i = 0; i < n * 2; i++) {
      const an = (i / (n * 2)) * Math.PI * 2;
      const rr = i % 2 ? r * (st === 1 ? 0.82 : 0.7) : r * (st === 1 ? 1.08 : 1.35);
      d += `${i ? 'L' : 'M'}${f1(120 + Math.cos(an) * rr)} ${f1(cy + Math.sin(an) * rr)} `;
    }
    return (
      <g>
        {plantedHaft(x, hy, w, cy)}
        <S a={a} d={d + 'Z'} m={w.m} />
        <S a={a} d={ellipse(120, cy, r * 0.6, r * 0.6)} m={w.m} sw={0.8} />
        <S a={a} d={ellipse(120, cy, 6, 6)} m={accent(w)} sw={0.8} />
        {t >= 7 && gl(x, <circle cx="120" cy={cy} r="3.6" fill={glow} filter={a.url('glow')} />)}
      </g>
    );
  }
  return (
    <g>
      {plantedHaft(x, hy, w, top + 4)}
      {t >= 4 && <S a={a} d={`M117 ${top + 2} L120 ${top - 16 - Math.min(10, t)} L123 ${top + 2}Z`} m={w.m} sw={0.8} />}
      {/* named hammer heads: a barrel, an anvil, a hammer-and-pick, a hexagon, a stepped head, bell-flared faces */}
      {st === 3 ? (
        <S a={a} d={`M${120 - hw} ${top} Q120 ${top - 10} ${120 + hw} ${top} Q${120 + hw + 8} ${(top + bot) / 2} ${120 + hw} ${bot} Q120 ${bot + 10} ${120 - hw} ${bot} Q${120 - hw - 8} ${(top + bot) / 2} ${120 - hw} ${top}Z`} m={w.m} />
      ) : st === 4 ? (
        <S a={a} d={`M${120 - hw - 10} ${top} L${120 + hw + 10} ${top} L${120 + hw + 4} ${top + 10} L${120 + hw - 4} ${top + 16} L${120 + hw} ${bot} L${120 - hw} ${bot} L${120 - hw + 4} ${top + 16} L${120 - hw - 4} ${top + 10}Z`} m={w.m} />
      ) : st === 5 ? (
        <S a={a} d={`M${120 - hw - 26} ${(top + bot) / 2} L${120 - hw + 4} ${top + 8} L${120 + hw} ${top} L${120 + hw + 2} ${bot} L${120 - hw + 4} ${bot - 8}Z`} m={w.m} />
      ) : st === 6 ? (
        <S a={a} d={`M${120 - hw + 6} ${top - 4} L${120 + hw - 6} ${top - 4} L${120 + hw + 4} ${(top + bot) / 2} L${120 + hw - 6} ${bot + 4} L${120 - hw + 6} ${bot + 4} L${120 - hw - 4} ${(top + bot) / 2}Z`} m={w.m} />
      ) : st === 7 ? (
        <S a={a} d={`M${120 - hw + 8} ${top - 8} L${120 + hw - 8} ${top - 8} L${120 + hw - 8} ${top} L${120 + hw} ${top} L${120 + hw} ${bot} L${120 + hw - 8} ${bot} L${120 + hw - 8} ${bot + 8} L${120 - hw + 8} ${bot + 8} L${120 - hw + 8} ${bot} L${120 - hw} ${bot} L${120 - hw} ${top} L${120 - hw + 8} ${top}Z`} m={w.m} />
      ) : st === 8 ? (
        <S a={a} d={`M${120 - hw - 8} ${top - 6} Q${120 - hw + 2} ${(top + bot) / 2} ${120 - hw - 8} ${bot + 6} L${120 - hw + 4} ${bot} Q120 ${bot - 4} ${120 + hw - 4} ${bot} L${120 + hw + 8} ${bot + 6} Q${120 + hw - 2} ${(top + bot) / 2} ${120 + hw + 8} ${top - 6} L${120 + hw - 4} ${top} Q120 ${top + 4} ${120 - hw + 4} ${top}Z`} m={w.m} />
      ) : (
        <g>
          <S a={a} d={`M${120 - hw} ${top} L${120 + hw} ${top} L${120 + hw + 2} ${bot} L${120 - hw - 2} ${bot}Z`} m={w.m} />
          <S a={a} d={`M${120 - hw - 4} ${top + 4} L${120 - hw} ${top} L${120 - hw - 2} ${bot} L${120 - hw - 6} ${bot - 4}Z`} m={w.m} sw={0.8} />
          <S a={a} d={`M${120 + hw + 4} ${top + 4} L${120 + hw} ${top} L${120 + hw + 2} ${bot} L${120 + hw + 6} ${bot - 4}Z`} m={w.m} sw={0.8} />
        </g>
      )}
      <Edge a={a} d={`M${120 + hw + 1} ${top + 4} L${120 + hw + 2} ${bot - 4}`} w={1.6} />
      {[0.33, 0.66].map((u) => (
        <S key={u} a={a} d={`M${120 - hw - 1} ${top + (bot - top) * u - 3} L${120 + hw + 1} ${top + (bot - top) * u - 3} L${120 + hw + 1} ${top + (bot - top) * u + 3} L${120 - hw - 1} ${top + (bot - top) * u + 3}Z`} m={accent(w)} sw={0.8} />
      ))}
      <Rivets a={a} pts={[[120 - hw + 6, top + 6], [120 + hw - 6, top + 6], [120 - hw + 6, bot - 6], [120 + hw - 6, bot - 6]]} r={1.3} />
      {t >= 8 &&
        [-1, 1].map((s) => <S key={s} a={a} d={`M${120 + s * (hw + 4)} ${top + 14} L${120 + s * (hw + 16)} ${top + 21} L${120 + s * (hw + 4)} ${top + 28}Z`} m={w.m} sw={0.8} />)}
      {t >= 6 && <S a={a} d={ellipse(120, (top + bot) / 2, 6, 6)} m={accent(w)} sw={0.8} />}
      {t >= 7 && gl(x, <circle cx="120" cy={(top + bot) / 2} r="3.6" fill={glow} filter={a.url('glow')} />)}
      {t >= 10 && gl(x, <path d={`M${120 - hw + 4} ${(top + bot) / 2} L${120 - 10} ${(top + bot) / 2} M${120 + 10} ${(top + bot) / 2} L${120 + hw - 4} ${(top + bot) / 2}`} stroke={glow} strokeWidth="1.2" filter={a.url('glow')} />)}
    </g>
  );
}

// ============================================================================================
// upright pole weapons held at the side (spear/halberd, staffs, totem)
// ============================================================================================
function pole(x: X, w: G, px: number, top: number, sh: Material, wraps = true): ReactNode {
  const { a } = x;
  return (
    <g>
      <S a={a} d={`M${px - 3.2} ${top} L${px + 3.2} ${top} L${px + 3} 350 L${px - 3} 350Z`} m={sh} />
      <Edge a={a} d={`M${px + 2.2} ${top + 6} L${px + 2} 346`} w={0.7} op={0.7} />
      {wraps && (
        <g>
          <S a={a} d={`M${px - 3.8} 338 L${px + 3.8} 338 L${px + 3.4} 350 L${px - 3.4} 350Z`} m={w.m} sw={0.8} />
        </g>
      )}
    </g>
  );
}

function spear(x: X, w: G, hx: number, hy: number): ReactNode {
  const { a } = x;
  const t = w.t;
  const glow = glowOf(x, w);
  const top = hy - 150 - Math.min(12, t);
  const st = w.style ?? 0;
  // named polearms: trident, glaive, winged spear, wavy flame head, broad leaf head
  const halberd = st ? st === 3 || st >= 6 : t >= 4;
  const HEAD: Record<number, string> = {
    1: `M${hx - 3.4} ${top + 28} L${hx - 3} ${top + 10} L${hx - 14} ${top + 12} L${hx - 15} ${top - 8} L${hx - 11} ${top + 4} L${hx - 3} ${top + 2} L${hx} ${top - 16} L${hx + 3} ${top + 2} L${hx + 11} ${top + 4} L${hx + 15} ${top - 8} L${hx + 14} ${top + 12} L${hx + 3} ${top + 10} L${hx + 3.4} ${top + 28}Z`,
    2: `M${hx - 3.4} ${top + 28} L${hx - 3} ${top - 2} Q${hx + 2} ${top - 26} ${hx + 16} ${top - 30} Q${hx + 14} ${top - 6} ${hx + 3.4} ${top + 28}Z`,
    4: `M${hx} ${top - 14} Q${hx + 8} ${top - 6} ${hx + 3} ${top} Q${hx + 9} ${top + 8} ${hx + 3} ${top + 14} Q${hx + 8} ${top + 22} ${hx + 3.4} ${top + 28} L${hx - 3.4} ${top + 28} Q${hx - 8} ${top + 22} ${hx - 3} ${top + 14} Q${hx - 9} ${top + 8} ${hx - 3} ${top} Q${hx - 8} ${top - 6} ${hx} ${top - 14}Z`,
    5: `M${hx} ${top - 16} Q${hx + 16} ${top + 4} ${hx + 3.4} ${top + 28} L${hx - 3.4} ${top + 28} Q${hx - 16} ${top + 4} ${hx} ${top - 16}Z`,
  };
  return (
    <g>
      {pole(x, w, hx, top + 34, shaftOf(w))}
      {/* tassel */}
      <S a={a} d={`M${hx - 2} ${top + 40} Q${hx - 10} ${top + 52} ${hx - 6} ${top + 68} L${hx - 1} ${top + 58} L${hx + 2} ${top + 70} L${hx + 4} ${top + 52}Z`} m={x.g.cape.on ? x.g.cape.f : tierMat(0)} fabric />
      <S a={a} d={`M${hx - 4.4} ${top + 28} L${hx + 4.4} ${top + 28} L${hx + 4} ${top + 42} L${hx - 4} ${top + 42}Z`} m={accent(w)} sw={0.9} />
      {/* spear head */}
      <S a={a} d={HEAD[st] ?? `M${hx} ${top - 12} Q${hx + 9} ${top + 8} ${hx + 3.4} ${top + 28} L${hx - 3.4} ${top + 28} Q${hx - 9} ${top + 8} ${hx} ${top - 12}Z`} m={w.m} />
      {st === 3 && [-1, 1].map((sd) => <S key={sd} a={a} d={`M${hx + sd * 3} ${top + 26} L${hx + sd * 14} ${top + 22} L${hx + sd * 4} ${top + 32}Z`} m={accent(w)} sw={0.8} />)}
      <Seam d={`M${hx} ${top - 8} L${hx} ${top + 26}`} w={0.8} />
      <Edge a={a} d={`M${hx + 1.6} ${top - 6} Q${hx + 7} ${top + 8} ${hx + 3} ${top + 24}`} w={1} />
      {halberd && (
        <g>
          <S a={a} d={`M${hx + 3} ${top + 30} Q${hx + 28} ${top + 22} ${hx + 30} ${top + 46} Q${hx + 28} ${top + 66} ${hx + 3} ${top + 58}Z`} m={w.m} />
          <Edge a={a} d={`M${hx + 26} ${top + 30} Q${hx + 31} ${top + 46} ${hx + 26} ${top + 62}`} w={1.4} />
          <S a={a} d={`M${hx - 3} ${top + 36} L${hx - 18} ${top + 44} L${hx - 3} ${top + 50}Z`} m={w.m} sw={0.8} />
        </g>
      )}
      {t >= 8 && <S a={a} d={`M${hx + 3} ${top + 30} Q${hx + 16} ${top + 10} ${hx + 12} ${top - 4} Q${hx + 20} ${top + 14} ${hx + 6} ${top + 34}Z`} m={w.m} sw={0.8} />}
      {t >= 7 && gl(x, <path d={`M${hx} ${top - 4} L${hx} ${top + 22}`} stroke={glow} strokeWidth="1.2" filter={a.url('glow')} />)}
      {t >= 10 && halberd && gl(x, <path d={`M${hx + 24} ${top + 32} Q${hx + 28} ${top + 46} ${hx + 24} ${top + 58}`} stroke={glow} strokeWidth="1.2" fill="none" filter={a.url('glow')} />)}
    </g>
  );
}

/** named staff heads around an orb at (hx, cy) of radius r; the pole ends at top + 16 */
function staffHead(style: number, hx: number, top: number, cy: number, r: number): string {
  const R = r + 4;
  const b = top + 16;
  switch (style) {
    case 1: // crescent cradle
      return `M${hx - 3} ${b} L${hx - 3} ${cy + R - 2} Q${hx - R - 8} ${cy + 4} ${hx - R - 4} ${cy - R - 6} Q${hx - R + 2} ${cy - 2} ${hx} ${cy + R} Q${hx + R - 2} ${cy - 2} ${hx + R + 4} ${cy - R - 6} Q${hx + R + 8} ${cy + 4} ${hx + 3} ${cy + R - 2} L${hx + 3} ${b}Z`;
    case 2: // three prongs
      return `M${hx - 3} ${b} L${hx - 3} ${cy + R} L${hx - R - 2} ${cy + R - 4} L${hx - R - 1} ${cy - R - 4} L${hx - R + 2} ${cy + R - 8} L${hx - 1.5} ${cy + R - 2} L${hx} ${cy - R - 10} L${hx + 1.5} ${cy + R - 2} L${hx + R - 2} ${cy + R - 8} L${hx + R + 1} ${cy - R - 4} L${hx + R + 2} ${cy + R - 4} L${hx + 3} ${cy + R} L${hx + 3} ${b}Z`;
    case 3: // ring halo
      return `M${hx - 3} ${b} L${hx - 3} ${cy + R} A${R} ${R} 0 1 1 ${hx + 3} ${cy + R} L${hx + 3} ${b}Z M${hx} ${cy + R - 2.4} A${R - 2.4} ${R - 2.4} 0 1 0 ${hx + 0.1} ${cy + R - 2.4}Z`;
    case 4: // wings
      return `M${hx - 3} ${b} L${hx - 3} ${cy + R} Q${hx - R - 10} ${cy + 2} ${hx - R - 14} ${cy - R - 8} Q${hx - R - 4} ${cy - 6} ${hx - R} ${cy - 2} Q${hx - R - 8} ${cy - 2} ${hx - R - 10} ${cy - R} Q${hx - 6} ${cy + 4} ${hx} ${cy + R - 2} Q${hx + 6} ${cy + 4} ${hx + R + 10} ${cy - R} Q${hx + R + 8} ${cy - 2} ${hx + R} ${cy - 2} Q${hx + R + 4} ${cy - 6} ${hx + R + 14} ${cy - R - 8} Q${hx + R + 10} ${cy + 2} ${hx + 3} ${cy + R} L${hx + 3} ${b}Z`;
    case 5: // cage of bars
      return `M${hx - 3} ${b} L${hx - 3} ${cy + R} L${hx - R} ${cy + R - 2} Q${hx - R - 3} ${cy} ${hx - 1} ${cy - R - 6} Q${hx - R + 1} ${cy} ${hx - R + 2} ${cy + R - 5} L${hx + R - 2} ${cy + R - 5} Q${hx + R - 1} ${cy} ${hx + 1} ${cy - R - 6} Q${hx + R + 3} ${cy} ${hx + R} ${cy + R - 2} L${hx + 3} ${cy + R} L${hx + 3} ${b}Z`;
    case 6: // flame crown
      return `M${hx - 3} ${b} L${hx - 3} ${cy + R} Q${hx - R - 6} ${cy + R - 4} ${hx - R - 2} ${cy - 4} Q${hx - R + 2} ${cy + 4} ${hx - R + 3} ${cy + R - 6} Q${hx - R} ${cy - 8} ${hx - R + 4} ${cy - R - 8} Q${hx - 2} ${cy + R - 6} ${hx} ${cy + R - 4} Q${hx + 2} ${cy + R - 6} ${hx + R - 4} ${cy - R - 8} Q${hx + R} ${cy - 8} ${hx + R - 3} ${cy + R - 6} Q${hx + R - 2} ${cy + 4} ${hx + R + 2} ${cy - 4} Q${hx + R + 6} ${cy + R - 4} ${hx + 3} ${cy + R} L${hx + 3} ${b}Z`;
    default: { // star points around the orb
      let d = `M${hx - 3} ${b} L${hx - 3} ${cy + R} `;
      for (let i = 0; i < 8; i++) {
        const a1 = Math.PI / 2 + ((i + 0.5) / 8) * Math.PI * 2;
        const a2 = Math.PI / 2 + ((i + 1) / 8) * Math.PI * 2;
        d += `L${f1(hx + Math.cos(a1) * (R + 9))} ${f1(cy + Math.sin(a1) * (R + 9))} L${f1(hx + Math.cos(a2) * R)} ${f1(cy + Math.sin(a2) * R)} `;
      }
      return d + `L${hx + 3} ${cy + R} L${hx + 3} ${b}Z M${hx} ${cy + R - 2} A${R - 2} ${R - 2} 0 1 0 ${hx + 0.1} ${cy + R - 2}Z`;
    }
  }
}

function staff(x: X, w: G, hx: number, hy: number): ReactNode {
  const { a } = x;
  const t = w.t;
  const glow = glowOf(x, w);
  const top = hy - 136 - Math.min(10, t);
  const orb = w.on ? glow : x.cc;
  const r = 6 + Math.min(4, t * 0.3);
  const cy = top - 4;
  return (
    <g>
      {pole(x, w, hx, top + 14, shaftOf(w))}
      {/* head holding the orb: a curl, or a named staff's own shape */}
      {w.style && w.style <= 7 ? (
        <S a={a} d={staffHead(w.style, hx, top, cy, r)} m={w.style % 2 ? accent(w) : shaftOf(w)} />
      ) : (
      <S a={a} d={`M${hx - 3} ${top + 16} Q${hx - 16} ${top + 4} ${hx - 12} ${top - 14} Q${hx - 4} ${top - 26} ${hx + 8} ${top - 18} Q${hx + 14} ${top - 8} ${hx + 8} ${top + 2} L${hx + 4} ${top - 2} Q${hx + 8} ${top - 10} ${hx + 3} ${top - 15} Q${hx - 4} ${top - 20} ${hx - 8} ${top - 12} Q${hx - 10} ${top + 2} ${hx + 3} ${top + 16}Z`} m={shaftOf(w)} />
      )}
      {gl(x, <circle cx={hx} cy={cy} r={r} fill={orb} opacity="0.95" filter={a.url('glow')} />)}
      <circle cx={hx + r * 0.35} cy={cy - r * 0.35} r={r * 0.3} fill="#fff" opacity="0.8" />
      {t >= 4 &&
        [-1, 1].map((s) => <S key={s} a={a} d={`M${hx + s * 3} ${top + 8} Q${hx + s * (r + 6)} ${cy} ${hx + s * 2} ${cy - r - 6}`} m={accent(w)} sw={0.8} />)}
      {t >= 2 && <S a={a} d={`M${hx - 4} ${top + 16} L${hx + 4} ${top + 16} L${hx + 4} ${top + 24} L${hx - 4} ${top + 24}Z`} m={accent(w)} sw={0.8} />}
      {t >= 8 &&
        x.fx.push(
          <g key="staffring">
            <ellipse className="av-dash" cx={hx} cy={cy} rx={r + 10} ry={(r + 10) * 0.32} fill="none" stroke={glow} strokeWidth="1.2" strokeDasharray="6 4" opacity="0.8" filter="url(#fxglow)" />
          </g>,
        ) && null}
    </g>
  );
}

function crystalstaff(x: X, w: G, hx: number, hy: number): ReactNode {
  const { a } = x;
  const t = w.t;
  const glow = glowOf(x, w);
  const top = hy - 136 - Math.min(10, t);
  const c = w.on ? glow : '#a5f3fc';
  const big = 1 + Math.min(14, t) * 0.04;
  const shard = (ox: number, oy: number, h: number, wd: number, tilt: number) => xf(`M0 0 L${wd} ${-h * 0.6} L0 ${-h} L${-wd} ${-h * 0.6}Z`, frame(hx + ox, oy, big, tilt));
  const st = w.style ?? 0;
  const cry = (d: string, o = 0.8) => <path d={d} fill={c} opacity={o} stroke={BLK} strokeWidth="0.6" />;
  if (st >= 1 && st <= 5) {
    // named crystal staves: crescent cradle, orbit ring, crystal cluster, needle spire, caged gem
    const cy = top - 6;
    return (
      <g>
        {pole(x, w, hx, top + 12, w.m)}
        {st === 1 && <S a={a} d={`M${hx - 3} ${top + 14} Q${hx - 22} ${top} ${hx - 10} ${top - 26} Q${hx - 14} ${top - 4} ${hx + 2} ${top + 8} Q${hx + 14} ${top - 4} ${hx + 10} ${top - 26} Q${hx + 22} ${top} ${hx + 3} ${top + 14}Z`} m={accent(w)} />}
        {st === 2 && <path d={ellipse(hx, cy, 17, 6)} fill="none" stroke={accent(w).c[2]} strokeWidth="2.2" />}
        {st === 5 && <S a={a} d={`M${hx - 3} ${top + 14} L${hx - 12} ${cy} L${hx - 3} ${top - 26} L${hx + 3} ${top - 26} L${hx + 12} ${cy} L${hx + 3} ${top + 14}Z`} m={accent(w)} sw={0.8} />}
        {st !== 1 && st !== 5 && <S a={a} d={`M${hx - 8} ${top + 14} Q${hx} ${top + 22} ${hx + 8} ${top + 14} L${hx + 6} ${top + 6} L${hx - 6} ${top + 6}Z`} m={accent(w)} />}
        {gl(
          x,
          <g filter={a.url('glow')}>
            {st === 1 && cry(shard(0, top + 2, 22, 7, 0), 0.9)}
            {st === 2 && <circle cx={hx} cy={cy} r="8" fill={c} opacity="0.9" stroke={BLK} strokeWidth="0.7" />}
            {st === 2 && [0, 2.1, 4.2].map((an) => <circle key={an} cx={f1(hx + Math.cos(an) * 17)} cy={f1(cy + Math.sin(an) * 6)} r="2.4" fill={c} />)}
            {st === 3 && [-24, -10, 6, 20, 0].map((tl, i) => <g key={i}>{cry(shard(tl / 4, top + 8, i === 4 ? 32 : 18 + (i % 2) * 6, 4, tl))}</g>)}
            {st === 4 && cry(shard(0, top + 8, 52, 4, 0), 0.9)}
            {st === 5 && cry(shard(0, top + 2, 24, 6, 0), 0.9)}
            <path d={shard(0.6, top + 2, st === 4 ? 40 : 16, 1.6, 0)} fill="#fff" opacity="0.5" />
          </g>,
        )}
        {st === 5 && <path d={`M${hx - 9} ${cy} L${hx + 9} ${cy}`} stroke={accent(w).c[1]} strokeWidth="1.6" />}
      </g>
    );
  }
  return (
    <g>
      {pole(x, w, hx, top + 12, w.m)}
      <S a={a} d={`M${hx - 8} ${top + 14} Q${hx} ${top + 22} ${hx + 8} ${top + 14} L${hx + 10} ${top + 2} L${hx + 4} ${top + 10} L${hx} ${top} L${hx - 4} ${top + 10} L${hx - 10} ${top + 2}Z`} m={accent(w)} />
      {gl(
        x,
        <g filter={a.url('glow')}>
          <path d={shard(-6, top + 8, 18, 4, -18)} fill={c} opacity="0.75" stroke={BLK} strokeWidth="0.6" />
          <path d={shard(6, top + 8, 18, 4, 18)} fill={c} opacity="0.75" stroke={BLK} strokeWidth="0.6" />
          <path d={shard(0, top + 6, 34, 6, 0)} fill={c} opacity="0.9" stroke={BLK} strokeWidth="0.7" />
          <path d={shard(0.8, top + 4, 26, 2, 0)} fill="#fff" opacity="0.55" />
        </g>,
      )}
    </g>
  );
}

function livingstaff(x: X, w: G, hx: number, hy: number): ReactNode {
  const { a } = x;
  const t = w.t;
  const glow = glowOf(x, w);
  const top = hy - 140 - Math.min(10, t);
  const sh: Material = t >= 9 ? w.m : tierMat(0);
  const st = w.style ?? 0;
  // named living staves: blossoms, mushroom cap, antlers, autumn, thorns
  const LEAF: Record<number, [string, string]> = { 1: ['#f9a8d4', '#ec4899'], 4: ['#f97316', '#b45309'], 5: ['#4d7c0f', '#365314'] };
  const leafC = LEAF[st] ?? ['#4d7c0f', '#65a30d'];
  const gnarl = `M${hx - 3.6} 350 Q${hx - 6} 300 ${hx - 2} 250 Q${hx + 3} 200 ${hx - 3} 150 Q${hx - 7} ${top + 40} ${hx - 2} ${top + 10} L${hx + 4} ${top + 10} Q${hx} ${top + 40} ${hx + 3.6} 150 Q${hx + 8} 200 ${hx + 3} 250 Q${hx} 300 ${hx + 3.6} 350Z`;
  return (
    <g>
      <S a={a} d={gnarl} m={sh} fabric={t >= 9 ? undefined : 'bark'} />
      {/* branches cradling a seed */}
      <path d={`M${hx} ${top + 12} Q${hx - 16} ${top} ${hx - 12} ${top - 20} M${hx + 1} ${top + 12} Q${hx + 18} ${top} ${hx + 12} ${top - 22} M${hx} ${top + 10} L${hx + 2} ${top - 26}`} stroke={BLK} strokeWidth="4.6" fill="none" strokeLinecap="round" />
      <path d={`M${hx} ${top + 12} Q${hx - 16} ${top} ${hx - 12} ${top - 20} M${hx + 1} ${top + 12} Q${hx + 18} ${top} ${hx + 12} ${top - 22} M${hx} ${top + 10} L${hx + 2} ${top - 26}`} stroke={t >= 9 ? w.m.c[2] : '#6b4a2b'} strokeWidth="2.8" fill="none" strokeLinecap="round" />
      {gl(x, <circle cx={hx} cy={top - 6} r={4.6 + Math.min(3, t * 0.25)} fill={w.on ? glow : '#a3e635'} filter={a.url('glow')} />)}
      {Array.from({ length: 4 + Math.min(8, t) }, (_, i) => {
        const ang = i * 2.4;
        const r = 12 + (i % 3) * 4;
        const lx = hx + Math.cos(ang) * r;
        const ly = top - 4 + Math.sin(ang) * r * 0.9;
        if (st === 1) return <circle key={i} cx={f1(lx + 4)} cy={f1(ly)} r="3.4" fill={leafC[i % 2]} stroke={BLK} strokeWidth="0.5" />;
        if (st === 2 || st === 3) return null;
        return <path key={i} d={`M${f1(lx)} ${f1(ly)} Q${f1(lx + 4)} ${f1(ly - 5)} ${f1(lx + 8)} ${f1(ly)} Q${f1(lx + 4)} ${f1(ly + 3)} ${f1(lx)} ${f1(ly)}Z`} fill={leafC[i % 2]} stroke={BLK} strokeWidth="0.5" />;
      })}
      {st === 2 && (
        <g>
          <S a={a} d={`M${hx - 22} ${top - 14} Q${hx} ${top - 44} ${hx + 22} ${top - 14} Q${hx} ${top - 8} ${hx - 22} ${top - 14}Z`} m={'cloth'} fabric sw={0.9} />
          <path d={`M${hx - 22} ${top - 14} Q${hx} ${top - 44} ${hx + 22} ${top - 14} Q${hx} ${top - 8} ${hx - 22} ${top - 14}Z`} fill={w.jewel ?? '#b91c1c'} opacity="0.7" />
          {[[-10, -24], [4, -30], [12, -20], [-2, -18]].map(([dx, dy], i) => <circle key={i} cx={hx + dx} cy={top + dy} r="2.2" fill="#fef3c7" />)}
        </g>
      )}
      {st === 3 &&
        [-1, 1].map((sd) => (
          <path key={sd} d={`M${hx} ${top - 4} Q${hx + sd * 14} ${top - 14} ${hx + sd * 20} ${top - 36} M${hx + sd * 10} ${top - 12} L${hx + sd * 20} ${top - 18} M${hx + sd * 16} ${top - 24} L${hx + sd * 26} ${top - 28}`} stroke="#e7e5e4" strokeWidth="2.6" fill="none" strokeLinecap="round" />
        ))}
      {st === 5 &&
        [0.2, 0.35, 0.5, 0.65].flatMap((u, i) => {
          const y = top + 20 + u * 140;
          const sd = i % 2 ? 1 : -1;
          return [<path key={i} d={`M${hx + sd * 3} ${y} L${hx + sd * 10} ${y - 5} L${hx + sd * 3} ${y + 4}Z`} fill="#57534e" stroke={BLK} strokeWidth="0.5" />];
        })}
      {/* vine coiling down */}
      <path d={`M${hx - 2} ${top + 20} Q${hx + 8} ${top + 40} ${hx - 6} ${top + 60} Q${hx + 8} ${top + 80} ${hx - 4} ${top + 100}`} stroke="#3f6212" strokeWidth="1.4" fill="none" />
      {t >= 6 && gl(x, <path d={`M${hx - 2} ${top + 20} Q${hx + 8} ${top + 40} ${hx - 6} ${top + 60}`} stroke={glow} strokeWidth="0.7" fill="none" filter={a.url('glow')} opacity="0.8" />)}
    </g>
  );
}

function totem(x: X, w: G, hx: number, hy: number): ReactNode {
  const { a } = x;
  const t = w.t;
  const glow = glowOf(x, w);
  const top = hy - 120 - Math.min(10, t);
  const sh: Material = t >= 9 ? w.m : tierMat(0);
  const st = w.style ?? 0;
  const faces = st === 6 ? 4 : t >= 6 ? 3 : 2;
  const fw = 11 + Math.min(4, t * 0.3);
  return (
    <g>
      {pole(x, w, hx, top + faces * 22, sh)}
      {Array.from({ length: faces }, (_, i) => {
        const y = top + i * 22;
        const face = `M${hx - fw} ${y} Q${hx} ${y - 5} ${hx + fw} ${y} L${hx + fw - 1} ${y + 20} Q${hx} ${y + 24} ${hx - fw + 1} ${y + 20}Z`;
        return (
          <g key={i}>
            <S a={a} d={face} m={sh} fabric={t >= 9 ? undefined : 'bark'} />
            <path d={`M${hx - 7} ${y + 7} L${hx - 2} ${y + 8} M${hx + 7} ${y + 7} L${hx + 2} ${y + 8}`} stroke={BLK} strokeWidth="2.4" strokeLinecap="round" />
            <path d={`M${hx - 5} ${y + 15} L${hx + 5} ${y + 15}`} stroke={BLK} strokeWidth="1.8" />
            {i === 0 && t >= 4 && gl(x, <path d={`M${hx - 7} ${y + 7} L${hx - 2} ${y + 8} M${hx + 7} ${y + 7} L${hx + 2} ${y + 8}`} stroke={glow} strokeWidth="1.4" strokeLinecap="round" filter={a.url('glow')} />)}
          </g>
        );
      })}
      {/* named totems: a beak, horns, a sun disc, a skull */}
      {st === 1 && <S a={a} d={`M${hx - 9} ${top + 2} Q${hx} ${top - 18} ${hx + 9} ${top + 2} L${hx + 22} ${top + 10} L${hx + 8} ${top + 12}Z`} m={sh} fabric={t >= 9 ? undefined : 'bark'} />}
      {st === 2 && [-1, 1].map((sd) => <S key={sd} a={a} d={`M${hx + sd * 8} ${top} Q${hx + sd * 26} ${top - 4} ${hx + sd * 22} ${top - 24} Q${hx + sd * 20} ${top - 8} ${hx + sd * 6} ${top - 6}Z`} m={tierMat(9)} sw={0.8} />)}
      {st === 3 && (
        <g>
          {Array.from({ length: 12 }, (_, i) => {
            const an = (i / 12) * Math.PI * 2;
            return <path key={i} d={`M${f1(hx + Math.cos(an) * 12)} ${f1(top - 10 + Math.sin(an) * 12)} L${f1(hx + Math.cos(an) * 20)} ${f1(top - 10 + Math.sin(an) * 20)}`} stroke={accent(w).c[2]} strokeWidth="2.4" strokeLinecap="round" />;
          })}
          <S a={a} d={ellipse(hx, top - 10, 12, 12)} m={accent(w)} />
          {gl(x, <circle cx={hx} cy={top - 10} r="5" fill={glow} filter={a.url('glow')} />)}
        </g>
      )}
      {st === 4 && (
        <g>
          <S a={a} d={`M${hx - 10} ${top - 2} Q${hx - 11} ${top - 22} ${hx} ${top - 22} Q${hx + 11} ${top - 22} ${hx + 10} ${top - 2} L${hx + 5} ${top + 4} L${hx - 5} ${top + 4}Z`} m={tierMat(9)} sw={0.9} />
          <path d={`M${hx - 6} ${top - 12} L${hx - 2} ${top - 11} M${hx + 6} ${top - 12} L${hx + 2} ${top - 11}`} stroke={BLK} strokeWidth="3" strokeLinecap="round" />
          {gl(x, <path d={`M${hx - 6} ${top - 12} L${hx - 2} ${top - 11} M${hx + 6} ${top - 12} L${hx + 2} ${top - 11}`} stroke={glow} strokeWidth="1.4" strokeLinecap="round" filter={a.url('glow')} />)}
        </g>
      )}
      {/* wings / feathers on top */}
      {(st === 0 || st >= 5) && [-1, 1].map((s) => (
        <S key={s} a={a} d={`M${hx + s * 6} ${top + 2} Q${hx + s * 26} ${top - 10} ${hx + s * (30 + t)} ${top - 24} Q${hx + s * 20} ${top - 6} ${hx + s * 8} ${top + 8}Z`} m={t >= 8 ? w.m : 'cloth'} fabric={t >= 8 ? undefined : true} sw={0.8} />
      ))}
    </g>
  );
}

function bow(x: X, w: G, hx: number, hy: number): ReactNode {
  const { a } = x;
  const t = w.t;
  const glow = glowOf(x, w);
  const L = 86 + Math.min(12, t);
  const bend = 16 + Math.min(6, t * 0.4);
  const sh: Material = t >= 8 ? w.m : tierMat(0);
  const st = w.style ?? 0;
  const deep = st === 4 ? 10 : 0;
  /** the limb's outer x at fraction u of the way from grip to tip */
  const limbX = (u: number) => {
    const q = 1 - u;
    return u * u * (hx - 2) + 2 * q * u * (hx + bend + 4 + deep) + q * q * (hx + 3 + deep / 2);
  };
  const limbD = st === 1
    ? `M${hx + 8} ${hy - L - 4} Q${hx} ${hy - L + 6} ${hx + 6} ${hy - L * 0.7} Q${hx + bend + 6} ${hy - L / 2} ${hx + 3} ${hy} Q${hx + bend + 6} ${hy + L / 2} ${hx + 6} ${hy + L * 0.7} Q${hx} ${hy + L - 6} ${hx + 8} ${hy + L + 4} L${hx + 5} ${hy + L + 4} Q${hx - 4} ${hy + L - 6} ${hx + 2} ${hy + L * 0.7} Q${hx + bend} ${hy + L / 2} ${hx - 1} ${hy} Q${hx + bend} ${hy - L / 2} ${hx + 2} ${hy - L * 0.7} Q${hx - 4} ${hy - L + 6} ${hx + 5} ${hy - L - 4}Z`
    : `M${hx - 2} ${hy - L} Q${hx + bend + 4 + deep} ${hy - L / 2} ${hx + 3 + deep / 2} ${hy} Q${hx + bend + 4 + deep} ${hy + L / 2} ${hx - 2} ${hy + L} L${hx - 4} ${hy + L - 2} Q${hx + bend - 2} ${hy + L / 2} ${hx - 1} ${hy} Q${hx + bend - 2} ${hy - L / 2} ${hx - 4} ${hy - L + 2}Z`;
  return (
    <g>
      <path d={`M${hx - 3} ${hy - L + 1} L${hx - 3} ${hy + L - 1}`} stroke="#d6cbb2" strokeWidth="0.7" opacity="0.8" />
      <S a={a} d={limbD} m={sh} fabric={t >= 8 ? undefined : 'bark'} />
      {t >= 4 &&
        [-1, 1].map((s) => <S key={s} a={a} d={`M${hx - 4} ${hy + s * (L - 2)} L${hx - 10} ${hy + s * (L + 8)} L${hx} ${hy + s * (L - 6)}Z`} m={t >= 8 ? w.m : tierMat(9)} sw={0.6} />)}
      {t >= 6 && gl(x, <path d={`M${hx + bend - 2} ${hy - L / 2 + 6} Q${hx + bend + 1} ${hy - L / 4} ${hx + 5} ${hy - 10}`} stroke={glow} strokeWidth="1" fill="none" filter={a.url('glow')} />)}
      {st === 2 &&
        [-1, 1].flatMap((sd) => [0.3, 0.5, 0.7].map((u) => {
          const y = hy + sd * L * u;
          const xx = limbX(u);
          return <S key={`${sd}${u}`} a={a} d={`M${f1(xx - 1)} ${f1(y)} Q${f1(xx + 9)} ${f1(y - sd * 2)} ${f1(xx + 13)} ${f1(y + sd * 6)} Q${f1(xx + 6)} ${f1(y + sd * 4)} ${f1(xx - 1)} ${f1(y + sd * 4)}Z`} m={x.g.cape.on ? x.g.cape.f : accent(w)} fabric />;
        }))}
      {st === 3 &&
        [-1, 1].flatMap((sd) => [0.35, 0.65].map((u) => {
          const y = hy + sd * L * u;
          const xx = limbX(u);
          return <S key={`${sd}${u}`} a={a} d={`M${f1(xx - 1)} ${f1(y - 3)} L${f1(xx + 9)} ${f1(y - sd * 7)} L${f1(xx - 1)} ${f1(y + 3)}Z`} m={w.m} sw={0.6} />;
        }))}
      {/* leaves at the grip */}
      <path d={`M${hx + 4} ${hy - 12} Q${hx + 14} ${hy - 18} ${hx + 16} ${hy - 8} Q${hx + 8} ${hy - 6} ${hx + 4} ${hy - 12}Z`} fill="#4d7c0f" stroke={BLK} strokeWidth="0.5" />
      {/* more named bows: antler tips, a moon grip with a glowing string, bone bands, feathered tips */}
      {st === 5 &&
        [-1, 1].map((sd) => (
          <path key={'an' + sd} d={`M${hx - 2} ${hy + sd * (L - 4)} Q${hx - 14} ${hy + sd * (L + 4)} ${hx - 16} ${hy + sd * (L + 16)} M${hx - 8} ${hy + sd * (L + 2)} Q${hx - 2} ${hy + sd * (L + 10)} ${hx + 2} ${hy + sd * (L + 18)} M${hx - 12} ${hy + sd * (L + 7)} L${hx - 22} ${hy + sd * (L + 7)}`} stroke="#d6c4a0" strokeWidth="2.6" strokeLinecap="round" fill="none" />
        ))}
      {st === 6 && (
        <g>
          <S a={a} d={`M${hx + 6} ${hy - 14} Q${hx + 22} ${hy} ${hx + 6} ${hy + 14} Q${hx + 14} ${hy} ${hx + 6} ${hy - 14}Z`} m={accent(w)} sw={0.7} />
          {gl(x, <path d={`M${hx - 3} ${hy - L + 1} L${hx - 3} ${hy + L - 1}`} stroke={glow} strokeWidth="1.2" filter={a.url('glow')} />)}
        </g>
      )}
      {st === 7 &&
        [-1, 1].flatMap((sd) => [0.25, 0.45, 0.65, 0.85].map((u) => {
          const y = hy + sd * L * u;
          const xx = limbX(u);
          return <path key={`b${sd}${u}`} d={`M${f1(xx - 7)} ${f1(y)} L${f1(xx + 2)} ${f1(y)}`} stroke="#ece4cf" strokeWidth="2.6" />;
        }))}
      {st === 8 &&
        [-1, 1].flatMap((sd) => [0, 1, 2].map((i) => (
          <path key={`f${sd}${i}`} d={`M${hx - 2} ${hy + sd * (L - 6 - i * 6)} Q${hx - 16 - i * 2} ${hy + sd * (L + 2 - i * 6)} ${hx - 20 - i * 3} ${hy + sd * (L + 10 - i * 8)} Q${hx - 10} ${hy + sd * (L - 2 - i * 6)} ${hx - 2} ${hy + sd * (L - 2 - i * 6)}Z`} fill={i === 1 ? glow : '#e7e5e4'} stroke={BLK} strokeWidth="0.5" />
        )))}
    </g>
  );
}

function quiver(x: X): ReactNode {
  const { a, j } = x;
  const [sx, sy] = j.sR;
  return (
    <g>
      {[-6, -1, 4, 8].map((dx, i) => (
        <g key={i}>
          <path d={`M${sx - 8 + dx} ${sy - 14} L${sx - 2 + dx} ${sy - 40}`} stroke="#3b2a18" strokeWidth="1.2" />
          <path d={`M${sx - 2 + dx} ${sy - 40} L${sx - 6 + dx} ${sy - 50} L${sx + 1 + dx} ${sy - 44}Z`} fill={i % 2 ? '#e7e5e4' : '#65a30d'} stroke={BLK} strokeWidth="0.5" />
        </g>
      ))}
      <S a={a} d={`M${sx - 18} ${sy - 20} L${sx - 4} ${sy - 26} L${sx + 6} ${sy + 4} L${sx - 8} ${sy + 10}Z`} m="leather" fabric="leather" />
      <Stitch d={`M${sx - 15} ${sy - 18} L${sx - 4} ${sy + 6}`} />
    </g>
  );
}

// ============================================================================================
// one-handed weapons drawn in a local frame (origin = fist, blade up = -y)
// ============================================================================================
/** named rogue blades, base at y -7 and point at -len: 1 kris, 2 cleaver, 3 leaf, 4 serrated, 5 stiletto, 6 sickle-curve, 7 hooked */
function daggerProfile(style: number, wd: number, len: number): string {
  const n = 18;
  const R: string[] = [];
  const L: string[] = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    const y = -7 - u * (len - 7);
    const taper = u > 0.75 ? (1 - u) / 0.25 : 1;
    let hw = wd * taper;
    let bend = 0;
    if (style === 1) bend = Math.sin(u * Math.PI * 5) * wd * 0.45;
    if (style === 2) hw = wd * 1.6 * (u > 0.85 ? (1 - u) / 0.15 : 1);
    if (style === 3) hw = wd * (0.7 + 0.7 * Math.sin(Math.min(1, u / 0.9) * Math.PI * 0.9)) * (u > 0.9 ? (1 - u) / 0.1 : 1);
    if (style === 5) hw = wd * 0.55 * (u > 0.4 ? (1 - u) / 0.6 : 1);
    if (style === 6) bend = u * u * wd * 2.2;
    if (style === 7) bend = u > 0.8 ? -((u - 0.8) / 0.2) * wd * 1.8 : 0;
    const tooth = style === 4 && i % 2 === 1 && u < 0.75 ? 2 : 0;
    R.push(`${f1(bend + hw + tooth)} ${f1(y)}`);
    L.push(`${f1(bend - hw)} ${f1(y)}`);
  }
  return `M${R.join(' L')} L${L.reverse().join(' L')}Z`;
}

function bladeAt(x: X, w: G, f: Fn, len: number, wd: number, kind: 'dagger' | 'short'): ReactNode {
  const { a } = x;
  const t = w.t;
  const glow = glowOf(x, w);
  const H = (d: string) => xf(d, f);
  const curve = kind === 'dagger' && t >= 6 ? 4 : 0;
  const blade = w.style && w.style <= 7 ? daggerProfile(w.style, wd, len) : `M${-wd} -7 L${wd} -7 L${wd + curve * 0.3} ${-len * 0.6} Q${wd * 0.6 + curve} ${-len * 0.9} 0 ${-len} Q${-wd * 0.4} ${-len * 0.8} ${-wd} ${-len * 0.55}Z`;
  const gw = wd + 5 + Math.min(4, t * 0.3);
  return (
    <g>
      <S a={a} d={H(`M-2.4 -4 L2.4 -4 L2.4 10 L-2.4 10Z`)} m="leather" fabric="leather" />
      <S a={a} d={H(blade)} m={w.m} />
      <Seam d={H(`M0 -9 L0 ${-len * 0.8}`)} w={0.6} op={0.7} />
      <Edge a={a} d={H(`M${wd - 0.6} -9 L${wd * 0.6} ${-len * 0.75}`)} w={0.8} />
      {kind === 'dagger' && t >= 4 && <Seam d={H(`M${-wd} ${-len * 0.3} L${-wd - 1.6} ${-len * 0.34} L${-wd} ${-len * 0.38} L${-wd - 1.6} ${-len * 0.42} L${-wd} ${-len * 0.46}`)} w={0.6} />}
      <S a={a} d={H(t >= 6 ? `M${-gw} -10 Q${-gw - 2} -4 ${-gw + 2} -3 L${gw - 2} -3 Q${gw + 2} -4 ${gw} -10 L${gw - 3} -6 L${-gw + 3} -6Z` : `M${-gw} -8 L${gw} -8 L${gw} -4 L${-gw} -4Z`)} m={t >= 3 ? accent(w) : w.m} sw={0.8} />
      <S a={a} d={ellipse(f(0, 12)[0], f(0, 12)[1], 2.8, 2.8)} m={t >= 3 ? accent(w) : w.m} sw={0.7} />
      {t >= 7 && gl(x, <path d={H(`M0 -12 L0 ${-len * 0.75}`)} stroke={glow} strokeWidth="1" filter={a.url('glow')} />)}
      {t >= 9 && gl(x, <path d={H(`M${wd} -9 L${wd * 0.6} ${-len * 0.7}`)} stroke={glow} strokeWidth="0.8" filter={a.url('glow')} opacity="0.8" />)}
    </g>
  );
}

function wand(x: X, w: G, f: Fn, scepter: boolean): ReactNode {
  const { a } = x;
  const t = w.t;
  const glow = w.on ? glowOf(x, w) : x.cc;
  const H = (d: string) => xf(d, f);
  const len = scepter ? 54 : 46;
  const tip = f(0, -len - 4);
  const st = w.style ?? 0;
  const P = (cx: number, cy: number) => f(cx, cy);
  const starD = (cx: number, cy: number, r1: number, r2: number, n: number) => {
    let d = '';
    for (let i = 0; i < n * 2; i++) {
      const an = (i / (n * 2)) * Math.PI * 2 - Math.PI / 2;
      const rr = i % 2 ? r2 : r1;
      d += `${i ? 'L' : 'M'}${f1(cx + Math.cos(an) * rr)} ${f1(cy + Math.sin(an) * rr)} `;
    }
    return d + 'Z';
  };
  // named wands: star, crescent, forked, crystal, twisted; named scepters: orb & cross, sun, wings, crown
  const named: ReactNode =
    !st
      ? null
      : st > 5
        ? scepter
          ? st === 6 // an hourglass head
            ? <g><S a={a} d={H(`M-7 ${-len} L7 ${-len} L1.4 ${-len - 10} L7 ${-len - 20} L-7 ${-len - 20} L-1.4 ${-len - 10}Z`)} m={accent(w)} sw={0.7} />{gl(x, <path d={H(`M-4 ${-len - 2} L4 ${-len - 2} L0 ${-len - 8}Z`)} fill={glow} filter={a.url('glow')} />)}</g>
            : st === 7 // an eye in a ring of rays
              ? <g><S a={a} d={H(starD(0, -len - 9, 12, 8, 12))} m={accent(w)} sw={0.6} /><path d={H(`M-7 ${-len - 9} Q0 ${-len - 15} 7 ${-len - 9} Q0 ${-len - 3} -7 ${-len - 9}Z`)} fill="#fff" stroke={BLK} strokeWidth="0.6" />{gl(x, <circle cx={P(0, -len - 9)[0]} cy={P(0, -len - 9)[1]} r="2.2" fill={glow} filter={a.url('glow')} />)}</g>
              : st === 8 // a key-bow head
                ? <g><S a={a} d={H(`M-1.6 ${-len} L-1.6 ${-len - 6} L-7 ${-len - 10} L-7 ${-len - 18} L0 ${-len - 22} L7 ${-len - 18} L7 ${-len - 10} L1.6 ${-len - 6} L1.6 ${-len}Z`)} m={accent(w)} sw={0.7} /><path d={H(`M-3 ${-len - 13} L3 ${-len - 13} L3 ${-len - 17} L-3 ${-len - 17}Z`)} fill={BLK} />{gl(x, <circle cx={P(0, -len - 15)[0]} cy={P(0, -len - 15)[1]} r="1.6" fill={glow} filter={a.url('glow')} />)}</g>
                : null
          : st === 6 // a feather-tipped wand
            ? <g><S a={a} d={H(`M0 ${-len} Q-8 ${-len - 10} -2 ${-len - 22} Q2 ${-len - 12} 3 ${-len - 2}Z`)} m={x.g.weapon.f} fabric sw={0.6} />{gl(x, <circle cx={P(0, -len - 2)[0]} cy={P(0, -len - 2)[1]} r="2.4" fill={glow} filter={a.url('glow')} />)}</g>
            : st === 7 // a bone wand with a tiny skull
              ? <g><S a={a} d={H(`M-4.4 ${-len - 2} Q-4.4 ${-len - 11} 0 ${-len - 11} Q4.4 ${-len - 11} 4.4 ${-len - 2} L2.6 ${-len + 1} L-2.6 ${-len + 1}Z`)} m={{ name: 'bonew', c: ['#3b3226', '#a8a08a', '#ece4cf', '#ffffff'], tex: 'hammer', band: 0 }} sw={0.6} />{gl(x, <g filter={a.url('glow')}><circle cx={P(-1.6, -len - 5)[0]} cy={P(-1.6, -len - 5)[1]} r="1.1" fill={glow} /><circle cx={P(1.6, -len - 5)[0]} cy={P(1.6, -len - 5)[1]} r="1.1" fill={glow} /></g>)}</g>
              : // 8: a coiled spiral tip
                <g><path d={H(`M0 ${-len} Q8 ${-len - 6} 4 ${-len - 12} Q-2 ${-len - 16} -4 ${-len - 10} Q-4 ${-len - 6} 0 ${-len - 7}`)} stroke={accent(w).c[2]} strokeWidth="2" fill="none" />{gl(x, <circle cx={P(0, -len - 9)[0]} cy={P(0, -len - 9)[1]} r="2.2" fill={glow} filter={a.url('glow')} />)}</g>
      : !scepter
        ? st === 1
          ? <g><S a={a} d={H(starD(0, -len - 6, 9, 3.6, 5))} m={accent(w)} sw={0.7} />{gl(x, <circle cx={P(0, -len - 6)[0]} cy={P(0, -len - 6)[1]} r="2.6" fill={glow} filter={a.url('glow')} />)}</g>
          : st === 2
            ? <g><S a={a} d={H(`M-2 ${-len} Q-12 ${-len - 8} -4 ${-len - 20} Q-6 ${-len - 8} 2 ${-len - 2}Z`)} m={accent(w)} sw={0.7} />{gl(x, <circle cx={P(3, -len - 10)[0]} cy={P(3, -len - 10)[1]} r="3" fill={glow} filter={a.url('glow')} />)}</g>
            : st === 3
              ? <g><S a={a} d={H(`M-1.8 ${-len} L-7 ${-len - 14} L-4 ${-len - 14} L0 ${-len - 4} L4 ${-len - 14} L7 ${-len - 14} L1.8 ${-len}Z`)} m={w.m} sw={0.7} />{gl(x, <g filter={a.url('glow')}><circle cx={P(-6, -len - 16)[0]} cy={P(-6, -len - 16)[1]} r="2.2" fill={glow} /><circle cx={P(6, -len - 16)[0]} cy={P(6, -len - 16)[1]} r="2.2" fill={glow} /></g>)}</g>
              : st === 4
                ? gl(x, <path d={H(`M0 ${-len + 2} L5 ${-len - 8} L0 ${-len - 22} L-5 ${-len - 8}Z`)} fill={glow} opacity="0.85" stroke={BLK} strokeWidth="0.6" filter={a.url('glow')} />)
                : <g>{[-36, -26, -16, -6].map((yy) => <path key={yy} d={H(`M-3 ${yy} Q0 ${yy - 6} 3 ${yy - 4}`)} stroke={accent(w).c[2]} strokeWidth="1.4" fill="none" />)}{gl(x, <circle cx={tip[0]} cy={tip[1]} r="4" fill={glow} filter={a.url('glow')} />)}</g>
        : st === 1
          ? <g><S a={a} d={ellipse(P(0, -len - 8)[0], P(0, -len - 8)[1], 7, 7)} m={accent(w)} /><S a={a} d={H(`M-1.4 ${-len - 14} L1.4 ${-len - 14} L1.4 ${-len - 18} L4 ${-len - 18} L4 ${-len - 20} L1.4 ${-len - 20} L1.4 ${-len - 24} L-1.4 ${-len - 24} L-1.4 ${-len - 20} L-4 ${-len - 20} L-4 ${-len - 18} L-1.4 ${-len - 18}Z`)} m={accent(w)} sw={0.6} />{gl(x, <circle cx={P(0, -len - 8)[0]} cy={P(0, -len - 8)[1]} r="3" fill={glow} filter={a.url('glow')} />)}</g>
          : st === 2
            ? <g><S a={a} d={H(starD(0, -len - 8, 13, 7, 8))} m={accent(w)} sw={0.7} />{gl(x, <circle cx={P(0, -len - 8)[0]} cy={P(0, -len - 8)[1]} r="4.4" fill={glow} filter={a.url('glow')} />)}</g>
            : st === 3
              ? <g>{[-1, 1].map((sd) => <S key={sd} a={a} d={H(`M0 ${-len - 2} Q${sd * 10} ${-len - 4} ${sd * 16} ${-len - 18} Q${sd * 8} ${-len - 12} ${sd * 2} ${-len - 10}Z`)} m={accent(w)} sw={0.6} />)}{gl(x, <circle cx={P(0, -len - 8)[0]} cy={P(0, -len - 8)[1]} r="3.4" fill={glow} filter={a.url('glow')} />)}</g>
              : st === 4
                ? <g><S a={a} d={H(`M-8 ${-len} L-9 ${-len - 14} L-4 ${-len - 9} L0 ${-len - 16} L4 ${-len - 9} L9 ${-len - 14} L8 ${-len}Z`)} m={accent(w)} /><S a={a} d={H(`M-9 ${-len + 1} L9 ${-len + 1} L9 ${-len - 3} L-9 ${-len - 3}Z`)} m={w.m} sw={0.6} />{[-5, 0, 5].map((dx) => gl(x, <circle key={dx} cx={P(dx, -len - 1)[0]} cy={P(dx, -len - 1)[1]} r="1.4" fill={glow} />))}</g>
                : <g><S a={a} d={H(`M-6 ${-len} L0 ${-len - 22} L6 ${-len}Z`)} m={accent(w)} />{gl(x, <path d={H(`M0 ${-len - 4} L0 ${-len - 18}`)} stroke={glow} strokeWidth="1.4" filter={a.url('glow')} />)}</g>;
  return (
    <g>
      <S a={a} d={H(`M-2.4 10 L2.4 10 L1.8 ${-len} L-1.8 ${-len}Z`)} m={scepter ? accent(w) : t >= 8 ? w.m : tierMat(0)} />
      {[-30, -18, -6].map((yy) => (
        <path key={yy} d={H(`M-2.2 ${yy} L2.2 ${yy - 2}`)} stroke={BLK} strokeWidth="0.7" />
      ))}
      {named ?? (scepter ? (
        <g>
          <S a={a} d={H(`M-8 ${-len} L-10 ${-len - 12} L-4 ${-len - 6} L0 ${-len - 18} L4 ${-len - 6} L10 ${-len - 12} L8 ${-len}Z`)} m={accent(w)} />
          {gl(x, <circle cx={f(0, -len - 6)[0]} cy={f(0, -len - 6)[1]} r={3.4 + Math.min(2, t * 0.15)} fill={glow} filter={a.url('glow')} />)}
          {t >= 6 && <S a={a} d={H(`M-6 ${-len + 6} L6 ${-len + 6} L5 ${-len + 2} L-5 ${-len + 2}Z`)} m={w.m} sw={0.6} />}
        </g>
      ) : (
        <g>
          {t >= 4 && <S a={a} d={H(`M-4 ${-len + 4} Q0 ${-len - 6} 4 ${-len + 4} Q0 ${-len} -4 ${-len + 4}Z`)} m={accent(w)} sw={0.6} />}
          {gl(x, <circle cx={tip[0]} cy={tip[1]} r={3 + Math.min(2.4, t * 0.18)} fill={glow} filter={a.url('glow')} />)}
        </g>
      ))}
      {t >= 9 &&
        x.fx.push(
          <g key="wandspark" className="av-twinkle">
            <path d={spark(tip[0] + 8, tip[1] - 6, 3)} fill={glow} />
            <path d={spark(tip[0] - 7, tip[1] + 4, 2)} fill={glow} />
          </g>,
        ) && null}
    </g>
  );
}

/** a short haft, a chain, and a spiked ball swinging out to the side */
/** a one-handed curved broad blade, held up in the sword hand */
function falchion(x: X, w: G, f: Fn): ReactNode {
  const { a } = x;
  const t = w.t;
  const glow = glowOf(x, w);
  const st = w.style ?? 0;
  const H = (d: string) => xf(d, f);
  const L = 54 + Math.min(10, t * 0.7);
  // spine runs straight on the left; the edge bellies out to the right and sweeps to a clipped point
  const blade =
    st === 1
      ? `M-3.4 -8 L-3.4 ${-L * 0.8} L4 ${-L} L12 ${-L * 0.7} Q14 ${-L * 0.4} 4.4 -8Z` // cleaver
      : st === 2
        ? `M-3.4 -8 Q-6 ${-L * 0.6} 6 ${-L} Q14 ${-L * 0.6} 4.4 -8Z` // scimitar curve
        : st === 3
          ? `M-3.4 -8 L-3.4 ${-L * 0.86} L2 ${-L} L6 ${-L * 0.9} L6 ${-L * 0.82} L10 ${-L * 0.7} L8 ${-L * 0.6} L11 ${-L * 0.5} Q10 ${-L * 0.3} 4.4 -8Z` // notched
          : `M-3.4 -8 L-3.4 ${-L * 0.84} Q2 ${-L * 1.02} 8 ${-L * 0.86} Q12 ${-L * 0.5} 4.4 -8Z`;
  return (
    <g>
      <S a={a} d={H('M-2.4 -4 L2.4 -4 L2.4 10 L-2.4 10Z')} m="leather" fabric="leather" />
      <S a={a} d={H(blade)} m={w.m} />
      <Seam d={H(`M-1 -10 L-1 ${-L * 0.8}`)} w={0.6} op={0.7} />
      <Edge a={a} d={H(`M5 -10 Q10 ${-L * 0.5} 7 ${-L * 0.84}`)} w={0.9} />
      <S a={a} d={H(st === 4 ? 'M-9 -12 Q-12 -6 -8 -4 L8 -4 Q12 -6 9 -12 L6 -7 L-6 -7Z' : 'M-8 -8 L8 -8 L8 -4 L-8 -4Z')} m={t >= 3 ? accent(w) : w.m} sw={0.8} />
      <S a={a} d={ellipse(f(0, 12)[0], f(0, 12)[1], 2.8, 2.8)} m={t >= 3 ? accent(w) : w.m} sw={0.7} />
      {st >= 5 && <path d={emblemD(st, f(2, -L * 0.4)[0], f(2, -L * 0.4)[1], 3.4)} fill={BLK} opacity="0.6" />}
      {t >= 7 && gl(x, <path d={H(`M6 -12 Q10 ${-L * 0.5} 7 ${-L * 0.82}`)} stroke={glow} strokeWidth="1" fill="none" filter={a.url('glow')} />)}
    </g>
  );
}

/** a slim sword with glowing runes down the blade */
function runeblade(x: X, w: G, f: Fn): ReactNode {
  const { a } = x;
  const t = w.t;
  const glow = w.on ? glowOf(x, w) : x.cc;
  const st = w.style ?? 0;
  const H = (d: string) => xf(d, f);
  const L = 58 + Math.min(10, t * 0.7);
  const wd = st === 2 ? 4.6 : 3;
  const blade = st === 3 ? `M${-wd} -8 L${-wd} ${-L * 0.7} L${-wd - 3} ${-L * 0.78} L0 ${-L} L${wd + 3} ${-L * 0.78} L${wd} ${-L * 0.7} L${wd} -8Z` : `M${-wd} -8 L${-wd * 0.8} ${-L * 0.85} L0 ${-L} L${wd * 0.8} ${-L * 0.85} L${wd} -8Z`;
  const runes = Array.from({ length: 4 }, (_, i) => {
    const y = -14 - i * (L * 0.17);
    return `M-1.2 ${f1(y)} L1.2 ${f1(y - 2.4)} M1.2 ${f1(y)} L-1.2 ${f1(y - 2.4)}`;
  }).join(' ');
  const guard = st === 1 ? 'M-12 -12 Q-6 -6 0 -9 Q6 -6 12 -12 L8 -5 L-8 -5Z' : st === 4 ? 'M-6 -4 L-10 -14 L-4 -8 L0 -16 L4 -8 L10 -14 L6 -4Z' : 'M-8 -9 L8 -9 L6 -4 L-6 -4Z';
  return (
    <g>
      <S a={a} d={H('M-2.2 -4 L2.2 -4 L2.2 10 L-2.2 10Z')} m={x.g.weapon.f} fabric />
      <S a={a} d={H(blade)} m={w.m} />
      <path d={H(runes)} stroke={BLK} strokeWidth="1.6" />
      {gl(x, <path d={H(runes)} stroke={glow} strokeWidth="1" filter={a.url('glow')} opacity={t >= 4 ? 1 : 0.6} />)}
      <S a={a} d={H(guard)} m={accent(w)} sw={0.8} />
      <S a={a} d={ellipse(f(0, 12)[0], f(0, 12)[1], 3, 3)} m={accent(w)} sw={0.7} />
      {gl(x, <circle cx={f(0, -6.5)[0]} cy={f(0, -6.5)[1]} r="1.8" fill={glow} filter={a.url('glow')} />)}
      {st >= 5 && gl(x, <path d={emblemD(st, f(0, -L - 8)[0], f(0, -L - 8)[1], 5)} fill={glow} opacity="0.85" filter={a.url('glow')} />)}
    </g>
  );
}

/** a thorny vine lash on a wooden grip */
function thornwhip(x: X, w: G, f: Fn): ReactNode {
  const { a } = x;
  const t = w.t;
  const glow = glowOf(x, w);
  const st = w.style ?? 0;
  const H = (d: string) => xf(d, f);
  const [hx, hy] = f(0, -20);
  const reach = 46 + Math.min(14, t);
  // the lash curls out and down in an S
  const pts: Pt[] = [
    [hx, hy],
    [hx + reach * 0.35, hy - 14],
    [hx + reach * 0.75, hy + 4],
    [hx + reach * 0.6, hy + 36],
    [hx + reach * 0.9, hy + 58],
  ];
  const lash = `M${pts[0][0]} ${pts[0][1]} C${pts[1][0]} ${pts[1][1]} ${pts[2][0]} ${pts[2][1]} ${f1((pts[2][0] + pts[3][0]) / 2)} ${f1((pts[2][1] + pts[3][1]) / 2)} S${pts[4][0] - 10} ${pts[4][1] - 10} ${pts[4][0]} ${pts[4][1]}`;
  const thornAt = [
    [hx + reach * 0.28, hy - 10],
    [hx + reach * 0.6, hy - 6],
    [hx + reach * 0.72, hy + 12],
    [hx + reach * 0.66, hy + 30],
    [hx + reach * 0.74, hy + 46],
  ];
  const vine = st % 2 ? '#7c2d12' : '#3f6212';
  return (
    <g>
      <path d={lash} stroke={BLK} strokeWidth="5" fill="none" strokeLinecap="round" />
      <path d={lash} stroke={vine} strokeWidth="3" fill="none" strokeLinecap="round" />
      <path d={lash} stroke="#fff" strokeWidth="0.7" fill="none" opacity="0.25" mask={a.url('lit')} />
      {thornAt.map(([px, py], i) => (
        <path key={i} d={`M${f1(px - 1.6)} ${f1(py)} L${f1(px + (i % 2 ? 4 : -4))} ${f1(py - 4)} L${f1(px + 1.6)} ${f1(py)}Z`} fill={vine} stroke={BLK} strokeWidth="0.6" />
      ))}
      {[1, 3].map((i) => (
        <path key={'lf' + i} d={`M${f1(thornAt[i][0])} ${f1(thornAt[i][1])} Q${f1(thornAt[i][0] + 6)} ${f1(thornAt[i][1] - 8)} ${f1(thornAt[i][0] + 10)} ${f1(thornAt[i][1] - 2)} Q${f1(thornAt[i][0] + 4)} ${f1(thornAt[i][1] + 2)} ${f1(thornAt[i][0])} ${f1(thornAt[i][1])}Z`} fill="#65a30d" stroke={BLK} strokeWidth="0.5" />
      ))}
      {/* the tip: a bud, a flower or a glowing seed */}
      {st === 2 || st === 6 ? (
        [0, 72, 144, 216, 288].map((d) => <ellipse key={d} cx={pts[4][0]} cy={pts[4][1] - 4} rx="2.2" ry="4" fill="#f9a8d4" stroke={BLK} strokeWidth="0.5" transform={`rotate(${d} ${pts[4][0]} ${pts[4][1]})`} />)
      ) : (
        <path d={`M${pts[4][0] - 3} ${pts[4][1]} Q${pts[4][0]} ${pts[4][1] - 8} ${pts[4][0] + 3} ${pts[4][1]} Q${pts[4][0]} ${pts[4][1] + 4} ${pts[4][0] - 3} ${pts[4][1]}Z`} fill={vine} stroke={BLK} strokeWidth="0.6" />
      )}
      {t >= 6 && gl(x, <circle cx={pts[4][0]} cy={pts[4][1]} r="2.4" fill={glow} filter={a.url('glow')} />)}
      {/* grip */}
      <S a={a} d={H('M-3 10 L3 10 L2.6 -22 L-2.6 -22Z')} m={tierMat(0)} fabric="bark" />
      <path d={H('M-3 -2 L3 -6 M-3 4 L3 0 M-3 -8 L3 -12')} stroke="#3f6212" strokeWidth="1.4" />
      <S a={a} d={H('M-4.4 -20 L4.4 -20 L3.6 -25 L-3.6 -25Z')} m={accent(w)} sw={0.6} />
    </g>
  );
}

/** a long thin thrusting blade with a swept guard */
function rapier(x: X, w: G, f: Fn): ReactNode {
  const { a } = x;
  const t = w.t;
  const glow = glowOf(x, w);
  const st = w.style ?? 0;
  const H = (d: string) => xf(d, f);
  const L = 70 + Math.min(12, t * 0.8);
  const acc = t >= 3 ? accent(w) : w.m;
  // swept hilt: a knuckle bow and rings; a cup hilt for some named ones
  const hilt =
    st === 1 || st === 5
      ? 'M-8 -6 Q-9 4 0 6 Q9 4 8 -6 Q0 -10 -8 -6Z'
      : 'M-9 -6 L9 -6 L9 -4 L-9 -4Z M7 -5 Q12 4 2 12 L1 10 Q9 3 5 -4Z M-6 -5 Q-12 -10 -8 -14 Q-4 -10 -4 -5Z';
  return (
    <g>
      <S a={a} d={H('M-2 -4 L2 -4 L2 10 L-2 10Z')} m="leather" fabric="leather" />
      <S a={a} d={H(`M-1.8 -6 L-1.2 ${-L * 0.9} L0 ${-L} L1.2 ${-L * 0.9} L1.8 -6Z`)} m={w.m} sw={0.9} />
      <Edge a={a} d={H(`M1 -10 L0.6 ${-L * 0.85}`)} w={0.6} />
      <S a={a} d={H(hilt)} m={acc} sw={0.8} />
      {st === 3 || st === 7 ? <S a={a} d={H('M-12 -5 Q-14 -12 -9 -14 L-7 -12 Q-10 -10 -9 -5Z M12 -5 Q14 -12 9 -14 L7 -12 Q10 -10 9 -5Z')} m={acc} sw={0.6} /> : null}
      <S a={a} d={ellipse(f(0, 12)[0], f(0, 12)[1], 2.6, 2.6)} m={acc} sw={0.7} />
      {(st === 1 || st === 5) && <path d={emblemD(st, f(0, 0)[0], f(0, 0)[1], 3.6)} fill={BLK} opacity="0.6" />}
      {t >= 7 && gl(x, <path d={H(`M0 -10 L0 ${-L * 0.9}`)} stroke={glow} strokeWidth="0.9" filter={a.url('glow')} />)}
      {t >= 10 && gl(x, <path d={H(spark(0, -L - 2, 3.4))} fill={glow} filter={a.url('glow')} />)}
    </g>
  );
}

/** a one-handed flanged mace; named ones: spiked ball, crowned knob, star head, bell head */
function mace(x: X, w: G, f: Fn): ReactNode {
  const { a } = x;
  const t = w.t;
  const glow = glowOf(x, w);
  const st = w.style ?? 0;
  const H = (d: string) => xf(d, f);
  const acc = t >= 3 ? accent(w) : w.m;
  const L = 44 + Math.min(8, t * 0.6);
  const c = -L - 12;
  const heads: Record<number, string> = {
    // flanged (plain)
    0: `M-4 ${-L + 2} L-10 ${-L - 2} L-6 ${-L - 6} L-12 ${c} L-6 ${c - 6} L-8 ${c - 12} L0 ${c - 16} L8 ${c - 12} L6 ${c - 6} L12 ${c} L6 ${-L - 6} L10 ${-L - 2} L4 ${-L + 2}Z`,
    // spiked ball
    1: Array.from({ length: 16 }, (_, i) => {
      const an = (i / 16) * Math.PI * 2;
      const r = i % 2 ? 15 : 9;
      return `${i ? 'L' : 'M'}${f1(Math.cos(an) * r)} ${f1(c + Math.sin(an) * r)}`;
    }).join(' ') + 'Z',
    // crowned knob
    2: `M-6 ${-L + 2} Q-12 ${c + 4} -8 ${c - 6} L-10 ${c - 14} L-4 ${c - 9} L0 ${c - 17} L4 ${c - 9} L10 ${c - 14} L8 ${c - 6} Q12 ${c + 4} 6 ${-L + 2}Z`,
    // four-point star head
    3: `M-3 ${-L + 2} L-14 ${c} L-3 ${c - 2} L0 ${c - 16} L3 ${c - 2} L14 ${c} L3 ${-L + 2}Z`,
    // bell head
    4: `M-4 ${-L + 2} Q-12 ${-L} -11 ${c} Q-9 ${c - 12} 0 ${c - 14} Q9 ${c - 12} 11 ${c} Q12 ${-L} 4 ${-L + 2}Z`,
  };
  const hd = heads[st % 5] ?? heads[0];
  return (
    <g>
      <S a={a} d={H(`M-2 10 L2 10 L2.4 ${-L + 4} L-2.4 ${-L + 4}Z`)} m={st % 2 ? tierMat(0) : w.m} sw={0.8} />
      <S a={a} d={H('M-2.6 -6 L2.6 -6 L2.6 8 L-2.6 8Z')} m="leather" fabric="leather" />
      <S a={a} d={H(hd)} m={w.m} sw={0.9} />
      {st % 5 === 0 && <Seam d={H(`M0 ${-L + 2} L0 ${c - 14}`)} w={0.8} />}
      <S a={a} d={H(`M-4 ${-L + 4} L4 ${-L + 4} L4 ${-L} L-4 ${-L}Z`)} m={acc} sw={0.6} />
      {st > 4 && <path d={emblemD(st, f(0, c)[0], f(0, c)[1], 5)} fill={BLK} opacity="0.55" />}
      {t >= 6 && gl(x, <circle cx={f(0, c)[0]} cy={f(0, c)[1]} r="2.6" fill={glow} filter={a.url('glow')} />)}
      {t >= 10 && gl(x, <path d={H(spark(10, c - 14, 3.2))} fill={glow} className="av-twinkle" />)}
    </g>
  );
}

/** a staff with a hook at the top and a lantern hanging from it */
function lanternstaff(x: X, w: G, hx: number, hy: number): ReactNode {
  const { a } = x;
  const t = w.t;
  const glow = w.on ? glowOf(x, w) : x.cc;
  const st = w.style ?? 0;
  const top = hy - 150 - Math.min(10, t);
  const lx = hx + 20;
  const ly = top + 22;
  const lw = 11 + Math.min(3, t * 0.25);
  const cage = st % 4;
  return (
    <g>
      {pole(x, w, hx, top, tierMat(0))}
      <S a={a} d={`M${hx - 3} ${top + 2} Q${hx - 2} ${top - 16} ${hx + 12} ${top - 16} Q${lx + 4} ${top - 14} ${lx + 2} ${top - 2} L${lx - 1} ${top - 2} Q${lx} ${top - 11} ${hx + 12} ${top - 11} Q${hx + 2} ${top - 11} ${hx + 3} ${top + 2}Z`} m={w.m} sw={0.8} />
      <path d={`M${lx} ${top - 2} L${lx} ${ly - lw - 4}`} stroke={BLK} strokeWidth="1" />
      {gl(x, <circle cx={lx} cy={ly} r={lw + 8} fill={glow} opacity="0.2" filter={a.url('glow')} />)}
      <S a={a} d={cage === 1 ? `M${lx - lw} ${ly - lw} L${lx + lw} ${ly - lw} L${lx + lw * 0.6} ${ly + lw} L${lx - lw * 0.6} ${ly + lw}Z` : cage === 2 ? `M${lx} ${ly - lw - 3} L${lx + lw} ${ly} L${lx} ${ly + lw + 3} L${lx - lw} ${ly}Z` : `M${lx - lw * 0.8} ${ly - lw} L${lx + lw * 0.8} ${ly - lw} L${lx + lw * 0.8} ${ly + lw} L${lx - lw * 0.8} ${ly + lw}Z`} m={w.m} sw={0.8} />
      <path d={cage === 2 ? `M${lx} ${ly - lw + 1} L${lx + lw - 3} ${ly} L${lx} ${ly + lw - 1} L${lx - lw + 3} ${ly}Z` : `M${lx - lw * 0.55} ${ly - lw + 2} L${lx + lw * 0.55} ${ly - lw + 2} L${lx + lw * 0.45} ${ly + lw - 2} L${lx - lw * 0.45} ${ly + lw - 2}Z`} fill={glow} />
      {gl(x, <path d={`M${lx} ${ly - 3} Q${lx + 2.4} ${ly} ${lx} ${ly + 3} Q${lx - 2.4} ${ly} ${lx} ${ly - 3}Z`} fill="#fff" className="av-flicker" filter={a.url('glow')} />)}
      <S a={a} d={`M${lx - lw - 1} ${ly - lw - 4} L${lx + lw + 1} ${ly - lw - 4} L${lx + lw - 1} ${ly - lw} L${lx - lw + 1} ${ly - lw}Z`} m={accent(w)} sw={0.6} />
      {cage === 3 && <path d={`M${lx} ${ly - lw - 4} L${lx} ${ly - lw - 9} M${lx - 4} ${ly + lw} L${lx} ${ly + lw + 6} L${lx + 4} ${ly + lw}`} stroke={accent(w).c[2]} strokeWidth="1.2" fill="none" />}
      {st > 3 && <path d={emblemD(st, hx, top + 30, 5)} fill={glow} opacity="0.6" />}
      {t >= 9 && gl(x, <path d={spark(lx + 14, ly - 10, 3)} fill={glow} className="av-twinkle" />)}
    </g>
  );
}

/** a heavy club studded with fangs */
function fangclub(x: X, w: G, f: Fn): ReactNode {
  const { a } = x;
  const t = w.t;
  const glow = glowOf(x, w);
  const st = w.style ?? 0;
  const H = (d: string) => xf(d, f);
  const L = 58 + Math.min(10, t * 0.7);
  const wood = st % 2 ? ({ name: 'bonec', c: ['#3b3226', '#a8a08a', '#ece4cf', '#ffffff'], tex: 'hammer', band: 0 } as Material) : tierMat(0);
  const n = 3 + (st % 3);
  return (
    <g>
      {Array.from({ length: n }, (_, i) => {
        const y = -L * 0.5 - (i * L * 0.42) / n;
        const w0 = 5 + (i / n) * 4;
        return <S key={i} a={a} d={H(`M${-w0} ${f1(y)} L${-w0 - 7} ${f1(y - 3)} L${-w0} ${f1(y - 5)}Z M${w0} ${f1(y - 2)} L${w0 + 7} ${f1(y - 6)} L${w0} ${f1(y - 7)}Z`)} m={{ name: 'fang', c: ['#3b3226', '#cfc6ad', '#f5efdf', '#ffffff'], tex: 'hammer', band: 0 }} sw={0.5} />;
      })}
      <S a={a} d={H(`M-2.6 10 L2.6 10 L5 ${-L * 0.4} Q10 ${-L * 0.8} 8 ${-L} Q0 ${-L - 8} -8 ${-L} Q-10 ${-L * 0.8} -5 ${-L * 0.4}Z`)} m={wood} sw={0.9} />
      <S a={a} d={H('M-2.8 -4 L2.8 -4 L2.8 8 L-2.8 8Z')} m="leather" fabric="leather" />
      {st >= 4 && <path d={H(`M-5 ${-L * 0.45} L5 ${-L * 0.5} M-6 ${-L * 0.6} L6 ${-L * 0.65}`)} stroke="#3f2a17" strokeWidth="1.4" />}
      {t >= 5 && <path d={emblemD((st || t) % 8 + 1, f(0, -L * 0.78)[0], f(0, -L * 0.78)[1], 4.4)} fill={BLK} opacity="0.5" />}
      {t >= 7 && gl(x, <path d={H(`M0 ${-L * 0.5} L0 ${-L * 0.95}`)} stroke={glow} strokeWidth="1" filter={a.url('glow')} />)}
    </g>
  );
}

/** a throwing axe */
function tomahawk(x: X, w: G, f: Fn): ReactNode {
  const { a } = x;
  const t = w.t;
  const glow = glowOf(x, w);
  const st = w.style ?? 0;
  const H = (d: string) => xf(d, f);
  const L = 46 + Math.min(8, t * 0.5);
  const heads: Record<number, string> = {
    0: `M1.6 ${-L + 12} L13 ${-L + 4} Q18 ${-L + 12} 15 ${-L + 22} L1.6 ${-L + 18}Z`,
    1: `M1.6 ${-L + 10} Q10 ${-L + 2} 18 ${-L + 2} Q14 ${-L + 14} 18 ${-L + 26} Q10 ${-L + 24} 1.6 ${-L + 20}Z`,
    2: `M1.6 ${-L + 12} L16 ${-L + 6} L12 ${-L + 15} L16 ${-L + 24} L1.6 ${-L + 18}Z`,
    3: `M1.6 ${-L + 12} Q8 ${-L + 4} 14 ${-L + 8} Q20 ${-L + 15} 14 ${-L + 22} Q8 ${-L + 26} 1.6 ${-L + 18}Z`,
  };
  return (
    <g>
      <S a={a} d={H(`M-1.8 10 L1.8 10 L1.6 ${-L} L-1.6 ${-L}Z`)} m={tierMat(0)} sw={0.8} />
      <S a={a} d={H(heads[st % 4])} m={w.m} sw={0.9} />
      <Edge a={a} d={H(`M14 ${-L + 6} Q17 ${-L + 13} 15 ${-L + 20}`)} w={0.8} />
      <S a={a} d={H(st % 2 ? `M-1.6 ${-L + 12} L-9 ${-L + 15} L-1.6 ${-L + 18}Z` : `M-1.6 ${-L + 12} Q-6 ${-L + 15} -1.6 ${-L + 18}Z`)} m={w.m} sw={0.7} />
      <S a={a} d={H('M-2.2 -4 L2.2 -4 L2.2 8 L-2.2 8Z')} m="leather" fabric="leather" />
      {st >= 2 && (
        <g>
          <path d={H(`M-1.6 ${-L + 22} Q-6 ${-L + 28} -5 ${-L + 36}`)} stroke="#3f2a17" strokeWidth="0.8" fill="none" />
          <path d={H(`M-5 ${-L + 34} Q-9 ${-L + 40} -5 ${-L + 46} Q-3 ${-L + 40} -5 ${-L + 34}Z`)} fill={x.g.weapon.f.c[2]} stroke={BLK} strokeWidth="0.4" />
        </g>
      )}
      {t >= 7 && gl(x, <path d={H(`M13 ${-L + 6} Q17 ${-L + 13} 14 ${-L + 20}`)} stroke={glow} strokeWidth="1" fill="none" filter={a.url('glow')} />)}
    </g>
  );
}

function flail(x: X, w: G, f: Fn): ReactNode {
  const { a } = x;
  const t = w.t;
  const glow = glowOf(x, w);
  const st = w.style ?? 0;
  const H = (d: string) => xf(d, f);
  const end = f(0, -40);
  const ball: Pt = [end[0] + 8, end[1] + 34];
  const r = 9 + Math.min(4, t * 0.3);
  const n = st === 2 ? 6 : 9;
  let spikes = '';
  for (let i = 0; i < n * 2; i++) {
    const an = (i / (n * 2)) * Math.PI * 2;
    const rr = i % 2 ? r : r * (st === 2 ? 1.6 : 1.35);
    spikes += `${i ? 'L' : 'M'}${f1(ball[0] + Math.cos(an) * rr)} ${f1(ball[1] + Math.sin(an) * rr)} `;
  }
  const links = 6;
  return (
    <g>
      <S a={a} d={H('M-2.8 10 L2.8 10 L2.4 -38 L-2.4 -38Z')} m={t >= 8 ? w.m : tierMat(0)} fabric={t >= 8 ? undefined : 'bark'} />
      <S a={a} d={H('M-4 -36 L4 -36 L3.4 -42 L-3.4 -42Z')} m={accent(w)} sw={0.6} />
      {Array.from({ length: links }, (_, i) => {
        const u = (i + 0.5) / links;
        const px = end[0] + (ball[0] - end[0]) * u;
        const py = end[1] + (ball[1] - end[1]) * u;
        const pxx = px + Math.sin(u * Math.PI) * 5;
        return <ellipse key={i} cx={f1(pxx)} cy={f1(py)} rx="1.5" ry="2.4" fill="none" stroke={tierMat(9).c[2]} strokeWidth="1.3" transform={`rotate(${i % 2 ? 30 : -30} ${f1(pxx)} ${f1(py)})`} />;
      })}
      {st === 3 ? (
        // a caged lantern head
        <g>
          <S a={a} d={ellipse(ball[0], ball[1], r * 0.7, r * 0.9)} m={accent(w)} sw={0.8} />
          {gl(x, <ellipse cx={ball[0]} cy={ball[1]} rx={r * 0.45} ry={r * 0.6} fill={glow} filter={a.url('glow')} />)}
          <path d={`M${ball[0]} ${ball[1] - r} L${ball[0]} ${ball[1] + r} M${ball[0] - r * 0.7} ${ball[1]} Q${ball[0]} ${ball[1] - r * 0.3} ${ball[0] + r * 0.7} ${ball[1]} M${ball[0] - r * 0.6} ${ball[1] + r * 0.5} Q${ball[0]} ${ball[1] + r * 0.2} ${ball[0] + r * 0.6} ${ball[1] + r * 0.5}`} stroke={w.m.c[1]} strokeWidth="1.6" fill="none" />
        </g>
      ) : st === 4 ? (
        // a skull head
        <g>
          <S a={a} d={`M${ball[0] - r} ${ball[1]} Q${ball[0] - r} ${ball[1] - r * 1.1} ${ball[0]} ${ball[1] - r * 1.1} Q${ball[0] + r} ${ball[1] - r * 1.1} ${ball[0] + r} ${ball[1]} L${ball[0] + r * 0.6} ${ball[1] + r * 0.5} L${ball[0] + r * 0.6} ${ball[1] + r} L${ball[0] - r * 0.6} ${ball[1] + r} L${ball[0] - r * 0.6} ${ball[1] + r * 0.5}Z`} m={{ name: 'bonef', c: ['#3b3226', '#a8a08a', '#ece4cf', '#ffffff'], tex: 'hammer', band: 0 }} />
          <path d={`${ellipse(ball[0] - r * 0.4, ball[1] - r * 0.1, r * 0.25, r * 0.3)} ${ellipse(ball[0] + r * 0.4, ball[1] - r * 0.1, r * 0.25, r * 0.3)}`} fill={BLK} />
          {gl(x, <path d={`${ellipse(ball[0] - r * 0.4, ball[1] - r * 0.1, r * 0.12, r * 0.12)} ${ellipse(ball[0] + r * 0.4, ball[1] - r * 0.1, r * 0.12, r * 0.12)}`} fill={glow} filter={a.url('glow')} />)}
          <path d={`M${ball[0] - r * 0.3} ${ball[1] + r * 0.6} L${ball[0] - r * 0.3} ${ball[1] + r} M${ball[0]} ${ball[1] + r * 0.6} L${ball[0]} ${ball[1] + r} M${ball[0] + r * 0.3} ${ball[1] + r * 0.6} L${ball[0] + r * 0.3} ${ball[1] + r}`} stroke={BLK} strokeWidth="0.8" />
        </g>
      ) : st === 5 ? (
        // twin balls on forked chains
        <g>
          <S a={a} d={spikes + 'Z'} m={w.m} />
          <S a={a} d={ellipse(ball[0], ball[1], r * 0.8, r * 0.8)} m={w.m} sw={0.8} />
          <path d={`M${end[0]} ${end[1]} Q${end[0] - 10} ${end[1] + 16} ${ball[0] - 16} ${ball[1] + 4}`} stroke={tierMat(9).c[2]} strokeWidth="1.3" strokeDasharray="2 1.4" fill="none" />
          <S a={a} d={ellipse(ball[0] - 18, ball[1] + 6, r * 0.6, r * 0.6)} m={w.m} sw={0.8} />
        </g>
      ) : st === 6 ? (
        // a star-shaped head
        <S a={a} d={Array.from({ length: 10 }, (_, i) => {
          const an = (i / 10) * Math.PI * 2 - Math.PI / 2;
          const rr = i % 2 ? r * 0.6 : r * 1.5;
          return `${i ? 'L' : 'M'}${f1(ball[0] + Math.cos(an) * rr)} ${f1(ball[1] + Math.sin(an) * rr)}`;
        }).join(' ') + 'Z'} m={w.m} />
      ) : (
        <g>
          <S a={a} d={spikes + 'Z'} m={w.m} />
          <S a={a} d={ellipse(ball[0], ball[1], r * 0.8, r * 0.8)} m={st === 7 ? accent(w) : w.m} sw={0.8} />
          {st === 7 && <path d={emblemD(7, ball[0], ball[1], r * 0.55)} fill={BLK} opacity="0.6" />}
          {st === 8 && [0, 1, 2].map((i) => <path key={i} d={`M${ball[0] - r * 0.8} ${ball[1] - r * 0.4 + i * r * 0.4} L${ball[0] + r * 0.8} ${ball[1] - r * 0.4 + i * r * 0.4}`} stroke={accent(w).c[2]} strokeWidth="1.4" />)}
        </g>
      )}
      {t >= 7 && gl(x, <circle cx={ball[0]} cy={ball[1]} r="2.6" fill={glow} filter={a.url('glow')} />)}
    </g>
  );
}
/** an orb floating over an open hand, ringed by runes */
function orbFocus(x: X, w: G, hx: number, hy: number): ReactNode {
  const { a } = x;
  const t = w.t;
  const glow = w.on ? glowOf(x, w) : x.cc;
  const st = w.style ?? 0;
  const cx = hx + 10;
  const cy = hy - 34;
  const r = 12 + Math.min(4, t * 0.3);
  return (
    <g>
      {gl(x, <circle cx={cx} cy={cy} r={r + 6} fill={glow} opacity="0.18" filter={a.url('glow')} />)}
      <circle cx={cx} cy={cy} r={r} fill={glow} opacity="0.85" stroke={BLK} strokeWidth="0.8" />
      <circle cx={cx - r * 0.35} cy={cy - r * 0.35} r={r * 0.32} fill="#fff" opacity="0.75" />
      <path d={`M${cx - r * 0.7} ${cy + r * 0.2} Q${cx} ${cy + r * 0.7} ${cx + r * 0.7} ${cy + r * 0.2}`} stroke="#fff" strokeWidth="0.8" fill="none" opacity="0.5" />
      {/* the ring that holds it */}
      <path d={ellipse(cx, cy, r + 5, (r + 5) * 0.32)} fill="none" stroke={accent(w).c[2]} strokeWidth={t >= 6 ? 1.8 : 1.2} transform={`rotate(-18 ${cx} ${cy})`} />
      {(t >= 4 || st) && [0, 2.1, 4.2].map((an) => gl(x, <circle key={an} cx={f1(cx + Math.cos(an + (st ?? 0)) * (r + 5))} cy={f1(cy + Math.sin(an + (st ?? 0)) * (r + 5) * 0.32)} r="1.8" fill={glow} filter={a.url('glow')} />))}
      {/* named orbs: caged, crescent cradle, twin moons, a faceted gem, an eye, double ring, talons, a galaxy */}
      {st === 1 && <path d={`M${cx} ${cy - r} Q${cx + r * 0.9} ${cy} ${cx} ${cy + r} M${cx} ${cy - r} Q${cx - r * 0.9} ${cy} ${cx} ${cy + r} M${cx - r} ${cy} L${cx + r} ${cy}`} stroke={accent(w).c[2]} strokeWidth="1.6" fill="none" />}
      {st === 2 && <S a={a} d={`M${cx - r - 4} ${cy - 2} Q${cx - r - 2} ${cy + r + 8} ${cx + 4} ${cy + r + 5} Q${cx + r + 6} ${cy + r} ${cx + r + 5} ${cy + 2} Q${cx + r - 2} ${cy + r - 2} ${cx} ${cy + r + 1} Q${cx - r} ${cy + r} ${cx - r - 4} ${cy - 2}Z`} m={accent(w)} sw={0.8} />}
      {st === 3 && [0, 1].map((i) => <circle key={i} cx={cx + (i ? 1 : -1) * (r + 8)} cy={cy + (i ? 4 : -6)} r="3.4" fill={glow} stroke={BLK} strokeWidth="0.6" />)}
      {st === 4 && <S a={a} d={`M${cx} ${cy - r - 4} L${cx + r} ${cy - 3} L${cx + r * 0.6} ${cy + r} L${cx - r * 0.6} ${cy + r} L${cx - r} ${cy - 3}Z`} m={{ name: 'orbgem' + glow.slice(1), c: ['#05040a', glow, glow, '#ffffff'], tex: 'crystal', band: 0 }} sw={0.8} />}
      {st === 4 && <path d={`M${cx} ${cy - r - 4} L${cx} ${cy + r} M${cx - r} ${cy - 3} L${cx + r} ${cy - 3}`} stroke="#fff" strokeWidth="0.6" opacity="0.5" />}
      {st === 5 && <path d={`M${cx - r * 0.8} ${cy} Q${cx} ${cy - r * 0.6} ${cx + r * 0.8} ${cy} Q${cx} ${cy + r * 0.6} ${cx - r * 0.8} ${cy}Z`} fill="#fff" stroke={BLK} strokeWidth="0.7" />}
      {st === 5 && <circle cx={cx} cy={cy} r={r * 0.28} fill={BLK} />}
      {st === 6 && <path d={ellipse(cx, cy, r + 9, (r + 9) * 0.3)} fill="none" stroke={accent(w).c[2]} strokeWidth="1.2" transform={`rotate(24 ${cx} ${cy})`} />}
      {st === 7 && [-1, 0, 1].map((i) => <S key={i} a={a} d={`M${cx + i * 6} ${cy + r + 8} Q${cx + i * 10} ${cy + r * 0.6} ${cx + i * 10} ${cy - 2} Q${cx + i * 7} ${cy + r * 0.6} ${cx + i * 4} ${cy + r + 6}Z`} m={accent(w)} sw={0.6} />)}
      {st === 8 && <path d={`M${cx} ${cy} Q${cx + r * 0.6} ${cy - r * 0.2} ${cx + r * 0.4} ${cy + r * 0.5} Q${cx - r * 0.2} ${cy + r * 0.9} ${cx - r * 0.7} ${cy + r * 0.2} M${cx} ${cy} Q${cx - r * 0.6} ${cy + r * 0.2} ${cx - r * 0.4} ${cy - r * 0.5} Q${cx + r * 0.2} ${cy - r * 0.9} ${cx + r * 0.7} ${cy - r * 0.2}`} stroke="#fff" strokeWidth="1.2" fill="none" opacity="0.7" />}
      {st && st !== 5 && st !== 8 && st !== 4 && <path d={emblemD(st, cx, cy, r * 0.5)} fill="#fff" opacity="0.5" />}
      {t >= 9 && gl(x, <path d={spark(cx + r + 8, cy - r, 3)} fill={glow} className="av-twinkle" />)}
    </g>
  );
}
/** a tall pole with a long curved blade */
function scythe(x: X, w: G, hx: number, hy: number): ReactNode {
  const { a } = x;
  const t = w.t;
  const glow = glowOf(x, w);
  const st = w.style ?? 0;
  const top = hy - 140 - Math.min(10, t);
  const L = 46 + Math.min(14, t) + (st === 3 ? 10 : 0);
  const blade =
    st === 1 // twin blades
      ? `M${hx} ${top + 4} Q${hx + L * 0.6} ${top - 16} ${hx + L} ${top + 8} Q${hx + L * 0.6} ${top - 2} ${hx} ${top + 12}Z M${hx} ${top + 4} Q${hx + L * 0.5} ${top - 12} ${hx + L * 0.8} ${top + 6} Q${hx + L * 0.5} ${top - 2} ${hx} ${top + 12}Z`
      : st === 2 // serrated
        ? `M${hx} ${top} Q${hx + L * 0.6} ${top - 20} ${hx + L} ${top + 10} L${hx + L * 0.8} ${top + 4} L${hx + L * 0.7} ${top + 8} L${hx + L * 0.55} ${top + 2} L${hx + L * 0.45} ${top + 7} L${hx + L * 0.3} ${top + 2} Q${hx + L * 0.15} ${top + 4} ${hx} ${top + 10}Z`
        : st === 5 // a hooked tip that curls back
          ? `M${hx} ${top} Q${hx + L * 0.6} ${top - 22} ${hx + L} ${top + 4} Q${hx + L + 4} ${top + 16} ${hx + L - 8} ${top + 18} Q${hx + L - 4} ${top + 8} ${hx + L * 0.7} ${top + 2} Q${hx + L * 0.4} ${top - 2} ${hx} ${top + 10}Z`
          : st === 6 // a broad crescent
            ? `M${hx} ${top - 4} Q${hx + L * 0.5} ${top - 30} ${hx + L} ${top + 14} Q${hx + L * 0.55} ${top - 6} ${hx} ${top + 14}Z`
            : st === 7 // a bone blade with notches along the spine
              ? `M${hx} ${top} L${hx + L * 0.2} ${top - 8} L${hx + L * 0.25} ${top - 4} L${hx + L * 0.45} ${top - 12} L${hx + L * 0.5} ${top - 7} L${hx + L * 0.7} ${top - 10} L${hx + L * 0.75} ${top - 4} L${hx + L} ${top + 10} Q${hx + L * 0.6} ${top - 4} ${hx} ${top + 10}Z`
              : st === 8 // a wavy flame blade
                ? `M${hx} ${top} Q${hx + L * 0.2} ${top - 14} ${hx + L * 0.35} ${top - 8} Q${hx + L * 0.5} ${top - 20} ${hx + L * 0.65} ${top - 10} Q${hx + L * 0.85} ${top - 16} ${hx + L} ${top + 10} Q${hx + L * 0.6} ${top - 4} ${hx} ${top + 10}Z`
                : `M${hx} ${top} Q${hx + L * 0.6} ${top - 20} ${hx + L} ${top + 10} Q${hx + L * 0.6} ${top - 4} ${hx} ${top + 10}Z`;
  const bladeMat = st === 7 ? ({ name: 'bones', c: ['#3b3226', '#a8a08a', '#ece4cf', '#ffffff'], tex: 'hammer', band: 0 } as Material) : w.m;
  return (
    <g>
      {pole(x, w, hx, top - 6, st === 4 ? w.m : tierMat(0), true)}
      {st === 5 && <S a={a} d={`M${hx} ${top + 4} L${hx - 14} ${top - 8} L${hx - 2} ${top + 12}Z`} m={w.m} sw={0.7} />}
      {st === 4 && <path d={`M${hx - 2} ${top + 20} Q${hx - 8} ${top + 40} ${hx + 6} ${top + 60} Q${hx - 8} ${top + 80} ${hx + 4} ${top + 100}`} stroke="#3f6212" strokeWidth="1.6" fill="none" />}
      <S a={a} d={blade} m={bladeMat} />
      <Edge a={a} d={`M${hx + 4} ${top - 2} Q${hx + L * 0.6} ${top - 18} ${hx + L + 2} ${top + 8}`} w={1} />
      <S a={a} d={`M${hx - 4} ${top - 2} L${hx + 4} ${top - 2} L${hx + 4} ${top + 14} L${hx - 4} ${top + 14}Z`} m={accent(w)} sw={0.7} />
      {t >= 6 && gl(x, <path d={`M${hx + 6} ${top + 4} Q${hx + L * 0.6} ${top - 12} ${hx + L + 6} ${top + 8}`} stroke={glow} strokeWidth="1" fill="none" filter={a.url('glow')} />)}
      {t >= 9 && [0, 1, 2].map((i) => <path key={i} d={`M${hx - 3} ${top + 20 + i * 8} Q${hx - 9} ${top + 22 + i * 8} ${hx - 11} ${top + 28 + i * 8}`} stroke="#65a30d" strokeWidth="1.4" fill="none" />)}
    </g>
  );
}
/** a bladed throwing ring held at the hip */
function chakram(x: X, w: G, hx: number, hy: number): ReactNode {
  const { a } = x;
  const t = w.t;
  const glow = glowOf(x, w);
  const st = w.style ?? 0;
  const cx = hx + 6;
  const cy = hy - 10;
  const R = 15 + Math.min(4, t * 0.3);
  const n = st === 2 ? 4 : st === 3 ? 12 : 8;
  let outer = '';
  for (let i = 0; i < n; i++) {
    const a0 = (i / n) * Math.PI * 2;
    const a1 = a0 + (Math.PI * 2) / n;
    const tipR = R + (st === 2 ? 9 : 5);
    outer += `${i ? 'L' : 'M'}${f1(cx + Math.cos(a0) * R)} ${f1(cy + Math.sin(a0) * R)} Q${f1(cx + Math.cos(a0 + 0.25) * tipR)} ${f1(cy + Math.sin(a0 + 0.25) * tipR)} ${f1(cx + Math.cos(a1) * tipR)} ${f1(cy + Math.sin(a1) * tipR)} L${f1(cx + Math.cos(a1) * R)} ${f1(cy + Math.sin(a1) * R)} `;
  }
  const hole = R * 0.62;
  return (
    <g>
      <path d={`${outer}Z M${cx + hole} ${cy} A${hole} ${hole} 0 1 0 ${cx - hole} ${cy} A${hole} ${hole} 0 1 0 ${cx + hole} ${cy}Z`} fill={a.url('m-' + w.m.name)} fillRule="evenodd" stroke={BLK} strokeWidth="1" />
      <path d={`M${cx + hole} ${cy} A${hole} ${hole} 0 1 0 ${cx - hole} ${cy} A${hole} ${hole} 0 1 0 ${cx + hole} ${cy}Z`} fill="none" stroke={accent(w).c[2]} strokeWidth="1.6" />
      {/* named rings: crescent hooks, a sunburst, an inner ring, a spoked hub, a star */}
      {st === 1 && [0, 1].map((i) => <S key={'cr' + i} a={a} d={`M${cx + (i ? -1 : 1) * (R + 2)} ${cy} Q${cx + (i ? -1 : 1) * (R + 14)} ${cy + (i ? 1 : -1) * 4} ${cx + (i ? -1 : 1) * (R + 10)} ${cy + (i ? 1 : -1) * 16} Q${cx + (i ? -1 : 1) * (R + 8)} ${cy + (i ? 1 : -1) * 6} ${cx + (i ? -1 : 1) * (R - 1)} ${cy + (i ? -1 : 1) * 3}Z`} m={w.m} sw={0.8} />)}
      {st === 4 && Array.from({ length: 12 }, (_, i) => {
        const an = (i / 12) * Math.PI * 2;
        return gl(x, <path key={'ray' + i} d={`M${f1(cx + Math.cos(an) * (R + 6))} ${f1(cy + Math.sin(an) * (R + 6))} L${f1(cx + Math.cos(an) * (R + 11))} ${f1(cy + Math.sin(an) * (R + 11))}`} stroke={glow} strokeWidth="1.4" filter={a.url('glow')} />);
      })}
      {st === 5 && <path d={`M${cx + hole * 0.6} ${cy} A${hole * 0.6} ${hole * 0.6} 0 1 0 ${cx - hole * 0.6} ${cy} A${hole * 0.6} ${hole * 0.6} 0 1 0 ${cx + hole * 0.6} ${cy}Z`} fill="none" stroke={w.m.c[2]} strokeWidth="2.6" />}
      {st === 6 && <path d={[0, 1, 2, 3].map((i) => { const an = (i / 4) * Math.PI * 2 + 0.4; return `M${f1(cx + Math.cos(an) * hole)} ${f1(cy + Math.sin(an) * hole)} L${f1(cx - Math.cos(an) * hole)} ${f1(cy - Math.sin(an) * hole)}`; }).join(' ')} stroke={w.m.c[1]} strokeWidth="1.6" />}
      {st === 6 && <S a={a} d={ellipse(cx, cy, 3.4, 3.4)} m={accent(w)} sw={0.7} />}
      {st >= 7 && <path d={emblemD(st, cx, cy, hole * 0.7)} fill={accent(w).c[2]} stroke={BLK} strokeWidth="0.5" />}
      <S a={a} d={`M${cx - hole - 1} ${cy - 3} L${cx - hole + 4} ${cy - 3} L${cx - hole + 4} ${cy + 3} L${cx - hole - 1} ${cy + 3}Z`} m="leather" fabric="leather" sw={0.6} />
      {t >= 7 && gl(x, <path d={`M${cx + R} ${cy} A${R} ${R} 0 0 1 ${cx} ${cy + R}`} stroke={glow} strokeWidth="1.2" fill="none" filter={a.url('glow')} />)}
    </g>
  );
}

function sickle(x: X, w: G, f: Fn): ReactNode {
  const { a } = x;
  const t = w.t;
  const glow = glowOf(x, w);
  const H = (d: string) => xf(d, f);
  const r = 22 + Math.min(8, t * 0.6);
  const st = w.style ?? 0;
  // named sickles: twin blades, a serrated edge, a long reaper's hook, a full moon ring
  const blade =
    st === 2
      ? `M-2 -14 Q-${r * 0.2} ${-r * 1.6} ${r} ${-r * 1.4} L${r * 0.8} ${-r * 1.3} L${r * 0.7} ${-r * 1.36} L${r * 0.55} ${-r * 1.24} L${r * 0.45} ${-r * 1.3} L${r * 0.3} ${-r * 1.18} Q${r * 0.1} ${-r * 1.1} 2.4 -12Z`
      : st === 3
        ? `M-2 -14 Q-${r * 0.4} ${-r * 1.9} ${r * 1.4} ${-r * 1.5} Q${r * 0.2} ${-r * 1.4} 2.4 -12Z`
        : `M-2 -14 Q-${r * 0.2} ${-r * 1.6} ${r} ${-r * 1.4} Q${r * 0.2} ${-r * 1.2} 2.4 -12Z`;
  return (
    <g>
      <S a={a} d={H('M-2.6 12 L2.6 12 L2.4 -14 L-2.4 -14Z')} m={tierMat(0)} fabric="bark" />
      {st === 1 && <S a={a} d={H(`M2 -14 Q${r * 0.2} ${-r * 1.6} ${-r} ${-r * 1.4} Q${-r * 0.2} ${-r * 1.2} -2.4 -12Z`)} m={w.m} />}
      {st === 4 && <path d={H(`M0 -14 Q${-r * 0.9} ${-r * 0.9} 0 ${-r * 1.7}`)} stroke={accent(w).c[2]} strokeWidth="2.2" fill="none" />}
      <S a={a} d={H(blade)} m={w.m} />
      <Edge a={a} d={H(`M${r * 0.2} ${-r * 1.42} Q${r * 0.6} ${-r * 1.5} ${r - 2} ${-r * 1.4}`)} w={1} />
      <S a={a} d={H('M-4 -16 L4 -16 L4 -10 L-4 -10Z')} m={accent(w)} sw={0.7} />
      {t >= 5 && gl(x, <path d={H(`M2 -16 Q${-r * 0.1} ${-r * 1.4} ${r * 0.7} ${-r * 1.35}`)} stroke={glow} strokeWidth="0.9" fill="none" filter={a.url('glow')} />)}
    </g>
  );
}

function claws(x: X, w: G, f: Fn): ReactNode {
  const { a } = x;
  const t = w.t;
  const glow = glowOf(x, w);
  const H = (d: string) => xf(d, f);
  const st = w.style ?? 0;
  const len = 26 + Math.min(12, t) + (st === 2 ? 8 : 0);
  // named claws: four talons, long hooks, saw-backed, twin great blades
  const xs = st === 1 ? [-6, -2, 2, 6] : st === 4 ? [-3, 3] : [-4, 0, 4];
  const hook = st === 2 ? 12 : 6;
  const bw = st === 4 ? 2.8 : 1.6;
  return (
    <g>
      {xs.map((dx, i) => (
        <S key={i} a={a} d={H(st === 3 ? `M${dx - 1.6} -4 L${dx + 1.6} -4 Q${dx + 3} ${-len * 0.6} ${dx + hook} ${-len} L${dx + 1} ${-len * 0.8} L${dx + 2} ${-len * 0.7} L${dx - 0.5} ${-len * 0.6} L${dx + 0.5} ${-len * 0.5} L${dx - 1.6} ${-len * 0.4}Z` : `M${dx - bw} -4 L${dx + bw} -4 Q${dx + 3} ${-len * 0.6} ${dx + hook} ${-len} Q${dx} ${-len * 0.6} ${dx - bw} -4Z`)} m={w.m} sw={0.8} />
      ))}
      <S a={a} d={H('M-7 -6 L7 -6 L7 2 L-7 2Z')} m={accent(w)} sw={0.8} />
      {t >= 7 && gl(x, <path d={H(`M4 -8 Q5 ${-len * 0.6} 9 ${-len + 2}`)} stroke={glow} strokeWidth="0.8" fill="none" filter={a.url('glow')} />)}
    </g>
  );
}

function crossbow(x: X, w: G): ReactNode {
  const { a, j } = x;
  const t = w.t;
  const glow = glowOf(x, w);
  const f = frame(j.hR[0], j.hR[1], 1, -78);
  const H = (d: string) => xf(d, f);
  const sh: Material = t >= 8 ? w.m : tierMat(0);
  const span = 34 + Math.min(10, t);
  const st = w.style ?? 0;
  // named crossbows: recurve prod, double prod, a beast-head stock, a repeating magazine, a bladed prod
  const prod =
    st === 1
      ? `M-2 -50 Q${-span * 0.5} -42 ${-span * 0.85} -46 Q${-span} -50 ${-span} -40 L${-span - 3} -42 Q${-span - 2} -54 ${-span * 0.8} -52 Q${-span * 0.5} -52 -2 -56Z M2 -50 Q${span * 0.5} -42 ${span * 0.85} -46 Q${span} -50 ${span} -40 L${span + 3} -42 Q${span + 2} -54 ${span * 0.8} -52 Q${span * 0.5} -52 2 -56Z`
      : st === 5
        ? `M-2 -50 Q${-span * 0.5} -44 ${-span} -36 L${-span - 6} -30 L${-span - 2} -40 Q${-span * 0.5} -50 -2 -56Z M2 -50 Q${span * 0.5} -44 ${span} -36 L${span + 6} -30 L${span + 2} -40 Q${span * 0.5} -50 2 -56Z`
        : `M-2 -50 Q${-span * 0.5} -44 ${-span} -36 L${-span} -40 Q${-span * 0.5} -50 -2 -56Z M2 -50 Q${span * 0.5} -44 ${span} -36 L${span} -40 Q${span * 0.5} -50 2 -56Z`;
  return (
    <g>
      {/* stock along the forearm, prod at the front (pointing left/down) */}
      <S a={a} d={H('M-4 14 L4 14 L4 -56 L-4 -56Z')} m={sh} fabric={t >= 8 ? undefined : 'bark'} />
      {st === 2 && <S a={a} d={H(`M-2 -38 Q${-span * 0.4} -34 ${-span * 0.8} -26 L${-span * 0.8} -30 Q${-span * 0.4} -38 -2 -42Z M2 -38 Q${span * 0.4} -34 ${span * 0.8} -26 L${span * 0.8} -30 Q${span * 0.4} -38 2 -42Z`)} m={w.m} sw={0.8} />}
      {st === 4 && <S a={a} d={H('M-7 -44 L7 -44 L7 -22 L-7 -22Z')} m={accent(w)} sw={0.8} />}
      {st === 4 && <path d={H('M-5 -40 L5 -40 M-5 -35 L5 -35 M-5 -30 L5 -30 M-5 -25 L5 -25')} stroke={BLK} strokeWidth="0.8" />}
      <S a={a} d={H(prod)} m={w.m} />
      {st === 3 && <S a={a} d={H('M-5 -56 Q-8 -64 -4 -70 L0 -66 L4 -70 Q8 -64 5 -56Z')} m={accent(w)} sw={0.8} />}
      {st === 3 && gl(x, <path d={H('M-3 -64 L-1 -63 M3 -64 L1 -63')} stroke={glow} strokeWidth="1.2" filter={a.url('glow')} />)}
      {st >= 6 && <path d={emblemD(st, f(0, -8)[0], f(0, -8)[1], 5)} fill={accent(w).c[2]} stroke={BLK} strokeWidth="0.5" />}
      <path d={H(`M${-span} -38 L0 -20 L${span} -38`)} stroke="#d6cbb2" strokeWidth="0.7" fill="none" />
      <S a={a} d={H('M-1.4 -20 L1.4 -20 L1 -62 L0 -66 L-1 -62Z')} m={tierMat(3)} sw={0.6} />
      <S a={a} d={H('M-5 -6 L5 -6 L5 2 L-5 2Z')} m={accent(w)} sw={0.7} />
      {t >= 7 && gl(x, <circle cx={f(0, -64)[0]} cy={f(0, -64)[1]} r="2.2" fill={glow} filter={a.url('glow')} />)}
    </g>
  );
}

// ============================================================================================
// the weapon in the hero's hands
// ============================================================================================
export function weapon(x: X): ReactNode {
  const w = x.g.weapon;
  const { j, art } = x;
  if (!w.on && x.k === 'none') return null;
  const hy = j.hR[1];
  switch (art) {
    case 'greatsword':
      return x.grip === 'planted' ? greatsword(x, w, (j.hL[1] + j.hR[1]) / 2) : null;
    case 'axe':
      return axe(x, w, (j.hL[1] + j.hR[1]) / 2);
    case 'hammer':
      return hammer(x, w, (j.hL[1] + j.hR[1]) / 2);
    case 'spear':
      return spear(x, w, j.hR[0], hy);
    case 'staff':
      return staff(x, w, j.hR[0], hy);
    case 'crystalstaff':
      return crystalstaff(x, w, j.hR[0], hy);
    case 'livingstaff':
      return livingstaff(x, w, j.hR[0], hy);
    case 'totem':
      return totem(x, w, j.hR[0], hy);
    case 'bow':
      return bow(x, w, j.hR[0], hy);
    case 'wand':
      return wand(x, w, frame(j.hR[0], hy, 1, 24), false);
    case 'scepter':
      return wand(x, w, frame(j.hR[0], hy, 1, 24), true);
    case 'sickle':
      return sickle(x, w, frame(j.hR[0], hy, 1, 30));
    case 'dagger':
      return bladeAt(x, w, frame(j.hR[0], hy, 1, 38), 34 + Math.min(8, w.t * 0.6), 3.6, 'dagger');
    case 'shortsword':
      return bladeAt(x, w, frame(j.hR[0], hy, 1, 30), 56 + Math.min(10, w.t * 0.7), 4.2, 'short');
    case 'claws':
      return claws(x, w, frame(j.hR[0], hy, 1, 70));
    case 'crossbow':
      return crossbow(x, w);
    case 'flail':
      return flail(x, w, frame(j.hR[0], hy, 1, 62));
    case 'orb':
      return orbFocus(x, w, j.hR[0], hy);
    case 'scythe':
      return scythe(x, w, j.hR[0], hy);
    case 'chakram':
      return chakram(x, w, j.hR[0], hy);
    case 'falchion':
      return falchion(x, w, frame(j.hR[0], hy, 1, 58));
    case 'runeblade':
      return runeblade(x, w, frame(j.hR[0], hy, 1, 20));
    case 'thornwhip':
      return thornwhip(x, w, frame(j.hR[0], hy, 1, 30));
    case 'rapier':
      return rapier(x, w, frame(j.hR[0], hy, 1, 34));
    case 'mace':
      return mace(x, w, frame(j.hR[0], hy, 1, 30));
    case 'lanternstaff':
      return lanternstaff(x, w, j.hR[0], hy);
    case 'fangclub':
      return fangclub(x, w, frame(j.hR[0], hy, 1, 28));
    case 'tomahawk':
      return tomahawk(x, w, frame(j.hR[0], hy, 1, 32));
  }
  return null;
}

/** pieces worn on the back (quiver) */
export function backGear(x: X): ReactNode {
  if (x.art === 'bow') return quiver(x);
  return null;
}

// ============================================================================================
// off-hands
// ============================================================================================
/** heraldic devices for named shields, centered on (cx, cy), about r across */

export function offhand(x: X): ReactNode {
  const { a, j, k } = x;
  const s = x.g.shield;
  const t = s.t;
  const glow = glowOf(x, s);
  if (k === 'mage') {
    const [bx, by] = [j.hL[0] - 2, j.hL[1] - 30];
    if (!s.on) {
      // a spell flame in the raised palm
      x.fx.push(
        <g key="flame" className="av-flicker" style={{ transformOrigin: `${j.hL[0]}px ${j.hL[1] - 8}px` }}>
          <path d={`M${j.hL[0]} ${j.hL[1] - 26} Q${j.hL[0] + 8} ${j.hL[1] - 14} ${j.hL[0] + 4} ${j.hL[1] - 6} Q${j.hL[0]} ${j.hL[1] - 2} ${j.hL[0] - 4} ${j.hL[1] - 6} Q${j.hL[0] - 8} ${j.hL[1] - 14} ${j.hL[0]} ${j.hL[1] - 26}Z`} fill={x.cc} opacity="0.85" filter="url(#fxglow)" />
          <path d={`M${j.hL[0]} ${j.hL[1] - 18} Q${j.hL[0] + 3} ${j.hL[1] - 11} ${j.hL[0]} ${j.hL[1] - 7} Q${j.hL[0] - 3} ${j.hL[1] - 11} ${j.hL[0]} ${j.hL[1] - 18}Z`} fill="#fff" opacity="0.85" />
        </g>,
      );
      return null;
    }
    // named off-hands of other forms: a scroll, a clasped tome, a rune slab, a chained tome, loose pages, a skull grimoire
    const mst = s.style ?? 0;
    if ([1, 3, 4, 5, 7, 8].includes(mst)) {
      x.fx.push(
        <g key="bookglow" className="av-pulse">
          <ellipse cx={bx} cy={by + 12} rx="26" ry="18" fill={glow} opacity="0.18" filter="url(#fxsoft)" />
        </g>,
      );
      const closed = `M${bx - 15} ${by - 8} L${bx + 15} ${by - 8} L${bx + 15} ${by + 26} L${bx - 15} ${by + 26}Z`;
      const page = (dx: number, dy: number, rot: number, i: number) => (
        <g key={i} transform={`rotate(${rot} ${bx + dx} ${by + dy})`}>
          <path d={`M${bx + dx - 9} ${by + dy - 12} L${bx + dx + 9} ${by + dy - 12} L${bx + dx + 9} ${by + dy + 12} L${bx + dx - 9} ${by + dy + 12}Z`} fill="#f4ecd8" stroke={BLK} strokeWidth="0.6" />
          <path d={`M${bx + dx - 6} ${by + dy - 6} L${bx + dx + 6} ${by + dy - 6} M${bx + dx - 6} ${by + dy - 2} L${bx + dx + 6} ${by + dy - 2} M${bx + dx - 6} ${by + dy + 2} L${bx + dx + 4} ${by + dy + 2}`} stroke={t >= 5 ? glow : '#5b4a6b'} strokeWidth="0.8" />
        </g>
      );
      const node =
        mst === 1 ? (
          <g>
            <path d={`M${bx - 20} ${by - 2} L${bx + 20} ${by - 2} L${bx + 20} ${by + 22} L${bx - 20} ${by + 22}Z`} fill="#f4ecd8" stroke={BLK} strokeWidth="0.7" />
            {[-1, 1].map((sd) => <S key={sd} a={a} d={`M${bx + sd * 20 - 3} ${by - 6} L${bx + sd * 20 + 3} ${by - 6} L${bx + sd * 20 + 3} ${by + 26} L${bx + sd * 20 - 3} ${by + 26}Z`} m={s.f} fabric="leather" sw={0.7} />)}
            <g stroke={t >= 5 ? glow : '#5b4a6b'} strokeWidth="0.8">{[0, 1, 2, 3].map((i) => <path key={i} d={`M${bx - 13} ${by + 3 + i * 5} L${bx + 13} ${by + 3 + i * 5}`} />)}</g>
          </g>
        ) : mst === 3 || mst === 8 ? (
          <g>
            <S a={a} d={closed} m={s.f} fabric="leather" />
            <path d={`M${bx - 13} ${by - 6} L${bx - 13} ${by + 24}`} stroke={BLK} strokeWidth="1.2" opacity="0.5" />
            <S a={a} d={`M${bx + 12} ${by + 4} L${bx + 19} ${by + 4} L${bx + 19} ${by + 14} L${bx + 12} ${by + 14}Z`} m={s.m} sw={0.6} />
            {mst === 3 ? (
              <g>
                <S a={a} d={`M${bx} ${by - 2} L${bx + 8} ${by + 9} L${bx} ${by + 20} L${bx - 8} ${by + 9}Z`} m={s.m} sw={0.7} />
                {gl(x, <circle cx={bx} cy={by + 9} r="2.6" fill={glow} filter={a.url('glow')} />)}
              </g>
            ) : (
              <g>
                <path d={`M${bx - 7} ${by + 8} Q${bx - 7} ${by - 2} ${bx} ${by - 2} Q${bx + 7} ${by - 2} ${bx + 7} ${by + 8} L${bx + 4} ${by + 12} L${bx + 4} ${by + 15} L${bx - 4} ${by + 15} L${bx - 4} ${by + 12}Z`} fill="#ece4cf" stroke={BLK} strokeWidth="0.6" />
                {gl(x, <g filter={a.url('glow')}><circle cx={bx - 2.8} cy={by + 6} r="1.6" fill={glow} /><circle cx={bx + 2.8} cy={by + 6} r="1.6" fill={glow} /></g>)}
              </g>
            )}
          </g>
        ) : mst === 4 ? (
          <g>
            <path d={`M${bx - 13} ${by - 4} L${bx} ${by - 12} L${bx + 13} ${by - 4} L${bx + 11} ${by + 24} L${bx - 11} ${by + 24}Z`} fill={mix(glow, '#1e1b2e', 0.55)} stroke={BLK} strokeWidth="0.8" />
            {gl(x, <path d={`M${bx - 5} ${by} L${bx + 5} ${by} M${bx} ${by} L${bx} ${by + 16} M${bx - 6} ${by + 10} L${bx + 6} ${by + 14}`} stroke={glow} strokeWidth="1.4" fill="none" filter={a.url('glow')} />)}
          </g>
        ) : mst === 5 ? (
          <g>
            <S a={a} d={closed} m={s.f} fabric="leather" />
            <path d={`M${bx - 17} ${by - 2} L${bx + 17} ${by + 18} M${bx + 17} ${by - 2} L${bx - 17} ${by + 18}`} stroke="#9ca3af" strokeWidth="2.4" strokeDasharray="3 1.4" />
            <S a={a} d={`M${bx - 4} ${by + 4} L${bx + 4} ${by + 4} L${bx + 4} ${by + 13} L${bx - 4} ${by + 13}Z`} m={s.m} sw={0.6} />
          </g>
        ) : (
          <g>{[page(-12, 6, -18, 0), page(0, 0, 4, 1), page(12, 8, 20, 2)]}</g>
        );
      return (
        <g>
          {node}
          {t >= 6 && gl(x, <path d={spark(bx + 14, by - 14, 4)} fill={glow} filter={a.url('glow')} />)}
        </g>
      );
    }
    // an open book floating above the palm
    const cover = `M${bx - 22} ${by - 4} L${bx} ${by} L${bx + 22} ${by - 4} L${bx + 22} ${by + 22} L${bx} ${by + 26} L${bx - 22} ${by + 22}Z`;
    x.fx.push(
      <g key="bookglow" className="av-pulse">
        <ellipse cx={bx} cy={by + 12} rx="26" ry="18" fill={glow} opacity="0.18" filter="url(#fxsoft)" />
      </g>,
    );
    return (
      <g>
        <S a={a} d={cover} m={s.f} fabric="leather" />
        <path d={`M${bx - 20} ${by - 6} L${bx} ${by - 2} L${bx} ${by + 22} L${bx - 20} ${by + 18}Z`} fill="#e8dfc8" stroke={BLK} strokeWidth="0.6" />
        <path d={`M${bx + 20} ${by - 6} L${bx} ${by - 2} L${bx} ${by + 22} L${bx + 20} ${by + 18}Z`} fill="#f4ecd8" stroke={BLK} strokeWidth="0.6" />
        <path d={`M${bx} ${by - 2} L${bx} ${by + 22}`} stroke={BLK} strokeWidth="1" />
        <g stroke={t >= 5 ? glow : '#5b4a6b'} strokeWidth="0.8" opacity="0.9">
          {[0, 1, 2, 3].map((i) => (
            <path key={i} d={`M${bx - 17} ${by + i * 4} L${bx - 4} ${by + 2 + i * 4} M${bx + 4} ${by + 2 + i * 4} L${bx + 17} ${by + i * 4}`} />
          ))}
        </g>
        {t >= 3 && <S a={a} d={`M${bx - 23} ${by - 5} L${bx - 18} ${by - 4} L${bx - 18} ${by + 1} L${bx - 23} ${by}Z M${bx + 23} ${by - 5} L${bx + 18} ${by - 4} L${bx + 18} ${by + 1} L${bx + 23} ${by}Z`} m={s.m} sw={0.6} />}
        {t >= 6 && gl(x, <path d={spark(bx + 10, by - 12, 4)} fill={glow} filter={a.url('glow')} />)}
        {t >= 9 && gl(x, <path d={`M${bx - 14} ${by - 16} L${bx - 10} ${by - 22} L${bx - 6} ${by - 16} M${bx + 2} ${by - 24} L${bx + 2} ${by - 16}`} stroke={glow} strokeWidth="1" fill="none" filter={a.url('glow')} />)}
        {/* named tomes: their sigil rises off the pages */}
        {s.style ? gl(x, <path d={emblemD(s.style, bx, by - 18, 8)} fill={glow} opacity="0.9" filter={a.url('glow')} />) : null}
      </g>
    );
  }
  if (k === 'druid') {
    if (!s.on) return null;
    const [ox, oy] = [j.hL[0] - 6, j.hL[1] - 22];
    const r = 7 + Math.min(4, t * 0.3);
    const c = glow;
    const st = s.style ?? 0;
    if (st >= 1 && st <= 6) {
      // named druid charms: crescent, blossom, acorn, caged geode, lantern, feather fetish
      const K = BLK;
      const node =
        st === 1 ? (
          <g>
            <circle cx={ox} cy={oy} r={r + 7} fill={c} opacity="0.2" filter="url(#fxsoft)" />
            <path d={`M${ox + r * 0.3} ${oy - r * 1.2} Q${ox - r * 1.5} ${oy - r} ${ox - r * 0.9} ${oy + r * 0.7} Q${ox - r * 0.2} ${oy + r * 1.4} ${ox + r * 0.9} ${oy + r * 0.8} Q${ox - r * 0.4} ${oy + r * 0.6} ${ox - r * 0.4} ${oy - r * 0.1} Q${ox - r * 0.3} ${oy - r * 0.8} ${ox + r * 0.3} ${oy - r * 1.2}Z`} fill={c} stroke={K} strokeWidth="0.8" />
          </g>
        ) : st === 2 ? (
          <g>
            {[0, 72, 144, 216, 288].map((d) => (
              <ellipse key={d} cx={ox} cy={oy - r * 0.8} rx={r * 0.45} ry={r * 0.8} fill={mix(c, '#ffffff', 0.35)} stroke={K} strokeWidth="0.6" transform={`rotate(${d} ${ox} ${oy})`} />
            ))}
            <circle cx={ox} cy={oy} r={r * 0.45} fill="#fde047" stroke={K} strokeWidth="0.6" />
          </g>
        ) : st === 3 ? (
          <g>
            <path d={`M${ox - r} ${oy - r * 0.2} Q${ox - r} ${oy + r * 1.3} ${ox} ${oy + r * 1.4} Q${ox + r} ${oy + r * 1.3} ${ox + r} ${oy - r * 0.2}Z`} fill={c} stroke={K} strokeWidth="0.8" />
            <path d={`M${ox - r * 1.15} ${oy - r * 0.1} Q${ox} ${oy - r * 1.3} ${ox + r * 1.15} ${oy - r * 0.1}Z`} fill="#78350f" stroke={K} strokeWidth="0.8" />
            <path d={`M${ox} ${oy - r * 0.75} L${ox + 2} ${oy - r * 1.3}`} stroke="#78350f" strokeWidth="1.6" />
          </g>
        ) : st === 4 ? (
          <g>
            <path d={`M${ox} ${oy - r} L${ox + r * 0.8} ${oy - r * 0.2} L${ox + r * 0.5} ${oy + r} L${ox - r * 0.5} ${oy + r} L${ox - r * 0.8} ${oy - r * 0.2}Z`} fill={c} stroke={K} strokeWidth="0.8" />
            <path d={`M${ox - r * 1.2} ${oy + r * 1.3} Q${ox - r * 1.4} ${oy - r * 0.4} ${ox - r * 0.2} ${oy - r * 1.3} M${ox + r * 1.2} ${oy + r * 1.3} Q${ox + r * 1.4} ${oy - r * 0.4} ${ox + r * 0.2} ${oy - r * 1.3} M${ox} ${oy + r * 1.4} L${ox} ${oy + r}`} stroke="#5e4428" strokeWidth="2" fill="none" strokeLinecap="round" />
          </g>
        ) : st === 5 ? (
          <g>
            <path d={`M${ox} ${oy - r * 1.9} L${ox} ${oy - r * 1.3}`} stroke="#57534e" strokeWidth="1.2" />
            <path d={`M${ox - r * 0.6} ${oy - r * 1.3} L${ox + r * 0.6} ${oy - r * 1.3} L${ox + r * 0.9} ${oy + r} L${ox - r * 0.9} ${oy + r}Z`} fill="none" stroke="#57534e" strokeWidth="1.4" />
            <ellipse cx={ox} cy={oy} rx={r * 0.65} ry={r * 0.85} fill={c} opacity="0.95" />
            <path d={`M${ox - r} ${oy + r} L${ox + r} ${oy + r} M${ox} ${oy - r * 1.3} L${ox} ${oy + r}`} stroke="#57534e" strokeWidth="1.2" />
          </g>
        ) : (
          <g>
            <circle cx={ox} cy={oy - r * 0.4} r={r * 0.55} fill={c} stroke={K} strokeWidth="0.7" />
            {[-1, 0, 1].map((i) => (
              <path key={i} d={`M${ox + i * 4} ${oy} Q${ox + i * 6 + 2} ${oy + r} ${ox + i * 5} ${oy + r * 2} Q${ox + i * 5 - 2} ${oy + r} ${ox + i * 4} ${oy}Z`} fill={i ? '#e7e5e4' : mix(c, '#ffffff', 0.3)} stroke={K} strokeWidth="0.5" />
            ))}
            <path d={`M${ox} ${oy - r * 1.4} L${ox} ${oy - r * 0.9}`} stroke="#78350f" strokeWidth="1" />
          </g>
        );
      x.fx.push(
        <g key="orb" className="av-bob">
          <circle cx={ox} cy={oy} r={r + 7} fill={c} opacity="0.18" filter="url(#fxsoft)" />
          {node}
        </g>,
      );
      return null;
    }
    x.fx.push(
      <g key="orb" className="av-bob">
        <circle cx={ox} cy={oy} r={r + 7} fill={c} opacity="0.22" filter="url(#fxsoft)" />
        {[0, 120, 240].map((d) => (
          <path key={d} d={`M${ox} ${oy - r - 6} Q${ox + 3} ${oy - r - 10} ${ox + 6} ${oy - r - 6} Q${ox + 3} ${oy - r - 4} ${ox} ${oy - r - 6}Z`} fill="#84cc16" transform={`rotate(${d} ${ox} ${oy})`} />
        ))}
        <circle cx={ox} cy={oy} r={r} fill={c} opacity="0.9" stroke={BLK} strokeWidth="0.8" />
        <path d={`M${ox} ${oy - r * 0.6} Q${ox + r * 0.5} ${oy} ${ox} ${oy + r * 0.6} Q${ox - r * 0.5} ${oy} ${ox} ${oy - r * 0.6}Z`} fill="#ecfccb" opacity="0.8" />
        <circle cx={ox + r * 0.35} cy={oy - r * 0.4} r={r * 0.22} fill="#fff" opacity="0.8" />
        {st ? <path d={emblemD(st, ox, oy, r * 0.55)} fill="#fff" opacity="0.6" /> : null}
      </g>,
    );
    return null;
  }
  if (k === 'rogue') {
    if (!s.on) return null;
    return bladeAt(x, s, frame(j.hL[0], j.hL[1], 1, -160), 30 + Math.min(6, t * 0.5), 3.2, 'dagger');
  }
  // shields
  if (!s.on) return null;
  const leaning = x.grip === 'planted';
  const cx = leaning ? 46 : j.hL[0] - 6;
  const cy = leaning ? 292 : j.hL[1] + 6;
  if (t < 2) {
    // round plank shield with a boss
    const r = 26;
    return (
      <g>
        <S a={a} d={ellipse(cx, cy, r, r)} m={tierMat(0)} />
        {[-14, -5, 4, 13].map((dx) => (
          <Seam key={dx} d={`M${cx + dx} ${cy - Math.sqrt(r * r - dx * dx) + 1} L${cx + dx} ${cy + Math.sqrt(r * r - dx * dx) - 1}`} w={0.8} op={0.8} />
        ))}
        <path d={ellipse(cx, cy, r - 1.5, r - 1.5)} fill="none" stroke={s.m.c[2]} strokeWidth="2.4" />
        <S a={a} d={ellipse(cx, cy, 8, 8)} m={s.m} />
        <Rivets a={a} pts={[[cx, cy - r + 2], [cx + r - 2, cy], [cx, cy + r - 2], [cx - r + 2, cy]]} r={1.2} />
      </g>
    );
  }
  const kite = t >= 4;
  const h = kite ? 112 + Math.min(16, (t - 4) * 2) : 70;
  const wd = kite ? 25 + Math.min(4, t - 4) : 26;
  const top = cy - h * 0.45;
  // named shields keep their own outline: a tall tower, a heater, a spiked round, a pavise, a crescent-topped, a hex, a winged and a scalloped shield
  const sst = s.style ?? 0;
  const SHAPES: Record<number, string> = {
    1: `M${cx - wd - 4} ${top - 4} L${cx + wd + 4} ${top - 4} L${cx + wd + 4} ${top + h - 10} Q${cx} ${top + h + 4} ${cx - wd - 4} ${top + h - 10}Z`,
    2: `M${cx - wd - 2} ${top} L${cx + wd + 2} ${top} Q${cx + wd + 4} ${top + h * 0.55} ${cx} ${top + h * 0.82} Q${cx - wd - 4} ${top + h * 0.55} ${cx - wd - 2} ${top}Z`,
    3: ellipse(cx, top + h * 0.42, wd + 6, wd + 6),
    4: `M${cx - wd} ${top - 6} L${cx - wd * 0.4} ${top} L${cx + wd * 0.4} ${top} L${cx + wd} ${top - 6} L${cx + wd + 2} ${top + h * 0.75} Q${cx} ${top + h * 0.9} ${cx - wd - 2} ${top + h * 0.75}Z`,
    5: `M${cx - wd - 6} ${top - 10} Q${cx} ${top + 14} ${cx + wd + 6} ${top - 10} Q${cx + wd + 4} ${top + h * 0.5} ${cx} ${top + h} Q${cx - wd - 4} ${top + h * 0.5} ${cx - wd - 6} ${top - 10}Z`,
    6: `M${cx} ${top - 8} L${cx + wd + 4} ${top + h * 0.12} L${cx + wd + 4} ${top + h * 0.62} L${cx} ${top + h * 0.85} L${cx - wd - 4} ${top + h * 0.62} L${cx - wd - 4} ${top + h * 0.12}Z`,
    8: `M${cx - wd} ${top} Q${cx - wd * 0.5} ${top - 10} ${cx} ${top} Q${cx + wd * 0.5} ${top - 10} ${cx + wd} ${top} Q${cx + wd + 8} ${top + h * 0.3} ${cx + wd - 2} ${top + h * 0.5} Q${cx + wd + 6} ${top + h * 0.65} ${cx} ${top + h} Q${cx - wd - 6} ${top + h * 0.65} ${cx - wd + 2} ${top + h * 0.5} Q${cx - wd - 8} ${top + h * 0.3} ${cx - wd} ${top}Z`,
  };
  const d =
    SHAPES[sst] ??
    (kite
      ? `M${cx - wd} ${top} Q${cx} ${top - 8} ${cx + wd} ${top} Q${cx + wd + 2} ${top + h * 0.45} ${cx} ${top + h} Q${cx - wd - 2} ${top + h * 0.45} ${cx - wd} ${top}Z`
      : `M${cx - wd} ${top} Q${cx} ${top - 6} ${cx + wd} ${top} L${cx + wd} ${top + h * 0.45} Q${cx + wd} ${top + h * 0.85} ${cx} ${top + h} Q${cx - wd} ${top + h * 0.85} ${cx - wd} ${top + h * 0.45}Z`);
  const inner = sst === 3 ? ellipse(cx, top + h * 0.42, (wd + 6) * 0.84, (wd + 6) * 0.84) : xf(d, (px, py) => [cx + (px - cx) * 0.84, top + h * 0.42 + (py - top - h * 0.42) * 0.88]);
  const acc = accent(s);
  const fieldC = x.g.cape.on ? x.g.cape.f.c[2] : x.rim;
  return (
    <g>
      {sst === 3 &&
        Array.from({ length: 8 }, (_, i) => {
          const an = (i / 8) * Math.PI * 2;
          const R = wd + 6;
          const cy0 = top + h * 0.42;
          return <S key={'sp' + i} a={a} d={`M${f1(cx + Math.cos(an - 0.16) * R)} ${f1(cy0 + Math.sin(an - 0.16) * R)} L${f1(cx + Math.cos(an) * (R + 9))} ${f1(cy0 + Math.sin(an) * (R + 9))} L${f1(cx + Math.cos(an + 0.16) * R)} ${f1(cy0 + Math.sin(an + 0.16) * R)}Z`} m={s.m} sw={0.6} />;
        })}
      {sst === 7 &&
        [-1, 1].map((sd) => <S key={'wg' + sd} a={a} d={`M${cx + sd * (wd - 4)} ${top + 6} Q${cx + sd * (wd + 18)} ${top - 4} ${cx + sd * (wd + 26)} ${top - 22} Q${cx + sd * (wd + 22)} ${top + 2} ${cx + sd * (wd + 14)} ${top + 12} Q${cx + sd * (wd + 20)} ${top + 14} ${cx + sd * (wd + 20)} ${top + 26} Q${cx + sd * (wd + 10)} ${top + 26} ${cx + sd * (wd + 2)} ${top + 34}Z`} m={accent(s)} sw={0.8} />)}
      {t >= 12 &&
        [-1, 1].map((sd) => <S key={sd} a={a} d={`M${cx + sd * (wd - 4)} ${top + 10} Q${cx + sd * (wd + 22)} ${top - 10} ${cx + sd * (wd + 30)} ${top - 30} Q${cx + sd * (wd + 22)} ${top + 10} ${cx + sd * (wd + 4)} ${top + 34}Z`} m={s.m} sw={0.8} />)}
      <S a={a} d={d} m={s.m} sw={1.3} />
      <path d={inner} fill={fieldC} opacity="0.35" />
      <path d={inner} fill="none" stroke={a.url('m-' + acc.name)} strokeWidth="2.2" />
      {/* cross / emblem (named shields carry their own device) */}
      {s.style ? (
        <S a={a} d={emblemD(s.style, cx, top + h * 0.36, kite ? 13 : 11)} m={acc} sw={0.9} />
      ) : (
        <path d={`M${cx} ${top + 10} L${cx} ${top + h - 16} M${cx - wd * 0.6} ${top + h * 0.3} L${cx + wd * 0.6} ${top + h * 0.3}`} stroke={a.url('m-' + acc.name)} strokeWidth={kite ? 4 : 3.4} strokeLinecap="round" />
      )}
      {!SHAPES[sst] && <path d={`M${cx} ${top + 10} L${cx} ${top + h - 16} M${cx - wd * 0.6} ${top + h * 0.3} L${cx + wd * 0.6} ${top + h * 0.3}`} stroke={BLK} strokeWidth="0.6" opacity="0.6" />}
      {!SHAPES[sst] && <Edge a={a} d={`M${cx + wd - 2} ${top + 2} Q${cx + wd} ${top + h * 0.45} ${cx + 4} ${top + h - 4}`} w={1.6} />}
      {!SHAPES[sst] && <Rivets a={a} pts={[[cx - wd + 5, top + 4], [cx + wd - 5, top + 4], [cx, top + h - 7]]} r={1.3} />}
      {t >= 6 && <S a={a} d={ellipse(cx, top + h * 0.3, 4.4, 4.4)} m={acc} />}
      {t >= 7 && gl(x, <circle cx={cx} cy={top + h * 0.3} r="3" fill={glow} filter={a.url('glow')} />)}
      {t >= 8 && !SHAPES[sst] && sst !== 7 &&
        [-1, 1].map((sd) => <S key={sd} a={a} d={`M${cx + sd * (wd - 2)} ${top + 2} L${cx + sd * (wd + 8)} ${top - 10} L${cx + sd * (wd - 8)} ${top - 2}Z`} m={s.m} sw={0.7} />)}
      {t >= 10 && gl(x, <path d={inner} fill="none" stroke={glow} strokeWidth="0.9" filter={a.url('glow')} opacity="0.75" />)}
      {t >= 13 && gl(x, <path d={`M${cx - 10} ${top + 30} L${cx - 4} ${top + 44} L${cx - 9} ${top + 56}`} stroke={glow} strokeWidth="1.1" fill="none" filter={a.url('glow')} />)}
    </g>
  );
}

export { dark };
