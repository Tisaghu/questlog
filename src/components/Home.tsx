// Homestead tab: a drawn little village that grows as you build, plus building sheets, trophies, decor and Epic Quests.
import { CreatureIcon } from '../art/CreatureIcon';
import { hasCreature } from '../art/creatures';
import { useState, type ReactNode } from 'react';
import { useStore } from '../store';
import type { Hero, Task } from '../types';
import { MATS } from '../crafting';
import { DecorArt, DecorIcon } from '../art/DecorArt';
import { MatAmt, MatArt } from '../art/MatArt';
import { petStage } from '../pets';
import {
  BUILDINGS, DECOR, DECOR_MAX, DECOR_STAR_XP, EPIC_MIN_SUBTASKS, decorStars, polishCost, MAX_BLEVEL, TROPHY_SLOTS, buildingById, epicReward, homeOf, pending, production, upgradeCostB, type BuildingId,
} from '../homestead';
import { haptic } from '../native';
import { fmtDate } from '../time';
import { Bar, Empty, Sheet, useNow } from './ui';
import { PinButton } from './Pin';
import { PetArt } from '../art/pets';

/** the current hour (sky colour); dev: #hour=22 */
function useNowHour() {
  const now = useNow(10 * 60_000);
  const dev = import.meta.env.DEV ? location.hash.match(/hour=(\d+)/)?.[1] : undefined;
  return dev ? Number(dev) : new Date(now).getHours();
}

const NONE: Task[] = [];

/** buildings with a full store (for the tab badge) */
export function useHomeAlerts() {
  return useStore((s) => (['garden', 'mine', 'vault'] as BuildingId[]).filter((b) => pending(s.hero, b).full).length);
}

// ================= the scene =================
type P = { x: number; y: number };
const SPOTS: Record<BuildingId, P> = {
  mine: { x: 300, y: 118 },
  library: { x: 92, y: 132 },
  house: { x: 186, y: 150 },
  vault: { x: 278, y: 192 },
  garden: { x: 70, y: 208 },
  trophy: { x: 180, y: 222 },
  stable: { x: 58, y: 282 },
  jeweler: { x: 136, y: 284 },
  forge: { x: 232, y: 286 },
  yard: { x: 312, y: 272 },
};
const DECOR_SPOT: Record<string, P & { s?: number }> = {
  fountain: { x: 186, y: 182, s: 22 },
  flowers: { x: 108, y: 226, s: 14 },
  windmill: { x: 30, y: 128, s: 30 },
  campfire: { x: 246, y: 236, s: 16 },
  statue: { x: 142, y: 186, s: 22 },
  dragon: { x: 340, y: 210, s: 22 },
  banners: { x: 222, y: 120, s: 16 },
  lanterns: { x: 160, y: 250, s: 13 },
  pethouse: { x: 22, y: 248, s: 20 },
  totem: { x: 340, y: 160, s: 18 },
  anchor: { x: 330, y: 300, s: 18 },
  hourglass: { x: 70, y: 186, s: 16 },
  bigtree: { x: 346, y: 108, s: 30 },
  lectern: { x: 96, y: 262, s: 14 },
  elitehead: { x: 276, y: 196, s: 14 },
  sunstone: { x: 300, y: 92, s: 22 },
};

