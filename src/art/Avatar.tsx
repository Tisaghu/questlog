// The hero portrait in the "lit silhouette" style. Same props as the old avatar.
// Two stacked SVGs: a static, heavily filtered figure, and a light overlay for the idle motion
// (flames, runes, motes, sparkles), so animating never repaints the expensive layer.
import { cosmeticById } from '../cosmetics';
import type { ReactNode } from 'react';
import type { Hero, Slot } from '../types';
import { BODY_MAX, bodyStage, lookItem, resolveItem, type Item } from '../game';
import { classInfo } from '../classes';
import { RARITY, weaponKind, type Rarity } from '../gear';
import { UNIQUE_COLOR } from '../uniques';
import { MatDefs, Lit, useArt, clothMat, tierMat, tintMat, itemStyle, TIER_MAT, spark, f1, type Material } from './kit';
import { poseFor, gripFor, type Cls, type Joints } from './pose';
import { amulet, arms, belt, cape, head, legs, torso, type G, type VSlot, type X } from './hero';
import { backGear, offhand, weapon } from './weapons';

interface Props {
  hero: Hero;
  size?: number;
  preview?: Partial<Record<Slot, string>>;
}

export const AV_W = 240;
export const AV_Y = -30;
export const AV_H = 392;

const SLOTS: VSlot[] = ['weapon', 'helmet', 'armor', 'shield', 'boots', 'cape', 'gloves', 'belt', 'amulet'];
/** the plain clothes each class wears under (or instead of) gear */
const BASE: Record<Cls, string> = { none: '#4a4038', warrior: '#3a3532', mage: '#2e2a78', druid: '#5b4632', rogue: '#24262f' };
const RANK: Rarity[] = ['common', 'uncommon', 'rare', 'epic', 'legendary'];

function piece(it: Item | undefined, base: string): G {
  if (!it) return { t: 0, m: tierMat(0), f: clothMat(base, 0), on: false };
  const t = Math.max(0, Math.min(TIER_MAT.length - 1, it.tier + (it.legendary ? 2 : 0)));
  return { t, m: it.tint ? tintMat(tierMat(t), it.tint) : tierMat(t), f: clothMat(it.color, t), glow: it.glow, on: true, jewel: it.color, style: itemStyle(it) };
}

/** wider shoulders and arms with strength */
function strong(j: Joints, str: number, planted: boolean): Joints {
  const d = (str - 0.4) * 9;
  const mv = (p: [number, number], s: number): [number, number] => [p[0] + s * d, p[1]];
  return { ...j, sL: mv(j.sL, -1), sR: mv(j.sR, 1), eL: mv(j.eL, -1), eR: mv(j.eR, 1), hL: planted ? j.hL : mv(j.hL, -0.6), hR: planted ? j.hR : mv(j.hR, 0.6) };
}

