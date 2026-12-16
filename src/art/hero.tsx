// The hero's body, clothing and armor, per class and tier. Pieces are plain functions that return SVG
// in absolute canvas coordinates (so the light sweep stays put); glowing bits are also pushed to x.glows
// so they shine through the shadow pass.
import type { ReactNode } from 'react';
import { S, Edge, Seam, Stitch, Rivets, Glow, limb, along, cuff, ellipse, flip, spark, xf, frame, mix, light, dark, litSide, across, f1, tierMat, emblemD, type Art, type Material, type Pt, type Fn } from './kit';
import type { Cls, Grip, Joints } from './pose';

export type VSlot = 'weapon' | 'helmet' | 'armor' | 'shield' | 'boots' | 'cape' | 'gloves' | 'belt' | 'amulet';
/** one worn piece: tier, its metal, its fabric (class look color), glow */
export interface G {
  t: number;
  m: Material;
  f: Material;
  glow?: string;
  on: boolean;
  /** jewel color (amulets) */
  jewel?: string;
  /** named gear shape style 1..8 (0 = plain) */
  style?: number;
}
export interface X {
  a: Art;
  k: Cls;
  j: Joints;
  skin: string;
  hair: string;
  /** 0..1 strength (body width) */
  str: number;
  mw: number;
  g: Record<VSlot, G>;
  art: string;
  grip: Grip;
  rim: string;
  cc: string;
  glows: ReactNode[];
  fx: ReactNode[];
  /** enemies: glowing eyes / visor in this color */
  eye?: string;
  /** townsfolk: force a beard on or off (default: by class) */
  beard?: 'short' | 'long' | false;
}

export const BLK = '#020203';
let gk = 0;
/** register a glowing element to be drawn again above the shadow */
export const gl = (x: X, n: ReactNode) => {
  x.glows.push(<g key={'g' + gk++}>{n}</g>);
  return n;
};
export const glowOf = (x: X, p: G) => p.glow ?? p.m.glow ?? x.cc;
/** a contrasting trim metal for a piece */
export const accent = (p: G) => (p.t >= 8 ? p.m : tierMat(p.t === 6 ? 5 : 6));

const P = (x: number, y: number): Pt => [x, y];
const mid = (a: Pt, b: Pt): Pt => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
const sides = [-1, 1] as const;

// ============================================================================================
// torso outline
// ============================================================================================
export function torsoD(j: Joints, out = 0, bot = 0, waist = 4): string {
  const [nx, ny] = j.neck;
  const [lx, ly] = j.sL;
  const [rx, ry] = j.sR;
  const [hlx, hly] = j.hipL;
  const [hrx, hry] = j.hipR;
  const wy = (ly + hly) / 2 + 12;
  const wl = (lx + hlx) / 2 + waist - out;
  const wr = (rx + hrx) / 2 - waist + out;
  return `M${f1(lx + 6)} ${f1(ly - 8 - out)} Q${f1(nx)} ${f1(ny - 4 - out)} ${f1(rx - 6)} ${f1(ry - 8 - out)} Q${f1(rx + 9 + out)} ${f1(ry - 4)} ${f1(rx + 4 + out)} ${f1(ry + 24)} Q${f1(wr + 2)} ${f1(wy - 14)} ${f1(wr)} ${f1(wy)} Q${f1(hrx + 6 + out)} ${f1(hry - 12)} ${f1(hrx + 7 + out)} ${f1(hry + bot)} L${f1(hlx - 7 - out)} ${f1(hly + bot)} Q${f1(hlx - 6 - out)} ${f1(hly - 12)} ${f1(wl)} ${f1(wy)} Q${f1(wl - 2)} ${f1(wy - 14)} ${f1(lx - 4 - out)} ${f1(ly + 24)} Q${f1(lx - 9 - out)} ${f1(ly - 4)} ${f1(lx + 6)} ${f1(ly - 8 - out)}Z`;
}

// ============================================================================================
// feet & boots
// ============================================================================================
/** a foot seen from the front, toe turned outward (dir -1 = left) */
export function footD(ank: Pt, dir: number, w = 7, len = 12): string {
  const [ax, ay] = ank;
  const d = `M${ax - w} ${ay - 6} L${ax + w} ${ay - 6} L${ax + w + 1} ${ay + 8} Q${ax + w + 1} ${ay + 12} ${ax + w - 3} ${ay + 12} L${ax - w - len + 5} ${ay + 12} Q${ax - w - len} ${ay + 12} ${ax - w - len + 2} ${ay + 6} Q${ax - w - 4} ${ay + 2} ${ax - w} ${ay - 6}Z`;
  return dir < 0 ? d : xf(d, (x, y) => [2 * ax - x, y]);
}

function boots(x: X, side: -1 | 1): ReactNode {
  const base = bootsBase(x, side);
  const st = x.g.boots.on ? x.g.boots.style ?? 0 : 0;
  if (!st) return base;
  return (
    <g>
      {base}
      {bootStyle(x, side, st)}
    </g>
  );
}

/** named boots: ankle wings, spiked tops, fur cuffs, buckles, a shin device, flared tops, chains */
function bootStyle(x: X, side: -1 | 1, st: number): ReactNode {
  const { a, j, k } = x;
  const b = x.g.boots;
  const glow = glowOf(x, b);
  const knee = side < 0 ? j.kL : j.kR;
  const ank = side < 0 ? j.aL : j.aR;
  const [ax, ay] = ank;
  const o = side; // outward
  const acc = accent(b);
  const mage = k === 'mage';
  const top = mage ? ([ax, ay - 2] as Pt) : along(knee, ank, k === 'rogue' ? 0.08 : k === 'druid' ? 0.3 : 0.14);
  switch (st) {
    case 1:
    case 5: // little wings at the ankle
      return (
        <g>
          <S a={a} d={`M${ax + o * 7} ${ay - 2} Q${ax + o * 18} ${ay - 18} ${ax + o * 26} ${ay - 22} Q${ax + o * 20} ${ay - 12} ${ax + o * 22} ${ay - 8} Q${ax + o * 16} ${ay - 6} ${ax + o * 18} ${ay - 1} Q${ax + o * 12} ${ay} ${ax + o * 7} ${ay + 4}Z`} m={st === 5 ? tierMat(14) : acc} sw={0.7} />
          {st === 5 && gl(x, <path d={`M${ax + o * 9} ${ay - 2} Q${ax + o * 18} ${ay - 14} ${ax + o * 24} ${ay - 19}`} stroke={glow} strokeWidth="0.8" fill="none" filter={a.url('glow')} />)}
        </g>
      );
    case 2: // spiked top
      return mage ? null : (
        <g>
          {[-1, 0, 1].map((i) => {
            const p = along(top, ank, 0.04 + Math.abs(i) * 0.05, i * 6);
            return <S key={i} a={a} d={`M${f1(p[0] - 2.4)} ${f1(p[1] + 2)} L${f1(p[0] + i * 3)} ${f1(p[1] - 9)} L${f1(p[0] + 2.4)} ${f1(p[1] + 2)}Z`} m={b.m} sw={0.6} />;
          })}
        </g>
      );
    case 3: // fur cuff
      return <S a={a} d={limb(along(top, ank, mage ? 0 : -0.02), along(top, ank, mage ? 0.2 : 0.12), 12, 11, 0)} m={tierMat(0)} fabric="fur" sw={0.8} />;
    case 4: // buckled straps
      return mage ? null : (
        <g>
          {[0.35, 0.6].map((u) => (
            <g key={u}>
              <S a={a} d={limb(along(top, ank, u), along(top, ank, u + 0.07), 10, 9.6, 0)} m="leather" fabric="leather" sw={0.6} />
              <S a={a} d={ellipse(along(top, ank, u + 0.035, o * 6)[0], along(top, ank, u + 0.035)[1], 2.2, 2.2)} m={acc} sw={0.5} />
            </g>
          ))}
        </g>
      );
    case 6: { // a device on the shin
      const c = mage ? ([ax, ay + 6] as Pt) : along(top, ank, 0.38);
      return <S a={a} d={emblemD(3 + (side > 0 ? 1 : 0), c[0], c[1], mage ? 3.4 : 5.5)} m={acc} sw={0.5} />;
    }
    case 7: // flared top
      return mage ? null : <S a={a} d={`M${f1(top[0] - 10)} ${f1(top[1] + 8)} L${f1(top[0] - 13)} ${f1(top[1] - 6)} Q${f1(top[0])} ${f1(top[1] - 2)} ${f1(top[0] + 13)} ${f1(top[1] - 6)} L${f1(top[0] + 10)} ${f1(top[1] + 8)}Z`} m={k === 'warrior' || k === 'none' ? b.m : b.f} fabric={k === 'warrior' || k === 'none' ? undefined : 'leather'} sw={0.7} />;
    default: // chains around the shin
      return mage ? null : (
        <g>
          {[0.3, 0.5].map((u) => (
            <path key={u} d={across(top, ank, u, 9.6, 3)} stroke={tierMat(9).c[2]} strokeWidth="1.6" strokeDasharray="2.4 1.2" fill="none" />
          ))}
        </g>
      );
  }
}

function bootsBase(x: X, side: -1 | 1): ReactNode {
  const { a, j, k } = x;
  const b = x.g.boots;
  const knee = side < 0 ? j.kL : j.kR;
  const ank = side < 0 ? j.aL : j.aR;
  const t = b.t;
  const glow = glowOf(x, b);
  const mir = (d: string) => (side < 0 ? d : xf(d, (px, py) => [2 * ank[0] - px, py]));
  if (k === 'mage') {
    // pointed slippers peeking from under the robe
    const [ax, ay] = ank;
    const curl = b.on && t >= 5;
    const toe = curl ? `Q${ax - 26} ${ay + 12} ${ax - 25} ${ay + 4} Q${ax - 22} ${ay + 6} ${ax - 20} ${ay + 10}` : `L${ax - 22} ${ay + 11}`;
    const d = mir(`M${ax - 7} ${ay} L${ax + 8} ${ay} L${ax + 9} ${ay + 10} Q${ax + 8} ${ay + 13} ${ax + 3} ${ay + 13} L${ax - 14} ${ay + 13} ${toe} Q${ax - 14} ${ay + 6} ${ax - 7} ${ay}Z`);
    return (
      <g>
        <S a={a} d={d} m={b.f} fabric />
        {b.on && t >= 2 && <Seam d={mir(`M${ax - 6} ${ay + 5} L${ax + 8} ${ay + 5}`)} w={1.6} />}
        {b.on && t >= 2 && <path d={mir(`M${ax - 6} ${ay + 5} L${ax + 8} ${ay + 5}`)} stroke={accent(b).c[2]} strokeWidth="0.9" />}
        {b.on && t >= 8 && gl(x, <circle cx={side < 0 ? ax - 4 : ax + 4} cy={ay + 8} r="1.6" fill={glow} filter={a.url('glow')} />)}
      </g>
    );
  }
  if (k === 'warrior' || k === 'none') {
    if (!b.on) {
      // plain leather boots, shin wraps
      const top = along(knee, ank, 0.45);
      return (
        <g>
          <S a={a} d={limb(top, ank, 8.2, 7.4, 0.02)} m="leather" fabric="leather" />
          <S a={a} d={footD(ank, side, 7.6)} m="leather" />
          {[0.2, 0.45, 0.7].map((tt) => (
            <Seam key={tt} d={across(top, ank, tt, 8)} w={0.8} op={0.8} />
          ))}
          <Edge a={a} d={litSide(top, ank, 7.6)} w={0.8} op={0.6} />
        </g>
      );
    }
    // greaves + sabatons
    const top = along(knee, ank, 0.12);
    const lames = t >= 4 ? 4 : t >= 2 ? 3 : 2;
    return (
      <g>
        <S a={a} d={limb(top, ank, 9.4, 7.6, 0.06)} m={b.m} />
        <Edge a={a} d={litSide(top, ank, 8.6, 0.05, 0.9)} w={1.2} />
        {t >= 3 && <Seam d={`M${f1(top[0])} ${f1(top[1] + 4)} L${f1(ank[0])} ${f1(ank[1] - 4)}`} w={0.9} op={0.8} />}
        <S a={a} d={footD(ank, side, 8.4, 13)} m={b.m} />
        {Array.from({ length: lames }, (_, i) => (
          <Seam key={i} d={mir(`M${ank[0] - 8} ${ank[1] - 3 + i * 3.4} L${ank[0] + 8.5} ${ank[1] - 3 + i * 3.4}`)} w={0.9} />
        ))}
        {t >= 1 && <Rivets a={a} pts={[along(top, ank, 0.08, -7), along(top, ank, 0.08, 7)]} r={1.1} />}
        {t >= 5 && <S a={a} d={limb(along(top, ank, 0.62), along(top, ank, 0.75), 9.8, 9.6, 0)} m={accent(b)} sw={0.8} />}
        {t >= 8 && <S a={a} d={mir(`M${ank[0] - 8} ${ank[1] - 30} L${ank[0] - 17} ${ank[1] - 36} L${ank[0] - 9} ${ank[1] - 22}Z`)} m={b.m} sw={0.8} />}
        {t >= 7 && gl(x, <path d={`M${f1(top[0])} ${f1(top[1] + 10)} L${f1(along(top, ank, 0.6)[0])} ${f1(along(top, ank, 0.6)[1])}`} stroke={glow} strokeWidth="1" filter={a.url('glow')} opacity="0.85" />)}
      </g>
    );
  }
  if (k === 'druid') {
    // rootwalkers: wrapped leather, roots coiling up the shin
    const top = along(knee, ank, 0.3);
    const wraps = [0.15, 0.32, 0.5, 0.68, 0.85];
    const mat = b.on ? b.f : ('leather' as const);
    return (
      <g>
        <S a={a} d={limb(top, ank, 8.4, 7.4, 0.04)} m={mat} fabric="leather" />
        {wraps.map((tt, i) => (
          <path key={i} d={across(top, ank, tt, 8.6, i % 2 ? 2.4 : -2.4)} stroke={i % 2 ? '#0b0805' : '#6a5134'} strokeWidth={i % 2 ? 1 : 1.6} fill="none" opacity="0.9" />
        ))}
        <S a={a} d={footD(ank, side, 7.8, 11)} m={mat} fabric="leather" />
        {b.on && (
          <g>
            <path d={mir(`M${ank[0] - 9} ${ank[1] + 10} Q${ank[0] - 14} ${ank[1] - 10} ${ank[0] - 6} ${ank[1] - 26} Q${ank[0] + 4} ${ank[1] - 40} ${ank[0] + 9} ${ank[1] - 50}`)} stroke="#140c05" strokeWidth="3.4" fill="none" strokeLinecap="round" />
            <path d={mir(`M${ank[0] - 9} ${ank[1] + 10} Q${ank[0] - 14} ${ank[1] - 10} ${ank[0] - 6} ${ank[1] - 26} Q${ank[0] + 4} ${ank[1] - 40} ${ank[0] + 9} ${ank[1] - 50}`)} stroke="#5e4428" strokeWidth="1.8" fill="none" strokeLinecap="round" />
            {t >= 4 && <path d={mir(`M${ank[0] - 6} ${ank[1] - 26} Q${ank[0] - 14} ${ank[1] - 30} ${ank[0] - 16} ${ank[1] - 38} Q${ank[0] - 9} ${ank[1] - 34} ${ank[0] - 6} ${ank[1] - 26}Z`)} fill="#3f6212" stroke={BLK} strokeWidth="0.6" />}
            {t >= 6 && gl(x, <circle cx={side < 0 ? ank[0] - 15 : ank[0] + 15} cy={ank[1] - 37} r="1.8" fill={t >= 10 ? glow : '#f0abfc'} filter={t >= 10 ? a.url('glow') : undefined} />)}
            {t >= 10 && gl(x, <path d={mir(`M${ank[0] - 9} ${ank[1] + 10} Q${ank[0] - 14} ${ank[1] - 10} ${ank[0] - 6} ${ank[1] - 26}`)} stroke={glow} strokeWidth="0.8" fill="none" filter={a.url('glow')} opacity="0.8" />)}
          </g>
        )}
      </g>
    );
  }
  // rogue: soft high boots with folds and straps
  const top = along(knee, ank, 0.05);
  const mat = b.on ? b.f : ('darkleather' as const);
  return (
    <g>
      <S a={a} d={limb(top, ank, 9, 7.4, 0.04)} m={mat} fabric="leather" />
      <S a={a} d={limb(top, along(knee, ank, 0.16), 9.6, 9.2, 0)} m={mat} fabric="leather" />
      <Seam d={across(knee, ank, 0.4, 8.4, 2)} w={0.8} op={0.7} />
      <Seam d={across(knee, ank, 0.62, 8, -2)} w={0.8} op={0.7} />
      <S a={a} d={footD(ank, side, 7.6, 12)} m={mat} fabric="leather" />
      {b.on && t >= 2 && <S a={a} d={limb(along(knee, ank, 0.5), along(knee, ank, 0.56), 9.2, 9, 0)} m="leather" sw={0.7} />}
      {b.on && t >= 2 && <S a={a} d={ellipse(along(knee, ank, 0.53, side * 6)[0], along(knee, ank, 0.53)[1], 2.2, 2)} m={accent(b)} sw={0.6} />}
      {b.on && t >= 6 && <S a={a} d={mir(`M${ank[0] - 15} ${ank[1] + 4} Q${ank[0] - 19} ${ank[1] + 12} ${ank[0] - 12} ${ank[1] + 12} L${ank[0] - 6} ${ank[1] + 12} L${ank[0] - 6} ${ank[1] + 3}Z`)} m={b.m} sw={0.7} />}
      {b.on && t >= 9 && <S a={a} d={mir(`M${ank[0] - 8} ${ank[1] - 50} L${ank[0] - 18} ${ank[1] - 58} L${ank[0] - 10} ${ank[1] - 44}Z`)} m={b.m} sw={0.7} />}
      {b.on && t >= 7 && gl(x, <path d={litSide(top, ank, 7.4, 0.2, 0.7)} stroke={glowOf(x, b)} strokeWidth="0.8" filter={a.url('glow')} opacity="0.7" />)}
    </g>
  );
}

// ============================================================================================
// legs
// ============================================================================================
export function legs(x: X): ReactNode {
  const { a, j, k } = x;
  const ar = x.g.armor;
  const st = ar.on ? (ar.style ?? 0) : 0;
  const parts = legPairs(x);
  if (!(st % 2 === 1 && (k === 'warrior' || k === 'none'))) return parts;
  // named plate: a cloth tabard hangs from the belt between the legs, with the armor's device
  const hy = j.hipL[1] - 2;
  const ky = (j.kL[1] + j.kR[1]) / 2;
  const len = ky - hy + 10;
  const w = 13;
  const hem =
    st === 1 ? `L${120 + w} ${hy + len} L120 ${hy + len - 8} L${120 - w} ${hy + len}` : st === 3 ? `L${120 + w} ${hy + len - 6} L120 ${hy + len + 6} L${120 - w} ${hy + len - 6}` : st === 5 ? `L${120 + w} ${hy + len} Q120 ${hy + len - 10} ${120 - w} ${hy + len}` : `L${120 + w} ${hy + len} L${120 + w * 0.5} ${hy + len - 5} L120 ${hy + len} L${120 - w * 0.5} ${hy + len - 5} L${120 - w} ${hy + len}`;
  return (
    <g>
      {parts}
      <S a={a} d={`M${120 - w + 2} ${hy} L${120 + w - 2} ${hy} L${120 + w} ${hy + len * 0.5} ${hem} L${120 - w} ${hy + len * 0.5}Z`} m={ar.f} fabric />
      <path d={`M${120 - w + 3} ${hy + 4} L${120 + w - 3} ${hy + 4}`} stroke={accent(ar).c[2]} strokeWidth="1.6" />
      <path d={emblemD(st, 120, hy + len * 0.45, 7)} fill={accent(ar).c[2]} stroke={BLK} strokeWidth="0.5" />
      <path d={`M${120 - w + 4} ${hy + 6} L${120 - w + 5} ${hy + len - 4}`} stroke={BLK} strokeWidth="1" opacity="0.35" />
    </g>
  );
}