function Sky({ hour }: { hour: number }) {
  const night = hour < 6 || hour >= 21;
  const dusk = !night && (hour >= 18 || hour < 8);
  const [a, b] = night ? ['#0b1026', '#24204a'] : dusk ? ['#4c2a6b', '#f59e6b'] : ['#5fb6f5', '#cdeefe'];
  return (
    <>
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={a} />
          <stop offset="1" stopColor={b} />
        </linearGradient>
        <linearGradient id="grass" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={night ? '#1f4d2f' : '#5cb85c'} />
          <stop offset="1" stopColor={night ? '#163a24' : '#3f9a48'} />
        </linearGradient>
      </defs>
      <rect width="360" height="320" fill="url(#sky)" />
      {night ? (
        <>
          {[20, 70, 130, 200, 260, 320, 45, 175, 300].map((x, i) => (
            <circle key={i} cx={x} cy={12 + ((i * 37) % 50)} r={i % 3 ? 0.9 : 1.4} fill="#fff" opacity={0.8} />
          ))}
          <circle cx="40" cy="30" r="13" fill="#fef9c3" />
          <circle cx="46" cy="26" r="11" fill="#24204a" />
        </>
      ) : (
        <>
          <circle cx="40" cy="32" r="16" fill={dusk ? '#fb923c' : '#fde047'} opacity="0.95" />
          <g fill="#fff" opacity="0.85">
            <ellipse cx="150" cy="30" rx="22" ry="8" />
            <ellipse cx="168" cy="26" rx="14" ry="8" />
            <ellipse cx="250" cy="20" rx="18" ry="6" />
          </g>
        </>
      )}
      {/* far hills */}
      <path d="M0 110 Q60 70 120 100 T240 92 T360 96 V320 H0Z" fill={night ? '#1d3b2a' : '#7fc97f'} opacity="0.7" />
      <path d="M250 120 Q300 60 360 90 V140 H250Z" fill={night ? '#3a3a4a' : '#9ca3af'} />
      {/* ground */}
      <path d="M0 120 Q90 100 180 116 T360 112 V320 H0Z" fill="url(#grass)" />
      {/* trees */}
      {[[14, 196, 22], [340, 118, 18], [126, 104, 16], [250, 112, 16], [346, 300, 20], [100, 312, 16], [16, 302, 16]].map(([x, y, sz], i) => (
        <text key={i} x={x} y={y} fontSize={sz} textAnchor="middle">
          {i % 3 === 1 ? '🌳' : '🌲'}
        </text>
      ))}
      {/* dirt path */}
      <path d="M186 320 C176 290 200 262 186 236 C176 214 190 196 186 176" stroke={night ? '#6b5a3e' : '#c9a66b'} strokeWidth="16" fill="none" strokeLinecap="round" opacity="0.85" />
    </>
  );
}

/** a simple building: walls, roof, door, windows; grows with level */
function Bld({ p, w, h, wall, roof, roofType = 'gable', lv, children }: { p: P; w: number; h: number; wall: string; roof: string; roofType?: 'gable' | 'flat' | 'dome'; lv: number; children?: ReactNode }) {
  const s = 0.8 + lv * 0.08;
  const W = w * s;
  const H = h * s;
  const x = p.x - W / 2;
  const y = p.y - H;
  const wins = Math.min(4, 1 + Math.floor(lv / 2));
  return (
    <g>
      <ellipse cx={p.x} cy={p.y + 2} rx={W * 0.6} ry={4} fill="#0003" />
      <rect x={x} y={y} width={W} height={H} rx="2" fill={wall} stroke="#0005" strokeWidth="1" />
      {roofType === 'gable' && <path d={`M${x - 4} ${y + 1} L${p.x} ${y - H * 0.6} L${x + W + 4} ${y + 1}Z`} fill={roof} stroke="#0005" strokeWidth="1" />}
      {roofType === 'flat' && (
        <g fill={roof}>
          <rect x={x - 2} y={y - 5} width={W + 4} height={6} />
          {Array.from({ length: Math.floor(W / 8) }, (_, i) => (
            <rect key={i} x={x - 2 + i * 8} y={y - 9} width={4} height={5} />
          ))}
        </g>
      )}
      {roofType === 'dome' && <path d={`M${x - 2} ${y + 1} Q${p.x} ${y - H * 0.9} ${x + W + 2} ${y + 1}Z`} fill={roof} stroke="#0005" strokeWidth="1" />}
      <rect x={p.x - W * 0.1} y={p.y - H * 0.42} width={W * 0.2} height={H * 0.42} rx="2" fill="#5b3a1e" />
      {Array.from({ length: wins }, (_, i) => {
        const wx = x + ((i + 0.5) * W) / wins - 3;
        if (Math.abs(wx + 3 - p.x) < W * 0.14) return null;
        return <rect key={i} x={wx} y={y + H * 0.22} width={6} height={6} rx="1" fill="#fde68a" stroke="#0004" className="win" />;
      })}
      {lv >= 4 && (
        <g>
          <line x1={p.x} y1={y - H * 0.6} x2={p.x} y2={y - H * 0.6 - 12} stroke="#333" strokeWidth="1.2" />
          <path d={`M${p.x} ${y - H * 0.6 - 12} l9 3 l-9 3Z`} fill={lv >= 5 ? '#fbbf24' : '#ef4444'} />
        </g>
      )}
      {children}
    </g>
  );
}

