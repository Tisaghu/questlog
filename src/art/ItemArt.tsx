// Gear icons in the lit-silhouette style. Each icon is the real piece, drawn by the same code as the hero:
// weapons and off-hands on their own (long ones turned diagonally), everything else worn by a dark mannequin
// and cropped to its slot, so an icon always matches what you'll look like wearing it.
// Icons are rendered once to an SVG image and cached; lists show a placeholder until theirs is ready.
import { isValidElement, useEffect, useState, type ReactElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { ClassId } from '../classes';
import type { Item } from '../game';
import type { Slot } from '../types';
import { weaponKind } from '../gear';
import { TIER_MAT, tintMat, itemStyle, GhostCtx, GHOST, Lit, MatDefs, clothMat, tierMat, useArt, ellipse, mix, type Material } from './kit';
import { gripFor, poseFor, type Cls } from './pose';
import { type G, type VSlot, type X } from './hero';
import { figure, type Part } from './Avatar';
import { offhand, weapon } from './weapons';

const VSLOTS: VSlot[] = ['weapon', 'helmet', 'armor', 'shield', 'boots', 'cape', 'gloves', 'belt', 'amulet'];

export interface IconSpec {
  slot: Slot;
  cls?: ClassId;
  tier: number;
  color: string;
  glow?: string;
  wk?: number;
  /** rim light (rarity color) */
  rim: string;
  /** named gear: metal tint */
  tint?: string;
  style?: number;
}

export const iconSpec = (it: Item, cls: ClassId | undefined, rim: string): IconSpec => ({
  slot: it.slot,
  cls,
  tier: Math.max(0, Math.min(TIER_MAT.length - 1, it.tier + (it.legendary ? 2 : 0))),
  color: it.color,
  glow: it.glow,
  wk: it.wk,
  rim,
  tint: it.tint,
  style: itemStyle(it),
});

// ---------------------------------------------------------------------------------------------
// bounding boxes straight from path data (absolute commands only, as everything in src/art is)
// ---------------------------------------------------------------------------------------------
type Box = [number, number, number, number];
function pathPts(d: string, out: [number, number][]) {
  const re = /([MLQCTSAHVZ])([^MLQCTSAHVZ]*)/gi;
  let m: RegExpExecArray | null;
  let cx = 0, cy = 0;
  while ((m = re.exec(d))) {
    const rel = m[1] !== m[1].toUpperCase();
    const cmd = m[1].toUpperCase();
    const n = (m[2].match(/-?\d*\.?\d+(?:e-?\d+)?/g) ?? []).map(Number);
    // relative commands offset every point in a segment from where the segment starts
    const pt = (x: number, y: number, ox: number, oy: number): [number, number] => (rel ? [x + ox, y + oy] : [x, y]);
    const step = (k: number) => {
      for (let i = 0; i + k <= n.length; i += k) {
        const [ox, oy] = [cx, cy];
        for (let j = 0; j < k; j += 2) out.push(pt(n[i + j], n[i + j + 1], ox, oy));
        [cx, cy] = pt(n[i + k - 2], n[i + k - 1], ox, oy);
      }
    };
    if (cmd === 'M' || cmd === 'L' || cmd === 'T') step(2);
    else if (cmd === 'Q' || cmd === 'S') step(4);
    else if (cmd === 'C') step(6);
    else if (cmd === 'A') {
      for (let i = 0; i + 7 <= n.length; i += 7) {
        const [rx, ry] = [n[i], n[i + 1]];
        const [x, y] = pt(n[i + 5], n[i + 6], cx, cy);
        out.push([x - rx, y - ry], [x + rx, y + ry]);
        cx = x;
        cy = y;
      }
    } else if (cmd === 'H') n.forEach((v) => out.push([(cx = rel ? cx + v : v), cy]));
    else if (cmd === 'V') n.forEach((v) => out.push([cx, (cy = rel ? cy + v : v)]));
  }
}
/** collect points from a JSX tree (paths, circles, ellipses, lines, rects), skipping glow-only groups */
function treePts(n: ReactNode, out: [number, number][]) {
  if (Array.isArray(n)) return n.forEach((c) => treePts(c, out));
  if (!isValidElement(n)) return;
  const p = n.props as Record<string, unknown>;
  if (typeof p.transform === 'string') return; // rotated bits (wand frames are baked into paths; these are rare decorations)
  if (typeof p.d === 'string') pathPts(p.d, out);
  if (typeof p.cx !== 'undefined' && typeof p.cy !== 'undefined') {
    const r = Number(p.r ?? p.rx ?? 0), ry = Number(p.r ?? p.ry ?? 0);
    out.push([Number(p.cx) - r, Number(p.cy) - ry], [Number(p.cx) + r, Number(p.cy) + ry]);
  }
  if (typeof p.x1 !== 'undefined') out.push([Number(p.x1), Number(p.y1)], [Number(p.x2), Number(p.y2)]);
  treePts(p.children as ReactNode, out);
}
const boxOf = (pts: [number, number][]): Box => {
  const xs = pts.map((p) => p[0]).filter(Number.isFinite);
  const ys = pts.map((p) => p[1]).filter(Number.isFinite);
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
};

// ---------------------------------------------------------------------------------------------
function buildX(a: X['a'], sp: IconSpec): X {
  const k: Cls = sp.cls ?? 'none';
  const vs = sp.slot === 'ring' ? undefined : (sp.slot as VSlot);
  const g = Object.fromEntries(
    VSLOTS.map((s) => {
      const on = s === vs;
      const p: G = on ? { t: sp.tier, m: sp.tint ? tintMat(tierMat(sp.tier), sp.tint) : tierMat(sp.tier), f: clothMat(sp.color, sp.tier), glow: sp.glow, on: true, jewel: sp.color, style: sp.style } : { t: 0, m: GHOST, f: GHOST, on: false };
      return [s, p];
    }),
  ) as Record<VSlot, G>;
  const art = weaponKind(sp.cls, sp.wk ?? 0).art;
  const grip = gripFor(art);
  const j = poseFor(k, grip);
  return { a, k, j, skin: '#1a1820', hair: '#0b0a0f', str: 0.5, mw: 1, g, art, grip, rim: sp.rim, cc: sp.rim, glows: [], fx: [] };
}

/** square crop [x, y, size] around where a worn piece sits */
function crop(x: X, slot: VSlot): Box {
  const j = x.j;
  const [hx, hy] = j.head;
  const sq = (cx: number, cy: number, s: number): Box => [cx - s / 2, cy - s / 2, s, s];
  switch (slot) {
    case 'helmet':
      if (x.k === 'mage') return sq(hx + 4, hy - 26 - x.g.helmet.t * 1.2, 112 + x.g.helmet.t * 2);
      if (x.k === 'druid') return sq(hx, hy - 26, 124);
      return sq(hx, hy - 6 - (x.g.helmet.t >= 5 ? 8 : 0), 80 + (x.g.helmet.t >= 5 ? 16 : 0) + (x.g.helmet.t >= 12 ? 16 : 0));
    case 'armor': {
      const w = j.sR[0] - j.sL[0] + 60;
      const cy = (j.neck[1] + j.hipL[1]) / 2 + (x.k === 'mage' ? 30 : x.k === 'druid' ? 14 : 4);
      return sq((j.sL[0] + j.sR[0]) / 2, cy, Math.max(w, x.k === 'mage' ? 190 : x.k === 'druid' ? 150 : 128));
    }
    case 'gloves': {
      const planted = x.grip === 'planted';
      const [px, py] = planted ? [(j.hL[0] + j.hR[0]) / 2, j.hR[1] - 8] : [j.hR[0] * 0.75 + j.eR[0] * 0.25, j.hR[1] * 0.75 + j.eR[1] * 0.25];
      return sq(px, py, planted ? 76 : 60);
    }
    case 'boots': {
      if (x.k === 'mage') return sq((j.aL[0] + j.aR[0]) / 2, j.aL[1] + 4, 84);
      const top = (j.kL[1] + j.aL[1]) / 2 - 8;
      return sq((j.aL[0] + j.aR[0]) / 2, (top + 352) / 2, Math.max(352 - top + 16, j.aR[0] - j.aL[0] + 64));
    }
    case 'belt':
      return sq(120, j.hipL[1] - 2, 76);
    case 'amulet':
      return sq(j.neck[0], j.neck[1] + 24, 64);
    case 'cape':
      return sq(120, 196, 310);
    default:
      return sq(120, 160, 360);
  }
}

/** named ring tops: twin stones, serpent, signet, thorns, crowned, heart, halo, knot */
function ringTop(st: number, metal: string, gem: string): ReactNode {
  const K = '#020203';
  switch (st) {
    case 1:
      return (
        <g>
          <path d="M34 40 L40 30 L60 30 L66 40 L50 44Z" fill={metal} stroke={K} strokeWidth="1.2" />
          <path d="M36 30 L42 18 L48 30 L42 36Z M52 30 L58 18 L64 30 L58 36Z" fill={gem} stroke={K} strokeWidth="1.2" />
        </g>
      );
    case 2:
      return (
        <g>
          <path d="M34 42 Q36 28 50 26 Q66 24 70 34 Q72 42 64 44 Q58 44 58 38 Q56 34 50 36 Q42 38 40 44Z" fill={metal} stroke={K} strokeWidth="1.2" />
          <circle cx="64" cy="35" r="2.6" fill={gem} stroke={K} strokeWidth="0.8" />
          <path d="M70 34 L76 32 M76 32 L79 29 M76 32 L79 35" stroke="#dc2626" strokeWidth="1" fill="none" />
        </g>
      );
    case 3:
      return (
        <g>
          <path d="M34 44 L36 24 L64 24 L66 44 Q50 48 34 44Z" fill={metal} stroke={K} strokeWidth="1.3" />
          <path d="M40 28 L60 28 L59 40 L41 40Z" fill={gem} stroke={K} strokeWidth="1" />
          <path d="M45 34 L50 30 L55 34 L50 38Z" fill="none" stroke={K} strokeWidth="1.2" />
        </g>
      );
    case 4:
      return (
        <g>
          <path d="M28 44 L24 36 L32 40 L34 30 L40 38 L44 26 L48 36 L52 26 L56 36 L60 26 L64 38 L68 30 L70 40 L78 36 L74 44Z" fill={metal} stroke={K} strokeWidth="1.1" />
          <circle cx="50" cy="38" r="4.4" fill={gem} stroke={K} strokeWidth="1" />
        </g>
      );
    case 5:
      return (
        <g>
          <path d="M38 42 L36 22 L43 30 L50 16 L57 30 L64 22 L62 42Z" fill={metal} stroke={K} strokeWidth="1.2" />
          <circle cx="50" cy="32" r="6" fill={gem} stroke={K} strokeWidth="1.1" />
          <circle cx="48" cy="30" r="1.6" fill="#fff" opacity="0.7" />
        </g>
      );
    case 6:
      return (
        <g>
          <path d="M40 42 L44 34 L56 34 L60 42 L50 46Z" fill={metal} stroke={K} strokeWidth="1.2" />
          <path d="M50 40 Q38 30 40 22 Q44 16 50 22 Q56 16 60 22 Q62 30 50 40Z" fill={gem} stroke={K} strokeWidth="1.2" />
          <path d="M44 23 Q46 21 48 23" stroke="#fff" strokeWidth="1" fill="none" opacity="0.7" />
        </g>
      );
    case 7:
      return (
        <g>
          {Array.from({ length: 8 }, (_, i) => {
            const an = (i * Math.PI) / 4;
            return <circle key={i} cx={(50 + Math.cos(an) * 11).toFixed(1)} cy={(30 + Math.sin(an) * 11).toFixed(1)} r="2.6" fill={metal} stroke={K} strokeWidth="0.7" />;
          })}
          <circle cx="50" cy="30" r="8" fill={gem} stroke={K} strokeWidth="1.2" />
          <circle cx="47" cy="27" r="2" fill="#fff" opacity="0.7" />
        </g>
      );
    default:
      return (
        <g>
          <path d="M34 40 Q34 24 44 28 Q50 32 56 28 Q66 24 66 40 Q58 36 50 42 Q42 36 34 40Z" fill={metal} stroke={K} strokeWidth="1.2" />
          <path d="M40 30 Q50 22 60 30" stroke={K} strokeWidth="1" fill="none" />
          <path d="M45 30 L50 22 L55 30 L50 35Z" fill={gem} stroke={K} strokeWidth="1.1" />
        </g>
      );
  }
}

function Ring({ sp }: { sp: IconSpec }) {
  const a = useArt();
  const m = sp.tint ? tintMat(tierMat(sp.tier), sp.tint, 0.4) : tierMat(sp.tier);
  const gem: Material = { name: 'gem' + sp.color.slice(1), c: ['#05040a', sp.color, sp.color, '#ffffff'], tex: 'crystal', band: 0 };
  const t = sp.tier;
  const st = sp.style ?? 0;
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100" height="100">
      <MatDefs a={a} mats={[m, gem]} rim={sp.rim} w={100} h={100} />
      <Lit
        a={a}
        glows={
          t >= 6 ? (
            <g>
              <circle cx="50" cy="30" r="5" fill={sp.glow ?? sp.color} filter={a.url('glow')} />
            </g>
          ) : undefined
        }
      >
        <g>
          <path d={`${ellipse(50, 60, 30, 26)} ${ellipse(50, 60, 21, 17)}`} fill={a.url('m-' + m.name)} fillRule="evenodd" stroke="#020203" strokeWidth="1.4" />
          {t >= 3 && <path d="M30 48 L36 44 M64 44 L70 48 M24 64 L28 72 M76 64 L72 72" stroke={m.c[3]} strokeWidth="1.2" opacity="0.7" />}
          {t >= 9 && <path d="M38 40 L32 30 L42 36Z M62 40 L68 30 L58 36Z" fill={a.url('m-' + m.name)} stroke="#020203" strokeWidth="1" />}
          {st ? (
            ringTop(st, a.url('m-' + m.name), a.url('m-' + gem.name))
          ) : (
            <g>
              <path d="M40 40 L44 30 L56 30 L60 40 L50 44Z" fill={a.url('m-' + m.name)} stroke="#020203" strokeWidth="1.2" />
              <path d={t >= 6 ? 'M41 28 L50 14 L59 28 L50 36Z' : 'M43 30 L50 20 L57 30 L50 35Z'} fill={a.url('m-' + gem.name)} stroke="#020203" strokeWidth="1.2" />
              <path d="M50 20 L54 28" stroke="#fff" strokeWidth="1" opacity="0.7" />
            </g>
          )}
        </g>
      </Lit>
    </svg>
  );
}