function legPairs(x: X): ReactNode {
  const { a, j, k, mw } = x;
  const ar = x.g.armor;
  const t = ar.t;
  return sides.map((side) => {
    const hip = side < 0 ? j.hipL : j.hipR;
    const knee = side < 0 ? j.kL : j.kR;
    const ank = side < 0 ? j.aL : j.aR;
    const thigh = limb(hip, knee, 11 * mw, 8.6, 0.14);
    const shin = limb(knee, ank, 8.6, 6.4, 0.16);
    if (k === 'mage') return <g key={side}>{boots(x, side)}</g>;
    if (k === 'warrior' || k === 'none') {
      return (
        <g key={side}>
          <S a={a} d={thigh} m="under" fabric />
          <S a={a} d={shin} m="under" fabric />
          {ar.on && (
            <g>
              <S a={a} d={limb(along(hip, knee, 0.14), along(hip, knee, 0.9), 11.6 * mw, 9.2, 0.1)} m={ar.m} />
              <Edge a={a} d={litSide(hip, knee, 10.4 * mw, 0.2, 0.85)} w={1.3} />
              {t >= 2 && <Seam d={across(hip, knee, 0.5, 10.6 * mw)} w={0.9} />}
              {t >= 4 && <Seam d={across(hip, knee, 0.7, 10 * mw)} w={0.9} />}
              {t >= 5 && <path d={`M${f1(along(hip, knee, 0.25)[0])} ${f1(along(hip, knee, 0.25)[1])} L${f1(along(hip, knee, 0.45)[0])} ${f1(along(hip, knee, 0.45)[1])}`} stroke={accent(ar).c[2]} strokeWidth="1.1" mask={a.url('lit')} />}
            </g>
          )}
          {boots(x, side)}
          {ar.on && <KneeCop x={x} knee={knee} side={side} />}
        </g>
      );
    }
    if (k === 'druid') {
      return (
        <g key={side}>
          <S a={a} d={thigh} m={ar.on ? ar.f : 'leather'} fabric="leather" />
          <S a={a} d={shin} m={ar.on ? ar.f : 'leather'} fabric="leather" />
          {[0.3, 0.55, 0.8].map((tt) => (
            <path key={tt} d={across(hip, knee, tt, 10.4, side * 3)} stroke="#120b05" strokeWidth="1.6" fill="none" />
          ))}
          {ar.on && t >= 3 && <S a={a} d={ellipse(knee[0], knee[1], 8.2, 7)} m="bark" fabric="bark" />}
          {boots(x, side)}
        </g>
      );
    }
    // rogue
    return (
      <g key={side}>
        <S a={a} d={thigh} m="darkleather" fabric="leather" />
        <S a={a} d={shin} m="darkleather" fabric="leather" />
        <Seam d={`M${f1(along(hip, knee, 0.1, side * -2)[0])} ${f1(along(hip, knee, 0.1)[1])} L${f1(along(hip, knee, 0.9, side * -2)[0])} ${f1(along(hip, knee, 0.9)[1])}`} w={0.7} op={0.6} />
        {side < 0 && ar.on && t >= 2 && (
          // thigh sheath with a throwing knife
          <g>
            <S a={a} d={limb(along(hip, knee, 0.35, 4), along(hip, knee, 0.42, 4), 11, 11, 0)} m="leather" sw={0.7} />
            <S a={a} d={limb(along(hip, knee, 0.25, -6), along(hip, knee, 0.62, -6), 3, 2.2, 0)} m="leather" sw={0.7} />
            <S a={a} d={limb(along(hip, knee, 0.14, -6), along(hip, knee, 0.26, -6), 1.4, 1.4, 0)} m={ar.m} sw={0.6} />
          </g>
        )}
        {boots(x, side)}
        {ar.on && (
          <g>
            <S a={a} d={ellipse(knee[0], knee[1] - 1, 8.6, 8)} m={ar.f} fabric="leather" />
            {t >= 4 && <S a={a} d={ellipse(knee[0] + 0.5, knee[1] - 1.5, 4.6, 4.4)} m={ar.m} sw={0.8} />}
            {t >= 8 && <S a={a} d={`M${knee[0] - 2} ${knee[1] - 6} L${knee[0]} ${knee[1] - 17} L${knee[0] + 2} ${knee[1] - 6}Z`} m={ar.m} sw={0.6} />}
          </g>
        )}
      </g>
    );
  });
}

function KneeCop({ x, knee, side }: { x: X; knee: Pt; side: -1 | 1 }) {
  const { a } = x;
  const ar = x.g.armor;
  const t = ar.t;
  const [kx, ky] = knee;
  const wing = `M${kx - 6} ${ky - 6} Q${kx - 18} ${ky - 6} ${kx - 17} ${ky + 6} Q${kx - 12} ${ky + 4} ${kx - 6} ${ky + 6}Z`;
  return (
    <g>
      {t >= 4 && <S a={a} d={side < 0 ? wing : xf(wing, (px, py) => [2 * kx - px, py])} m={ar.m} sw={0.9} />}
      <S a={a} d={ellipse(kx, ky, 8.4, 7.6)} m={ar.m} />
      <S a={a} d={ellipse(kx + 0.6, ky - 0.4, 4.4, 3.8)} m={t >= 6 ? accent(ar) : ar.m} sw={0.8} />
      {t >= 1 && <Rivets a={a} pts={[P(kx - 6, ky), P(kx + 6, ky)]} r={0.9} />}
      {t >= 9 && <S a={a} d={`M${kx - 2.2} ${ky - 5} L${kx} ${ky - 15} L${kx + 2.2} ${ky - 5}Z`} m={ar.m} sw={0.6} />}
      {t >= 10 && gl(x, <circle cx={kx + 0.6} cy={ky - 0.4} r="1.6" fill={glowOf(x, ar)} filter={a.url('glow')} />)}
    </g>
  );
}

// ============================================================================================
// cape (drawn behind everything)
// ============================================================================================
export function cape(x: X): ReactNode {
  const { a, j, k } = x;
  const c = x.g.cape;
  if (!c.on) return null;
  const t = c.t;
  const glow = glowOf(x, c);
  const [lx, ly] = j.sL;
  const [rx, ry] = j.sR;
  const bot = (k === 'rogue' ? 316 : 342) + Math.min(6, t * 0.4);
  const spread = 26 + t * 1.2 + (k === 'mage' ? 6 : 0);
  const L = lx - spread;
  const R = rx + spread;
  // hem: ragged at low tiers, scalloped higher up, leaf-cut for druids
  let hem: string;
  if (k === 'druid') {
    const n = 7;
    hem = Array.from({ length: n }, (_, i) => {
      const x0 = R - ((R - L) * i) / n;
      const x1 = R - ((R - L) * (i + 1)) / n;
      const xm = (x0 + x1) / 2;
      return `Q${f1(x0 - 2)} ${f1(bot + 14)} ${f1(xm)} ${f1(bot + 10 + (i % 2) * 4)} Q${f1(x1 + 2)} ${f1(bot + 14)} ${f1(x1)} ${f1(bot)}`;
    }).join(' ');
  } else if (t < 3 || k === 'rogue') {
    const n = k === 'rogue' ? 9 : 8;
    hem = Array.from({ length: n }, (_, i) => {
      const x1 = R - ((R - L) * (i + 1)) / n;
      const xm = R - ((R - L) * (i + 0.5)) / n;
      const deep = k === 'rogue' ? 18 + ((i * 7) % 5) * 4 : 12;
      return `L${f1(xm)} ${f1(bot + (i % 2 ? deep : deep * 0.4))} L${f1(x1)} ${f1(bot)}`;
    }).join(' ');
  } else if (t < 8) {
    hem = `Q${f1((R + 120) / 2)} ${f1(bot + 8)} 120 ${f1(bot + 4)} Q${f1((L + 120) / 2)} ${f1(bot + 8)} ${f1(L)} ${f1(bot)}`;
  } else {
    const n = 6;
    hem = Array.from({ length: n }, (_, i) => {
      const x1 = R - ((R - L) * (i + 1)) / n;
      const xm = R - ((R - L) * (i + 0.5)) / n;
      return `Q${f1(xm)} ${f1(bot + 22)} ${f1(x1)} ${f1(bot)}`;
    }).join(' ');
  }
  // named capes: swallowtail, feathered, flame-cut, fur-mantled, starry, tattered, tasselled, banded
  const st = c.style ?? 0;
  const zig = (n: number, f: (i: number, xm: number, x1: number) => string) =>
    Array.from({ length: n }, (_, i) => f(i, R - ((R - L) * (i + 0.5)) / n, R - ((R - L) * (i + 1)) / n)).join(' ');
  if (st === 1) hem = `L${f1((R + 120) / 2)} ${f1(bot + 26)} L120 ${f1(bot - 10)} L${f1((L + 120) / 2)} ${f1(bot + 26)} L${f1(L)} ${f1(bot)}`;
  else if (st === 2) hem = zig(7, (_, xm, x1) => `Q${f1(xm + 4)} ${f1(bot + 20)} ${f1(xm)} ${f1(bot + 18)} Q${f1(xm - 2)} ${f1(bot + 6)} ${f1(x1)} ${f1(bot)}`);
  else if (st === 3) hem = zig(6, (i, xm, x1) => `Q${f1(xm + 6)} ${f1(bot + 6)} ${f1(xm + 2)} ${f1(bot + 20 + (i % 2) * 8)} Q${f1(xm - 2)} ${f1(bot + 8)} ${f1(x1)} ${f1(bot)}`);
  else if (st === 6) hem = zig(10, (i, xm, x1) => `L${f1(xm + 2)} ${f1(bot + 6 + ((i * 5) % 4) * 6)} L${f1(xm - 1)} ${f1(bot + 2)} L${f1(x1)} ${f1(bot + ((i * 3) % 3) * 3)}`);
  else if (st === 7) hem = zig(6, (_, xm, x1) => `Q${f1(xm)} ${f1(bot + 14)} ${f1(x1)} ${f1(bot)}`);
  const d = `M${f1(lx + 8)} ${f1(ly - 10)} Q120 ${f1(ly - 18)} ${f1(rx - 8)} ${f1(ry - 10)} Q${f1(R - 4)} ${f1((ry + bot) / 2)} ${f1(R)} ${f1(bot)} ${hem} Q${f1(L + 4)} ${f1((ly + bot) / 2)} ${f1(lx + 8)} ${f1(ly - 10)}Z`;
  const folds = [0.18, 0.36, 0.64, 0.82].map((u) => {
    const xb = L + (R - L) * u;
    const xt = lx + (rx - lx) * u;
    return `M${f1(xt)} ${f1(ly + 10)} Q${f1((xt + xb) / 2 + (u - 0.5) * 10)} ${f1((ly + bot) / 2)} ${f1(xb)} ${f1(bot - 4)}`;
  });
  const trim = t >= 3 && k !== 'rogue';
  return (
    <g>
      {t >= 12 && (k === 'warrior' || k === 'none') && (
        // wing-like flares rising behind the shoulders
        <g>
          {sides.map((s) => {
            const w = `M${120 + s * 22} ${ly - 6} Q${120 + s * 64} ${ly - 60} ${120 + s * 96} ${ly - 70} Q${120 + s * 80} ${ly - 40} ${120 + s * 88} ${ly - 22} Q${120 + s * 70} ${ly - 20} ${120 + s * 50} ${ly + 8}Z`;
            return <S key={s} a={a} d={w} m={c.m} />;
          })}
        </g>
      )}
      <S a={a} d={d} m={c.f} fabric={k === 'druid' ? 'fur' : true} />
      {folds.map((f, i) => (
        <path key={i} d={f} stroke={i < 2 ? '#000' : light(c.f.c[2], 0.2)} strokeWidth={i < 2 ? 3.2 : 1.4} opacity={i < 2 ? 0.45 : 0.4} fill="none" />
      ))}
      {k === 'druid' &&
        Array.from({ length: 6 + Math.min(8, t) }, (_, i) => {
          const u = (i * 0.618) % 1;
          const v = 0.25 + ((i * 0.37) % 0.7);
          const px = L + (R - L) * u;
          const py = ly + (bot - ly) * v;
          return <path key={i} d={`M${f1(px)} ${f1(py)} Q${f1(px + 5)} ${f1(py - 6)} ${f1(px + 9)} ${f1(py)} Q${f1(px + 5)} ${f1(py + 4)} ${f1(px)} ${f1(py)}Z`} fill={i % 3 ? '#3f6212' : '#65a30d'} stroke={BLK} strokeWidth="0.5" opacity="0.9" />;
        })}
      {st === 5 &&
        Array.from({ length: 10 }, (_, i) => {
          const px = L + 8 + (R - L - 16) * ((i * 0.618) % 1);
          const py = ly + 30 + (bot - ly - 40) * ((i * 0.381) % 1);
          return gl(x, <path key={'cs' + i} d={spark(px, py, 2 + (i % 3))} fill={glow} opacity="0.85" />);
        })}
      {st === 7 &&
        Array.from({ length: 7 }, (_, i) => {
          const px = R - ((R - L) * i) / 6;
          return (
            <g key={'ts' + i}>
              <path d={`M${f1(px)} ${f1(bot)} L${f1(px)} ${f1(bot + 10)}`} stroke={accent(c).c[2]} strokeWidth="1" />
              <S a={a} d={`M${f1(px - 2)} ${f1(bot + 9)} L${f1(px + 2)} ${f1(bot + 9)} L${f1(px + 3)} ${f1(bot + 18)} L${f1(px - 3)} ${f1(bot + 18)}Z`} m={accent(c)} sw={0.5} />
            </g>
          );
        })}
      {st === 8 &&
        [0.45, 0.6, 0.75].map((v) => {
          const yy = ly + (bot - ly) * v;
          const w2 = (R - L) / 2 - 4 - (1 - v) * 10;
          return <path key={'bd' + v} d={`M${f1(120 - w2)} ${f1(yy)} Q120 ${f1(yy + 6)} ${f1(120 + w2)} ${f1(yy)}`} stroke={accent(c).c[2]} strokeWidth="2.4" fill="none" opacity="0.8" />;
        })}
      {trim && <path d={`M${f1(L + 3)} ${f1(bot - 6)} ${hem.replace(/(-?\d+\.?\d*) (-?\d+\.?\d*)/g, (_, px, py) => `${px} ${f1(+py - 6)}`)}`} stroke={accent(c).c[2]} strokeWidth="1.6" fill="none" opacity="0.8" />}
      {t >= 6 && k !== 'rogue' && k !== 'druid' && (
        <path d={`M${f1(R - 6)} ${f1(bot - 30)} L${f1(L + 6)} ${f1(bot - 30)}`} stroke={accent(c).c[2]} strokeWidth="1" strokeDasharray="4 3" opacity="0.6" mask={a.url('lit')} />
      )}
      {t >= 9 && k !== 'rogue' && gl(x, <path d={`M${f1(L + 3)} ${f1(bot - 12)} ${hem.replace(/(-?\d+\.?\d*) (-?\d+\.?\d*)/g, (_, px, py) => `${px} ${f1(+py - 12)}`)}`} stroke={glow} strokeWidth="1" fill="none" strokeDasharray="3 2.5" filter={a.url('glow')} opacity="0.6" />)}
      {st === 4 && <S a={a} d={`M${f1(lx - 4)} ${f1(ly - 2)} Q${f1(lx)} ${f1(ly - 20)} 120 ${f1(ly - 18)} Q${f1(rx)} ${f1(ly - 20)} ${f1(rx + 4)} ${f1(ry - 2)} Q${f1(rx - 6)} ${f1(ry + 10)} ${f1(rx - 14)} ${f1(ry + 4)} Q120 ${f1(ly + 2)} ${f1(lx + 14)} ${f1(ly + 4)} Q${f1(lx + 6)} ${f1(ly + 10)} ${f1(lx - 4)} ${f1(ly - 2)}Z`} m={tierMat(0)} fabric="fur" sw={0.9} />}
      {/* clasps at the shoulders */}
      {(k !== 'druid' || st) &&
        sides.map((s) => {
          const p = s < 0 ? j.sL : j.sR;
          return st ? <S key={s} a={a} d={emblemD(st, p[0] - s * 10, p[1] - 6, 5.4)} m={accent(c)} sw={0.6} /> : <S key={s} a={a} d={ellipse(p[0] - s * 10, p[1] - 6, t >= 6 ? 4 : 3, t >= 6 ? 4 : 3)} m={accent(c)} sw={0.8} />;
        })}
    </g>
  );
}

// ============================================================================================
// torso per class
// ============================================================================================
export function torso(x: X): ReactNode {
  const k = x.k;
  const base = k === 'mage' ? robe(x) : k === 'druid' ? hide(x) : k === 'rogue' ? leathers(x) : plate(x);
  const st = x.g.armor.on ? x.g.armor.style ?? 0 : 0;
  if (!st) return base;
  return (
    <g>
      {base}
      {st >= 5 && armorSurface(x)}
      {armorStyle(x, st)}
    </g>
  );
}

/** half the named armors are made differently: scale, quilting, bark plates or wraps over the usual cut */
function armorSurface(x: X): ReactNode {
  const { a, j, k } = x;
  const ar = x.g.armor;
  const sy = j.sL[1];
  const hy = j.hipL[1];
  const id = `${a.u}-surf`;
  const top = sy - 6;
  const bot = k === 'mage' ? hy + 40 : hy - 4;
  const clip = torsoD(j, k === 'mage' ? 6 : 1.5, k === 'mage' ? 40 : -2, 3);
  const L = j.sL[0] - 14;
  const R = j.sR[0] + 14;
  const lines: ReactNode[] = [];
  if (k === 'warrior' || k === 'none') {
    for (let r = 0; (top + r * 6) < bot; r++)
      for (let c = 0; L + c * 8 < R; c++) {
        const px = L + c * 8 + (r % 2 ? 4 : 0);
        const py = top + r * 6;
        lines.push(<path key={`${r}-${c}`} d={`M${f1(px - 4)} ${f1(py)} Q${f1(px)} ${f1(py + 7)} ${f1(px + 4)} ${f1(py)}`} stroke={dark(ar.m.c[1], 0.5)} strokeWidth="0.9" fill="none" />);
      }
  } else if (k === 'mage') {
    for (let i = -10; i < 20; i++) {
      lines.push(<path key={'a' + i} d={`M${L + i * 9} ${top} L${L + i * 9 + (bot - top)} ${bot}`} stroke={accent(ar).c[2]} strokeWidth="0.6" opacity="0.45" />);
      lines.push(<path key={'b' + i} d={`M${L + i * 9} ${top} L${L + i * 9 - (bot - top)} ${bot}`} stroke={accent(ar).c[2]} strokeWidth="0.6" opacity="0.45" />);
    }
  } else if (k === 'druid') {
    const rows = 4;
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < 5; c++) {
        const px = L + 6 + c * ((R - L - 12) / 4) + (r % 2 ? 6 : -2);
        const py = top + 10 + r * ((bot - top - 10) / rows);
        const w = 7 + ((r * 3 + c) % 3);
        lines.push(<path key={`${r}-${c}`} d={`M${f1(px - w)} ${f1(py)} L${f1(px - w * 0.4)} ${f1(py - 6)} L${f1(px + w)} ${f1(py - 4)} L${f1(px + w * 0.8)} ${f1(py + 7)} L${f1(px - w * 0.6)} ${f1(py + 8)}Z`} fill={(r + c) % 2 ? '#7a5a36' : '#6b4f2e'} stroke={BLK} strokeWidth="0.8" opacity="0.85" />, <path key={`${r}-${c}h`} d={`M${f1(px - w * 0.4)} ${f1(py - 5)} L${f1(px + w)} ${f1(py - 3)}`} stroke="#c8a878" strokeWidth="0.8" opacity="0.7" />);
      }
  } else {
    for (let i = 0; i < 7; i++) {
      const y = top + 8 + i * ((bot - top - 8) / 7);
      lines.push(<path key={i} d={`M${L} ${f1(y + (i % 2 ? 6 : -6))} L${R} ${f1(y + (i % 2 ? -6 : 6))}`} stroke={dark(ar.f.c[1], 0.5)} strokeWidth="3.2" opacity="0.75" />);
      lines.push(<path key={'h' + i} d={`M${L} ${f1(y + (i % 2 ? 4.6 : -7.4))} L${R} ${f1(y + (i % 2 ? -7.4 : 4.6))}`} stroke={light(ar.f.c[2], 0.2)} strokeWidth="0.7" opacity="0.5" />);
    }
  }
  return (
    <g>
      <clipPath id={id}>
        <path d={clip} />
      </clipPath>
      <g clipPath={`url(#${id})`}>{lines}</g>
    </g>
  );
}