function Plot({ p, emoji }: { p: P; emoji: string }) {
  return (
    <g opacity="0.85">
      <ellipse cx={p.x} cy={p.y - 4} rx="20" ry="8" fill="#8b6b43" opacity="0.6" />
      <line x1={p.x + 12} y1={p.y - 4} x2={p.x + 12} y2={p.y - 22} stroke="#6b4423" strokeWidth="2" />
      <rect x={p.x + 2} y={p.y - 30} width="20" height="12" rx="2" fill="#c9a66b" stroke="#6b4423" />
      <text x={p.x + 12} y={p.y - 21} fontSize="8" textAnchor="middle">
        {emoji}
      </text>
    </g>
  );
}

const E = ({ p, s, c }: { p: P; s: number; c: string }) => (
  <text x={p.x} y={p.y} fontSize={s} textAnchor="middle">
    {c}
  </text>
);

/** levels past 5 keep the building's size and add grandeur around it: a golden ring, lanterns, banners, a stone path, sparkles */
function Building({ id, lv, hour }: { id: BuildingId; lv: number; hour: number }) {
  const up = Math.max(0, lv - 5);
  const base = <BuildingBase id={id} lv={Math.min(lv, 5)} hour={hour} />;
  if (!up) return base;
  const p = SPOTS[id];
  const night = hour < 6 || hour >= 21;
  return (
    <g>
      <ellipse cx={p.x} cy={p.y + 2} rx="34" ry="7" fill="none" stroke="#fbbf24" strokeWidth="1.6" opacity="0.75" />
      {up >= 4 && <path d={`M${p.x - 5} ${p.y + 3} L${p.x - 8} ${p.y + 14} L${p.x + 8} ${p.y + 14} L${p.x + 5} ${p.y + 3}Z`} fill="#d6d3d1" stroke="#0004" strokeWidth="0.6" />}
      {up >= 3 &&
        [-1, 1].map((sd) => (
          <g key={'bn' + sd}>
            <line x1={p.x + sd * 36} y1={p.y + 2} x2={p.x + sd * 36} y2={p.y - 30} stroke="#57534e" strokeWidth="1.2" />
            <path d={`M${p.x + sd * 36} ${p.y - 30} l${sd * 9} 0 l0 12 l${-sd * 4.5} -3 l${-sd * 4.5} 3Z`} fill="#7c3aed" stroke="#fbbf24" strokeWidth="0.6" />
          </g>
        ))}
      {base}
      {up >= 2 &&
        [-1, 1].map((sd) => (
          <g key={'ln' + sd}>
            <line x1={p.x + sd * 26} y1={p.y + 2} x2={p.x + sd * 26} y2={p.y - 12} stroke="#44403c" strokeWidth="1.2" />
            <circle cx={p.x + sd * 26} cy={p.y - 14} r="2.6" fill={night ? '#fde047' : '#fbbf24'} stroke="#0005" strokeWidth="0.5" />
            {night && <circle cx={p.x + sd * 26} cy={p.y - 14} r="7" fill="#fde047" opacity="0.25" />}
          </g>
        ))}
      {up >= 5 &&
        [[-30, -40], [28, -48], [0, -66], [-18, -58]].map(([dx, dy], i) => (
          <path key={'sp' + i} className="win" d={`M${p.x + dx} ${p.y + dy - 4} L${p.x + dx + 1.2} ${p.y + dy - 1.2} L${p.x + dx + 4} ${p.y + dy} L${p.x + dx + 1.2} ${p.y + dy + 1.2} L${p.x + dx} ${p.y + dy + 4} L${p.x + dx - 1.2} ${p.y + dy + 1.2} L${p.x + dx - 4} ${p.y + dy} L${p.x + dx - 1.2} ${p.y + dy - 1.2}Z`} fill="#fef08a" />
        ))}
    </g>
  );
}