export function Avatar({ hero, size = 160, preview }: Props) {
  const a = useArt();
  const cls = hero.cls;
  const k: Cls = cls ?? 'none';
  const eq = { ...hero.equipped, ...preview };
  const items: Partial<Record<VSlot, Item>> = {};
  for (const s of SLOTS) {
    const real = resolveItem(hero, eq[s], cls);
    // transmog: show a found look instead (only where something is worn, and not while previewing that slot)
    const mog = real && !preview?.[s] ? lookItem(hero.mog?.[s], cls) : undefined;
    items[s] = mog && real ? { ...real, color: mog.color, trim: mog.trim, glow: mog.glow, tier: mog.tier, legendary: mog.legendary, wk: mog.wk, tint: mog.tint, name: mog.name, set: mog.set, uid: mog.uid, rarity: mog.rarity, look: mog.look } : real;
  }
  const g = Object.fromEntries(SLOTS.map((s) => [s, piece(items[s], BASE[k])])) as Record<VSlot, G>;
  // style shop dye: recolors the cloth of everything worn (metal keeps its look)
  const dye = cosmeticById(hero.dye)?.value;
  if (dye) for (const s of SLOTS) g[s] = { ...g[s], f: clothMat(dye, g[s].t) };
  const aura = cosmeticById(hero.aura)?.value;
  const art = weaponKind(cls, items.weapon?.wk).art;
  const grip = gripFor(art);
  const str = bodyStage(hero, 'STR') / BODY_MAX;
  const int = bodyStage(hero, 'INT');
  const vit = bodyStage(hero, 'VIT');
  const wis = bodyStage(hero, 'WIS');
  const j = strong(poseFor(k, grip), str, grip === 'planted');
  const cc = classInfo(cls)?.color ?? '#8b5cf6';
  // rim light: the best rarity worn, else the class color
  const all = Object.values(items).filter(Boolean) as Item[];
  const uq = all.some((i) => i.uq);
  const best = all.reduce((r, i) => Math.max(r, i.rarity ? RANK.indexOf(i.rarity) : -1), -1);
  const rim = uq ? UNIQUE_COLOR : best >= 2 ? RARITY[RANK[best]].color : cc;
  const topTier = Math.max(-1, ...SLOTS.map((s) => (g[s].on ? g[s].t : -1)));
  const x: X = { a, k, j, skin: hero.skin, hair: hero.hair, str, mw: 0.92 + 0.22 * str, g, art, grip, rim, cc, glows: [], fx: [] };
  const { node: figN, mats } = figure(x);

  const fx: ReactNode[] = [...x.fx];
  if (int > 0) fx.push(<Runes key="runes" stage={int} />);
  if (vit >= 3) fx.push(<LifeMotes key="motes" stage={vit} />);
  if (wis > 0) fx.push(<Owl key="owl" stage={wis} j={j} />);
  if (topTier >= 7) fx.push(<Sparkles key="sp" color={rim} many={topTier >= 11} />);
  if (topTier >= 15) fx.push(<Ascendance key="asc" color={rim} tier={topTier} />);
  if (aura) fx.push(<Aura key="aura" color={aura} />);

  const W = AV_W;
  const vb = `0 ${AV_Y} ${W} ${AV_H}`;
  return (
    <div className="av" style={{ width: size, height: (size * AV_H) / W }}>
      <svg viewBox={vb} className="avatar av-static" width={size} height={(size * AV_H) / W}>
        <MatDefs a={a} mats={mats} rim={rim} w={W} h={AV_H} y={AV_Y} />
        <defs>
          <radialGradient id={`${a.u}-halo`} cx="0.5" cy="0.4" r="0.5">
            <stop offset="0" stopColor={rim} stopOpacity="0.34" />
            <stop offset="0.55" stopColor={rim} stopOpacity="0.08" />
            <stop offset="1" stopColor={rim} stopOpacity="0" />
          </radialGradient>
          <radialGradient id={`${a.u}-life`} cx="0.5" cy="0.55" r="0.5">
            <stop offset="0" stopColor="#fb7185" stopOpacity={0.06 + vit * 0.05} />
            <stop offset="0.7" stopColor="#f97316" stopOpacity={0.02 + vit * 0.02} />
            <stop offset="1" stopColor="#f97316" stopOpacity="0" />
          </radialGradient>
        </defs>
        {/* backdrop */}
        <ellipse cx="120" cy="150" rx="120" ry="190" fill={`url(#${a.u}-halo)`} />
        <circle cx="120" cy="128" r="88" fill="none" stroke={rim} strokeWidth="1" opacity="0.35" />
        {topTier >= 15 && <path d="M100 350 L108 -20 L132 -20 L140 350Z" fill={rim} opacity="0.07" />}
        {topTier >= 10 && <circle cx="120" cy="128" r="96" fill="none" stroke={rim} strokeWidth="0.6" strokeDasharray="2 5" opacity="0.4" />}
        {vit > 0 && <ellipse cx="120" cy="190" rx={70 + vit * 5} ry={150 + vit * 4} fill={`url(#${a.u}-life)`} />}
        <ellipse cx="120" cy="350" rx="80" ry="9" fill="#000" opacity="0.7" filter={a.url('soft')} />
        <path d="M34 350 L206 350" stroke={rim} strokeWidth="1" opacity="0.4" />
        <Lit
          a={a}
          glows={<g>{x.glows}</g>}
        >
          {figN}
        </Lit>
      </svg>
      <svg viewBox={vb} className="av-fx" width={size} height={(size * AV_H) / W}>
        <defs>
          <filter id="fxglow" x="-80%" y="-80%" width="260%" height="260%">
            <feGaussianBlur stdDeviation="2.2" result="b" />
            <feMerge>
              <feMergeNode in="b" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <filter id="fxsoft" x="-80%" y="-80%" width="260%" height="260%">
            <feGaussianBlur stdDeviation="6" />
          </filter>
        </defs>
        {fx}
      </svg>
    </div>
  );
}