/** named body armor: a device on the chest, and a feature that fits the armor's kind */
function armorStyle(x: X, st: number): ReactNode {
  const { a, j, k } = x;
  const ar = x.g.armor;
  const acc = accent(ar);
  const glow = glowOf(x, ar);
  const [nx, ny] = j.neck;
  const sy = j.sL[1];
  const hy = j.hipL[1];
  const hl = j.hipL[0];
  const hr = j.hipR[0];
  const sL = j.sL[0];
  const sR = j.sR[0];
  const feat = ((st - 1) % 4) + 1;
  const cy = k === 'mage' ? sy + 46 : sy + 42;
  const dev = emblemD(st, 120, cy, k === 'warrior' || k === 'none' ? 10 : 8.5);
  const sash = `M${sL + 2} ${sy - 4} L${sL + 14} ${sy - 8} L${hr + 6} ${hy - 6} L${hr - 6} ${hy + 2}Z`;
  const out: ReactNode[] = [];
  if (k === 'mage') {
    if (feat === 1) out.push(<S key="f" a={a} d={sash} m={acc} sw={0.8} />);
    if (feat === 2)
      out.push(
        ...[-1, 1].map((sd) => <S key={'stole' + sd} a={a} d={`M${120 + sd * 8} ${ny + 2} L${120 + sd * 16} ${ny + 2} L${120 + sd * 15} ${hy + 40} L${120 + sd * 11} ${hy + 46} L${120 + sd * 7} ${hy + 40}Z`} m={acc} sw={0.8} />),
        ...[0, 1, 2, 3].map((i) => gl(x, <path key={'rn' + i} d={`M${125} ${sy + 50 + i * 18} l3 -4 l3 4 M${109} ${sy + 50 + i * 18} l3 -4 l3 4`} stroke={glow} strokeWidth="0.9" fill="none" filter={a.url('glow')} />)),
      );
    if (feat === 3) out.push(<S key="f" a={a} d={`M${nx - 16} ${ny} L${nx - 30} ${ny - 34} Q${nx - 12} ${ny - 18} ${nx} ${ny - 4} Q${nx + 12} ${ny - 18} ${nx + 30} ${ny - 34} L${nx + 16} ${ny}Z`} m={ar.f} fabric sw={0.9} />);
    if (feat === 4) out.push(...[[100, sy + 60], [140, sy + 80], [104, hy + 30], [138, hy + 10], [112, hy + 60], [132, hy + 70]].map(([px, py], i) => gl(x, <path key={'st' + i} d={spark(px, py, 2.6)} fill={glow} opacity="0.9" />)));
    out.push(<path key="dev" d={dev} fill="none" stroke={acc.c[2]} strokeWidth="1.3" />);
  } else if (k === 'druid') {
    if (feat === 1) out.push(...Array.from({ length: 7 }, (_, i) => { const u = (i - 3) / 3; const px = nx + u * 16; const py = ny + 8 + (1 - u * u) * 8; return <path key={'tooth' + i} d={`M${f1(px - 1.8)} ${f1(py)} L${f1(px)} ${f1(py + 8)} L${f1(px + 1.8)} ${f1(py)}Z`} fill="#f5f5f4" stroke={BLK} strokeWidth="0.5" />; }), <path key="cord" d={`M${nx - 18} ${ny + 6} Q${nx} ${ny + 18} ${nx + 18} ${ny + 6}`} stroke="#78350f" strokeWidth="1" fill="none" />);
    if (feat === 2) out.push(...[-1, 1].flatMap((sd) => [0, 1, 2].map((i) => <path key={'lf' + sd + i} d={`M${(sd < 0 ? sL : sR) + sd * (i * 4 - 4)} ${sy - 6 + i * 6} q${sd * 10} -6 ${sd * 16} 2 q${-sd * 8} 6 ${-sd * 16} -2Z`} fill={i % 2 ? '#4d7c0f' : '#65a30d'} stroke={BLK} strokeWidth="0.5" />)));
    if (feat === 3) out.push(<S key="f" a={a} d={`M${sL - 6} ${sy - 2} Q${sL - 4} ${sy - 18} ${nx} ${ny - 6} Q${sR + 4} ${sy - 18} ${sR + 6} ${sy - 2} Q${sR - 4} ${sy + 12} ${nx} ${ny + 14} Q${sL + 4} ${sy + 12} ${sL - 6} ${sy - 2}Z`} m={ar.f} fabric="fur" sw={0.9} />);
    if (feat === 4) out.push(...[-10, -3, 4, 11].map((dx, i) => <g key={'fth' + i}><path d={`M${120 + dx} ${hy - 4} l0 6`} stroke="#78350f" strokeWidth="0.8" /><path d={`M${120 + dx} ${hy + 2} q3 6 0 14 q-3 -8 0 -14Z`} fill={i % 2 ? acc.c[2] : '#e7e5e4'} stroke={BLK} strokeWidth="0.5" /></g>));
    out.push(<path key="dev" d={dev} fill="none" stroke={acc.c[2]} strokeWidth="1.4" opacity="0.85" />);
  } else if (k === 'rogue') {
    if (feat === 1) out.push(<S key="b" a={a} d={`M${sR - 2} ${sy - 6} L${sR - 12} ${sy - 8} L${hl - 4} ${hy - 4} L${hl + 6} ${hy}Z`} m="leather" fabric="leather" sw={0.8} />, ...[0.3, 0.5, 0.7].map((u, i) => { const px = sR - 6 + (hl + 2 - sR + 6) * u; const py = sy - 6 + (hy - 2 - sy + 6) * u; return <S key={'kn' + i} a={a} d={`M${f1(px - 1.4)} ${f1(py + 2)} L${f1(px + 1.4)} ${f1(py + 2)} L${f1(px + 0.6)} ${f1(py - 9)} L${f1(px)} ${f1(py - 11)} L${f1(px - 0.6)} ${f1(py - 9)}Z`} m={tierMat(9)} sw={0.5} />; }));
    if (feat === 2) out.push(<S key="f" a={a} d={`M${nx - 18} ${ny - 6} Q${nx} ${ny + 4} ${nx + 18} ${ny - 6} L${nx + 20} ${ny + 6} Q${nx + 6} ${ny + 16} ${nx + 10} ${ny + 34} L${nx + 2} ${ny + 32} Q${nx - 2} ${ny + 18} ${nx - 20} ${ny + 6}Z`} m={acc} sw={0.8} />);
    if (feat === 3) out.push(...[sy + 14, sy + 34, hy - 20].map((yy, i) => <g key={'strap' + i}><S a={a} d={`M${hl - 4} ${yy} L${hr + 4} ${yy} L${hr + 4} ${yy + 4} L${hl - 4} ${yy + 4}Z`} m="leather" fabric="leather" sw={0.6} /><S a={a} d={`M117 ${yy - 1} L123 ${yy - 1} L123 ${yy + 5} L117 ${yy + 5}Z`} m={acc} sw={0.5} /></g>));
    if (feat === 4) out.push(<S key="f" a={a} d={`M${nx - 16} ${ny + 2} L${nx - 20} ${ny - 22} Q${nx} ${ny - 12} ${nx + 20} ${ny - 22} L${nx + 16} ${ny + 2}Z`} m={ar.f} fabric sw={0.8} />);
    out.push(<S key="dev" a={a} d={dev} m={acc} sw={0.7} />);
  } else {
    if (feat === 1)
      out.push(
        ...Array.from({ length: 4 }, (_, r) => Array.from({ length: 6 }, (_, c) => { const px = hl + 2 + c * ((hr - hl - 4) / 5); const py = hy - 40 + r * 7; return <path key={`sc${r}-${c}`} d={`M${f1(px - 3.4)} ${f1(py)} Q${f1(px)} ${f1(py + 7)} ${f1(px + 3.4)} ${f1(py)}`} stroke={dark(ar.m.c[1], 0.4)} strokeWidth="0.8" fill="none" opacity="0.8" />; })).flat(),
      );
    if (feat === 2) out.push(<S key="f" a={a} d={sash} m={ar.f} fabric sw={0.8} />);
    if (feat === 3) out.push(...[-1, 1].map((sd) => <S key={'flare' + sd} a={a} d={`M${nx + sd * 12} ${ny + 2} L${nx + sd * 26} ${ny - 16} L${nx + sd * 22} ${ny + 4}Z`} m={ar.m} sw={0.8} />));
    if (feat === 4) out.push(...[-16, -8, 0, 8, 16].map((dx) => <S key={'sp' + dx} a={a} d={`M${120 + dx - 2} ${hy - 3} L${120 + dx} ${hy + 6 + (dx ? 0 : 3)} L${120 + dx + 2} ${hy - 3}Z`} m={acc} sw={0.5} />));
    out.push(<S key="dev" a={a} d={dev} m={acc} sw={0.9} />);
  }
  out.push(gl(x, <path key="devglow" d={dev} fill="none" stroke={glow} strokeWidth="0.6" opacity="0.7" filter={a.url('glow')} />));
  return <g>{out}</g>;
}

function plate(x: X): ReactNode {
  const { a, j } = x;
  const ar = x.g.armor;
  const t = ar.t;
  const glow = glowOf(x, ar);
  const [nx, ny] = j.neck;
  const hy = j.hipL[1];
  const sy = j.sL[1];
  const hl = j.hipL[0];
  const hr = j.hipR[0];
  if (!ar.on) {
    // padded gambeson
    const d = torsoD(j, 1, 18, 2);
    return (
      <g>
        <S a={a} d={d} m={ar.f} fabric />
        {[-24, -12, 0, 12, 24].map((dx) => (
          <Seam key={dx} d={`M${120 + dx} ${sy - 2} Q${120 + dx * 1.1} ${hy - 30} ${120 + dx * 0.9} ${hy + 16}`} w={0.8} op={0.55} />
        ))}
        {[30, 56, 82].map((dy) => (
          <Stitch key={dy} d={`M${hl - 4} ${sy + dy} Q120 ${sy + dy + 6} ${hr + 4} ${sy + dy}`} c="#8a7a66" />
        ))}
        <S a={a} d={`M${nx - 14} ${ny - 6} Q${nx} ${ny + 6} ${nx + 14} ${ny - 6} L${nx + 15} ${ny} Q${nx} ${ny + 12} ${nx - 15} ${ny}Z`} m={ar.f} fabric />
      </g>
    );
  }
  const tassRows = t >= 3 ? 3 : t >= 1 ? 2 : 1;
  const acc = accent(ar);
  return (
    <g>
      {/* mail skirt under the tassets */}
      {t >= 2 && <S a={a} d={`M${hl - 10} ${hy - 8} L${hr + 10} ${hy - 8} L${hr + 13} ${hy + 30} Q120 ${hy + 34} ${hl - 13} ${hy + 30}Z`} m="mail" />}
      {/* breastplate */}
      <S a={a} d={torsoD(j, 1.5, -2, 3)} m={ar.m} />
      <Seam d={`M120 ${ny + 2} L120 ${hy - 6}`} w={1.4} />
      <Edge a={a} d={`M121.6 ${ny + 4} L121.6 ${hy - 8}`} w={1.1} />
      <Seam d={`M${j.sL[0] + 4} ${sy + 28} Q120 ${sy + 40} ${j.sR[0] - 4} ${sy + 28}`} w={1.1} />
      <Seam d={`M${hl - 2} ${hy - 26} Q120 ${hy - 18} ${hr + 2} ${hy - 26}`} w={1} />
      <Seam d={`M${hl - 4} ${hy - 13} Q120 ${hy - 6} ${hr + 4} ${hy - 13}`} w={1} />
      <Edge a={a} d={`M${j.sR[0] + 2} ${sy + 4} Q${j.sR[0] + 10} ${sy + 40} ${hr + 8} ${hy - 6}`} w={1.7} />
      {t >= 4 && (
        // fluting: shallow channels down the chest
        <g>
          {[-14, -7, 7, 14].map((dx) => (
            <path key={dx} d={`M${120 + dx} ${sy + 34} Q${120 + dx * 1.15} ${sy + 56} ${120 + dx * 0.8} ${hy - 30}`} stroke={dx > 0 ? light(ar.m.c[2], 0.3) : '#000'} strokeWidth="0.8" opacity={dx > 0 ? 0.5 : 0.5} fill="none" />
          ))}
        </g>
      )}
      {t >= 5 && (
        // engraved scrollwork, visible where the light hits
        <g fill="none" stroke={light(ar.m.c[3], 0.1)} strokeWidth="0.75" mask={a.url('lit')}>
          <path d={`M126 ${sy + 2} Q140 ${sy + 4} 146 ${sy + 14} Q140 ${sy + 20} 132 ${sy + 18} Q128 ${sy + 12} 126 ${sy + 2}Z`} />
          <path d={`M114 ${sy + 2} Q100 ${sy + 4} 94 ${sy + 14} Q100 ${sy + 20} 108 ${sy + 18} Q112 ${sy + 12} 114 ${sy + 2}Z`} />
          <path d={`M126 ${sy + 46} C134 ${sy + 50} 142 ${sy + 48} 146 ${sy + 54} M126 ${sy + 54} C132 ${sy + 56} 138 ${sy + 56} 142 ${sy + 60}`} />
        </g>
      )}
      {t >= 6 && (
        // trim along the neckline and the bottom edge
        <g fill="none" stroke={a.url('m-' + acc.name)} strokeWidth="1.8">
          <path d={`M${j.sL[0] + 8} ${sy - 7} Q${nx} ${ny - 2} ${j.sR[0] - 8} ${sy - 7}`} />
          <path d={`M${hl - 4} ${hy - 4} Q120 ${hy + 2} ${hr + 4} ${hy - 4}`} />
        </g>
      )}
      {/* gorget */}
      {t >= 2 && (
        <g>
          <S a={a} d={`M${nx - 17} ${ny - 6} Q${nx} ${ny + 6} ${nx + 17} ${ny - 6} L${nx + 19} ${ny + 3} Q${nx} ${ny + 17} ${nx - 19} ${ny + 3}Z`} m={ar.m} />
          <Edge a={a} d={`M${nx + 4} ${ny + 9} Q${nx + 14} ${ny + 6} ${nx + 18} ${ny + 2}`} w={1} />
        </g>
      )}
      {/* belt line under the plate */}
      {/* tassets */}
      {Array.from({ length: tassRows }, (_, i) => {
        const y0 = hy - 6 + i * 11;
        const d = `M${hl - 10 - i} ${y0} L${hr + 10 + i} ${y0} L${hr + 13 + i} ${y0 + 15} Q120 ${y0 + 20} ${hl - 13 - i} ${y0 + 15}Z`;
        return (
          <g key={i}>
            <S a={a} d={d} m={ar.m} />
            <Edge a={a} d={`M${hr + 10 + i} ${y0 + 1} L${hr + 13 + i} ${y0 + 15}`} w={1} />
            {t >= 1 && <Rivets a={a} pts={[P(hl - 6 - i, y0 + 5), P(hr + 6 + i, y0 + 5)]} r={1} />}
          </g>
        );
      })}
      <Seam d={`M120 ${hy - 6} L120 ${hy - 6 + tassRows * 11 + 8}`} w={1.1} />
      {/* emblem */}
      {t >= 3 && !ar.style && (
        <S a={a} d={`M120 ${sy + 8} L${t >= 8 ? 130 : 127} ${sy + 22} L120 ${sy + 46} L${t >= 8 ? 110 : 113} ${sy + 22}Z`} m={acc} sw={1} />
      )}
      {t >= 6 && !ar.style && <S a={a} d={ellipse(120, sy + 22, 3.4, 3.4)} m={acc} sw={0.8} />}
      {t >= 7 && !ar.style && gl(x, <circle cx="120" cy={sy + 22} r="2.6" fill={glow} filter={a.url('glow')} />)}
      {t >= 10 &&
        gl(
          x,
          <g fill="none" stroke={glow} strokeWidth="0.9" filter={a.url('glow')} opacity="0.9">
            <path d={`M100 ${sy + 6} C108 ${sy + 14} 112 ${sy + 20} 112 ${sy + 28} M140 ${sy + 6} C132 ${sy + 14} 128 ${sy + 20} 128 ${sy + 28}`} />
            <path d={`M104 ${hy - 34} L110 ${hy - 40} L116 ${hy - 34} M124 ${hy - 34} L130 ${hy - 40} L136 ${hy - 34}`} />
          </g>,
        )}
      {t >= 13 && gl(x, <path d={`M106 ${sy + 40} L111 ${sy + 52} L106 ${sy + 60} L112 ${sy + 72} M136 ${sy + 36} L131 ${sy + 48} L135 ${sy + 58}`} stroke={glow} strokeWidth="1.1" fill="none" filter={a.url('glow')} />)}
      <Rivets a={a} pts={[P(j.sL[0] - 1, sy + 2), P(j.sR[0] + 1, sy + 2), P(hl - 4, hy - 36), P(hr + 4, hy - 36)]} />
    </g>
  );
}