function ItemFig({ sp }: { sp: IconSpec }) {
  const a = useArt();
  const x = buildX(a, sp);
  const vs = sp.slot as VSlot;
  const solo = vs === 'weapon' || vs === 'shield';
  let node: ReactNode;
  let mats: Material[];
  let vb: Box;
  if (solo) {
    node = vs === 'weapon' ? weapon(x) : offhand(x);
    const glows = [...x.glows];
    const fx = [...x.fx];
    mats = [x.g[vs].m, x.g[vs].f, ...[0, 3, 5, 6, 9].map(tierMat), GHOST];
    const pts: [number, number][] = [];
    treePts(node, pts);
    treePts(fx, pts);
    if (pts.length < 2) pts.push([100, 100], [140, 200]);
    // long pole weapons: frame the head and the top of the shaft, and let the rest run off the edge
    if (vs === 'weapon' && x.grip === 'side') {
      const [, yy0, , yy1] = boxOf(pts);
      const cut = yy0 + (yy1 - yy0) * 0.55;
      const top = pts.filter(([, py]) => py <= cut);
      if (top.length >= 2) pts.splice(0, pts.length, ...top);
    }
    const [x0, y0, x1, y1] = boxOf(pts);
    const w = x1 - x0, h = y1 - y0;
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    // long weapons are turned diagonally, classic icon style; planted ones point-down, so turn them the other way
    const turn = vs === 'weapon' && h > w * 1.6 ? (x.grip === 'planted' ? -135 : 45) : 0;
    const r = (turn * Math.PI) / 180;
    const [rx0, ry0, rx1, ry1] = turn ? boxOf(pts.map(([px, py]) => [cx + (px - cx) * Math.cos(r) - (py - cy) * Math.sin(r), cy + (px - cx) * Math.sin(r) + (py - cy) * Math.cos(r)] as [number, number])) : [x0, y0, x1, y1];
    const size = Math.max(rx1 - rx0, ry1 - ry0) * 1.08 + 6;
    vb = [(rx0 + rx1) / 2 - size / 2, (ry0 + ry1) / 2 - size / 2, size, size];
    const rot = turn ? `rotate(${turn} ${cx} ${cy})` : undefined;
    node = (
      <g transform={rot}>
        {node}
        {fx}
      </g>
    );
    return (
      <svg xmlns="http://www.w3.org/2000/svg" viewBox={vb.join(' ')} width="100" height="100">
        <MatDefs a={a} mats={mats} rim={sp.rim} w={size} h={size} y={vb[1]} x={vb[0]} />
        <Lit a={a} glows={<g transform={rot}>{glows}</g>}>
          {node}
        </Lit>
      </svg>
    );
  }
  const skip: Part[] = ['weapon', 'offhand', 'back'];
  if (vs !== 'armor' && vs !== 'gloves') skip.push('arms');
  if (vs === 'boots') skip.push('torso', 'cape');
  const f = figure(x, skip);
  vb = crop(x, vs);
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox={vb.join(' ')} width="100" height="100">
      <MatDefs a={a} mats={[...f.mats, GHOST]} rim={mix(sp.rim, '#000000', 0.45)} w={vb[2]} h={vb[3]} y={vb[1]} x={vb[0]} />
      <Lit a={a} glows={<g>{x.glows}</g>}>
        {f.node}
      </Lit>
    </svg>
  );
}