// ---------------- stat effects (overlay) ----------------
function Runes({ stage }: { stage: number }) {
  const n = [0, 1, 2, 3, 5, 7][stage] ?? 7;
  const glyphs = ['M0 -4 L0 4 M-3 -2 L3 2', 'M-3 4 L0 -4 L3 4', 'M-3.2 0 Q0 -6 3.2 0 Q0 6 -3.2 0 M0 -5 L0 5', 'M-3 -4 L3 -4 L-3 4 L3 4', 'M0 -4 L3.6 2.4 L-3.6 2.4Z M0 -1 L0 5', 'M-3.6 0 L3.6 0 M0 -4 L0 4 M-2.4 -2.4 L2.4 2.4', 'M-3 -4 Q3 0 -3 4'];
  const col = stage >= 4 ? '#93c5fd' : '#60a5fa';
  return (
    <g filter="url(#fxglow)">
      {Array.from({ length: n }, (_, i) => {
        const side = i % 2 ? 1 : -1;
        const row = Math.floor(i / 2);
        const px = 120 + side * (86 - row * 4);
        const py = 70 + row * 34 + (side > 0 ? 12 : 0);
        return (
          <g key={i} className="av-rune" style={{ animationDelay: `${i * 0.45}s` }}>
            <path d={glyphs[i % glyphs.length]} transform={`translate(${px} ${py}) scale(${stage >= 5 ? 1.5 : 1.2})`} stroke={col} strokeWidth="1.2" fill="none" strokeLinecap="round" />
          </g>
        );
      })}
    </g>
  );
}

function LifeMotes({ stage }: { stage: number }) {
  const pts = [
    [70, 250],
    [170, 230],
    [80, 150],
    [164, 140],
    [60, 200],
    [180, 280],
  ].slice(0, (stage - 2) * 2);
  return (
    <g>
      {pts.map(([px, py], i) => (
        <path key={i} className="av-mote" d={`M${px} ${py - 3} L${px + 2} ${py} L${px} ${py + 3} L${px - 2} ${py}Z`} fill="#fda4af" filter="url(#fxglow)" style={{ animationDelay: `${i * 0.55}s` }} />
      ))}
    </g>
  );
}