function robe(x: X): ReactNode {
  const { a, j } = x;
  const ar = x.g.armor;
  const t = ar.on ? ar.t : -1;
  const glow = glowOf(x, ar);
  const hem = j.hem ?? 334;
  const [nx, ny] = j.neck;
  const sy = j.sL[1];
  const flare = 30 + Math.max(0, t) * 0.8;
  const L = 120 - flare - 8;
  const R = 120 + flare + 8;
  const wy = j.hipL[1] - 14;
  const body = `M${j.sL[0] + 6} ${sy - 9} Q${nx} ${ny - 5} ${j.sR[0] - 6} ${sy - 9} Q${j.sR[0] + 9} ${sy - 4} ${j.sR[0] + 3} ${sy + 26} Q${j.sR[0] - 6} ${wy - 20} ${j.sR[0] - 10} ${wy} Q${R - 10} ${hem - 60} ${R} ${hem} Q${(R + 120) / 2} ${hem + 6} 120 ${hem + 3} Q${(L + 120) / 2} ${hem + 6} ${L} ${hem} Q${L + 10} ${hem - 60} ${j.sL[0] + 10} ${wy} Q${j.sL[0] + 6} ${wy - 20} ${j.sL[0] - 3} ${sy + 26} Q${j.sL[0] - 9} ${sy - 4} ${j.sL[0] + 6} ${sy - 9}Z`;
  const panel = `M114 ${ny + 4} L126 ${ny + 4} L${128 + flare * 0.25} ${hem + 2} Q120 ${hem + 4} ${112 - flare * 0.25} ${hem + 2}Z`;
  const acc = accent(ar);
  const inner: Material = { ...ar.f, name: ar.f.name + 'i', c: [dark(ar.f.c[1], 0.3), dark(ar.f.c[2], 0.25), ar.f.c[2], ar.f.c[3]] };
  return (
    <g>
      {/* standing collar behind the head */}
      {t >= 5 && (
        <S a={a} d={`M${nx - 18} ${ny - 2} L${nx - (t >= 9 ? 30 : 22)} ${ny - (t >= 9 ? 46 : 30)} Q${nx} ${ny - 24} ${nx + (t >= 9 ? 30 : 22)} ${ny - (t >= 9 ? 46 : 30)} L${nx + 18} ${ny - 2}Z`} m={ar.f} fabric />
      )}
      {/* named robes: scalloped, tiered, flame-cut or rune-banded hems */}
      {ar.on && ar.style === 7 && (
        <S a={a} d={Array.from({ length: 9 }, (_, i) => {
          const x0 = L + 4 + ((R - L - 8) * i) / 9;
          const x1 = L + 4 + ((R - L - 8) * (i + 1)) / 9;
          return `M${f1(x0)} ${hem - 2} Q${f1(x0 + (x1 - x0) * 0.2)} ${hem + 10 + (i % 2) * 6} ${f1((x0 + x1) / 2)} ${hem + 16 + (i % 3) * 4} Q${f1(x0 + (x1 - x0) * 0.8)} ${hem + 8} ${f1(x1)} ${hem - 2}Z`;
        }).join(' ')} m={acc} sw={0.6} />
      )}
      <S a={a} d={body} m={ar.f} fabric />
      <S a={a} d={panel} m={inner} fabric />
      {ar.on && ar.style === 5 && (
        <S a={a} d={Array.from({ length: 8 }, (_, i) => {
          const x0 = L + 2 + ((R - L - 4) * i) / 8;
          const x1 = L + 2 + ((R - L - 4) * (i + 1)) / 8;
          return `M${f1(x0)} ${hem - 6} Q${f1((x0 + x1) / 2)} ${hem + 10} ${f1(x1)} ${hem - 6}Z`;
        }).join(' ')} m={acc} sw={0.6} />
      )}
      {ar.on && ar.style === 6 && (
        <S a={a} d={`M${L + 14} ${hem - 46} Q120 ${hem - 36} ${R - 14} ${hem - 46} L${R - 4} ${hem - 22} Q${(R + 120) / 2} ${hem - 14} 120 ${hem - 18} Q${(L + 120) / 2} ${hem - 14} ${L + 4} ${hem - 22}Z`} m={inner} fabric sw={0.8} />
      )}
      {ar.on && ar.style === 6 && <path d={`M${L + 6} ${hem - 24} Q120 ${hem - 14} ${R - 6} ${hem - 24}`} stroke={acc.c[2]} strokeWidth="1.6" fill="none" />}
      {ar.on && ar.style === 8 && (
        <g>
          <path d={`M${L + 6} ${hem - 16} Q120 ${hem - 6} ${R - 6} ${hem - 16}`} stroke={BLK} strokeWidth="9" fill="none" opacity="0.6" />
          {gl(
            x,
            <path
              d={Array.from({ length: 10 }, (_, i) => {
                const px = L + 14 + ((R - L - 28) * i) / 9;
                const py = hem - 15 + Math.sin((i / 9) * Math.PI) * 4.5;
                return i % 2 ? `M${f1(px - 2)} ${f1(py - 2)} L${f1(px + 2)} ${f1(py + 2)} M${f1(px + 2)} ${f1(py - 2)} L${f1(px - 2)} ${f1(py + 2)}` : `M${f1(px)} ${f1(py - 2.6)} L${f1(px)} ${f1(py + 2.6)} M${f1(px - 2)} ${f1(py - 1)} L${f1(px + 2)} ${f1(py - 1)}`;
              }).join(' ')}
              stroke={glow}
              strokeWidth="1"
              filter={a.url('glow')}
            />,
          )}
        </g>
      )}
      {/* folds */}
      {[-1, 1].map((s) => (
        <g key={s}>
          <path d={`M${120 + s * 14} ${wy + 6} Q${120 + s * 20} ${hem - 60} ${120 + s * (flare - 2)} ${hem - 2}`} stroke={s < 0 ? '#000' : light(ar.f.c[2], 0.25)} strokeWidth={s < 0 ? 3 : 1.2} opacity={0.45} fill="none" />
          <path d={`M${120 + s * 26} ${wy + 2} Q${120 + s * 32} ${hem - 70} ${120 + s * (flare + 6)} ${hem - 4}`} stroke={s < 0 ? '#000' : light(ar.f.c[2], 0.2)} strokeWidth={s < 0 ? 2.4 : 1} opacity={0.4} fill="none" />
        </g>
      ))}
      {/* trims down the front opening and the hem */}
      {t >= 1 && (
        <g fill="none" stroke={t >= 4 ? a.url('m-' + acc.name) : light(ar.f.c[2], 0.3)} strokeWidth={t >= 4 ? 2 : 1.2}>
          <path d={`M114 ${ny + 4} L${112 - flare * 0.25} ${hem + 2}`} />
          <path d={`M126 ${ny + 4} L${128 + flare * 0.25} ${hem + 2}`} />
          <path d={`M${L + 2} ${hem - 4} Q${(L + 120) / 2} ${hem + 2} 120 ${hem - 1} Q${(R + 120) / 2} ${hem + 2} ${R - 2} ${hem - 4}`} />
        </g>
      )}
      {t >= 3 && (
        // embroidered diamonds down the panel
        <g>
          {[0.3, 0.5, 0.7].map((u) => {
            const y = wy + (hem - wy) * u;
            return <S key={u} a={a} d={`M120 ${f1(y - 6)} L124 ${f1(y)} L120 ${f1(y + 6)} L116 ${f1(y)}Z`} m={acc} sw={0.6} />;
          })}
        </g>
      )}
      {t >= 8 &&
        gl(
          x,
          <g fill="none" stroke={glow} strokeWidth="0.9" filter={a.url('glow')} opacity="0.85">
            {Array.from({ length: 7 }, (_, i) => {
              const px = L + 14 + i * ((R - L - 28) / 6);
              return <path key={i} d={`M${f1(px - 2)} ${hem - 16} L${f1(px)} ${hem - 22} L${f1(px + 2)} ${hem - 16} M${f1(px)} ${hem - 22} L${f1(px)} ${hem - 12}`} />;
            })}
          </g>,
        )}
      {t >= 12 && gl(x, <path d={`M114 ${ny + 4} L${112 - flare * 0.25} ${hem + 2} M126 ${ny + 4} L${128 + flare * 0.25} ${hem + 2}`} stroke={glow} strokeWidth="0.8" filter={a.url('glow')} opacity="0.7" />)}
      {/* neckline */}
      <S a={a} d={`M${nx - 14} ${ny - 6} Q${nx} ${ny + 14} ${nx + 14} ${ny - 6} L${nx + 16} ${ny - 1} Q${nx} ${ny + 22} ${nx - 16} ${ny - 1}Z`} m={inner} fabric />
      {/* shoulder pieces */}
      {t >= 3 &&
        sides.map((s) => {
          const p = s < 0 ? j.sL : j.sR;
          const d = `M${p[0] + 10} ${p[1] - 10} Q${p[0] - 6} ${p[1] - 16} ${p[0] - 16} ${p[1] - 2} Q${p[0] - 10} ${p[1] + 8} ${p[0] + 6} ${p[1] + 4}Z`;
          const dd = s < 0 ? d : flip(d, 120);
          return (
            <g key={s}>
              <S a={a} d={dd} m={acc} />
              {t >= 6 && <S a={a} d={ellipse(p[0] - s * 3, p[1] - 4, 2.6, 2.6)} m={acc} sw={0.6} />}
              {t >= 7 && gl(x, <circle cx={p[0] - s * 3} cy={p[1] - 4} r="1.8" fill={glow} filter={a.url('glow')} />)}
            </g>
          );
        })}
    </g>
  );
}

function hide(x: X): ReactNode {
  const { a, j } = x;
  const ar = x.g.armor;
  const t = ar.on ? ar.t : -1;
  const glow = glowOf(x, ar);
  const hem = j.hem ?? 262;
  const [nx, ny] = j.neck;
  const sy = j.sL[1];
  const hl = j.hipL[0];
  const hr = j.hipR[0];
  const mat = ar.on ? ar.f : ('leather' as const);
  // tunic cinched at the waist, flaring to the upper thigh with a jagged hem
  const wy = j.hipL[1] - 4;
  const n = 8;
  const L = hl - 14;
  const R = hr + 14;
  const jag = Array.from({ length: n }, (_, i) => {
    const x1 = R - ((R - L) * (i + 1)) / n;
    const xm = R - ((R - L) * (i + 0.5)) / n;
    return `L${f1(xm)} ${hem + (i % 2 ? 9 : 4)} L${f1(x1)} ${hem}`;
  }).join(' ');
  const body = `M${j.sL[0] + 6} ${sy - 8} Q${nx} ${ny - 4} ${j.sR[0] - 6} ${sy - 8} Q${j.sR[0] + 9} ${sy - 4} ${j.sR[0] + 4} ${sy + 24} Q${hr + 6} ${wy - 22} ${hr + 1} ${wy} Q${hr + 4} ${wy + 12} ${R} ${hem} ${jag} Q${hl - 4} ${wy + 12} ${hl - 1} ${wy} Q${hl - 6} ${wy - 22} ${j.sL[0] - 4} ${sy + 24} Q${j.sL[0] - 9} ${sy - 4} ${j.sL[0] + 6} ${sy - 8}Z`;
  return (
    <g>
      {/* named tunics: a leaf skirt, a long tattered hem behind (drawn first), a fur hem, hanging charms */}
      {ar.on && ar.style === 8 && (
        <S a={a} d={`M${L + 2} ${hem - 10} L${R - 2} ${hem - 10} ${Array.from({ length: 7 }, (_, i) => {
          const px = R - 2 - ((R - L - 4) * i) / 6;
          return `L${f1(px)} ${hem + 14 + ((i * 5) % 3) * 4} L${f1(px - (R - L - 4) / 12)} ${hem + 5}`;
        }).join(' ')}Z`} m={mat} fabric="leather" />
      )}
      <S a={a} d={body} m={mat} fabric="leather" />
      {ar.on && ar.style === 5 &&
        Array.from({ length: 9 }, (_, i) => {
          const px = L + 4 + ((R - L - 8) * i) / 8;
          return <path key={'lf' + i} d={`M${f1(px)} ${hem - 6} Q${f1(px - 5)} ${hem + 6} ${f1(px)} ${hem + 14} Q${f1(px + 5)} ${hem + 6} ${f1(px)} ${hem - 6}Z`} fill={i % 2 ? '#4d7c0f' : '#65a30d'} stroke={BLK} strokeWidth="0.6" />;
        })}
      {ar.on && ar.style === 6 && <S a={a} d={`M${L - 2} ${hem - 8} Q120 ${hem - 2} ${R + 2} ${hem - 8} L${R + 4} ${hem + 4} Q120 ${hem + 12} ${L - 4} ${hem + 4}Z`} m={ar.f} fabric="fur" sw={0.8} />}
      {ar.on && ar.style === 7 &&
        [-24, -12, 0, 12, 24].map((dx, i) => (
          <g key={'ch' + dx}>
            <path d={`M${120 + dx} ${hem - 4} L${120 + dx} ${hem + 10}`} stroke="#3f2a17" strokeWidth="0.8" />
            {i % 2 ? (
              <path d={`M${120 + dx} ${hem + 10} q3 6 0 14 q-3 -8 0 -14Z`} fill="#e7e5e4" stroke={BLK} strokeWidth="0.5" />
            ) : (
              <circle cx={120 + dx} cy={hem + 12} r="2.4" fill={i === 2 ? glow : '#ece4cf'} stroke={BLK} strokeWidth="0.5" />
            )}
          </g>
        ))}
      <Stitch d={`M${L + 4} ${hem - 4} L${R - 4} ${hem - 4}`} />
      {/* a cord sash at the waist so the body reads as chest + skirt, not one long block */}
      <path d={`M${hl - 2} ${wy - 3} Q120 ${wy + 2} ${hr + 2} ${wy - 3} L${hr + 2} ${wy + 3} Q120 ${wy + 8} ${hl - 2} ${wy + 3}Z`} fill="#3b2a1c" stroke={BLK} strokeWidth="0.7" />
      <path d={`M${hl - 1} ${wy - 1} Q120 ${wy + 4} ${hr + 1} ${wy - 1}`} stroke="#8a6a48" strokeWidth="0.8" fill="none" opacity="0.7" />
      {/* lacing up the front */}
      <Seam d={`M120 ${ny + 6} L120 ${j.hipL[1] - 10}`} w={1} />
      {[0, 1, 2, 3, 4].map((i) => (
        <path key={i} d={`M116 ${ny + 10 + i * 9} L124 ${ny + 15 + i * 9} M124 ${ny + 10 + i * 9} L116 ${ny + 15 + i * 9}`} stroke="#b08a5a" strokeWidth="0.8" opacity="0.8" />
      ))}
      {/* bark plates on the chest */}
      {t >= 3 &&
        sides.map((s) => {
          const d = `M${120 + s * 6} ${sy + 4} Q${120 + s * 26} ${sy - 2} ${120 + s * 30} ${sy + 14} Q${120 + s * 26} ${sy + 36} ${120 + s * 8} ${sy + 34}Z`;
          return <S key={s} a={a} d={d} m="bark" fabric="bark" />;
        })}
      {/* moss & veins */}
      {t >= 5 && <path d={`M${hl - 2} ${sy + 60} Q${hl + 4} ${sy + 54} ${hl + 10} ${sy + 60} Q${hl + 4} ${sy + 64} ${hl - 2} ${sy + 60}Z`} fill="#3f6212" stroke={BLK} strokeWidth="0.5" />}
      {t >= 7 &&
        gl(
          x,
          <g fill="none" stroke={glow} strokeWidth="0.9" filter={a.url('glow')} opacity="0.85">
            <path d={`M${120 - 12} ${sy + 10} Q${120 - 20} ${sy + 20} ${120 - 18} ${sy + 30} M${120 + 12} ${sy + 10} Q${120 + 20} ${sy + 20} ${120 + 18} ${sy + 30}`} />
            {t >= 11 && <path d={`M${hl} ${hem - 20} Q${hl + 10} ${hem - 30} ${hl + 6} ${hem - 42} M${hr} ${hem - 20} Q${hr - 10} ${hem - 30} ${hr - 6} ${hem - 42}`} />}
          </g>,
        )}
      {/* fur mantle over the shoulders */}
      <S
        a={a}
        d={`M${j.sL[0] - 14} ${sy + 4} Q${j.sL[0] - 10} ${sy - 18} ${nx - 10} ${ny - 6} Q${nx} ${ny + 4} ${nx + 10} ${ny - 6} Q${j.sR[0] + 10} ${sy - 18} ${j.sR[0] + 14} ${sy + 4} L${j.sR[0] + 8} ${sy + 10} L${j.sR[0] + 2} ${sy + 4} L${j.sR[0] - 6} ${sy + 12} L${j.sR[0] - 14} ${sy + 6} L${nx + 10} ${ny + 14} L${nx} ${ny + 8} L${nx - 10} ${ny + 14} L${j.sL[0] + 14} ${sy + 6} L${j.sL[0] + 6} ${sy + 12} L${j.sL[0] - 2} ${sy + 4} L${j.sL[0] - 8} ${sy + 10}Z`}
        m="fur"
        fabric="fur"
      />
      {/* claw necklace */}
      {t >= 4 && (
        <g>
          <path d={`M${nx - 14} ${ny + 2} Q${nx} ${ny + 20} ${nx + 14} ${ny + 2}`} stroke="#2a1d10" strokeWidth="1.2" fill="none" />
          {[-9, -3, 3, 9].map((dx) => (
            <S key={dx} a={a} d={`M${nx + dx - 1.6} ${ny + 12 + Math.abs(dx) * -0.4} L${nx + dx} ${ny + 20 - Math.abs(dx) * 0.4} L${nx + dx + 1.6} ${ny + 12 - Math.abs(dx) * 0.4}Z`} m={tierMat(9)} sw={0.5} />
          ))}
        </g>
      )}
      {/* bone / skull pauldron on the lit shoulder */}
      {t >= 6 && (
        <g>
          <S a={a} d={`M${j.sR[0] - 10} ${sy - 10} Q${j.sR[0] + 6} ${sy - 22} ${j.sR[0] + 20} ${sy - 4} Q${j.sR[0] + 16} ${sy + 12} ${j.sR[0] + 2} ${sy + 10} Q${j.sR[0] - 6} ${sy + 4} ${j.sR[0] - 10} ${sy - 10}Z`} m={tierMat(9)} />
          {t >= 9 && (
            <g>
              <S a={a} d={`M${j.sR[0] + 12} ${sy - 12} Q${j.sR[0] + 26} ${sy - 30} ${j.sR[0] + 22} ${sy - 44} Q${j.sR[0] + 32} ${sy - 28} ${j.sR[0] + 18} ${sy - 6}Z`} m={tierMat(9)} sw={0.8} />
              <path d={`M${j.sR[0] + 2} ${sy - 4} L${j.sR[0] + 6} ${sy - 6} M${j.sR[0] + 10} ${sy - 6} L${j.sR[0] + 14} ${sy - 4}`} stroke={BLK} strokeWidth="2.2" strokeLinecap="round" />
            </g>
          )}
          {t >= 10 && gl(x, <path d={`M${j.sR[0] + 2} ${sy - 4} L${j.sR[0] + 6} ${sy - 6} M${j.sR[0] + 10} ${sy - 6} L${j.sR[0] + 14} ${sy - 4}`} stroke={glow} strokeWidth="1.2" strokeLinecap="round" filter={a.url('glow')} />)}
        </g>
      )}
      {t >= 12 &&
        gl(
          x,
          <g>
            {[0, 1, 2, 3, 4].map((i) => (
              <path key={i} d={`M${hl - 8 + i * 15} ${hem + 4} Q${hl - 4 + i * 15} ${hem - 4} ${hl + i * 15} ${hem + 4} Q${hl - 4 + i * 15} ${hem + 8} ${hl - 8 + i * 15} ${hem + 4}Z`} fill={glow} opacity="0.75" filter={a.url('glow')} />
            ))}
          </g>,
        )}
    </g>
  );
}