const cache = new Map<string, string>();
const keyOf = (sp: IconSpec) => [sp.slot === 'ring' ? 'ring' : sp.slot, sp.slot === 'ring' ? '' : (sp.cls ?? 'none'), sp.tier, sp.color, sp.glow ?? '', sp.slot === 'weapon' ? (sp.wk ?? 0) : '', sp.rim, sp.tint ?? '', sp.style ?? 0].join('|');

/** render an art element once to an SVG data URL and cache it by key */
export function svgUrl(key: string, el: () => ReactElement): string {
  let u = cache.get(key);
  if (!u) {
    const svg = renderToStaticMarkup(<GhostCtx.Provider value={key.startsWith('item|')}>{el()}</GhostCtx.Provider>);
    u = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    cache.set(key, u);
  }
  return u;
}

/** the icon as an SVG data URL (rendered once, then cached) */
export function itemIconUrl(sp: IconSpec): string {
  return svgUrl('item|' + keyOf(sp), () => (sp.slot === 'ring' ? <Ring sp={sp} /> : <ItemFig sp={sp} />));
}

// render queued art a few pieces at a time, so opening a long list never freezes the app
const queue: (() => void)[] = [];
let pumping = false;
function pump() {
  if (pumping) return;
  pumping = true;
  const step = () => {
    const t0 = performance.now();
    while (queue.length && performance.now() - t0 < 12) queue.shift()!();
    if (queue.length) setTimeout(step, 0);
    else pumping = false;
  };
  setTimeout(step, 0);
}