function BuildingBase({ id, lv, hour }: { id: BuildingId; lv: number; hour: number }) {
  const p = SPOTS[id];
  if (!lv && id !== 'house') return <Plot p={p} emoji={buildingById(id).emoji} />;
  const night = hour < 6 || hour >= 21;
  switch (id) {
    case 'house':
      return (
        <Bld p={p} w={54 + lv * 4} h={lv >= 3 ? 40 : 30} wall={lv >= 5 ? '#f5e6c8' : '#e8d3a8'} roof={lv >= 4 ? '#7c3aed' : '#b91c1c'} lv={lv}>
          <rect x={p.x + 14} y={p.y - (lv >= 3 ? 40 : 30) * (0.8 + lv * 0.08) - 26} width="7" height="16" fill="#7c5a3a" />
          <circle cx={p.x + 18} cy={p.y - 76 - lv * 3} r="4" fill="#e5e7eb" opacity="0.6" />
          {lv >= 5 && (
            <g>
              <rect x={p.x - 50} y={p.y - 46} width="12" height="46" fill="#e8d3a8" stroke="#0005" />
              <path d={`M${p.x - 52} ${p.y - 46} L${p.x - 44} ${p.y - 62} L${p.x - 36} ${p.y - 46}Z`} fill="#7c3aed" />
              <rect x={p.x + 38} y={p.y - 46} width="12" height="46" fill="#e8d3a8" stroke="#0005" />
              <path d={`M${p.x + 36} ${p.y - 46} L${p.x + 44} ${p.y - 62} L${p.x + 52} ${p.y - 46}Z`} fill="#7c3aed" />
            </g>
          )}
        </Bld>
      );
    case 'garden': {
      const plants = ['🌱', '🌿', '🥬', '🌻', '🍓', '🌳'];
      return (
        <g>
          <rect x={p.x - 30} y={p.y - 22} width="60" height="24" rx="4" fill="#7a5532" opacity="0.8" />
          {Array.from({ length: Math.min(8, lv * 2) }, (_, i) => (
            <E key={i} p={{ x: p.x - 22 + (i % 4) * 15, y: p.y - 10 + Math.floor(i / 4) * 11 }} s={10} c={plants[Math.min(plants.length - 1, Math.floor(i / 2) + Math.floor(lv / 2))]} />
          ))}
          {lv >= 3 && <path d={`M${p.x + 22} ${p.y - 22} l12 -16 l12 16Z`} fill="#bae6fd" opacity="0.7" stroke="#fff" />}
        </g>
      );
    }
    case 'mine':
      return (
        <g>
          <path d={`M${p.x - 34} ${p.y} Q${p.x} ${p.y - 52 - lv * 3} ${p.x + 34} ${p.y}Z`} fill="#78716c" stroke="#0005" />
          <path d={`M${p.x - 11} ${p.y} V${p.y - 16} Q${p.x} ${p.y - 26} ${p.x + 11} ${p.y - 16} V${p.y}Z`} fill="#1c1917" />
          <rect x={p.x - 13} y={p.y - 20} width="26" height="3" fill="#7c5a3a" />
          {lv >= 2 && <E p={{ x: p.x + 24, y: p.y }} s={12} c="🛒" />}
          {lv >= 4 && <E p={{ x: p.x - 22, y: p.y - 6 }} s={10} c="💎" />}
          <E p={{ x: p.x - 16, y: p.y - 22 }} s={9} c="🏮" />
        </g>
      );
    case 'vault':
      return (
        <Bld p={p} w={40} h={26} wall="#d6d3d1" roof="#a8a29e" roofType="flat" lv={lv}>
          <E p={{ x: p.x, y: p.y - 26 - lv * 2 }} s={11} c="🪙" />
          {lv >= 3 && [-14, 14].map((dx) => <rect key={dx} x={p.x + dx - 2} y={p.y - 22} width="4" height="22" fill="#f5f5f4" />)}
        </Bld>
      );
    case 'library':
      return (
        <Bld p={p} w={40} h={26} wall="#e0e7ff" roof="#3b82f6" roofType="dome" lv={lv}>
          <E p={{ x: p.x + 16, y: p.y - 4 }} s={10} c="📚" />
        </Bld>
      );
    case 'yard':
      return (
        <g>
          <ellipse cx={p.x} cy={p.y - 6} rx="30" ry="12" fill="#d6b98a" opacity="0.8" stroke="#7c5a3a" strokeDasharray="3 2" />
          {Array.from({ length: Math.min(4, lv) }, (_, i) => (
            <E key={i} p={{ x: p.x - 18 + i * 12, y: p.y - 4 }} s={11} c={i === 0 ? '🎯' : '🪵'} />
          ))}
          {lv >= 5 && <E p={{ x: p.x + 22, y: p.y - 16 }} s={12} c="🏟️" />}
        </g>
      );
    case 'stable':
      return (
        <Bld p={p} w={38} h={22} wall="#b45309" roof="#7c2d12" lv={lv}>
          <path d={`M${p.x - 4} ${p.y - 9} l8 9 M${p.x + 4} ${p.y - 9} l-8 9`} stroke="#fde68a" strokeWidth="1.2" />
          {lv >= 2 && <E p={{ x: p.x + 24, y: p.y }} s={11} c="🐴" />}
        </Bld>
      );
    case 'forge':
      return (
        <Bld p={p} w={36} h={22} wall="#57534e" roof="#292524" lv={lv}>
          <rect x={p.x + 8} y={p.y - 44 - lv * 2} width="7" height="18" fill="#44403c" />
          <circle cx={p.x + 11} cy={p.y - 48 - lv * 2} r="4" fill={night ? '#f97316' : '#9ca3af'} opacity="0.8" />
          <E p={{ x: p.x - 24, y: p.y }} s={10} c="⚒️" />
        </Bld>
      );
    case 'jeweler':
      return (
        <Bld p={p} w={32} h={22} wall="#ede9fe" roof="#9333ea" lv={lv}>
          <E p={{ x: p.x, y: p.y - 26 - lv * 2 }} s={10} c="💎" />
        </Bld>
      );
    case 'trophy':
      return (
        <Bld p={p} w={40} h={24} wall="#fef3c7" roof="#d97706" lv={lv}>
          <E p={{ x: p.x, y: p.y - 28 - lv * 2 }} s={10} c="🏆" />
        </Bld>
      );
  }
}