function leathers(x: X): ReactNode {
  const { a, j } = x;
  const ar = x.g.armor;
  const t = ar.on ? ar.t : -1;
  const glow = glowOf(x, ar);
  const [nx, ny] = j.neck;
  const sy = j.sL[1];
  const hy = j.hipL[1];
  const hl = j.hipL[0];
  const hr = j.hipR[0];
  const mat = ar.on ? ar.f : ('darkleather' as const);
  const acc = accent(ar);
  return (
    <g>
      {/* coat tails; named coats: long split tails, ragged strips, a half-skirt, a skirt of straps */}
      {(() => {
        const st = ar.on ? (ar.style ?? 0) : 0;
        if (st === 5)
          return <S a={a} d={`M${hl - 6} ${hy - 10} L${hr + 6} ${hy - 10} L${hr + 18} ${hy + 74} L${hr + 4} ${hy + 64} L120 ${hy + 18} L${hl - 4} ${hy + 64} L${hl - 18} ${hy + 74}Z`} m={mat} fabric="leather" />;
        if (st === 6)
          return (
            <S a={a} d={`M${hl - 6} ${hy - 10} L${hr + 6} ${hy - 10} ${Array.from({ length: 9 }, (_, i) => {
              const px = hr + 12 - ((hr - hl + 24) * i) / 8;
              return `L${f1(px)} ${hy + 30 + ((i * 7) % 5) * 5} L${f1(px - (hr - hl + 24) / 16)} ${hy + 18}`;
            }).join(' ')}Z`} m={mat} fabric="leather" />
          );
        if (st === 7)
          return (
            <g>
              <S a={a} d={`M${hl - 6} ${hy - 10} L${hr + 6} ${hy - 10} L${hr + 14} ${hy + 40} L${hr + 4} ${hy + 34} L120 ${hy + 16} L${hl - 4} ${hy + 34} L${hl - 14} ${hy + 40}Z`} m={mat} fabric="leather" />
              <S a={a} d={`M${hl - 8} ${hy - 8} L${hl + 14} ${hy - 6} Q${hl + 16} ${hy + 40} ${hl + 6} ${hy + 70} L${hl - 22} ${hy + 62} Q${hl - 20} ${hy + 30} ${hl - 8} ${hy - 8}Z`} m={acc} sw={0.8} />
              <path d={`M${hl - 2} ${hy} Q${hl - 4} ${hy + 30} ${hl - 10} ${hy + 60}`} stroke={BLK} strokeWidth="1" opacity="0.4" fill="none" />
            </g>
          );
        if (st === 8)
          return (
            <g>
              {Array.from({ length: 7 }, (_, i) => {
                const px = hl - 10 + ((hr - hl + 20) * i) / 6;
                return <S key={i} a={a} d={`M${f1(px - 4)} ${hy - 8} L${f1(px + 4)} ${hy - 8} L${f1(px + 3 + (i - 3) * 1.5)} ${hy + 34} L${f1(px + (i - 3) * 1.5)} ${hy + 38} L${f1(px - 3 + (i - 3) * 1.5)} ${hy + 34}Z`} m={i % 2 ? mat : 'leather'} fabric="leather" sw={0.7} />;
              })}
            </g>
          );
        return <S a={a} d={`M${hl - 6} ${hy - 10} L${hr + 6} ${hy - 10} L${hr + 14} ${hy + 40} L${hr + 4} ${hy + 34} L120 ${hy + 16} L${hl - 4} ${hy + 34} L${hl - 14} ${hy + 40}Z`} m={mat} fabric="leather" />;
      })()}
      <S a={a} d={torsoD(j, 1, 0, 4)} m={mat} fabric="leather" />
      {/* overlapping front flap */}
      <S a={a} d={`M${nx - 12} ${ny - 2} L${nx + 2} ${ny + 2} L${hr + 4} ${hy - 4} L${hr - 8} ${hy + 2} Z`} m={mat} fabric="leather" />
      <Stitch d={`M${nx - 8} ${ny + 2} L${hr - 4} ${hy - 2}`} />
      {/* crossed straps */}
      <S a={a} d={`M${j.sR[0] - 4} ${sy - 6} L${j.sR[0] + 4} ${sy} L${hl + 2} ${hy - 4} L${hl - 6} ${hy - 10}Z`} m="leather" fabric="leather" />
      <Stitch d={`M${j.sR[0]} ${sy - 3} L${hl - 2} ${hy - 7}`} />
      {t >= 0 && <S a={a} d={`M${(j.sR[0] + hl) / 2 - 4} ${(sy + hy) / 2 - 8} L${(j.sR[0] + hl) / 2 + 6} ${(sy + hy) / 2 - 8} L${(j.sR[0] + hl) / 2 + 6} ${(sy + hy) / 2 + 2} L${(j.sR[0] + hl) / 2 - 4} ${(sy + hy) / 2 + 2}Z`} m={ar.on ? acc : tierMat(3)} sw={0.8} />}
      {/* studs */}
      {t >= 2 && <Rivets a={a} pts={[P(j.sL[0] + 2, sy + 4), P(j.sL[0] + 4, sy + 18), P(j.sL[0] + 8, sy + 32), P(j.sR[0] - 6, sy + 30), P(j.sR[0] - 10, sy + 44)]} r={1.1} />}
      {/* throwing knives on the strap */}
      {t >= 5 &&
        [0.25, 0.4, 0.55].map((u) => {
          const p = along(j.sR, j.hipL, u);
          return <S key={u} a={a} d={`M${f1(p[0] - 1.6)} ${f1(p[1] - 2)} L${f1(p[0] + 1.6)} ${f1(p[1] - 2)} L${f1(p[0] + 1)} ${f1(p[1] - 14)} L${f1(p[0])} ${f1(p[1] - 17)} L${f1(p[0] - 1)} ${f1(p[1] - 14)}Z`} m={ar.m} sw={0.6} />;
        })}
      {/* poison vials */}
      {t >= 7 &&
        [-14, -6].map((dx) => (
          <g key={dx}>
            <S a={a} d={`M${hr + dx - 2.4} ${hy - 26} L${hr + dx + 2.4} ${hy - 26} L${hr + dx + 2.6} ${hy - 16} Q${hr + dx} ${hy - 13} ${hr + dx - 2.6} ${hy - 16}Z`} m="black" sw={0.6} />
            {gl(x, <path d={`M${hr + dx - 2} ${hy - 22} L${hr + dx + 2} ${hy - 22} L${hr + dx + 2.2} ${hy - 16.5} Q${hr + dx} ${hy - 14.5} ${hr + dx - 2.2} ${hy - 16.5}Z`} fill={t >= 9 ? glow : '#4ade80'} filter={a.url('glow')} opacity="0.9" />)}
          </g>
        ))}
      {/* high collar / cowl */}
      <S a={a} d={`M${nx - 15} ${ny - 8} Q${nx} ${ny + 2} ${nx + 15} ${ny - 8} L${nx + 17} ${ny + 2} Q${nx} ${ny + 14} ${nx - 17} ${ny + 2}Z`} m={mat} fabric="leather" />
      {/* layered shoulder pads */}
      {t >= 3 &&
        sides.map((s) => {
          const p = s < 0 ? j.sL : j.sR;
          const d1 = `M${p[0] + 10} ${p[1] - 10} Q${p[0] - 8} ${p[1] - 14} ${p[0] - 14} ${p[1] + 2} Q${p[0] - 2} ${p[1] + 6} ${p[0] + 8} ${p[1] + 2}Z`;
          const d2 = `M${p[0] + 6} ${p[1] - 2} Q${p[0] - 8} ${p[1] - 2} ${p[0] - 13} ${p[1] + 10} Q${p[0] - 2} ${p[1] + 13} ${p[0] + 6} ${p[1] + 9}Z`;
          return (
            <g key={s}>
              <S a={a} d={s < 0 ? d2 : flip(d2, 120)} m={mat} fabric="leather" />
              <S a={a} d={s < 0 ? d1 : flip(d1, 120)} m={t >= 6 ? ar.m : mat} fabric={t >= 6 ? undefined : 'leather'} />
              {t >= 8 && <S a={a} d={s < 0 ? `M${p[0] - 6} ${p[1] - 10} L${p[0] - 12} ${p[1] - 22} L${p[0] - 1} ${p[1] - 11}Z` : flip(`M${p[0] - 6} ${p[1] - 10} L${p[0] - 12} ${p[1] - 22} L${p[0] - 1} ${p[1] - 11}Z`, 120)} m={ar.m} sw={0.6} />}
            </g>
          );
        })}
      {t >= 9 &&
        gl(
          x,
          <g fill="none" stroke={glow} strokeWidth="0.8" filter={a.url('glow')} opacity="0.8">
            <path d={`M${nx - 4} ${ny + 6} L${hr - 10} ${hy - 6}`} strokeDasharray="2 3" />
          </g>,
        )}
    </g>
  );
}

// ============================================================================================
// arms (sleeves, plates, bracers, hands)
// ============================================================================================
export function arms(x: X, which: 'back' | 'front' = 'front'): ReactNode {
  const { k } = x;
  return sides.map((s) => {
    // arms that reach across the body are drawn in front; for now both are in front of the torso
    if (which === 'back') return null;
    return <g key={s}>{arm(x, s, k)}</g>;
  });
}

function arm(x: X, side: -1 | 1, k: Cls): ReactNode {
  const { a, j, mw } = x;
  const sh = side < 0 ? j.sL : j.sR;
  const el = side < 0 ? j.eL : j.eR;
  const hd = side < 0 ? j.hL : j.hR;
  const ar = x.g.armor;
  const gv = x.g.gloves;
  const t = ar.t;
  const up = limb(sh, el, 8.6 * mw, 7.2 * mw, 0.16);
  const fo = limb(el, hd, 7.2 * mw, 5.6, 0.18);
  const out: ReactNode[] = [];
  if (k === 'warrior' || k === 'none') {
    if (ar.on) {
      out.push(<S key="u" a={a} d={up} m="mail" />);
      out.push(<S key="ub" a={a} d={cuff(sh, el, 0.28, 0.92, 8.8 * mw, 7.6 * mw)} m={ar.m} />);
      out.push(<Edge key="ue" a={a} d={litSide(sh, el, 8 * mw, 0.35, 0.9)} w={1} />);
      if (t >= 2) out.push(<Seam key="us" d={across(sh, el, 0.6, 8.4 * mw)} w={0.9} />);
    } else {
      out.push(<S key="u" a={a} d={up} m={k === 'none' ? ar.f : 'skin'} skin={x.skin} fabric={k === 'none' ? true : undefined} />);
      if (k === 'warrior' && x.str > 0.4) out.push(<path key="bi" d={across(sh, el, 0.55, 5 * mw, -2)} stroke={dark(x.skin, 0.35)} strokeWidth="0.8" fill="none" opacity="0.7" />);
    }
    out.push(<S key="f" a={a} d={fo} m={ar.on ? 'mail' : 'skin'} skin={x.skin} />);
    if (ar.on) out.push(<Couter key="c" x={x} el={el} side={side} />);
    if (gv.on) {
      out.push(<S key="v" a={a} d={cuff(el, hd, 0.18, 0.86, 7.6 * mw, 6.6)} m={gv.m} />);
      out.push(<Edge key="ve" a={a} d={litSide(el, hd, 7 * mw, 0.25, 0.85)} w={1} />);
      if (gv.t >= 4) out.push(<S key="vf" a={a} d={cuff(el, hd, 0.7, 0.9, 8.4, 7.8)} m={gv.t >= 6 ? accent(gv) : gv.m} sw={0.8} />);
      if (gv.t >= 2) out.push(<Rivets key="vr" a={a} pts={[along(el, hd, 0.4, -5), along(el, hd, 0.4, 5)]} r={0.9} />);
      if (gv.t >= 7) out.push(<g key="vg">{gl(x, <path d={litSide(el, hd, 4, 0.3, 0.7)} stroke={glowOf(x, gv)} strokeWidth="0.9" filter={a.url('glow')} />)}</g>);
    }
  } else if (k === 'mage') {
    // wide sleeves that bell out at the wrist
    const sl = ar.on ? ar.f : ar.f;
    out.push(<S key="u" a={a} d={limb(sh, el, 9.4 * mw, 9, 0.1)} m={sl} fabric />);
    out.push(<S key="f" a={a} d={limb(el, along(el, hd, 0.8), 8.6, 11.5, 0.04)} m={sl} fabric />);
    out.push(<path key="fold" d={across(el, hd, 0.5, 9, 3)} stroke="#000" strokeWidth="1.6" opacity="0.4" fill="none" />);
    if (ar.on && ar.t >= 1) out.push(<path key="cuff" d={across(el, hd, 0.78, 11.5, 2)} stroke={ar.t >= 4 ? accent(ar).c[2] : light(sl.c[2], 0.3)} strokeWidth={ar.t >= 4 ? 2 : 1.2} fill="none" />);
  } else if (k === 'druid') {
    out.push(<S key="u" a={a} d={up} m="skin" skin={x.skin} />);
    out.push(<S key="f" a={a} d={fo} m="skin" skin={x.skin} />);
    // woad tattoo spirals
    out.push(<path key="tat" d={`M${f1(along(sh, el, 0.35)[0] - 3)} ${f1(along(sh, el, 0.35)[1])} Q${f1(along(sh, el, 0.45)[0] + 3)} ${f1(along(sh, el, 0.45)[1])} ${f1(along(sh, el, 0.6)[0] - 2)} ${f1(along(sh, el, 0.6)[1])}`} stroke="#1e3a5f" strokeWidth="1.1" fill="none" opacity="0.7" />);
    if (gv.on) {
      const wr = [0.2, 0.34, 0.48, 0.62, 0.76];
      out.push(<S key="w" a={a} d={cuff(el, hd, 0.15, 0.85, 7.4 * mw, 6.2)} m={gv.f} fabric="leather" />);
      wr.forEach((u, i) => out.push(<path key={'w' + i} d={across(el, hd, u, 7.4, i % 2 ? 2.5 : -2.5)} stroke="#120b05" strokeWidth="1" fill="none" />));
      if (gv.t >= 5) out.push(<path key="vine" d={`M${f1(along(el, hd, 0.15, -6)[0])} ${f1(along(el, hd, 0.15)[1])} Q${f1(along(el, hd, 0.5, 8)[0])} ${f1(along(el, hd, 0.5)[1])} ${f1(along(el, hd, 0.85, -6)[0])} ${f1(along(el, hd, 0.85)[1])}`} stroke="#4d7c0f" strokeWidth="1.4" fill="none" />);
      if (gv.t >= 9) out.push(<g key="vg">{gl(x, <path d={across(el, hd, 0.48, 7.4, 2.5)} stroke={glowOf(x, gv)} strokeWidth="1" fill="none" filter={a.url('glow')} />)}</g>);
    }
  } else {
    // rogue: leather sleeves, bracers
    out.push(<S key="u" a={a} d={up} m={ar.on ? ar.f : 'darkleather'} fabric="leather" />);
    out.push(<S key="f" a={a} d={fo} m="darkleather" fabric="leather" />);
    if (gv.on) {
      out.push(<S key="b" a={a} d={cuff(el, hd, 0.22, 0.86, 7.6 * mw, 6.6)} m={gv.f} fabric="leather" />);
      out.push(<Seam key="b1" d={across(el, hd, 0.42, 7.6)} w={1.4} />);
      out.push(<Seam key="b2" d={across(el, hd, 0.66, 7.2)} w={1.4} />);
      if (gv.t >= 3) out.push(<Rivets key="br" a={a} pts={[along(el, hd, 0.42, side * 3), along(el, hd, 0.66, side * 3)]} r={1} />);
      if (gv.t >= 8) out.push(<S key="bl" a={a} d={`M${f1(along(el, hd, 0.3, side * 7)[0])} ${f1(along(el, hd, 0.3)[1])} L${f1(along(el, hd, 0.5, side * 14)[0])} ${f1(along(el, hd, 0.5)[1] - 2)} L${f1(along(el, hd, 0.7, side * 7)[0])} ${f1(along(el, hd, 0.7)[1])}Z`} m={gv.m} sw={0.7} />);
    }
  }
  if (ar.on && ar.style) out.push(<g key="pd">{pauldron(x, side, sh, el, ar.style, k)}</g>);
  if (gv.on && gv.style && k !== 'mage') out.push(<g key="cs">{cuffStyle(x, side, el, hd, gv.style, k)}</g>);
  out.push(<g key="h">{hand(x, hd, side, el)}</g>);
  return out;
}

/** named glove cuffs: a flared bell, spikes, fur, a rune band, a fin, crossed wraps, a blade, bangles */
function cuffStyle(x: X, side: -1 | 1, el: Pt, hd: Pt, st: number, k: Cls): ReactNode {
  const { a } = x;
  const gv = x.g.gloves;
  const glow = glowOf(x, gv);
  const metal = k === 'warrior' || k === 'none';
  const m = metal ? gv.m : gv.f;
  const fab = metal ? undefined : ('leather' as const);
  // u runs from elbow (0) to hand (1); o is the offset outward from the arm's center line
  const P = (u: number, o: number) => along(el, hd, u, -side * o);
  const path = (pts: [number, number][], close = true) => pts.map(([u, o], i) => `${i ? 'L' : 'M'}${f1(P(u, o)[0])} ${f1(P(u, o)[1])}`).join(' ') + (close ? 'Z' : '');
  switch (st) {
    case 1: // a flared bell cuff
      return <S a={a} d={path([[0.5, -8], [0.5, 8], [0.84, 12], [0.9, 11], [0.9, -11], [0.84, -12]])} m={metal ? accent(gv) : m} fabric={metal ? undefined : fab} sw={0.8} />;
    case 2: // spikes down the outside
      return <S a={a} d={[0.3, 0.5, 0.7].map((u) => path([[u - 0.07, 6], [u, 15], [u + 0.07, 6]])).join(' ')} m={metal ? gv.m : tierMat(9)} sw={0.6} />;
    case 3: // a fur cuff
      return <S a={a} d={path([[0.62, -10], [0.58, 0], [0.62, 10], [0.82, 10.5], [0.86, 0], [0.82, -10.5]])} m={tierMat(0)} fabric="fur" sw={0.6} />;
    case 4: // a glowing rune band
      return (
        <g>
          <S a={a} d={path([[0.4, -8.4], [0.4, 8.4], [0.58, 8], [0.58, -8]])} m={accent(gv)} sw={0.7} />
          {gl(x, <path d={`${path([[0.45, -4], [0.53, -1.5], [0.45, 1.5], [0.53, 4]], false)}`} stroke={glow} strokeWidth="1.2" fill="none" filter={a.url('glow')} />)}
        </g>
      );
    case 5: // a swept fin on the outside of the forearm
      return <S a={a} d={path([[0.2, 6], [0.05, 18], [0.35, 12], [0.7, 7]])} m={metal ? gv.m : accent(gv)} fabric={metal ? undefined : fab} sw={0.8} />;
    case 6: // crossed wraps
      return <path d={`${path([[0.25, -7], [0.45, 7]], false)} ${path([[0.45, -7], [0.65, 7]], false)} ${path([[0.25, 7], [0.45, -7]], false)} ${path([[0.45, 7], [0.65, -7]], false)}`} stroke={accent(gv).c[2]} strokeWidth="1.6" fill="none" />;
    case 7: // a bracer blade
      return <S a={a} d={path([[0.25, 6], [0.95, 9], [1.15, 11], [0.9, 12], [0.5, 9]])} m={tierMat(9)} sw={0.6} />;
    default: // 8: bangles
      return (
        <g>
          {[0.48, 0.6, 0.72].map((u) => (
            <S key={u} a={a} d={path([[u - 0.025, -8.6], [u - 0.025, 8.6], [u + 0.025, 8.6], [u + 0.025, -8.6]])} m={accent(gv)} sw={0.5} />
          ))}
        </g>
      );
  }
}