/** top tiers (Abyssal and up): a slow rune halo behind the head, rising light motes and, at the very top, orbiting shards */
function Ascendance({ color, tier }: { color: string; tier: number }) {
  const R = 30;
  const runes = Array.from({ length: 12 }, (_, i) => {
    const an = (i / 12) * Math.PI * 2;
    const [cx, cy] = [120 + Math.cos(an) * R, 46 + Math.sin(an) * R];
    return <path key={i} d={`M${f1(cx - 2)} ${f1(cy - 3)} L${f1(cx + 2)} ${f1(cy)} L${f1(cx - 2)} ${f1(cy + 3)}`} stroke={color} strokeWidth="1" fill="none" />;
  });
  return (
    <g>
      <g className="av-spin" style={{ transformOrigin: '120px 46px', animationDuration: '24s' }} opacity="0.75" filter="url(#fxglow)">
        <circle cx="120" cy="46" r={R} fill="none" stroke={color} strokeWidth="0.8" opacity="0.6" />
        {runes}
      </g>
      {[60, 92, 150, 182].map((px, i) => (
        <circle key={px} className="av-mote" cx={px} cy={330 - i * 12} r="1.6" fill={color} style={{ animationDelay: `${i * 0.7}s` }} filter="url(#fxglow)" />
      ))}
      {tier >= 18 && (
        <g className="av-spin" style={{ transformOrigin: '120px 190px', animationDuration: '14s' }}>
          {[0, 1, 2].map((i) => {
            const an = (i / 3) * Math.PI * 2;
            const [cx, cy] = [120 + Math.cos(an) * 100, 190 + Math.sin(an) * 100];
            return <path key={i} d={`M${f1(cx)} ${f1(cy - 7)} L${f1(cx + 3.5)} ${f1(cy)} L${f1(cx)} ${f1(cy + 7)} L${f1(cx - 3.5)} ${f1(cy)}Z`} fill={color} filter="url(#fxglow)" />;
          })}
        </g>
      )}
    </g>
  );
}

/** a bought aura: a soft glow at the feet and sparks drifting up around the hero */
function Aura({ color }: { color: string }) {
  const pts = [[40, 250], [200, 236], [62, 150], [182, 120], [28, 90], [214, 70], [96, 30], [150, 18], [120, 296]];
  return (
    <g>
      <ellipse cx="120" cy="344" rx="70" ry="12" fill={color} opacity="0.35" />
      <ellipse cx="120" cy="344" rx="46" ry="7" fill={color} opacity="0.45" />
      {pts.map(([px, py], i) => (
        <circle key={i} className="av-twinkle" cx={px} cy={py} r={i % 3 ? 2 : 3} fill={color} style={{ animationDelay: `${i * 0.29}s` }} />
      ))}
    </g>
  );
}

function Sparkles({ color, many }: { color: string; many: boolean }) {
  const pts = many
    ? [[28, 60], [212, 40], [20, 190], [222, 170], [46, 6], [196, 250], [120, -14], [34, 270]]
    : [[30, 70], [210, 52], [24, 200], [216, 180]];
  return (
    <g>
      {pts.map(([px, py], i) => (
        <path key={i} className="av-twinkle" d={spark(px, py, 5)} fill={color} style={{ animationDelay: `${i * 0.37}s` }} />
      ))}
    </g>
  );
}