/** a building's own drawing, cropped for a button */
function BuildingThumb({ id, lv }: { id: BuildingId; lv: number }) {
  const p = SPOTS[id];
  const w = id === 'house' ? 84 : 58;
  return (
    <svg viewBox={`${p.x - w / 2} ${p.y - w * 0.85} ${w} ${w}`} width="44" height="44" style={{ opacity: lv ? 1 : 0.6, filter: lv ? undefined : 'grayscale(0.6)' }} aria-hidden>
      <Building id={id} lv={Math.max(1, lv)} hour={12} />
    </svg>
  );
}

function Bubble({ p, text, full }: { p: P; text: string; full: boolean }) {
  return (
    <g className={full ? 'bubble-full' : ''}>
      <rect x={p.x - 13} y={p.y - 66} width="26" height="17" rx="8" fill="#fff" stroke={full ? '#22c55e' : '#0003'} strokeWidth={full ? 2 : 1} />
      <text x={p.x} y={p.y - 54} fontSize="10" textAnchor="middle">
        {text}
      </text>
    </g>
  );
}

export function HomeScene({ onPick }: { onPick: (id: BuildingId) => void }) {
  const hero = useStore((s) => s.hero);
  const hour = useNowHour();
  const home = homeOf(hero);
  const order = (Object.keys(SPOTS) as BuildingId[]).sort((a, b) => SPOTS[a].y - SPOTS[b].y);
  const hide = new Set(home.hide ?? []);
  const pet = hero.pets?.find((p) => p.uid === hero.pet);
  return (
    <svg className={`home-scene ${hour < 6 || hour >= 21 ? 'night' : ''}`} viewBox="0 0 360 320" role="img" aria-label="Your homestead">
      <Sky hour={hour} />
      {DECOR.filter((d) => d.has(hero) && !hide.has(d.id)).map((d) => {
        const s = DECOR_SPOT[d.id];
        const st = decorStars(hero, d.id);
        return (
          <g key={d.id}>
            <DecorArt id={d.id} x={s.x} y={s.y} s={(s.s ?? 16) * 1.15 * (1 + st * 0.1)} fallback={d.emoji} />
            {st >= 2 && <ellipse cx={s.x} cy={s.y + 1} rx={(s.s ?? 16) * 0.7} ry="2.6" fill="none" stroke="#fbbf24" strokeWidth="1" opacity="0.8" />}
            {st >= 3 && <path className="win" d={`M${s.x + 9} ${s.y - (s.s ?? 16) - 6} l1.2 2.8 l2.8 1.2 l-2.8 1.2 l-1.2 2.8 l-1.2 -2.8 l-2.8 -1.2 l2.8 -1.2Z`} fill="#fef08a" />}
          </g>
        );
      })}
      {order.map((id) => (
        <g key={id} className="home-bld" onClick={() => (haptic.tap(), onPick(id))}>
          <rect x={SPOTS[id].x - 36} y={SPOTS[id].y - 60} width="72" height="66" fill="transparent" />
          <Building id={id} lv={home.lv[id] ?? 0} hour={hour} />
        </g>
      ))}
      {pet && <g transform="translate(198 146)" className="home-pet"><PetArt sp={pet.sp} stage={petStage(pet.level)} size={32} ring={false} /></g>}
      {(['garden', 'mine', 'vault'] as BuildingId[]).map((id) => {
        const pd = pending(hero, id);
        if (!Object.keys(pd.got).length) return null;
        return <Bubble key={id} p={SPOTS[id]} text={id === 'garden' ? '🌿' : id === 'mine' ? '⛏️' : '🪙'} full={pd.full} />;
      })}
    </svg>
  );
}