/** named shoulder pieces: their silhouette is what makes a named armor read from afar */
function pauldron(x: X, side: -1 | 1, sh: Pt, el: Pt, st: number, k: Cls): ReactNode {
  const { a } = x;
  const ar = x.g.armor;
  const glow = glowOf(x, ar);
  const metal = k === 'warrior' || k === 'none';
  const m = metal ? ar.m : k === 'rogue' ? ar.f : st % 2 ? ar.m : ar.f;
  const fab = metal ? undefined : k === 'rogue' ? ('leather' as const) : st % 2 ? undefined : true;
  // local frame: origin at the shoulder joint, +x outward (away from the body), +y down the arm
  const out = (px: number, py: number): Pt => [sh[0] + side * px * 1.3, sh[1] + py * 1.3 - 2];
  const D = (d: string) => xf(d, (px, py) => out(px, py));
  const cap = 'M-6 -10 Q8 -16 16 -4 Q18 6 12 12 Q2 10 -4 4Z';
  switch (st) {
    case 1: // three stacked lames
      return (
        <g>
          {[8, 3, -2].map((dy, i) => (
            <S key={i} a={a} d={D(`M-4 ${dy - 8} Q10 ${dy - 12} 17 ${dy} Q16 ${dy + 6} 12 ${dy + 8} Q4 ${dy + 2} -4 ${dy}Z`)} m={m} fabric={fab} sw={0.8} />
          ))}
        </g>
      );
    case 2: // spiked
      return (
        <g>
          <S a={a} d={D('M2 -12 L4 -28 L8 -13Z M9 -10 L16 -24 L14 -8Z')} m={metal ? accent(ar) : m} sw={0.7} />
          <S a={a} d={D(cap)} m={m} fabric={fab} />
        </g>
      );
    case 3: // a tall flared guard rising past the neck
      return (
        <g>
          <S a={a} d={D('M-6 -10 Q-2 -26 8 -30 Q6 -20 12 -12 Q18 -2 16 8 Q6 8 -4 4Z')} m={m} fabric={fab} />
          <Edge a={a} d={D('M8 -28 Q8 -18 14 -10')} w={1} />
        </g>
      );
    case 4: // feathered / winged
      return (
        <g>
          {[0, 1, 2, 3].map((i) => (
            <S key={i} a={a} d={D(`M${2 + i * 3} -4 Q${8 + i * 5} ${-22 + i * 4} ${14 + i * 4} ${-18 + i * 6} Q${12 + i * 3} ${-8 + i * 3} ${6 + i * 3} ${2 + i}Z`)} m={i % 2 ? accent(ar) : m} fabric={i % 2 ? undefined : fab} sw={0.6} />
          ))}
          <S a={a} d={D('M-6 -8 Q6 -12 12 -2 Q10 8 2 8 Q-4 4 -6 -8Z')} m={m} fabric={fab} sw={0.8} />
        </g>
      );
    case 5: // a beast skull
      return (
        <g>
          <S a={a} d={D(cap)} m={m} fabric={fab} />
          <S a={a} d={D('M0 -14 Q10 -20 18 -10 Q20 -2 16 2 L12 0 L10 4 L6 0 Q0 -4 0 -14Z')} m={{ name: 'bonep', c: ['#3b3226', '#a8a08a', '#ece4cf', '#ffffff'], tex: 'hammer', band: 0 }} sw={0.8} />
          <path d={`${ellipse(out(9, -10)[0], out(9, -10)[1], 2, 2.2)}`} fill={BLK} />
          {gl(x, <circle cx={out(9, -10)[0]} cy={out(9, -10)[1]} r="1" fill={glow} filter={a.url('glow')} />)}
          <S a={a} d={D('M4 -16 Q0 -26 6 -32 Q8 -24 10 -18Z')} m={{ name: 'bonep', c: ['#3b3226', '#a8a08a', '#ece4cf', '#ffffff'], tex: 'hammer', band: 0 }} sw={0.6} />
        </g>
      );
    case 6: // a round dome with a boss and emblem
      return (
        <g>
          <S a={a} d={D('M-6 -8 Q-4 -18 8 -18 Q20 -16 20 -2 Q18 10 8 12 Q-2 10 -6 -8Z')} m={m} fabric={fab} />
          <path d={emblemD(6, out(8, -3)[0], out(8, -3)[1], 5)} fill={BLK} opacity="0.55" />
        </g>
      );
    case 7: // crystal shards
      return (
        <g>
          <S a={a} d={D(cap)} m={m} fabric={fab} />
          {gl(
            x,
            <path d={D('M2 -10 L0 -26 L6 -12Z M7 -10 L10 -30 L12 -10Z M12 -8 L20 -20 L16 -4Z')} fill={glow} opacity="0.85" stroke={BLK} strokeWidth="0.6" />,
          )}
        </g>
      );
    default: // 8: a draped fur / cloth mantle over the shoulder
      return (
        <g>
          <S a={a} d={D('M-8 -10 Q8 -18 18 -6 Q22 8 16 18 L12 14 L10 20 L6 14 L2 18 L0 10 Q-6 4 -8 -10Z')} m={ar.f} fabric sw={0.8} />
          <path d={D('M2 -8 Q10 -4 12 8 M8 -12 Q16 -6 18 4')} stroke={BLK} strokeWidth="0.8" fill="none" opacity="0.5" />
        </g>
      );
  }
}

function Couter({ x, el, side }: { x: X; el: Pt; side: -1 | 1 }) {
  const { a } = x;
  const ar = x.g.armor;
  const t = ar.t;
  const [ex, ey] = el;
  const wing = `M${ex} ${ey - 5} Q${ex - 14} ${ey - 6} ${ex - 14} ${ey + 4} Q${ex - 8} ${ey + 2} ${ex} ${ey + 5}Z`;
  return (
    <g>
      {t >= 4 && <S a={a} d={side < 0 ? wing : xf(wing, (px, py) => [2 * ex - px, py])} m={ar.m} sw={0.8} />}
      <S a={a} d={ellipse(ex, ey, 7.2, 6.4)} m={ar.m} />
      {t >= 1 && <Rivets a={a} pts={[el]} r={1.4} />}
    </g>
  );
}

/** a hand (fist) at p, in a glove or bare */
function hand(x: X, p: Pt, side: -1 | 1, el: Pt): ReactNode {
  const { a, k } = x;
  const gv = x.g.gloves;
  const [hx, hy] = p;
  const deg = (Math.atan2(p[1] - el[1], p[0] - el[0]) * 180) / Math.PI - 90;
  const f = frame(hx, hy, 1, deg);
  const fist = xf('M-5.6 -4 Q0 -6.5 5.6 -4 L6.4 4 Q6 9 0 9.4 Q-6 9 -6.4 4Z', f);
  const knuckles = xf('M-4.6 3 L4.6 3 M-4.8 6 L4.8 6', f);
  const plate = (k === 'warrior' || k === 'none') && gv.on;
  const m = plate ? gv.m : k === 'rogue' && gv.on ? gv.f : k === 'mage' && gv.on ? gv.f : 'skin';
  return (
    <g>
      <S a={a} d={fist} m={m} skin={x.skin} fabric={m !== 'skin' && !plate ? 'leather' : undefined} />
      <Seam d={knuckles} w={0.6} op={0.7} />
      {plate && gv.t >= 8 && <S a={a} d={xf('M-4 8 L-2.6 13 L-1.2 8Z M1.2 8 L2.6 13 L4 8Z', f)} m={gv.m} sw={0.5} />}
      {k === 'mage' && gv.on && gv.t >= 7 && gl(x, <path d={xf('M0 0 L2 3 L0 6 L-2 3Z', f)} fill={glowOf(x, gv)} filter={a.url('glow')} />)}
      {k === 'rogue' && gv.on && <path d={xf('M-5 6.5 L5 6.5', f)} stroke={x.skin} strokeWidth="2.2" />}
      {gv.on && gloveStyle(x, f, gv.style ?? 0)}
    </g>
  );
}

// ============================================================================================
// belt
// ============================================================================================
/** named gloves: talon tips, knuckle spikes, fur cuffs, a glowing sigil, a jewel */
function gloveStyle(x: X, f: Fn, st: number): ReactNode {
  if (!st) return null;
  const { a } = x;
  const gv = x.g.gloves;
  const glow = glowOf(x, gv);
  const acc = accent(gv);
  switch ((st - 1) % 5) {
    case 0:
      return <S a={a} d={xf('M-5 8 L-4 13.5 L-2.6 8.6Z M-1.4 9 L0 14.5 L1.4 9Z M2.6 8.6 L4 13.5 L5 8Z', f)} m={tierMat(9)} sw={0.4} />;
    case 1:
      return <S a={a} d={xf('M-5 2 L-6.5 -1.5 L-3 1Z M-1.2 1.6 L-1 -2.4 L1.2 1.6Z M3 1 L6.5 -1.5 L5 2Z', f)} m={gv.m} sw={0.4} />;
    case 2:
      return <S a={a} d={xf('M-7.4 -8 Q0 -11 7.4 -8 L7 -3 Q0 -6 -7 -3Z', f)} m={tierMat(0)} fabric="fur" sw={0.5} />;
    case 3:
      return gl(x, <path d={xf('M-2.4 -1 L0 -3.4 L2.4 -1 L0 1.4Z', f)} fill={glow} filter={a.url('glow')} />);
    default:
      return <S a={a} d={xf('M-2 -2 L0 -4 L2 -2 L0 0Z', f)} m={acc} sw={0.4} />;
  }
}

const BONE: Material = { name: 'bone', c: ['#3b3226', '#a8a08a', '#ece4cf', '#ffffff'], tex: 'hammer', band: 0 };
/** named belt buckles: round, twin, emblem plate, winged, skull, sunburst, diamond, chained */
function buckleStyle(x: X, st: number, hy: number, acc: Material, glow: string): ReactNode {
  const { a } = x;
  const cx = 120;
  const cy = hy + 1.5;
  const gem = x.g.belt.t >= 6 && gl(x, <circle cx={cx} cy={cy} r="2.2" fill={glow} filter={a.url('glow')} />);
  if (st === 1)
    return (
      <g>
        <S a={a} d={`${ellipse(cx, cy, 9, 9)} ${ellipse(cx, cy, 5, 5)}`} m={acc} sw={0.9} />
        <path d={`M${cx - 6} ${cy} L${cx + 6} ${cy}`} stroke={BLK} strokeWidth="1.6" />
      </g>
    );
  if (st === 2)
    return (
      <g>
        {[-7, 7].map((dx) => (
          <S key={dx} a={a} d={`M${cx + dx - 5} ${cy - 6} L${cx + dx + 5} ${cy - 6} L${cx + dx + 5} ${cy + 6} L${cx + dx - 5} ${cy + 6}Z M${cx + dx - 2.6} ${cy - 3.4} L${cx + dx - 2.6} ${cy + 3.4} L${cx + dx + 2.6} ${cy + 3.4} L${cx + dx + 2.6} ${cy - 3.4}Z`} m={acc} sw={0.8} />
        ))}
      </g>
    );
  if (st === 3 || st === 7) {
    const d = st === 7 ? `M${cx} ${cy - 11} L${cx + 11} ${cy} L${cx} ${cy + 11} L${cx - 11} ${cy}Z` : `M${cx - 11} ${cy - 8} L${cx + 11} ${cy - 8} L${cx + 11} ${cy + 6} Q${cx} ${cy + 12} ${cx - 11} ${cy + 6}Z`;
    return (
      <g>
        <S a={a} d={d} m={acc} sw={0.9} />
        <path d={emblemD(x.g.belt.t % 8 + 1, cx, cy, 6)} fill={BLK} opacity="0.7" />
        {gem}
      </g>
    );
  }
  if (st === 4)
    return (
      <g>
        {[-1, 1].map((s) => (
          <S key={s} a={a} d={`M${cx + s * 6} ${cy - 4} Q${cx + s * 16} ${cy - 12} ${cx + s * 22} ${cy - 8} Q${cx + s * 18} ${cy - 4} ${cx + s * 20} ${cy} Q${cx + s * 14} ${cy + 1} ${cx + s * 16} ${cy + 5} Q${cx + s * 10} ${cy + 5} ${cx + s * 6} ${cy + 4}Z`} m={acc} sw={0.8} />
        ))}
        <S a={a} d={ellipse(cx, cy, 6.5, 7)} m={acc} sw={0.9} />
        {gem}
      </g>
    );
  if (st === 5)
    return (
      <g>
        <S a={a} d={`M${cx - 8} ${cy - 2} Q${cx - 8} ${cy - 11} ${cx} ${cy - 11} Q${cx + 8} ${cy - 11} ${cx + 8} ${cy - 2} L${cx + 5} ${cy + 3} L${cx + 5} ${cy + 8} L${cx - 5} ${cy + 8} L${cx - 5} ${cy + 3}Z`} m={BONE} sw={0.9} />
        <path d={`${ellipse(cx - 3.4, cy - 3, 2.2, 2.4)} ${ellipse(cx + 3.4, cy - 3, 2.2, 2.4)} M${cx} ${cy + 0.5} L${cx - 1.2} ${cy + 2.6} L${cx + 1.2} ${cy + 2.6}Z`} fill={BLK} />
        <path d={`M${cx - 3} ${cy + 5} L${cx - 3} ${cy + 8} M${cx} ${cy + 5} L${cx} ${cy + 8} M${cx + 3} ${cy + 5} L${cx + 3} ${cy + 8}`} stroke={BLK} strokeWidth="0.7" />
        {x.g.belt.t >= 6 && gl(x, <path d={`${ellipse(cx - 3.4, cy - 3, 1.2, 1.2)} ${ellipse(cx + 3.4, cy - 3, 1.2, 1.2)}`} fill={glow} filter={a.url('glow')} />)}
      </g>
    );
  if (st === 6)
    return (
      <g>
        <S a={a} d={Array.from({ length: 12 }, (_, i) => {
          const an = (i * Math.PI) / 6;
          return `M${f1(cx + Math.cos(an - 0.2) * 6)} ${f1(cy + Math.sin(an - 0.2) * 6)} L${f1(cx + Math.cos(an) * (i % 2 ? 9 : 12))} ${f1(cy + Math.sin(an) * (i % 2 ? 9 : 12))} L${f1(cx + Math.cos(an + 0.2) * 6)} ${f1(cy + Math.sin(an + 0.2) * 6)}Z`;
        }).join(' ')} m={acc} sw={0.6} />
        <S a={a} d={ellipse(cx, cy, 6.5, 6.5)} m={acc} sw={0.9} />
        {gem}
      </g>
    );
  // 8: a buckle with hanging chains
  return (
    <g>
      <path d={`M${cx - 26} ${cy + 4} Q${cx - 13} ${cy + 16} ${cx} ${cy + 6} M${cx + 26} ${cy + 4} Q${cx + 13} ${cy + 16} ${cx} ${cy + 6}`} stroke={acc.c[3]} strokeWidth="1.6" strokeDasharray="2 1" fill="none" />
      <S a={a} d={`M${cx - 8} ${cy - 7} L${cx + 8} ${cy - 7} L${cx + 6} ${cy + 8} L${cx - 6} ${cy + 8}Z`} m={acc} sw={0.9} />
      <path d={`M${cx - 4} ${cy - 3} L${cx + 4} ${cy - 3} L${cx + 3} ${cy + 4} L${cx - 3} ${cy + 4}Z`} fill="none" stroke={BLK} strokeWidth="1" />
      {gem}
    </g>
  );
}

export function belt(x: X): ReactNode {
  const { a, j, k } = x;
  const b = x.g.belt;
  const t = b.t;
  const glow = glowOf(x, b);
  const hy = j.hipL[1] - (k === 'mage' ? 16 : 6);
  const hl = j.hipL[0] - (k === 'mage' ? 2 : 8);
  const hr = j.hipR[0] + (k === 'mage' ? 2 : 8);
  if (!b.on) {
    if (k === 'mage') return <path d={`M${hl} ${hy} Q120 ${hy + 4} ${hr} ${hy}`} stroke="#c7b98f" strokeWidth="1.4" fill="none" />;
    if (k === 'none' || k === 'warrior') return <S a={a} d={`M${hl} ${hy - 3} Q120 ${hy + 1} ${hr} ${hy - 3} L${hr} ${hy + 4} Q120 ${hy + 8} ${hl} ${hy + 4}Z`} m="leather" fabric="leather" />;
    return null;
  }
  const band = `M${hl} ${hy - 4} Q120 ${hy + 1} ${hr} ${hy - 4} L${hr} ${hy + 5} Q120 ${hy + 10} ${hl} ${hy + 5}Z`;
  const buckleW = t >= 6 ? 9 : 7;
  const acc = k === 'warrior' || k === 'none' ? (t >= 8 ? b.m : accent(b)) : b.m;
  if (k === 'mage') {
    return (
      <g>
        <S a={a} d={`M114 ${hy + 4} L110 ${hy + 54 + t} L116 ${hy + 50 + t} L119 ${hy + 4}Z`} m={b.f} fabric />
        <S a={a} d={`M121 ${hy + 4} L126 ${hy + 46 + t} L131 ${hy + 50 + t} L126 ${hy + 4}Z`} m={b.f} fabric />
        <S a={a} d={band} m={b.f} fabric />
        <Seam d={`M${hl} ${hy} Q120 ${hy + 5} ${hr} ${hy}`} w={0.6} op={0.6} />
        <S a={a} d={ellipse(120, hy + 3, 5, 5.4)} m={accent(b)} sw={0.8} />
        {b.style ? <S a={a} d={ellipse(120, hy + 3, 8.5, 8.5)} m={accent(b)} sw={0.8} /> : null}
        {b.style ? <path d={emblemD(b.style, 120, hy + 3, 6)} fill={BLK} opacity="0.75" /> : null}
        {t >= 6 && gl(x, <circle cx="120" cy={hy + 3} r="2.6" fill={glow} filter={a.url('glow')} />)}
        {t >= 3 && <path d={`M108 ${hy + 50 + t} L118 ${hy + 46 + t} M123 ${hy + 46 + t} L132 ${hy + 50 + t}`} stroke={accent(b).c[2]} strokeWidth="1.4" />}
      </g>
    );
  }
  if (k === 'druid') {
    return (
      <g>
        <path d={`M${hl} ${hy} Q120 ${hy + 6} ${hr} ${hy}`} stroke="#140c05" strokeWidth="5.4" fill="none" />
        <path d={`M${hl} ${hy} Q120 ${hy + 6} ${hr} ${hy}`} stroke="#4d6b2e" strokeWidth="3.4" fill="none" />
        <path d={`M${hl} ${hy - 1} Q120 ${hy + 9} ${hr} ${hy - 1}`} stroke="#2f4a1a" strokeWidth="1.4" fill="none" strokeDasharray="5 3" />
        {/* pouch */}
        <S a={a} d={`M${hr - 14} ${hy + 2} L${hr - 2} ${hy + 2} L${hr - 1} ${hy + 18} Q${hr - 8} ${hy + 22} ${hr - 15} ${hy + 18}Z`} m="leather" fabric="leather" />
        {[0, 1, 2, 3].map((i) => (
          <path key={i} d={`M${hl + 6 + i * 16} ${hy + 2} Q${hl + 10 + i * 16} ${hy - 6} ${hl + 15 + i * 16} ${hy + 1} Q${hl + 10 + i * 16} ${hy + 4} ${hl + 6 + i * 16} ${hy + 2}Z`} fill="#65a30d" stroke={BLK} strokeWidth="0.5" />
        ))}
        {t >= 5 && gl(x, <circle cx={hl + 22} cy={hy + 2} r="2.2" fill={t >= 9 ? glow : '#f9a8d4'} filter={t >= 9 ? a.url('glow') : undefined} />)}
        {b.style ? (
          <g>
            <path d={`M120 ${hy + 3} L120 ${hy + 12}`} stroke="#3f2a17" strokeWidth="1" />
            <S a={a} d={b.style % 2 ? ellipse(120, hy + 17, 6, 6) : `M114 ${hy + 12} L126 ${hy + 12} L120 ${hy + 24}Z`} m={b.style % 4 < 2 ? tierMat(0) : BONE} sw={0.8} />
            <path d={emblemD(b.style, 120, hy + (b.style % 2 ? 17 : 15.5), 4.2)} fill={BLK} opacity="0.7" />
          </g>
        ) : null}
      </g>
    );
  }
  // warrior / none / rogue: leather belt with a metal buckle, pouches
  return (
    <g>
      {k === 'rogue' && (
        <g>
          <S a={a} d={`M${hl + 2} ${hy + 3} L${hl + 14} ${hy + 3} L${hl + 13} ${hy + 18} Q${hl + 8} ${hy + 21} ${hl + 3} ${hy + 18}Z`} m="leather" fabric="leather" />
          <S a={a} d={`M${hr - 18} ${hy + 3} L${hr - 8} ${hy + 3} L${hr - 8} ${hy + 15} L${hr - 18} ${hy + 15}Z`} m="leather" fabric="leather" />
        </g>
      )}
      {(k === 'warrior' || k === 'none') && t >= 3 && <S a={a} d={`M${hr - 16} ${hy + 3} L${hr - 4} ${hy + 3} L${hr - 3} ${hy + 17} Q${hr - 10} ${hy + 20} ${hr - 17} ${hy + 17}Z`} m="leather" fabric="leather" />}
      <S a={a} d={band} m={k === 'rogue' ? b.f : 'leather'} fabric="leather" />
      <Stitch d={`M${hl + 2} ${hy - 1} Q120 ${hy + 4} ${hr - 2} ${hy - 1}`} />
      {b.style ? (
        buckleStyle(x, b.style, hy, acc, glow)
      ) : (
        <g>
          <S a={a} d={`M${120 - buckleW} ${hy - 6} L${120 + buckleW} ${hy - 6} L${120 + buckleW} ${hy + 9} L${120 - buckleW} ${hy + 9}Z`} m={acc} sw={1} />
          <path d={`M${120 - buckleW + 3} ${hy - 3} L${120 + buckleW - 3} ${hy - 3} L${120 + buckleW - 3} ${hy + 6} L${120 - buckleW + 3} ${hy + 6}Z`} fill="none" stroke={BLK} strokeWidth="1" />
          {t >= 6 && <S a={a} d={ellipse(120, hy + 1.5, 2.6, 2.6)} m={acc} sw={0.6} />}
          {t >= 7 && gl(x, <circle cx="120" cy={hy + 1.5} r="2" fill={glow} filter={a.url('glow')} />)}
        </g>
      )}
      {t >= 1 && <Rivets a={a} pts={[P(hl + 8, hy + 1), P(hr - 8, hy + 1), P(hl + 24, hy + 3), P(hr - 24, hy + 3)]} r={0.9} />}
      {t >= 10 && (k === 'warrior' || k === 'none') && <S a={a} d={`M${120 - 10} ${hy + 8} L120 ${hy + 24} L${120 + 10} ${hy + 8}Z`} m={b.m} />}
    </g>
  );
}