/** cached art as an image; shows `fallback` for a moment while it is drawn */
export function CachedArt({ k, make, size = 40, fallback, className = 'item-art' }: { k: string; make: () => string; size?: number; fallback?: ReactNode; className?: string }) {
  const [url, setUrl] = useState(() => cache.get(k));
  useEffect(() => {
    const hit = cache.get(k);
    if (hit) return setUrl(hit);
    let live = true;
    queue.push(() => {
      const u = make();
      if (live) setUrl(u);
    });
    pump();
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [k]);
  if (!url) return <span className={className + ' pending'} style={{ width: size, height: size, fontSize: size * 0.55 }}>{fallback}</span>;
  return <img className={className} src={url} width={size} height={size} alt="" draggable={false} />;
}

/** a gear icon; shows `fallback` (the old emoji) for a moment while the art is drawn */
export function ItemIcon({ spec, size = 40, fallback }: { spec: IconSpec; size?: number; fallback?: ReactNode }) {
  return <CachedArt k={'item|' + keyOf(spec)} make={() => itemIconUrl(spec)} size={size} fallback={fallback} />;
}

/** shorthand: an item (as instItem / gearItem / lookItem give it) with a rarity-colored rim */
export function GearIcon({ it, cls, rim, size = 40, fallback }: { it: Item; cls: ClassId | undefined; rim: string; size?: number; fallback?: ReactNode }) {
  return <ItemIcon spec={iconSpec(it, cls, rim)} size={size} fallback={fallback} />;
}

/** an empty slot: a faded outline of a plain item that would go there */
export function SlotGhost({ slot, cls, size = 40, fallback }: { slot: Slot; cls: ClassId | undefined; size?: number; fallback?: ReactNode }) {
  const sp: IconSpec = { slot, cls, tier: 0, color: '#6b7280', rim: '#3f3f46' };
  const k = 'item|' + keyOf(sp);
  return <CachedArt k={k} make={() => itemIconUrl(sp)} size={size} fallback={fallback} className="item-art slot-ghost" />;
}