// ================= cards + sheets =================
const costLine = (h: Hero, id: BuildingId, lv: number) => {
  const c = upgradeCostB(id, lv, h.level);
  const home = homeOf(h);
  const parts: [string, boolean, ReactNode][] = [[`g`, h.gold >= c.gold, `${c.gold} 🪙`], ['t', home.timber >= c.timber, `${c.timber} 🪵`]];
  for (const [k, v] of Object.entries(c.mats)) parts.push([k, (h.mats?.[k] ?? 0) >= v, <MatAmt id={k} n={v} size={14} />]);
  if (c.shards) parts.push(['s', (h.shards ?? 0) >= c.shards, `${c.shards} 💎`]);
  return parts;
};

export function HomeCard() {
  const hero = useStore((s) => s.hero);
  const collect = useStore((s) => s.collectBuilding);
  const [pick, setPick] = useState<BuildingId | null>(() => (import.meta.env.DEV ? ((location.hash.match(/bld=(\w+)/)?.[1] as BuildingId) ?? null) : null));
  const home = homeOf(hero);
  const ready = (['garden', 'mine', 'vault'] as BuildingId[]).some((b) => Object.keys(pending(hero, b).got).length);
  return (
    <div className="card home-card">
      <div className="row between">
        <div>
          <div className="small upper muted">Your homestead</div>
          <h3>
            🏡 {buildingById('house').names[home.lv.house ?? 1]}
          </h3>
        </div>
        <div className="col gap" style={{ alignItems: 'flex-end' }}>
          <span className="pill">🪵 {home.timber} Timber</span>
          <button className="btn tiny primary" disabled={!ready} onClick={() => (haptic.good(), collect())}>
            Collect all
          </button>
        </div>
      </div>
      <HomeScene onPick={setPick} />
      <div className="bld-grid">
        {BUILDINGS.map((b) => {
          const lv = home.lv[b.id] ?? 0;
          return (
            <button key={b.id} className={`bld-chip ${lv ? '' : 'dim'}`} onClick={() => setPick(b.id)}>
              <BuildingThumb id={b.id} lv={lv} />
              <span className="small">{lv ? `Lv ${lv}` : 'Build'}</span>
            </button>
          );
        })}
      </div>
      <div className="small muted">Tap a building to build or upgrade it. 🪵 Timber comes from Epic Quests, chests and finishing town stories.</div>
      {pick && <BuildingSheet id={pick} onClose={() => setPick(null)} />}
    </div>
  );
}