// ============================================================================================
// amulet
// ============================================================================================
export function amulet(x: X): ReactNode {
  const { a, j } = x;
  const am = x.g.amulet;
  if (!am.on) return null;
  const t = am.t;
  const [nx, ny] = j.neck;
  const cy = ny + (x.k === 'warrior' || x.k === 'none' ? 34 : 26);
  const jewel = am.jewel ?? glowOf(x, am);
  const r = 3.2 + Math.min(3.6, t * 0.26);
  const setting = am.m;
  const st = am.style ?? 0;
  const chains = (
    <g>
      <path d={`M${nx - 13} ${ny - 4} Q${nx - 8} ${cy - 2} ${nx} ${cy - r - 2}`} stroke={setting.c[2]} strokeWidth="1.1" fill="none" strokeDasharray="1.4 0.8" />
      <path d={`M${nx + 13} ${ny - 4} Q${nx + 8} ${cy - 2} ${nx} ${cy - r - 2}`} stroke={setting.c[3]} strokeWidth="1.1" fill="none" strokeDasharray="1.4 0.8" />
    </g>
  );
  if (st) {
    // named pendants: crescent, teardrop, star, eye, heart, fang, locket, rune disc
    const R = r * 1.3 + 4;
    const P = (px: number, py: number) => `${f1(nx + px * R)} ${f1(cy + py * R)}`;
    const SH: Record<number, string> = {
      1: `M${P(0.3, -1)} Q${P(-1.3, -0.8)} ${P(-0.9, 0.5)} Q${P(-0.2, 1.3)} ${P(0.9, 0.7)} Q${P(-0.3, 0.6)} ${P(-0.4, -0.1)} Q${P(-0.3, -0.8)} ${P(0.3, -1)}Z`,
      2: `M${P(0, -1.2)} Q${P(0.9, 0.1)} ${P(0.7, 0.6)} Q${P(0, 1.4)} ${P(-0.7, 0.6)} Q${P(-0.9, 0.1)} ${P(0, -1.2)}Z`,
      3: Array.from({ length: 10 }, (_, i) => {
        const an = -Math.PI / 2 + (i * Math.PI) / 5;
        const rr = i % 2 ? 0.45 : 1.15;
        return `${i ? 'L' : 'M'}${P(Math.cos(an) * rr, Math.sin(an) * rr)}`;
      }).join(' ') + 'Z',
      4: `M${P(-1.3, 0)} Q${P(0, -1)} ${P(1.3, 0)} Q${P(0, 1)} ${P(-1.3, 0)}Z`,
      5: `M${P(0, 1.1)} Q${P(-1.2, 0.2)} ${P(-1, -0.5)} Q${P(-0.6, -1.1)} ${P(0, -0.5)} Q${P(0.6, -1.1)} ${P(1, -0.5)} Q${P(1.2, 0.2)} ${P(0, 1.1)}Z`,
      6: `M${P(-0.5, -1)} L${P(0.5, -1)} Q${P(0.5, 0.4)} ${P(-0.2, 1.6)} Q${P(-0.1, 0.4)} ${P(-0.5, -1)}Z`,
      7: ellipse(nx, cy + 1, R * 0.85, R * 1.05),
      8: ellipse(nx, cy, R * 1.05, R * 1.05),
    };
    const inner = st === 4 || st === 7 || st === 8 || st === 2;
    return (
      <g>
        {chains}
        <S a={a} d={SH[st] ?? SH[8]} m={st === 6 ? { ...setting, c: ['#3b3226', '#a8a08a', '#ece4cf', '#ffffff'] } : setting} sw={0.8} />
        {st === 7 && <path d={`M${nx - R * 0.85} ${cy + 1} L${nx + R * 0.85} ${cy + 1}`} stroke={BLK} strokeWidth="0.6" opacity="0.6" />}
        {st === 8 && <path d={emblemD(3 + (t % 5), nx, cy, R * 0.6)} fill={jewel} opacity="0.85" />}
        {inner && st !== 8 && <path d={ellipse(nx, cy + (st === 2 ? R * 0.25 : st === 7 ? 1 : 0), r * 0.6, r * 0.6)} fill={jewel} stroke={BLK} strokeWidth="0.6" />}
        {(st === 1 || st === 3 || st === 5) && <path d={ellipse(nx + (st === 1 ? -R * 0.55 : 0), cy, r * 0.42, r * 0.42)} fill={jewel} stroke={BLK} strokeWidth="0.5" />}
        {gl(x, <circle cx={nx} cy={cy} r={r * 0.7} fill={jewel} opacity={t >= 6 ? 0.8 : 0.4} filter={a.url('glow')} />)}
      </g>
    );
  }
  return (
    <g>
      <path d={`M${nx - 13} ${ny - 4} Q${nx - 8} ${cy - 2} ${nx} ${cy - r}`} stroke={t >= 3 ? setting.c[2] : '#3a2616'} strokeWidth="1.1" fill="none" strokeDasharray={t >= 3 ? '1.4 0.8' : undefined} />
      <path d={`M${nx + 13} ${ny - 4} Q${nx + 8} ${cy - 2} ${nx} ${cy - r}`} stroke={t >= 3 ? setting.c[3] : '#5a3c20'} strokeWidth="1.1" fill="none" strokeDasharray={t >= 3 ? '1.4 0.8' : undefined} />
      {t >= 8 && (
        // rays behind the setting
        <S a={a} d={Array.from({ length: 8 }, (_, i) => {
          const an = (i * Math.PI) / 4;
          const R = r + 5;
          return `M${f1(nx + Math.cos(an - 0.18) * r)} ${f1(cy + Math.sin(an - 0.18) * r)} L${f1(nx + Math.cos(an) * R)} ${f1(cy + Math.sin(an) * R)} L${f1(nx + Math.cos(an + 0.18) * r)} ${f1(cy + Math.sin(an + 0.18) * r)}Z`;
        }).join(' ')} m={setting} sw={0.6} />
      )}
      <S a={a} d={t >= 4 ? `M${nx} ${cy - r - 2.4} L${nx + r + 2.2} ${cy} L${nx} ${cy + r + 3.2} L${nx - r - 2.2} ${cy}Z` : ellipse(nx, cy, r + 1.6, r + 1.6)} m={setting} sw={0.8} />
      <path d={ellipse(nx, cy, r, r)} fill={jewel} stroke={BLK} strokeWidth="0.6" />
      <path d={ellipse(nx + r * 0.3, cy - r * 0.3, r * 0.35, r * 0.3)} fill="#fff" opacity="0.7" />
      {gl(x, <circle cx={nx} cy={cy} r={r * 0.8} fill={jewel} opacity={t >= 6 ? 0.95 : 0.55} filter={a.url('glow')} />)}
    </g>
  );
}

// ============================================================================================
// head, face, hair and headgear
// ============================================================================================
const FACE = 'M-15 -3 Q-16 -19 0 -20 Q16 -19 15 -3 Q15 9 8 16 Q0 21 -8 16 Q-15 9 -15 -3Z';

export function head(x: X): ReactNode {
  const { a, j, k } = x;
  const hm = x.g.helmet;
  const t = hm.t;
  const tilt = k === 'rogue' ? -5 : 0;
  const f = frame(j.head[0], j.head[1], j.hr / 17, tilt);
  const H = (d: string) => xf(d, f);
  const pt = (px: number, py: number) => f(px, py);
  const glow = glowOf(x, hm);
  const skinD = dark(x.skin, 0.45);
  const greatHelm = (k === 'warrior' || k === 'none') && hm.on && t >= 4;
  const out: ReactNode[] = [];
  const [nx, ny] = j.neck;
  // neck
  out.push(<S key="neck" a={a} d={`M${nx - 7 * x.mw} ${ny - 20} L${nx + 7 * x.mw} ${ny - 20} L${nx + 9 * x.mw} ${ny + 2} Q${nx} ${ny + 6} ${nx - 9 * x.mw} ${ny + 2}Z`} m="skin" skin={dark(x.skin, 0.15)} />);
  // hair behind (druid long hair, mage long hair)
  if ((k === 'druid' || k === 'mage') && !(k === 'mage' && hm.on && t >= 0 && false)) {
    out.push(<S key="hb" a={a} d={H('M-16 -8 Q-24 18 -19 40 L-9 30 L-8 8Z M16 -8 Q24 18 19 40 L9 30 L8 8Z')} m="hair" hair={x.hair} />);
  }
  // mail coif for mid-tier helms
  if ((k === 'warrior' || k === 'none') && hm.on && t >= 2 && t < 4) out.push(<S key="coif" a={a} d={H('M-19 -6 Q-21 20 -12 30 L12 30 Q21 20 19 -6 Q0 -14 -19 -6Z')} m="mail" />);
  if (!greatHelm) {
    out.push(<S key="earL" a={a} d={H('M-14.6 -3 Q-19 -4 -18.4 2 Q-17.6 7 -14 6.4Z')} m="skin" skin={x.skin} sw={0.9} />);
    out.push(<S key="earR" a={a} d={H('M14.6 -3 Q19 -4 18.4 2 Q17.6 7 14 6.4Z')} m="skin" skin={x.skin} sw={0.9} />);
    out.push(<S key="face" a={a} d={H(FACE)} m="skin" skin={x.skin} />);
    // jaw & cheek shading, nose, mouth
    out.push(<path key="jaw" d={H('M14 2 Q13 12 4 18')} stroke={skinD} strokeWidth="1.4" fill="none" opacity="0.5" />);
    out.push(<path key="nose" d={H('M1.2 -2 L-0.6 6.4 L2.4 7.2')} stroke={skinD} strokeWidth="1" fill="none" strokeLinejoin="round" />);
    out.push(<path key="mouth" d={H('M-4.2 11.6 Q0 10.8 4.2 11.6')} stroke={skinD} strokeWidth="1.1" fill="none" />);
    // eyes: stern, deep set
    const eyeGlow = (k === 'mage' && x.g.armor.on && x.g.armor.t >= 9) || (k === 'druid' && hm.on && t >= 11);
    if (eyeGlow) {
      out.push(<g key="eg">{gl(x, <path d={H('M-10 -1.2 L-3.4 -0.4 M10 -1.2 L3.4 -0.4')} stroke={k === 'mage' ? glowOf(x, x.g.armor) : glow} strokeWidth="1.8" strokeLinecap="round" filter={a.url('glow')} />)}</g>);
    } else {
      out.push(<path key="eyes" d={H('M-10 -1 Q-6.6 -3.2 -3.2 -1 Q-6.6 0.6 -10 -1Z M10 -1 Q6.6 -3.2 3.2 -1 Q6.6 0.6 10 -1Z')} fill="#e7e1d6" stroke={BLK} strokeWidth="0.5" />);
      const [p1x, p1y] = pt(-6.4, -1.2);
      const [p2x, p2y] = pt(6.4, -1.2);
      out.push(<circle key="p1" cx={p1x} cy={p1y} r="1.05" fill={BLK} />);
      out.push(<circle key="p2" cx={p2x} cy={p2y} r="1.05" fill={BLK} />);
    }
    out.push(<path key="brow" d={H('M-11.4 -5.6 L-3 -3.6 M11.4 -5.6 L3 -3.6')} stroke={dark(x.hair, 0.3)} strokeWidth="2" strokeLinecap="round" />);
    // facial hair
    if (x.beard === 'short' || (x.beard === undefined && (k === 'warrior' || k === 'none'))) out.push(<S key="beard" a={a} d={H('M-15 0 Q-14 16 0 21.5 Q14 16 15 0 Q12.5 8.4 7 9.4 Q3 8.2 0 8.6 Q-3 8.2 -7 9.4 Q-12.5 8.4 -15 0Z')} m="hair" hair={x.hair} sw={0.8} />);
    if (k === 'warrior' || k === 'none') out.push(<path key="lip" d={H('M-4.4 12.4 Q0 13.8 4.4 12.4')} stroke={BLK} strokeWidth="1" fill="none" />);
    if (x.beard === 'long' || (x.beard === undefined && k === 'mage')) out.push(<S key="beard" a={a} d={H('M-12 6 Q-10 14 -6 14 Q0 12.6 6 14 Q10 14 12 6 Q14 20 6 34 Q0 44 -6 34 Q-14 20 -12 6Z')} m="hair" hair={x.hair} sw={0.8} />);
    if (k === 'druid') out.push(<path key="paint" d={H('M-12 2.6 L-4.6 3.8 M-12.4 5.4 L-5.4 6.4 M12 2.6 L4.6 3.8 M12.4 5.4 L5.4 6.4')} stroke="#3f8f3a" strokeWidth="1.1" />);
    // hair on top (when not hidden by headgear)
    const capped = hm.on && (k === 'warrior' || k === 'none' || k === 'rogue' || k === 'mage');
    if (!capped) {
      const hairD =
        k === 'rogue'
          ? 'M-16 -4 Q-18 -22 0 -23 Q16 -22 16 -6 L12 -12 L10 -6 L6 -13 L2 -8 L-3 -14 L-6 -8 L-10 -13 L-12 -6Z'
          : k === 'druid'
            ? 'M-16 -2 Q-19 -23 0 -24 Q19 -23 16 -2 Q14 -14 8 -15 Q2 -12 0 -16 Q-2 -12 -8 -15 Q-14 -14 -16 -2Z'
            : 'M-16 -2 Q-18 -22 0 -24 Q18 -22 16 -2 Q14 -14 6 -15 Q0 -12 -6 -15 Q-14 -14 -16 -2Z';
      out.push(<S key="hair" a={a} d={H(hairD)} m="hair" hair={x.hair} sw={0.9} />);
    }
  }
  out.push(<g key="hg">{headgear(x, H, pt, greatHelm)}</g>);
  return out;
}