/** the owl companion (WIS): perched on the shoulder, then flying, then a glowing spirit */
function Owl({ stage, j }: { stage: number; j: Joints }) {
  const spirit = stage >= 4;
  const flying = stage >= 3;
  const [ox, oy] = flying ? [36, 40] : [j.sL[0] - 6, j.sL[1] - 22];
  const s = 1.3 + stage * 0.1;
  const body = spirit ? '#bae6fd' : stage >= 2 ? '#3a3440' : '#3b2a1c';
  const lit = spirit ? '#ffffff' : stage >= 2 ? '#8b8496' : '#8a6a48';
  const eye = spirit ? '#7dd3fc' : '#fbbf24';
  const P = (d: string) => d.replace(/(-?\d+\.?\d*) (-?\d+\.?\d*)/g, (_, px, py) => `${f1(ox + +px * s)} ${f1(oy + +py * s)}`);
  return (
    <g className={flying ? 'av-bob' : undefined} opacity={spirit ? 0.9 : 1} filter={spirit ? 'url(#fxglow)' : undefined}>
      {flying && (
        <g>
          <path d={P('M-5 0 Q-18 -10 -22 2 Q-14 0 -6 6Z')} fill={body} stroke="#020203" strokeWidth="0.8" />
          <path d={P('M5 0 Q18 -10 22 2 Q14 0 6 6Z')} fill={body} stroke="#020203" strokeWidth="0.8" />
          <path d={P('M8 -2 Q17 -8 21 1')} stroke={lit} strokeWidth="0.8" fill="none" />
        </g>
      )}
      <path d={P('M-6 -5 L-7 -11 L-3 -7 Q0 -8 3 -7 L7 -11 L6 -5 Q8 4 4 9 Q0 11 -4 9 Q-8 4 -6 -5Z')} fill={body} stroke="#020203" strokeWidth="0.9" />
      <path d={P('M4 -6 Q8 2 4 8')} stroke={lit} strokeWidth="1" fill="none" />
      <path d={P('M-3.5 1 Q0 -1 3.5 1 Q3 7 0 8.5 Q-3 7 -3.5 1Z')} fill={lit} opacity="0.35" />
      <circle cx={ox - 2.6 * s} cy={oy - 3.6 * s} r={1.9 * s} fill={eye} filter="url(#fxglow)" />
      <circle cx={ox + 2.6 * s} cy={oy - 3.6 * s} r={1.9 * s} fill={eye} filter="url(#fxglow)" />
      <circle cx={ox - 2.6 * s} cy={oy - 3.6 * s} r={0.7 * s} fill="#020203" />
      <circle cx={ox + 2.6 * s} cy={oy - 3.6 * s} r={0.7 * s} fill="#020203" />
      {!flying && <path d={P('M-8 11 Q0 9 8 11')} stroke="#020203" strokeWidth="1.6" fill="none" />}
    </g>
  );
}

/** the whole figure, back to front, plus the materials its defs need */
export type Part = 'weapon' | 'offhand' | 'back' | 'arms' | 'torso' | 'cape';
export function figure(x: X, skip: Part[] = []): { node: ReactNode; mats: Material[] } {
  const { g, k } = x;
  const capeN = skip.includes('cape') ? null : cape(x);
  const backN = skip.includes('back') ? null : backGear(x);
  const legsN = legs(x);
  const torsoN = skip.includes('torso') ? null : torso(x);
  const beltN = belt(x);
  const amuletN = amulet(x);
  const weaponN = skip.includes('weapon') ? null : weapon(x);
  const offN = skip.includes('offhand') ? null : offhand(x);
  const armsN = skip.includes('arms') ? null : arms(x);
  const headN = head(x);
  const mats: Material[] = SLOTS.flatMap((s) => [g[s].m, g[s].f]).concat([tierMat(0), tierMat(3), tierMat(5), tierMat(6), tierMat(9)]);
  // dark-inner variant of the robe fabric
  if (k === 'mage') mats.push({ ...g.armor.f, name: g.armor.f.name + 'i' });
  return {
    mats,
    node: (
      <>
        {capeN}
        {backN}
        {legsN}
        {torsoN}
        {beltN}
        {amuletN}
        {k === 'rogue' && offN}
        {weaponN}
        {armsN}
        {k !== 'rogue' && offN}
        {headN}
      </>
    ),
  };
}

/** a hero-shaped enemy (knights, kings, pirates): every slot at one tier, cloth in its own color */
export function enemyX(a: X['a'], o: { cls: Cls; t: number; wk?: number; cloth: string; eye: string; skin?: string; no?: VSlot[] }): X {
  const k = o.cls;
  const g = Object.fromEntries(
    SLOTS.map((s) => {
      const on = !o.no?.includes(s);
      const p: G = { t: o.t, m: tierMat(o.t), f: clothMat(o.cloth, o.t), glow: o.eye, on, jewel: o.eye };
      return [s, p];
    }),
  ) as Record<VSlot, G>;
  const art = weaponKind(k === 'none' ? undefined : k, o.wk ?? 0).art;
  const grip = gripFor(art);
  const j = poseFor(k, grip);
  return { a, k, j, skin: o.skin ?? '#7a6a5a', hair: '#151217', str: 0.7, mw: 1.07, g, art, grip, rim: o.eye, cc: o.eye, glows: [], fx: [], eye: o.eye };
}