function BuildingSheet({ id, onClose }: { id: BuildingId; onClose: () => void }) {
  const hero = useStore((s) => s.hero);
  const { upgradeBuilding, collectBuilding, toggleDecor, polishDecor } = useStore.getState();
  const b = buildingById(id);
  const home = homeOf(hero);
  const lv = home.lv[id] ?? 0;
  const max = lv >= MAX_BLEVEL;
  const capped = id !== 'house' && lv >= (home.lv.house ?? 1);
  const cost = costLine(hero, id, lv);
  const can = !max && !capped && cost.every(([, ok]) => ok);
  const pd = pending(hero, id);
  const prod = production(id, lv, hero.level);
  return (
    <Sheet open onClose={onClose} title={`${b.emoji} ${b.names[lv] || b.names[1]}`}>
      <div className="row between">
        <div className="small muted">{b.desc}</div>
        {!max && <PinButton pin={{ k: 'bld', id }} />}
      </div>
      <div className="bld-levels">
        {Array.from({ length: MAX_BLEVEL }, (_, i) => (
          <span key={i} className={`bld-pip ${i < lv ? 'on' : ''}`} />
        ))}
        <span className="small muted">
          Level {lv}/{MAX_BLEVEL}
        </span>
      </div>
      <div className="npc-offer">
        <div className="small">
          <b>Now:</b> {lv ? b.effect(lv, hero) : 'Not built yet'}
        </div>
        {!max && (
          <div className="small">
            <b>{lv ? `Level ${lv + 1}` : 'Build'} ({b.names[lv + 1]}):</b> {b.effect(lv + 1, hero)}
          </div>
        )}
      </div>
      {prod && (
        <div className="npc-offer">
          <div className="small">
            <b>Ready to collect:</b>{' '}
            {Object.keys(pd.got).length
              ? Object.entries(pd.got)
                  .map(([k, v]) => <span key={k} className="mat-amt">{k === 'gold' ? `🪙 ${v}` : k === 'gem' ? `💎 ${v}` : <><MatArt id={k} size={14} />{v}</>}</span>)
              : 'nothing yet'}
          </div>
          <Bar value={pd.hours} max={prod.cap} color={pd.full ? '#22c55e' : '#a78bfa'} height={5} />
          <div className="small muted">{pd.full ? 'Storage is full: collect to keep it producing' : `Stores up to ${prod.cap}h of production`}</div>
          <button className="btn" disabled={!Object.keys(pd.got).length} onClick={() => (haptic.good(), collectBuilding(id))}>
            Collect
          </button>
        </div>
      )}
      {!max && (
        <>
          <div className="cost-row">
            {cost.map(([key, ok, t]) => (
              <span key={key} className={`pill ${ok ? '' : 'red'}`}>
                {t}
              </span>
            ))}
          </div>
          <button className="btn primary" disabled={!can} onClick={() => (haptic.good(), upgradeBuilding(id))}>
            {capped ? `Upgrade your house first (Lv ${home.lv.house ?? 1})` : lv ? `Upgrade to ${b.names[lv + 1]}` : `Build ${b.names[1]}`}
          </button>
        </>
      )}
      {id === 'trophy' && <Trophies hero={hero} />}
      {id === 'house' && (
        <>
          <h3>🪴 Decorations</h3>
          <div className="shop-list">
            {DECOR.map((d) => {
              const has = d.has(hero);
              const shown = has && !(home.hide ?? []).includes(d.id);
              return (
                <div key={d.id} className={`shop-item ${has ? '' : 'locked'}`}>
                  <span className="codex-icon">{has ? <DecorIcon id={d.id} size={34} fallback={d.emoji} /> : '❔'}</span>
                  <div className="grow">
                    <b>{d.name}</b>
                    <div className="small muted">
                      {has ? (
                        <>
                          <span className="gold-text">{'★'.repeat(decorStars(hero, d.id))}</span>
                          <span className="muted">{'☆'.repeat(DECOR_MAX - decorStars(hero, d.id))}</span> · +{DECOR_STAR_XP}% XP per star
                        </>
                      ) : (
                        d.how
                      )}
                    </div>
                  </div>
                  {has && decorStars(hero, d.id) < DECOR_MAX && (
                    <button className="btn tiny primary" disabled={hero.gold < polishCost(decorStars(hero, d.id), hero.level)} onClick={() => (haptic.good(), polishDecor(d.id))}>
                      ✨ {polishCost(decorStars(hero, d.id), hero.level)}🪙
                    </button>
                  )}
                  {has && (
                    <button className="btn tiny" onClick={() => toggleDecor(d.id)}>
                      {shown ? 'Hide' : 'Show'}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </>
      )}
    </Sheet>
  );
}

function Trophies({ hero }: { hero: Hero }) {
  const home = homeOf(hero);
  const slots = TROPHY_SLOTS[home.lv.trophy ?? 0];
  const list = [...home.trophies].reverse();
  return (
    <>
      <h3>
        🏆 Trophies ({Math.min(list.length, slots)}/{slots} on display)
      </h3>
      {!list.length && <p className="small muted">Beat an Epic Quest to earn your first trophy.</p>}
      <div className="shop-list">
        {list.map((t, i) => (
          <div key={t.id} className={`shop-item ${i < slots ? '' : 'locked'}`}>
            <span className="codex-icon">{hasCreature(trophyArt(t)) ? <CreatureIcon name={trophyArt(t)} size={40} fallback={t.icon} /> : t.icon}</span>
            <div className="grow">
              <b>{t.name}</b>
              <div className="small muted">
                “{t.what}” · {fmtDate(t.at)}
                {i >= slots && ' · in storage'}
              </div>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

/** Epic Quests on the home tab: what's in progress, and how to start one */
export function EpicQuestsCard() {
  const tasks = useStore((s) => s.tasks) ?? NONE;
  const hero = useStore((s) => s.hero);
  const epics = tasks.filter((t) => t.epic && !t.epic.won && !t.done && !t.parentId);
  const kidsOf = (id: string) => {
    const out: Task[] = [];
    const walk = (pid: string) => tasks.filter((x) => x.parentId === pid).forEach((c) => (out.push(c), walk(c.id)));
    walk(id);
    return out;
  };
  return (
    <div className="card">
      <h3>⚔️ Epic Quests</h3>
      {!epics.length && (
        <Empty icon="🐉" text="No epic quests yet.">
          <button className="btn tiny" onClick={() => useStore.getState().setTab('tasks')}>
            📜 Open Quests
          </button>
        </Empty>
      )}
      {!epics.length && (
        <p className="small muted">
          Turn a big task with {EPIC_MIN_SUBTASKS}+ subtasks into a boss: open it in Quests and tap <b>⚔️ Make it an Epic Quest</b>. Each subtask is a hit; finishing the task defeats it for a guaranteed Epic item (sometimes much better), 🪵 Timber and a trophy.
        </p>
      )}
      {epics.map((t) => {
        const k = kidsOf(t.id);
        const done = k.filter((x) => x.done).length;
        const r = epicReward(Math.max(EPIC_MIN_SUBTASKS, k.length), t.difficulty, hero.level);
        return (
          <div key={t.id} className="epic-row">
            <span className="epic-icon"><CreatureIcon name={t.epic!.name.split(' ').pop()!} size={52} fallback={t.epic!.icon} /></span>
            <div className="grow">
              <b>{t.epic!.name}</b>
              <Bar value={k.length - done} max={k.length} color="#ef4444" height={8} />
              <div className="small muted">
                “{t.title}” · {done}/{k.length} hits · 🪵 {r.timber} · {Math.round(r.jackpot * 100)}% jackpot
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

/** the creature drawn for a trophy: the boss itself, or the kind of beast an Epic Quest became */
const trophyArt = (t: { kind: string; name: string }) => (t.kind === 'boss' ? t.name : t.name.split(' ').pop()!);