function headgear(x: X, H: (d: string) => string, pt: Fn, greatHelm: boolean): ReactNode {
  const { a, k } = x;
  const hm = x.g.helmet;
  const t = hm.t;
  const glow = glowOf(x, hm);
  if (!hm.on) {
    if (k === 'rogue') return <S a={a} d={H('M-15 -8 Q0 -14 15 -8 L15 -4 Q0 -9 -15 -4Z')} m={hm.f} fabric />;
    return null;
  }
  if (k === 'warrior' || k === 'none') {
    if (!greatHelm) {
      // open helm with a nasal guard
      return (
        <g>
          <S a={a} d={H('M-17.4 -4 Q-18.6 -25 0 -27 Q18.6 -25 17.4 -4 Q0 -9 -17.4 -4Z')} m={hm.m} />
          <Seam d={H('M0 -27 L0 -7')} w={1} />
          <Edge a={a} d={H('M6 -24 Q15 -20 16 -8')} w={1.3} />
          <S a={a} d={H('M-18 -6.4 Q0 -11 18 -6.4 L18 -2.4 Q0 -7 -18 -2.4Z')} m={t >= 1 ? accent(hm) : hm.m} sw={0.9} />
          <S a={a} d={H('M-2 -5 L2 -5 L1.6 7 L-1.6 7Z')} m={hm.m} sw={0.8} />
          <Rivets a={a} pts={[pt(-12, -5), pt(12, -5), pt(0, -18)]} r={1} />
        </g>
      );
    }
    const visor = x.eye ?? (t >= 7 ? glow : '#dfe6f0');
    const st = hm.style ?? 0;
    const crown = t >= 12;
    const horns = st ? st === 2 || (st === 5 && t >= 8) : t >= 8;
    const plume = st ? st === 4 || st === 8 : t >= 5;
    const wingsOn = st ? st === 1 || crown : crown;
    const spikes = st ? st === 5 : t >= 10;
    return (
      <g>
        {st === 3 && <S a={a} d={H('M-2.6 -29 Q-3 -54 12 -64 Q6 -48 2.6 -29Z')} m={accent(hm)} />}
        {st === 6 && <S a={a} d={H('M-2.4 -28 L0 -60 L2.4 -28Z')} m={accent(hm)} sw={0.9} />}
        {plume && !crown && (
          // plume
          <S a={a} d={H('M0 -28 Q8 -52 32 -56 Q22 -46 30 -40 Q14 -38 8 -26Z')} m={x.g.cape.on ? x.g.cape.f : hm.f} fabric />
        )}
        {horns && (
          <g>
            <S a={a} d={H(t >= 9 ? 'M-15 -16 Q-34 -18 -38 -46 Q-28 -30 -12 -26Z' : 'M-15 -16 Q-28 -20 -30 -36 Q-22 -26 -12 -24Z')} m={t >= 9 ? tierMat(9) : hm.m} />
            <S a={a} d={H(t >= 9 ? 'M15 -16 Q34 -18 38 -46 Q28 -30 12 -26Z' : 'M15 -16 Q28 -20 30 -36 Q22 -26 12 -24Z')} m={t >= 9 ? tierMat(9) : hm.m} />
          </g>
        )}
        {wingsOn &&
          [-1, 1].map((s) => <S key={s} a={a} d={H(s < 0 ? 'M-17 -10 Q-32 -28 -48 -36 Q-42 -24 -44 -12 Q-34 -8 -18 0Z' : 'M17 -10 Q32 -28 48 -36 Q42 -24 44 -12 Q34 -8 18 0Z')} m={hm.m} />)}
        <S a={a} d={H('M-18 -8 Q-18 -28 0 -30 Q18 -28 18 -8 L17 20 Q0 28 -17 20Z')} m={hm.m} />
        <Seam d={H('M0 -30 L0 24')} w={1.3} />
        <Edge a={a} d={H('M1.6 -28 L1.6 22')} w={1.1} />
        <Edge a={a} d={H('M8 -27 Q17 -20 17 -6')} w={1.6} />
        {/* visor: a plain slit, or a named face: a T-slit, round eyeholes, a barred grille */}
        {st === 6 ? (
          <g>
            <path d={H('M-15 -5 L15 -5 L14.6 1 L2.4 1 L2.4 18 L-2.4 18 L-2.4 1 L-14.6 1Z')} fill="#000" />
            {gl(x, <path d={H('M-11 -2 L11 -2')} stroke={visor} strokeWidth="2" strokeLinecap="round" filter={a.url('glow')} opacity={t >= 7 ? 1 : 0.55} />)}
          </g>
        ) : st === 7 ? (
          <g>
            <path d={H('M-12 -4 Q-6 -8 -3 -2 Q-6 4 -12 2Z M12 -4 Q6 -8 3 -2 Q6 4 12 2Z')} fill="#000" />
            {gl(x, <g filter={a.url('glow')}><circle cx={pt(-7.4, -1)[0]} cy={pt(-7.4, -1)[1]} r="1.8" fill={visor} opacity={t >= 7 ? 1 : 0.6} /><circle cx={pt(7.4, -1)[0]} cy={pt(7.4, -1)[1]} r="1.8" fill={visor} opacity={t >= 7 ? 1 : 0.6} /></g>)}
          </g>
        ) : st === 8 ? (
          <g>
            <path d={H('M-14 -6 L14 -6 L13 14 Q0 18 -13 14Z')} fill="#000" />
            {gl(x, <path d={H('M-10 -2 L10 -2')} stroke={visor} strokeWidth="1.6" strokeLinecap="round" filter={a.url('glow')} opacity={t >= 7 ? 0.9 : 0.4} />)}
            {[-9, -4.5, 0, 4.5, 9].map((dx) => <S key={dx} a={a} d={H(`M${dx - 1.1} -6 L${dx + 1.1} -6 L${dx + 1.1} 15 L${dx - 1.1} 15Z`)} m={hm.m} sw={0.5} />)}
          </g>
        ) : (
          <g>
            <path d={H('M-16 -4 L16 -4 L15.4 3 L-15.4 3Z')} fill="#000" />
            {gl(x, <path d={H('M-12 -0.4 L12 -0.4')} stroke={visor} strokeWidth="2.2" strokeLinecap="round" filter={a.url('glow')} opacity={t >= 7 ? 1 : 0.55} />)}
          </g>
        )}
        {/* breaths */}
        <g fill="#000" opacity={st === 6 || st === 8 ? 0 : 1}>
          {[-10, -6, -2, 2, 6, 10].map((dx) => (
            <path key={dx} d={H(`M${dx - 0.8} 8 L${dx + 0.8} 8 L${dx + 0.8} ${Math.abs(dx) >= 10 ? 15 : 19} L${dx - 0.8} ${Math.abs(dx) >= 10 ? 15 : 19}Z`)} />
          ))}
        </g>
        <Rivets a={a} pts={[pt(-14, -12), pt(14, -12), pt(-14, 14), pt(14, 14)]} r={1.05} />
        {t >= 6 && <path d={H('M-17.6 -10 Q0 -16 17.6 -10')} stroke={a.url('m-' + accent(hm).name)} strokeWidth="2" fill="none" />}
        {st === 7 && <S a={a} d={H('M-3 -29 Q-2 -50 14 -58 Q6 -44 3 -29Z M-16 -14 Q-28 -16 -30 -26 Q-22 -20 -16 -20Z M16 -14 Q28 -16 30 -26 Q22 -20 16 -20Z')} m={accent(hm)} sw={0.9} />}
        {spikes && !crown && (
          // crest of spikes
          <S a={a} d={H('M-6 -29 L-4 -40 L-1.6 -30 L0 -46 L1.6 -30 L4 -40 L6 -29Z')} m={hm.m} sw={0.8} />
        )}
        {crown && (
          <g>
            <S a={a} d={H('M-18 -20 L-15 -42 L-8 -28 L0 -50 L8 -28 L15 -42 L18 -20 Q0 -27 -18 -20Z')} m={accent(hm)} />
            {gl(x, <circle cx={pt(0, -34)[0]} cy={pt(0, -34)[1]} r="3" fill={glow} filter={a.url('glow')} />)}
          </g>
        )}
        {t >= 13 && gl(x, <path d={H('M-12 -22 L-8 -14 L-11 -8 M10 10 L6 16 L9 20')} stroke={glow} strokeWidth="1" fill="none" filter={a.url('glow')} />)}
      </g>
    );
  }
  if (k === 'mage') {
    const h = 1 + Math.min(14, t) * 0.035;
    const st = hm.style ?? 0;
    // named hats: their own silhouette (straight, zig-zag, drooping, curled); plain hats bend over
    const CONES: Record<number, [string, number, number]> = {
      1: ['M-15 -16 L-2 -74 L2 -76 L16 -16Z', 0, -76],
      2: ['M-15 -16 Q-8 -30 -6 -40 L10 -50 L2 -62 L18 -74 L14 -60 L20 -50 L8 -40 Q12 -30 16 -16Z', 18, -74],
      3: ['M-16 -16 Q-12 -36 4 -46 Q22 -52 30 -34 Q22 -40 14 -38 Q14 -28 16 -16Z', 30, -34],
      4: ['M-15 -16 Q-10 -40 4 -58 Q20 -74 30 -62 Q32 -52 22 -52 Q16 -54 20 -60 Q14 -60 12 -46 Q14 -30 16 -16Z', 22, -56],
      // a squat, slouching cap
      8: ['M-15 -16 Q-16 -36 0 -42 Q16 -46 28 -36 Q18 -34 15 -28 Q15 -22 16 -16Z', 28, -36],
      // a tall cone with a kink and a drooping tip
      6: ['M-15 -16 Q-6 -40 -8 -56 Q-6 -70 6 -76 Q20 -80 22 -66 Q14 -70 8 -64 Q4 -50 10 -38 Q14 -28 16 -16Z', 22, -66],
    };
    const [cd, tipX0, tipY0] = CONES[st] ?? ['M-15 -16 Q-10 -38 2 -60 Q12 -70 28 -64 Q16 -58 12 -44 Q14 -30 16 -16Z', 28, -64];
    const cone = xf(cd, (px, py) => [px, py * h]);
    const tipX = tipX0;
    const tipY = tipY0 * h;
    return (
      <g>
        <S a={a} d={H(cone)} m={hm.f} fabric />
        <path d={H(`M2 ${-60 * h} Q8 ${-40 * h} 12 ${-20 * h}`)} stroke="#000" strokeWidth="1.8" opacity="0.35" fill="none" />
        {t >= 5 &&
          [
            [-4, -30],
            [6, -44],
            [-2, -50],
          ].map(([px, py], i) =>
            gl(x, <path key={i} d={H(spark(px, py * h, 2.2))} fill={t >= 7 ? glow : accent(hm).c[3]} opacity="0.8" filter={t >= 7 ? a.url('glow') : undefined} />),
          )}
        {/* brim */}
        <S a={a} d={H('M-36 -13 Q-16 -24 0 -24 Q16 -24 36 -13 Q20 -6 0 -7 Q-20 -6 -36 -13Z')} m={hm.f} fabric />
        <path d={H('M-14 -10 Q0 -4 14 -10 L14 -6 Q0 0 -14 -6Z')} fill="#000" opacity="0.5" />
        {/* band + buckle */}
        {t >= 1 && <S a={a} d={H('M-15 -22 Q0 -26 15.6 -22 L15.8 -16 Q0 -20 -15.4 -16Z')} m={t >= 3 ? accent(hm) : hm.f} fabric={t >= 3 ? undefined : true} sw={0.8} />}
        {t >= 3 && <S a={a} d={H('M-3.4 -24.6 L3.4 -24.6 L3.4 -16.4 L-3.4 -16.4Z')} m={accent(hm)} sw={0.8} />}
        {t >= 6 && gl(x, <circle cx={pt(0, -20.5)[0]} cy={pt(0, -20.5)[1]} r="2.2" fill={glow} filter={a.url('glow')} />)}
        {st === 5 && <S a={a} d={H('M-15 -22 L-12 -34 L-8 -25 L-3 -38 L1 -25 L6 -36 L9 -24 L14 -32 L15.6 -22 Q0 -26 -15 -22Z')} m={accent(hm)} sw={0.8} />}
        {st === 6 && <S a={a} d={H('M8 -22 Q20 -40 34 -46 Q26 -36 28 -30 Q18 -30 11 -20Z')} m={accent(hm)} sw={0.8} />}
        {st === 7 && <S a={a} d={H(`M${tipX - 6} ${tipY - 4} Q${tipX + 2} ${tipY - 16} ${tipX + 8} ${tipY - 6} Q${tipX + 1} ${tipY - 10} ${tipX - 6} ${tipY - 4}Z`)} m={accent(hm)} sw={0.8} />}
        {t >= 8 && gl(x, <path d={H(`M${tipX - 3} ${tipY - 2} Q${tipX + 6} ${tipY + 2} ${tipX + 2} ${tipY + 9} Q${tipX + 9} ${tipY + 2} ${tipX - 3} ${tipY - 2}Z`)} fill={glow} filter={a.url('glow')} />)}
        {t >= 12 && gl(x, <path d={H(spark(tipX + 4, tipY - 6, 5))} fill={glow} filter={a.url('glow')} />)}
      </g>
    );
  }
  if (k === 'druid') {
    // antler crown: antlers grow with the tier
    const g = 1 + Math.min(14, t) * 0.035;
    const tines = 2 + Math.floor(t / 4);
    const col = t >= 9 ? '#efe6d2' : '#cdb894';
    // main beam sweeps out then up; tines rise from its upper side and curl inward
    const beam = (s: number) => {
      const p = (px: number, py: number) => `${f1(px * s * g)} ${f1(py * g)}`;
      let d = `M${p(-10, -14)} Q${p(-30, -18)} ${p(-34, -36)} Q${p(-36, -52)} ${p(-28, -66)}`;
      for (let i = 0; i < tines; i++) {
        const u = (i + 1) / (tines + 1);
        // a point on the beam (rough quadratic walk)
        const bx = u < 0.5 ? -10 - 48 * u : -34 + 12 * (u - 0.5);
        const by = u < 0.5 ? -14 - 44 * u : -36 - 60 * (u - 0.5);
        const len = 14 - i * 1.5;
        d += ` M${p(bx, by)} Q${p(bx - 2, by - len * 0.7)} ${p(bx + 5, by - len)}`;
      }
      d += ` M${p(-22, -16)} Q${p(-26, -24)} ${p(-22, -30)}`;
      return d;
    };
    const st = hm.style ?? 0;
    // named crowns: ram horns, a flower crown or a fan of great leaves instead of plain antlers
    const ram = st === 1 || st === 5;
    const flowers = st === 2 || st === 6;
    const leaves = st === 4 || st === 8;
    const shroom = st === 3;
    const thorns = st === 7;
    const antlers = !ram && !flowers && !leaves && !shroom && !thorns;
    return (
      <g>
        {ram &&
          sides.map((sd) => (
            <S key={'ram' + sd} a={a} d={H(xf('M-12 -16 Q-30 -30 -40 -18 Q-48 -4 -36 4 Q-26 8 -24 -2 Q-24 -10 -32 -8 Q-28 -16 -20 -10 Q-16 -8 -14 -10Z', (px, py) => [px * sd, py]))} m={hm.m} />
          ))}
        {leaves &&
          [-50, -25, 0, 25, 50].map((deg, i) => {
            const r = (deg * Math.PI) / 180;
            const L = 30 + (i === 2 ? 10 : 0) + Math.min(10, t);
            const tip = [Math.sin(r) * L, -16 - Math.cos(r) * L];
            const side = [Math.cos(r) * 7, Math.sin(r) * 7];
            return (
              <S key={'lf' + deg} a={a} d={H(`M0 -14 Q${f1(tip[0] / 2 - side[0])} ${f1((tip[1] - 14) / 2 - side[1])} ${f1(tip[0])} ${f1(tip[1])} Q${f1(tip[0] / 2 + side[0])} ${f1((tip[1] - 14) / 2 + side[1])} 0 -14Z`)} m={hm.f} fabric />
            );
          })}
        {shroom &&
          [
            [-14, -18, 9, 0],
            [12, -20, 11, 1],
            [0, -26, 7, 2],
          ].map(([dx, dy, r, i]) => (
            <g key={'sh' + i}>
              <path d={H(`M${dx - 1.6} ${dy + r * 0.2} L${dx - 1.2} -10 L${dx + 1.2} -10 L${dx + 1.6} ${dy + r * 0.2}Z`)} fill="#efe6d2" stroke={BLK} strokeWidth="0.6" />
              <S a={a} d={H(`M${dx - r} ${dy + r * 0.3} Q${dx - r} ${dy - r * 0.9} ${dx} ${dy - r} Q${dx + r} ${dy - r * 0.9} ${dx + r} ${dy + r * 0.3} Q${dx} ${dy - r * 0.05} ${dx - r} ${dy + r * 0.3}Z`)} m={hm.f} fabric sw={0.8} />
              {[-0.45, 0.1, 0.5].map((u, j) => (
                <circle key={j} cx={pt(dx + u * r, dy - r * (j === 1 ? 0.6 : 0.3))[0]} cy={pt(dx + u * r, dy - r * (j === 1 ? 0.6 : 0.3))[1]} r={r * 0.13} fill="#fff" opacity="0.8" />
              ))}
            </g>
          ))}
        {thorns &&
          [-16, -10, -4, 4, 10, 16].map((dx, i) => {
            const L = 14 + (i % 2 ? 6 : 0) + Math.min(8, t * 0.6);
            const lean = dx * 0.5;
            return <path key={'th' + dx} d={H(`M${dx - 2} -12 L${f1(dx + lean)} ${f1(-12 - L)} L${dx + 2} -12Z`)} fill="#3f2a17" stroke={BLK} strokeWidth="0.7" />;
          })}
        {thorns && t >= 6 && [-10, 10].map((dx) => gl(x, <circle key={'tb' + dx} cx={pt(dx * 1.5, -30)[0]} cy={pt(dx * 1.5, -30)[1]} r="2" fill={glow} filter={a.url('glow')} />))}
        {antlers && sides.map((s) => (
          <g key={s}>
            <path d={H(beam(s))} stroke={BLK} strokeWidth="5.2" fill="none" strokeLinecap="round" />
            <path d={H(beam(s))} stroke={col} strokeWidth="3.2" fill="none" strokeLinecap="round" />
            <path d={H(beam(s))} stroke="#6b5a40" strokeWidth="1.2" fill="none" strokeLinecap="round" strokeDasharray="1 3" opacity="0.6" />
            <path d={H(beam(s))} stroke="#fff" strokeWidth="0.8" fill="none" strokeLinecap="round" opacity="0.35" mask={a.url('lit')} />
          </g>
        ))}
        {flowers &&
          [-14, -7, 0, 7, 14].map((dx, i) => {
            const [cx, cy] = pt(dx, -16 - (i === 2 ? 4 : Math.abs(dx) < 10 ? 2 : 0));
            const pc = i % 2 ? hm.m.c[3] : hm.f.c[2];
            return (
              <g key={'fl' + dx}>
                {[0, 72, 144, 216, 288].map((d0) => (
                  <circle key={d0} cx={f1(cx + Math.cos((d0 * Math.PI) / 180) * 3)} cy={f1(cy + Math.sin((d0 * Math.PI) / 180) * 3)} r="2.6" fill={pc} stroke={BLK} strokeWidth="0.5" />
                ))}
                <circle cx={cx} cy={cy} r="1.6" fill={t >= 6 ? glow : '#fde047'} />
              </g>
            );
          })}
        {t >= 10 && antlers &&
          sides.map((s) => gl(x, <circle key={'tip' + s} cx={pt(-28 * s * g, -66 * g)[0]} cy={pt(-28 * s * g, -66 * g)[1]} r="2.2" fill={glow} filter={a.url('glow')} />))}
        {/* circlet of twisted wood and leaves */}
        <path d={H('M-17 -9 Q0 -18 17 -9')} stroke={BLK} strokeWidth="5" fill="none" />
        <path d={H('M-17 -9 Q0 -18 17 -9')} stroke="#5e4428" strokeWidth="3.2" fill="none" />
        <path d={H('M-17 -10 Q0 -15 17 -10')} stroke="#2a1d10" strokeWidth="1" fill="none" strokeDasharray="3 2" />
        {[-12, -6, 0, 6, 12].map((dx, i) => (
          <path key={dx} d={H(`M${dx - 2} -12 Q${dx} -${20 + (i === 2 ? 4 : 0)} ${dx + 2} -12Z`)} fill={i === 2 && t >= 6 ? glow : i % 2 ? '#4d7c0f' : '#65a30d'} stroke={BLK} strokeWidth="0.5" />
        ))}
        {t >= 6 && gl(x, <circle cx={pt(0, -18)[0]} cy={pt(0, -18)[1]} r="1.8" fill={glow} filter={a.url('glow')} />)}
      </g>
    );
  }
  // rogue hood
  const deep = t >= 9;
  const hood = deep ? 'M-21 4 Q-26 -30 0 -40 Q26 -30 21 4 L28 36 Q13 27 12 14 Q12 -10 0 -12 Q-12 -10 -12 14 Q-13 27 -28 36Z' : 'M-20 6 Q-24 -26 0 -32 Q24 -26 20 6 L26 34 Q12 26 12 14 Q12 -10 0 -12 Q-12 -10 -12 14 Q-12 26 -26 34Z';
  const eyes = x.eye ?? (t >= 6 ? glow : undefined);
  return (
    <g>
      <path d={H('M-13 -6 Q-12 -13 0 -14 Q12 -13 13 -6 L13 16 Q0 22 -13 16Z')} fill="#000" opacity="0.72" />
      {t >= 3 && <S a={a} d={H('M-14 3 Q0 8 14 3 L13 16 Q0 24 -13 16Z')} m={hm.f} fabric />}
      {t >= 3 && <Seam d={H('M-12 9 Q0 13 12 9')} w={0.7} op={0.6} />}
      <S a={a} d={H(hood)} m={hm.f} fabric />
      <path d={H('M6 -30 Q20 -22 20 6')} stroke={light(hm.f.c[2], 0.3)} strokeWidth="1.2" fill="none" opacity="0.6" />
      {(hm.style ? hm.style === 1 || hm.style === 5 : t >= 12) && <S a={a} d={H('M-8 -34 L-16 -52 L-3 -38Z M8 -34 L16 -52 L3 -38Z')} m={hm.f} fabric />}
      {/* named hoods: a metal mask, a long tail or a feather */}
      {hm.style === 2 && <S a={a} d={H('M-13 2 Q0 6 13 2 L12 12 Q6 18 0 19 Q-6 18 -12 12Z')} m={hm.m} sw={0.8} />}
      {hm.style === 2 && <path d={H('M-6 9 L-2 10 M6 9 L2 10 M0 12 L0 17')} stroke={BLK} strokeWidth="0.8" />}
      {/* a beaked mask */}
      {hm.style === 6 && <S a={a} d={H('M-13 -4 Q0 -8 13 -4 L11 6 Q5 9 3 26 L0 32 L-3 26 Q-5 9 -11 6Z')} m={BONE} sw={0.8} />}
      {hm.style === 6 && [-6, 6].map((dx) => <path key={'bk' + dx} d={ellipse(pt(dx, -1)[0], pt(dx, -1)[1], 3.2, 3.2)} fill="#05040a" stroke={accent(hm).c[2]} strokeWidth="1" />)}
      {hm.style === 3 && <S a={a} d={H('M-4 -36 Q-18 -40 -26 -30 Q-34 -18 -46 -14 Q-34 -26 -30 -36 Q-20 -46 -2 -40Z')} m={hm.f} fabric />}
      {/* a tricorn hat */}
      {hm.style === 7 && (
        <g>
          <S a={a} d={H('M-14 -28 Q-12 -46 0 -46 Q12 -46 14 -28Z')} m={hm.f} fabric />
          <S a={a} d={H('M-32 -30 Q-18 -24 0 -26 Q18 -24 32 -30 Q24 -40 14 -38 Q8 -48 0 -50 Q-8 -48 -14 -38 Q-24 -40 -32 -30Z')} m={hm.f} fabric />
          <path d={H('M-30 -30 Q-18 -25 0 -27 Q18 -25 30 -30')} stroke={accent(hm).c[2]} strokeWidth="1.6" fill="none" />
        </g>
      )}
      {hm.style === 4 && <S a={a} d={H('M10 -30 Q24 -50 40 -54 Q30 -44 32 -36 Q22 -36 14 -26Z')} m={accent(hm)} sw={0.8} />}
      {hm.style === 5 && <S a={a} d={H('M-14 2 Q0 7 14 2 L13 18 Q6 22 0 30 Q-6 22 -13 18Z')} m={hm.f} fabric sw={0.8} />}
      {hm.style === 8 && (
        <g>
          <S a={a} d={H('M-14 -30 Q-12 -48 0 -48 Q12 -48 14 -30Z')} m={hm.f} fabric />
          <S a={a} d={H('M-38 -26 Q-20 -36 0 -34 Q20 -36 38 -26 Q30 -22 20 -24 Q0 -26 -20 -24 Q-30 -22 -38 -26Z')} m={hm.f} fabric />
          <S a={a} d={H('M-14 -34 Q0 -37 14 -34 L14 -30 Q0 -33 -14 -30Z')} m={accent(hm)} sw={0.7} />
          <S a={a} d={H('M6 -36 Q18 -56 30 -60 Q24 -50 24 -44 Q16 -42 10 -34Z')} m={accent(hm)} sw={0.7} />
        </g>
      )}
      {eyes && gl(x, <path d={H('M-8.6 -1 L-3.6 -0.2 M8.6 -1 L3.6 -0.2')} stroke={eyes} strokeWidth="1.8" strokeLinecap="round" filter={a.url('glow')} />)}
    </g>
  );
}

export { mid, P };
