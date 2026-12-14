import type { ReactNode } from 'react';
import type { Hero, Slot } from '../types';
import { BODY_MAX, bodyStage, lookItem, resolveItem, type Item } from '../game';
import { classInfo, type ClassId } from '../classes';
import { weaponKind } from '../gear';

interface Props {
  hero: Hero;
  size?: number;
  preview?: Partial<Record<Slot, string>>;
}

/** material for a slot: equipped item colors, or the class's plain look */
interface Mat {
  c: string; // main color
  t: string; // trim / accent
  g?: string; // glow
  tier: number;
  on: boolean; // actually equipped
}
type K = ClassId | 'none';

const BASE: Record<K, { body: string; trim: string; cape: string; boots: string; cloth: string }> = {
  none: { body: '#6b5a48', trim: '#3d3127', cape: '#5c1a1a', boots: '#4a3020', cloth: '#3f3a36' },
  warrior: { body: '#7a6650', trim: '#3d3127', cape: '#7f1d1d', boots: '#4a3020', cloth: '#3a3532' },
  mage: { body: '#312e81', trim: '#a5b4fc', cape: '#1e1b4b', boots: '#2e2557', cloth: '#1e1b4b' },
  druid: { body: '#5b4632', trim: '#84cc16', cape: '#2f4a1a', boots: '#4a3020', cloth: '#3f3122' },
  rogue: { body: '#24262f', trim: '#64748b', cape: '#15141f', boots: '#17181f', cloth: '#1b1c24' },
};

const INK = '#0b0a12';

const shade = (hex: string, amt: number) => {
  const n = parseInt(hex.slice(1, 7), 16);
  const f = (v: number) => Math.max(0, Math.min(255, Math.round(v + amt * 255)));
  return `#${((f(n >> 16) << 16) | (f((n >> 8) & 255) << 8) | f(n & 255)).toString(16).padStart(6, '0')}`;
};

const VB_Y = -16;
const VB_H = 176;

export function Avatar({ hero, size = 160, preview }: Props) {
  const cls = hero.cls;
  const k: K = cls ?? 'none';
  const base = BASE[k];
  const eq = { ...hero.equipped, ...preview };
  const items: Partial<Record<Slot, Item>> = {};
  for (const s of ['weapon', 'helmet', 'armor', 'shield', 'boots', 'cape', 'gloves', 'belt', 'amulet'] as Slot[]) {
    const real = resolveItem(hero, eq[s], cls);
    // transmog: show a found look instead (only where something is worn, and not while previewing that slot)
    const mog = real && !preview?.[s] ? lookItem(hero.mog?.[s], cls) : undefined;
    items[s] = mog && real ? { ...real, color: mog.color, trim: mog.trim, glow: mog.glow, tier: mog.tier, legendary: mog.legendary, wk: mog.wk } : real;
  }
  const mat = (s: Slot, c: string, t: string): Mat => {
    const it = items[s];
    return it ? { c: it.color, t: it.trim, g: it.glow, tier: it.tier + (it.legendary ? 2 : 0), on: true } : { c, t, tier: -1, on: false };
  };
  const all = Object.values(items).filter(Boolean) as Item[];
  const topTier = Math.max(-1, ...all.map((i) => i.tier + (i.legendary ? 2 : 0)));
  const glow = all.filter((i) => i.glow).sort((a, b) => b.tier - a.tier)[0]?.glow;
  const classColor = classInfo(cls)?.color ?? '#8b5cf6';
  const id = 'av' + size + k;

  const armor = mat('armor', base.body, base.trim);
  const helmet = mat('helmet', base.body, base.trim);
  const weapon = mat('weapon', '#8a8f98', '#5b3a22');
  const art = weaponKind(cls, items.weapon?.wk).art;
  const BEHIND = ['staff', 'livingstaff', 'crystalstaff', 'totem'];
  const shield = mat('shield', '#6b4a2e', '#8a8f98');
  const boots = mat('boots', base.boots, shade(base.boots, 0.15));
  const cape = mat('cape', base.cape, shade(base.cape, 0.2));
  // body reflects earned stats
  const str = bodyStage(hero, 'STR') / BODY_MAX;
  const int = bodyStage(hero, 'INT');
  const vit = bodyStage(hero, 'VIT');
  const wis = bodyStage(hero, 'WIS');
  const sx = 0.82 + 0.34 * str; // upper body width
  const lx = 0.9 + 0.2 * str; // legs
  const hand = 31 * (sx - 1); // how far the hands move out
  const up = `translate(60 0) scale(${sx} 1) translate(-60 0)`;
  const ctx: Ctx = { id, k, skin: hero.skin, hair: hero.hair, base, str, glove: items.gloves?.color };

  return (
    <svg viewBox={`0 ${VB_Y} 120 ${VB_H}`} width={size} height={size * (VB_H / 120)} className="avatar">
      <Defs id={id} classColor={classColor} glow={glow} />

      {/* backdrop */}
      <ellipse cx="60" cy="70" rx="60" ry="84" fill={`url(#${id}-bg)`} />
      {glow && <ellipse cx="60" cy="72" rx="56" ry="80" fill={`url(#${id}-aura)`} className={topTier >= 10 ? 'aura-pulse' : ''} />}
      {topTier >= 7 && <Sparkles color={glow ?? classColor} many={topTier >= 11} />}
      {/* ground */}
      {topTier >= 7 && <ellipse cx="60" cy="151" rx="38" ry="6" fill="none" stroke={glow ?? classColor} strokeWidth="1" opacity="0.6" filter={`url(#${id}-glow)`} />}
      <ellipse cx="60" cy="151" rx="32" ry="4.5" fill="#000" opacity="0.55" />
      {vit > 0 && <LifeAura stage={vit} id={id} />}
      {wis > 0 && <Owl stage={wis} id={id} />}

      {/* behind */}
      <g transform={up}>
        <Cape c={ctx} m={cape} />
      </g>
      {k === 'druid' && <DruidHairBack c={ctx} />}
      <g transform={`translate(${hand} 0)`}>
        {art === 'staff' && <Staff m={weapon} gid={id} />}
        {art === 'livingstaff' && <GnarledStaff m={weapon} gid={id} />}
        {art === 'crystalstaff' && <CrystalStaff m={weapon} gid={id} />}
        {art === 'totem' && <Totem m={weapon} gid={id} />}
      </g>

      {/* body */}
      <g transform={`translate(60 0) scale(${lx} 1) translate(-60 0)`}>
        <Legs c={ctx} m={armor} boots={boots} />
      </g>
      <g transform={up}>
        <Torso c={ctx} m={armor} />
        {items.belt && <Belt it={items.belt} k={k} gid={id} />}
        <Arms c={ctx} m={armor} />
      </g>
      {items.amulet && <Amulet it={items.amulet} gid={id} />}
      <Head c={ctx} m={helmet} neck={sx} />
      {int > 0 && <Runes stage={int} id={id} />}

      {/* in front */}
      <g transform={`translate(${hand} 0)`}>
        {!BEHIND.includes(art) && <FrontWeapon art={art} m={weapon} gid={id} />}
      </g>
      <g transform={`translate(${-hand} 0)`}>
        <OffHand c={ctx} m={shield} />
      </g>
    </svg>
  );
}

interface Ctx {
  id: string;
  k: K;
  skin: string;
  hair: string;
  /** glove color when gloves are worn */
  glove?: string;
  base: (typeof BASE)[K];
  /** 0..1 muscle */
  str: number;
}

function Defs({ id, classColor, glow }: { id: string; classColor: string; glow?: string }) {
  return (
    <defs>
      <radialGradient id={`${id}-bg`} cx="50%" cy="38%" r="60%">
        <stop offset="0%" stopColor={classColor} stopOpacity="0.38" />
        <stop offset="55%" stopColor={classColor} stopOpacity="0.1" />
        <stop offset="100%" stopColor="#000" stopOpacity="0" />
      </radialGradient>
      <radialGradient id={`${id}-aura`}>
        <stop offset="0%" stopColor={glow ?? '#000'} stopOpacity={glow ? 0.55 : 0} />
        <stop offset="100%" stopColor={glow ?? '#000'} stopOpacity={0} />
      </radialGradient>
      {/* cylinder lighting: key light from upper-left, deep shadow on the right */}
      <linearGradient id={`${id}-sh`} x1="0" y1="0" x2="1" y2="0.25">
        <stop offset="0%" stopColor="#fff" stopOpacity="0.32" />
        <stop offset="30%" stopColor="#fff" stopOpacity="0.06" />
        <stop offset="62%" stopColor="#000" stopOpacity="0.08" />
        <stop offset="100%" stopColor="#000" stopOpacity="0.5" />
      </linearGradient>
      {/* top-down light for faces / chests */}
      <linearGradient id={`${id}-tv`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#fff" stopOpacity="0.15" />
        <stop offset="100%" stopColor="#000" stopOpacity="0.35" />
      </linearGradient>
      <linearGradient id={`${id}-blade`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="#fff" stopOpacity="0.55" />
        <stop offset="48%" stopColor="#fff" stopOpacity="0.1" />
        <stop offset="52%" stopColor="#000" stopOpacity="0.15" />
        <stop offset="100%" stopColor="#000" stopOpacity="0.4" />
      </linearGradient>
      <filter id={`${id}-glow`} x="-60%" y="-60%" width="220%" height="220%">
        <feGaussianBlur stdDeviation="1.6" result="b" />
        <feMerge>
          <feMergeNode in="b" />
          <feMergeNode in="SourceGraphic" />
        </feMerge>
      </filter>
    </defs>
  );
}

/** a shaded, outlined shape */
function P({ d, fill, gid, sw = 1.1, light = 'sh', stroke = INK, children }: { d: string; fill: string; gid: string; sw?: number; light?: 'sh' | 'tv' | 'none'; stroke?: string; children?: ReactNode }) {
  return (
    <g>
      <path d={d} fill={fill} stroke={stroke} strokeWidth={sw} strokeLinejoin="round" />
      {light !== 'none' && <path d={d} fill={`url(#${gid}-${light})`} />}
      {children}
    </g>
  );
}

// ---------- effects ----------
function Sparkles({ color, many }: { color: string; many: boolean }) {
  const pts = many
    ? [[14, 30], [104, 18], [10, 96], [110, 82], [24, 2], [96, 124], [60, -10], [18, 128]]
    : [[16, 36], [104, 26], [12, 100], [108, 90]];
  return (
    <g className="sparkles">
      {pts.map(([x, y], i) => (
        <path
          key={i}
          d={`M${x} ${y - 3.5} L${x + 0.8} ${y - 0.8} L${x + 3.5} ${y} L${x + 0.8} ${y + 0.8} L${x} ${y + 3.5} L${x - 0.8} ${y + 0.8} L${x - 3.5} ${y} L${x - 0.8} ${y - 0.8} Z`}
          fill={color}
          style={{ animationDelay: `${i * 0.37}s` }}
        />
      ))}
    </g>
  );
}

// ---------- cape ----------
function Cape({ c, m }: { c: Ctx; m: Mat }) {
  const { k, id } = c;
  if (k === 'none' && !m.on) return null;
  const t = Math.max(0, m.tier);
  const b = 136 + Math.min(12, t);
  const f = m.g && t >= 6 ? `url(#${id}-glow)` : undefined;
  const inner = shade(m.c, -0.18);
  if (k === 'rogue') {
    // tattered half-cloak
    const d = `M40 46 Q60 41 80 46 Q90 80 92 ${b - 14} L86 ${b - 20} L82 ${b - 8} L76 ${b - 18} L70 ${b - 4} L64 ${b - 16} L58 ${b - 6} L52 ${b - 18} L46 ${b - 8} L42 ${b - 22} L36 ${b - 12} Q30 80 40 46Z`;
    return (
      <g filter={f}>
        <P d={d} fill={inner} gid={id} />
      </g>
    );
  }
  if (k === 'druid') {
    const d = `M40 46 Q60 41 80 46 Q94 90 96 ${b} Q78 ${b + 4} 60 ${b - 3} Q42 ${b + 4} 24 ${b} Q26 90 40 46Z`;
    return (
      <g filter={f}>
        <P d={d} fill={inner} gid={id} />
        {[28, 40, 52, 64, 76, 88].map((x, i) => (
          <path key={i} d={`M${x} ${b - 3 + (i % 2) * 2} q3 7 0 11 q-3 -4 0 -11z`} fill={shade(m.c, 0.08)} stroke={INK} strokeWidth="0.6" />
        ))}
      </g>
    );
  }
  const wide = k === 'mage' ? 4 : 0;
  const d = `M40 46 Q60 41 80 46 Q${94 + wide} 90 ${98 + wide} ${b} Q86 ${b + 5} 74 ${b - 2} Q60 ${b + 4} 46 ${b - 2} Q34 ${b + 5} ${22 - wide} ${b} Q${26 - wide} 90 40 46Z`;
  return (
    <g filter={f}>
      <P d={d} fill={inner} gid={id} />
      {/* fold lines */}
      <path d={`M48 60 Q44 100 40 ${b - 4} M72 60 Q76 100 82 ${b - 4}`} stroke={shade(m.c, -0.35)} strokeWidth="1.2" fill="none" opacity="0.8" />
      <path d={`M${24 - wide} ${b - 3} Q34 ${b + 2} 46 ${b - 5} Q60 ${b + 1} 74 ${b - 5} Q86 ${b + 2} ${96 + wide} ${b - 3}`} stroke={m.t} strokeWidth="1.3" fill="none" opacity={m.on ? 0.9 : 0.4} />
    </g>
  );
}

function DruidHairBack({ c }: { c: Ctx }) {
  return <path d="M50 14 Q44 32 47 50 L54 46 L56 30Z M70 14 Q76 32 73 50 L66 46 L64 30Z" fill={shade(c.hair, -0.1)} stroke={INK} strokeWidth="0.8" />;
}

// ---------- legs ----------
function Legs({ c, m, boots }: { c: Ctx; m: Mat; boots: Mat }) {
  const { k, id, base } = c;
  const thighL = 'M46 86 L59 86 Q58.8 102 57.5 117 L46.5 117 Q44.5 100 46 86 Z';
  const thighR = 'M61 86 L74 86 Q75.5 100 73.5 117 L62.5 117 Q61.2 102 61 86 Z';
  const shinL = 'M46.5 117 L57.5 117 Q57.5 130 56 141 L45.5 141 Q44 133 44.8 126 Q45.3 121 46.5 117 Z';
  const shinR = 'M62.5 117 L73.5 117 Q74.7 121 75.2 126 Q76 133 74.5 141 L64 141 Q62.5 130 62.5 117 Z';
  const t = Math.max(0, boots.tier);
  const bootTop = k === 'warrior' || k === 'none' ? (boots.on ? 116 : 128) : k === 'rogue' ? 118 : 126;
  const pants = k === 'warrior' || k === 'none' ? shade(base.cloth, 0.04) : k === 'rogue' ? shade(m.c, -0.08) : base.cloth;
  if (k === 'mage')
    // robe covers legs: only feet peek out
    return (
      <g>
        <P d="M44 142 L56 142 L56 150 L40 150 Q40 145 44 142Z" fill={boots.c} gid={id} />
        <P d="M64 142 L76 142 Q80 145 80 150 L64 150Z" fill={boots.c} gid={id} />
      </g>
    );
  return (
    <g>
      <P d={thighL} fill={pants} gid={id} />
      <P d={thighR} fill={pants} gid={id} />
      <P d={shinL} fill={pants} gid={id} />
      <P d={shinR} fill={pants} gid={id} />
      {k === 'druid' &&
        [122, 128, 134].map((y) => <path key={y} d={`M46 ${y} L57 ${y - 2} M63.5 ${y - 2} L74.5 ${y}`} stroke={shade(base.cloth, 0.25)} strokeWidth="1.4" />)}
      {/* boots / greaves */}
      <P d={`M45.5 ${bootTop} L57.8 ${bootTop} L56 142 L56.5 150 L39 150 Q39 144 45 141 Z`} fill={boots.c} gid={id}>
        <path d={`M45.6 ${bootTop + 1.5} L57.6 ${bootTop + 1.5}`} stroke={boots.t} strokeWidth="1.6" />
      </P>
      <P d={`M62.3 ${bootTop} L74.6 ${bootTop} L75 141 Q81 144 81 150 L63.5 150 L64 142 Z`} fill={boots.c} gid={id}>
        <path d={`M62.4 ${bootTop + 1.5} L74.5 ${bootTop + 1.5}`} stroke={boots.t} strokeWidth="1.6" />
      </P>
      {/* knee guards */}
      {(k === 'warrior' || k === 'none') && boots.on && (
        <>
          <P d="M45 114 Q52 109 58 114 L56.5 122 Q52 125 47 122Z" fill={boots.c} gid={id} />
          <P d="M62 114 Q68 109 75 114 L73.5 122 Q68 125 63.5 122Z" fill={boots.c} gid={id} />
          {t >= 8 && (
            <>
              <path d="M51.5 112 l0 -6 l2 6z" fill={boots.t} stroke={INK} strokeWidth="0.6" />
              <path d="M68.5 112 l0 -6 l2 6z" fill={boots.t} stroke={INK} strokeWidth="0.6" />
            </>
          )}
        </>
      )}
      {k === 'rogue' && (
        <path d="M46 124 L57 128 M46 131 L56.5 135 M63 128 L74.5 124 M63.5 135 L74.5 131" stroke={shade(boots.c, 0.2)} strokeWidth="1.2" />
      )}
      {t >= 10 && <path d="M40 148 h16 M64 148 h16" stroke={boots.g ?? boots.t} strokeWidth="1.2" filter={`url(#${id}-glow)`} />}
    </g>
  );
}

// ---------- torso ----------
const TORSO = 'M38 46 Q60 40 82 46 L79 64 L75 84 L45 84 L41 64 Z';

function Torso({ c, m }: { c: Ctx; m: Mat }) {
  const { k, id, skin } = c;
  const t = Math.max(0, m.tier);
  const f = m.g && t >= 7 ? `url(#${id}-glow)` : undefined;
  const dark = shade(m.c, -0.25);

  if (k === 'mage') {
    const robe = 'M39 46 Q60 40 81 46 L78 82 L88 146 Q60 151 32 146 L42 82 Z';
    return (
      <g>
        <P d={robe} fill={m.c} gid={id} />
        {/* front panel */}
        <path d="M54 46 L52 84 L48 147 M66 46 L68 84 L72 147" stroke={m.t} strokeWidth="1.4" fill="none" opacity="0.85" />
        <path d="M60 84 L60 148" stroke={dark} strokeWidth="1.2" />
        {/* fold shadows */}
        <path d="M44 96 Q40 120 38 145 M78 96 Q82 120 84 145" stroke={dark} strokeWidth="1.3" fill="none" />
        {/* sash */}
        <P d="M42 80 Q60 85 78 80 L78 86 Q60 91 42 86Z" fill={shade(m.t, -0.35)} gid={id} />
        <path d="M64 86 L62 104 L66 102 L68 106 L68 87" fill={shade(m.t, -0.35)} stroke={INK} strokeWidth="0.8" />
        {/* shoulder mantle with high collar */}
        <P d="M35 50 Q60 38 85 50 L83 60 Q72 55 60 58 Q48 55 37 60Z" fill={shade(m.c, -0.12)} gid={id} />
        <path d="M37 59 Q48 54 60 57 Q72 54 83 59" stroke={m.t} strokeWidth="1.4" fill="none" />
        <P d="M50 46 L44 28 L56 40Z" fill={shade(m.c, -0.12)} gid={id} />
        <P d="M70 46 L76 28 L64 40Z" fill={shade(m.c, -0.12)} gid={id} />
        {/* hem runes */}
        {t >= 4 &&
          [38, 48, 58, 68, 78].map((x, i) => (
            <path key={i} d={`M${x} 140 l2 -4 l2 4 m-2 -4 v-3`} stroke={m.g ?? m.t} strokeWidth="1" fill="none" filter={f} />
          ))}
        {t >= 8 && <path d="M60 62 l4 6 l-4 6 l-4 -6z" fill={m.g ?? m.t} filter={`url(#${id}-glow)`} />}
      </g>
    );
  }

  if (k === 'druid') {
    return (
      <g>
        {/* bare chest under an open hide vest */}
        <P d={TORSO} fill={skin} gid={id} light="tv" />
        <path d="M46 57 Q53 62 60 57 Q67 62 74 57 M60 58 V80" stroke={shade(skin, -0.25)} strokeWidth={0.6 + c.str * 0.6} fill="none" opacity={0.4 + c.str * 0.6} />
        {c.str > 0.3 && <path d="M50 68 Q55 70 60 68 Q65 70 70 68 M51 75 Q55 77 60 75 Q65 77 69 75" stroke={shade(skin, -0.25)} strokeWidth="0.9" fill="none" opacity={c.str} />}
        {/* tattoo */}
        <path d="M66 50 q6 4 4 10 q-3 4 1 8" stroke="#166534" strokeWidth="1.2" fill="none" opacity="0.8" />
        <P d="M38 46 Q46 43 54 44 L50 70 L48 84 L45 84 L41 64 Z" fill={m.c} gid={id} />
        <P d="M82 46 Q74 43 66 44 L70 70 L72 84 L75 84 L79 64 Z" fill={m.c} gid={id} />
        <path d="M52 50 L68 54 M51 58 L69 62 M50 66 L70 70" stroke={shade(m.c, 0.25)} strokeWidth="0.9" opacity="0.8" />
        {/* fur mantle */}
        <path
          d="M33 52 Q34 42 44 41 Q52 38 60 40 Q68 38 76 41 Q86 42 87 52 L84 50 L82 55 L78 51 L75 56 L71 51 L66 55 L60 50 L54 55 L49 51 L45 56 L42 51 L38 55 L36 50Z"
          fill={t >= 6 ? '#e7e5e4' : '#7c5a3c'}
          stroke={INK}
          strokeWidth="1"
        />
        <path d="M40 46 l3 3 M50 44 l2 3 M70 44 l-2 3 M80 46 l-3 3" stroke={t >= 6 ? '#a8a29e' : '#4a3020'} strokeWidth="1" />
        {/* belt + leaf kilt */}
        <P d="M44 82 L76 82 L76 88 L44 88Z" fill="#3f2a1a" gid={id} />
        <circle cx="60" cy="85" r="3" fill={m.g ?? '#a3e635'} stroke={INK} strokeWidth="0.8" filter={f} />
        {[45, 51, 57, 63, 69].map((x, i) => (
          <P key={i} d={`M${x} 88 L${x + 6} 88 L${x + 4} ${102 + (i % 2) * 4} L${x + 1} ${102 + (i % 2) * 4}Z`} fill={i % 2 ? shade(m.c, 0.1) : '#4d7c0f'} gid={id} sw={0.8} />
        ))}
        {t >= 7 && <path d="M60 58 q5 6 0 12 q-5 -6 0 -12z" fill={m.g ?? '#bef264'} filter={`url(#${id}-glow)`} />}
      </g>
    );
  }

  if (k === 'rogue') {
    return (
      <g>
        <P d={TORSO} fill={m.c} gid={id} />
        {/* stitched panels */}
        <path d="M46 56 Q53 60 60 56 Q67 60 74 56 M60 46 V82" stroke={shade(m.c, 0.12)} strokeWidth="0.9" fill="none" />
        {/* cross straps with throwing knives */}
        <path d="M42 48 L76 82 M78 48 L44 82" stroke="#3a2618" strokeWidth="3.2" />
        {[0, 1, 2].map((i) => (
          <path key={i} d={`M${66 - i * 5} ${56 + i * 5} l-4 -5`} stroke="#cbd5e1" strokeWidth="1.6" strokeLinecap="round" />
        ))}
        {/* collar / scarf */}
        <P d="M46 44 Q60 50 74 44 L72 52 Q60 56 48 52Z" fill={shade(m.c, -0.1)} gid={id} />
        {/* belt + pouches */}
        <P d="M44 81 L76 81 L76 87 L44 87Z" fill="#2a1d14" gid={id} />
        <rect x="58" y="81.5" width="5" height="5" fill="none" stroke={m.t} strokeWidth="1" />
        <P d="M46 86 h7 v7 h-7z" fill="#4a3020" gid={id} sw={0.8} />
        <P d="M67 86 h7 v7 h-7z" fill="#4a3020" gid={id} sw={0.8} />
        {t >= 7 && <circle cx="60" cy="66" r="2.2" fill={m.g ?? m.t} filter={`url(#${id}-glow)`} />}
      </g>
    );
  }

  // warrior / none: chainmail under plate
  const plated = m.on || k === 'warrior';
  return (
    <g>
      <P d={TORSO} fill={plated ? m.c : c.base.body} gid={id} />
      {plated ? (
        <>
          {/* sculpted breastplate */}
          <path d="M60 44 V82" stroke={shade(m.c, 0.25)} strokeWidth="1.2" />
          <path d="M43 56 Q51 63 60 57 Q69 63 77 56" stroke={INK} strokeWidth="1" fill="none" />
          <path d="M44 56 Q51 62 60 56.5" stroke={shade(m.c, 0.35)} strokeWidth="0.8" fill="none" />
          {[67, 73, 79].map((y) => (
            <path key={y} d={`M${44 + (y - 64) * 0.06} ${y} Q60 ${y + 4} ${76 - (y - 64) * 0.06} ${y}`} stroke={INK} strokeWidth="0.9" fill="none" />
          ))}
          {/* gorget */}
          <P d="M48 44 Q60 49 72 44 L70 40 Q60 43 50 40Z" fill={shade(m.c, -0.1)} gid={id} />
        </>
      ) : (
        <path d="M46 54 Q60 60 74 54 M45 64 h30 M45 72 h30" stroke={shade(c.base.body, -0.25)} strokeWidth="1" fill="none" />
      )}
      {/* belt */}
      <P d="M44 81 L76 81 L76 88 L44 88Z" fill="#2a1d14" gid={id} />
      <P d="M56 80 h8 v9 h-8z" fill={m.t} gid={id} sw={0.9} />
      {/* tassets */}
      {plated &&
        [43.5, 52.5, 61.5, 67.5].map((x, i) => (
          <P key={i} d={`M${x} 88 L${x + 9} 88 L${x + 8.5 + (i > 1 ? 1 : -1)} 99 L${x + 0.5 + (i > 1 ? 1 : -1)} 99Z`} fill={m.c} gid={id} sw={0.9} />
        ))}
      {t >= 7 && <path d="M60 58 l5 7 l-5 7 l-5 -7z" fill={m.g ?? m.t} filter={`url(#${id}-glow)`} />}
    </g>
  );
}

// ---------- arms ----------
const UPPER_L = 'M34 45 Q27.5 48 27.5 56 Q28.5 63 27.5 69 L37.5 71 Q38.5 64 39.5 58 Q41 53 42 50 Z';
const FORE_L = 'M27.5 69 Q24.5 75 24.8 81 Q25 85 25 88.5 L34 90 Q34.5 84 36 78 Q37.8 74 37.5 71 Z';
const UPPER_R = 'M86 45 Q92.5 48 92.5 56 Q91.5 63 92.5 69 L82.5 71 Q81.5 64 80.5 58 Q79 53 78 50 Z';
const FORE_R = 'M92.5 69 Q95.5 75 95.2 81 Q95 85 95 88.5 L86 90 Q85.5 84 84 78 Q82.2 74 82.5 71 Z';

function Arms({ c, m }: { c: Ctx; m: Mat }) {
  const { k, id, skin } = c;
  const t = Math.max(0, m.tier);
  if (k === 'mage') {
    return (
      <g>
        <P d={UPPER_L} fill={m.c} gid={id} />
        <P d={UPPER_R} fill={m.c} gid={id} />
        {/* bell sleeves */}
        <P d="M27.5 69 L37.5 71 L38 92 L22 90 Z" fill={m.c} gid={id}>
          <path d="M22.5 88.5 L37.8 90.5" stroke={m.t} strokeWidth="1.6" />
        </P>
        <P d="M92.5 69 L82.5 71 L82 92 L98 90 Z" fill={m.c} gid={id}>
          <path d="M97.5 88.5 L82.2 90.5" stroke={m.t} strokeWidth="1.6" />
        </P>
        <Hand x={30} y={94} skin={c.glove ?? skin} gid={id} glove={!!c.glove} />
        <Hand x={91} y={94} skin={c.glove ?? skin} gid={id} glove={!!c.glove} />
      </g>
    );
  }
  if (k === 'druid') {
    return (
      <g>
        <P d={UPPER_L} fill={skin} gid={id} />
        <P d={FORE_L} fill={skin} gid={id} />
        <P d={UPPER_R} fill={skin} gid={id} />
        <P d={FORE_R} fill={skin} gid={id} />
        <Muscles c={c} />
        {/* vine tattoos */}
        <path d="M34 50 q-3 6 1 10 q3 4 -1 8 M86 50 q3 6 -1 10 q-3 4 1 8" stroke="#166534" strokeWidth="1.1" fill="none" />
        {/* wrapped bracers */}
        <P d="M27 76 L36.5 77.5 L34.5 89 L25.5 87.5Z" fill={m.c} gid={id} sw={0.9} />
        <P d="M93 76 L83.5 77.5 L85.5 89 L94.5 87.5Z" fill={m.c} gid={id} sw={0.9} />
        <path d="M26.5 80 L36 81.5 M26 84 L35.5 85.5 M93.5 80 L84 81.5 M94 84 L84.5 85.5" stroke={shade(m.c, 0.25)} strokeWidth="0.8" />
        <Hand x={29.5} y={93} skin={c.glove ?? skin} gid={id} glove={!!c.glove} />
        <Hand x={90.5} y={93} skin={c.glove ?? skin} gid={id} glove={!!c.glove} />
      </g>
    );
  }
  if (k === 'rogue') {
    const s = shade(m.c, -0.05);
    return (
      <g>
        <P d={UPPER_L} fill={s} gid={id} />
        <P d={FORE_L} fill={s} gid={id} />
        <P d={UPPER_R} fill={s} gid={id} />
        <P d={FORE_R} fill={s} gid={id} />
        <path d="M28 74 L36.5 76 M27 79 L36 81 M26.5 84 L35 86 M92 74 L83.5 76 M93 79 L84 81 M93.5 84 L85 86" stroke={shade(m.c, 0.18)} strokeWidth="1" />
        <Hand x={29.5} y={93} skin={c.glove ?? '#1f1f27'} gid={id} glove={!!c.glove} />
        <Hand x={90.5} y={93} skin={c.glove ?? '#1f1f27'} gid={id} glove={!!c.glove} />
      </g>
    );
  }
  // warrior / none
  const plated = m.on || k === 'warrior';
  const mail = '#6b7280';
  const pw = 10 + Math.min(4, t / 3);
  return (
    <g>
      <P d={UPPER_L} fill={plated ? mail : skin} gid={id} />
      <P d={UPPER_R} fill={plated ? mail : skin} gid={id} />
      {!plated && <Muscles c={c} />}
      {plated && <path d="M34 54 l6 1.5 M33 60 l6 1.5 M32 66 l6 1.5 M86 54 l-6 1.5 M87 60 l-6 1.5 M88 66 l-6 1.5" stroke="#374151" strokeWidth="0.8" />}
      {/* gauntlets */}
      <P d={FORE_L} fill={plated ? m.c : skin} gid={id} />
      <P d={FORE_R} fill={plated ? m.c : skin} gid={id} />
      {plated && <path d="M27 72 L37 74 M93 72 L83 74" stroke={m.t} strokeWidth="1.4" />}
      <Hand x={29.5} y={93} skin={c.glove ?? plated ? shade(m.c, -0.1) : skin} gid={id} glove={!!c.glove} />
      <Hand x={90.5} y={93} skin={c.glove ?? plated ? shade(m.c, -0.1) : skin} gid={id} glove={!!c.glove} />
      {/* layered pauldrons */}
      {plated && (
        <>
          <P d={`M${46 - pw * 1.9} 52 Q${44 - pw} ${36 - pw / 3} 47 42 L45 52 Q40 57 ${46 - pw * 1.9} 52Z`} fill={m.c} gid={id} />
          <P d={`M${43 - pw * 1.6} 57 Q${41 - pw} 50 43 50 L42 58 Q38 61 ${43 - pw * 1.6} 57Z`} fill={shade(m.c, -0.08)} gid={id} sw={0.9} />
          <P d={`M${74 + pw * 1.9} 52 Q${76 + pw} ${36 - pw / 3} 73 42 L75 52 Q80 57 ${74 + pw * 1.9} 52Z`} fill={m.c} gid={id} />
          <P d={`M${77 + pw * 1.6} 57 Q${79 + pw} 50 77 50 L78 58 Q82 61 ${77 + pw * 1.6} 57Z`} fill={shade(m.c, -0.08)} gid={id} sw={0.9} />
          <path d={`M${47 - pw * 1.7} 49 Q${45 - pw} ${39 - pw / 3} 46 44 M${73 + pw * 1.7} 49 Q${75 + pw} ${39 - pw / 3} 74 44`} stroke={m.t} strokeWidth="1.2" fill="none" />
          {t >= 9 && (
            <>
              <path d={`M${40 - pw} 42 l-6 -10 l9 6z M${44 - pw * 0.5} 40 l-2 -10 l5 8z`} fill={m.t} stroke={INK} strokeWidth="0.7" />
              <path d={`M${80 + pw} 42 l6 -10 l-9 6z M${76 + pw * 0.5} 40 l2 -10 l-5 8z`} fill={m.t} stroke={INK} strokeWidth="0.7" />
            </>
          )}
        </>
      )}
    </g>
  );
}

function Hand({ x, y, skin, gid, glove }: { x: number; y: number; skin: string; gid: string; glove?: boolean }) {
  return (
    <g>
      <P d={`M${x - 4.5} ${y - 4} Q${x} ${y - 6.5} ${x + 4.5} ${y - 4} L${x + 4} ${y + 3} Q${x} ${y + 5.5} ${x - 4} ${y + 3}Z`} fill={skin} gid={gid} sw={1} />
      {glove && <path d={`M${x - 5} ${y - 4.5} Q${x} ${y - 7} ${x + 5} ${y - 4.5}`} stroke={shade(skin, 0.3)} strokeWidth="1.4" fill="none" />}
    </g>
  );
}

/** belt across the waist, with a buckle in the item's trim color */
function Belt({ it, k, gid }: { it: Item; k: K; gid: string }) {
  const y = k === 'mage' ? 80 : 80.5;
  return (
    <g>
      <P d={`M42 ${y} Q60 ${y + 3} 78 ${y} L78 ${y + 5} Q60 ${y + 8} 42 ${y + 5}Z`} fill={shade(it.color, -0.15)} gid={gid} sw={0.9} />
      <rect x="56.5" y={y + 0.8} width="7" height="5.6" rx="1.2" fill={it.trim} stroke={INK} strokeWidth="0.8" />
      <rect x="58.5" y={y + 2.4} width="3" height="2.4" rx="0.5" fill={shade(it.color, -0.3)} />
      {it.glow && <circle cx="60" cy={y + 3.6} r="1" fill={it.glow} filter={`url(#${gid}-glow)`} />}
    </g>
  );
}

/** pendant on a thin chain */
function Amulet({ it, gid }: { it: Item; gid: string }) {
  return (
    <g>
      <path d="M53 41 Q55 50 60 53 Q65 50 67 41" stroke={it.trim} strokeWidth="0.8" fill="none" opacity="0.9" />
      <path d="M60 52 l3.2 3.6 l-3.2 4.4 l-3.2 -4.4z" fill={it.color} stroke={INK} strokeWidth="0.8" />
      <path d="M60 53.5 l1.4 2 l-1.4 2" stroke="#fff" strokeWidth="0.6" fill="none" opacity="0.7" />
      {it.glow && <circle cx="60" cy="56" r="3" fill={it.glow} opacity="0.5" filter={`url(#${gid}-glow)`} />}
    </g>
  );
}

// ---------- head ----------
const FACE = 'M51.5 20 Q51.5 9 60 9 Q68.5 9 68.5 20 L68.5 27 Q67.5 34.5 60 38 Q52.5 34.5 51.5 27 Z';

function Head({ c, m, neck }: { c: Ctx; m: Mat; neck: number }) {
  const { k, id, skin, hair } = c;
  const t = Math.max(0, m.tier);
  const greatHelm = (k === 'warrior' || k === 'none') && m.on && t >= 4;
  const ink = shade(skin, -0.45);
  const eyeGlow = (k === 'rogue' && t >= 9) || (k === 'mage' && t >= 7) ? (m.g ?? (k === 'rogue' ? '#22d3ee' : '#c4b5fd')) : undefined;
  return (
    <g>
      {/* neck + traps */}
      <g transform={`translate(60 0) scale(${0.85 + (neck - 0.86) * 1.6} 1) translate(-60 0)`}>
        <P d="M54.5 32 L65.5 32 L67 43 Q60 46 53 43 Z" fill={shade(skin, -0.12)} gid={id} />
        {c.str > 0.5 && <path d="M53 43 Q48 42 44 44 M67 43 Q72 42 76 44" stroke={shade(skin, -0.25)} strokeWidth="0.9" fill="none" />}
      </g>
      {!greatHelm && (
        <>
          {/* ears */}
          <P d="M51.8 21 q-3 1 -2 5 q1 3 2.4 2.5Z" fill={skin} gid={id} light="none" sw={0.9} />
          <P d="M68.2 21 q3 1 2 5 q-1 3 -2.4 2.5Z" fill={skin} gid={id} light="none" sw={0.9} />
          <P d={FACE} fill={skin} gid={id} light="tv" />
          {/* cheekbones / jaw shadow */}
          <path d="M53 26 Q55 28.5 57 28 M67 26 Q65 28.5 63 28" stroke={shade(skin, -0.2)} strokeWidth="0.8" fill="none" />
          <path d="M68 27 Q67 33.5 60 37" stroke={shade(skin, -0.3)} strokeWidth="1.4" fill="none" opacity="0.6" />
          {/* nose */}
          <path d="M60.3 22.5 L59 28.2 L61.4 28.6" stroke={ink} strokeWidth="0.9" fill="none" strokeLinejoin="round" />
          {/* mouth */}
          <path d="M57.2 31.6 Q60 31.1 62.8 31.6" stroke={ink} strokeWidth="1" fill="none" />
          {/* stern brows + eyes */}
          <path d="M53 19.6 L58.4 21.4 M67 19.6 L61.6 21.4" stroke={shade(hair, -0.2)} strokeWidth="1.7" strokeLinecap="round" />
          {eyeGlow ? (
            <g filter={`url(#${id}-glow)`}>
              <path d="M54 23.3 L58 23.8 M66 23.3 L62 23.8" stroke={eyeGlow} strokeWidth="1.6" strokeLinecap="round" />
            </g>
          ) : (
            <>
              <path d="M53.8 23.2 Q56 22.4 58.2 23.6 Q56 24.6 53.8 23.2Z" fill="#f5f5f4" stroke={INK} strokeWidth="0.5" />
              <path d="M66.2 23.2 Q64 22.4 61.8 23.6 Q64 24.6 66.2 23.2Z" fill="#f5f5f4" stroke={INK} strokeWidth="0.5" />
              <circle cx="56.3" cy="23.5" r="0.85" fill={INK} />
              <circle cx="63.7" cy="23.5" r="0.85" fill={INK} />
            </>
          )}
          {/* facial hair */}
          {(k === 'warrior' || k === 'none') && (
            <path d="M51.8 26 Q52.5 35.5 60 39 Q67.5 35.5 68.2 26 Q66.5 30.5 64 31 Q62 30 60 30.3 Q58 30 56 31 Q53.5 30.5 51.8 26Z M57 32.6 Q60 34 63 32.6" fill={hair} stroke={INK} strokeWidth="0.7" />
          )}
          {k === 'mage' && <path d="M57.5 32.8 Q60 34.5 62.5 32.8 L61.5 38.5 Q60 40.5 58.5 38.5Z" fill={hair} stroke={INK} strokeWidth="0.6" />}
          {k === 'druid' && <path d="M53 24.5 l3.5 1.2 M53.2 26.6 l3.2 1 M67 24.5 l-3.5 1.2 M66.8 26.6 l-3.2 1" stroke="#16a34a" strokeWidth="0.9" />}
          {/* hair */}
          {(k === 'warrior' || k === 'none') && !m.on && <path d="M51 21 Q49 7 60 6 Q71 7 69 21 Q68 13 63 12.5 Q60 14 57 12.5 Q52 13 51 21Z" fill={hair} stroke={INK} strokeWidth="0.8" />}
          {k === 'druid' && <path d="M51 21 Q49 6 60 5.5 Q71 6 69 21 Q66 12 60 12 Q54 12 51 21Z" fill={hair} stroke={INK} strokeWidth="0.8" />}
          {k === 'mage' && <path d="M51.5 22 Q51 13 60 12.5 Q69 13 68.5 22 Q66 16 60 16 Q54 16 51.5 22Z" fill={hair} stroke={INK} strokeWidth="0.7" />}
        </>
      )}
      <Headgear c={c} m={m} greatHelm={greatHelm} />
    </g>
  );
}

function Headgear({ c, m, greatHelm }: { c: Ctx; m: Mat; greatHelm: boolean }) {
  const { k, id } = c;
  const f = m.g ? `url(#${id}-glow)` : undefined;
  const t = Math.max(0, m.tier);
  if (k === 'mage') {
    const h = Math.min(8, t);
    return (
      <g filter={t >= 6 ? f : undefined}>
        {/* shadow cast by the brim */}
        <path d="M52 17 Q60 22 68 17 L68 21 Q60 25 52 21Z" fill="#000" opacity="0.3" />
        <P d={`M47 15 Q54 ${-2 - h} 60 ${-10 - h} Q64 ${-16 - h} 76 ${-14 - h} Q66 ${-8 - h} 67 ${2 - h / 2} L73 15 Z`} fill={m.c} gid={id} />
        <path d={`M49 9 Q60 6 71 9`} stroke={m.t} strokeWidth="2.4" fill="none" />
        <P d="M36 16 Q60 9 84 16 Q60 22 36 16Z" fill={shade(m.c, -0.1)} gid={id} />
        {(t >= 6 || m.on) && <path d="M60 1 l1.4 3 l3 .4 l-2.2 2.1 l.6 3 l-2.8 -1.5 l-2.8 1.5 l.6 -3 l-2.2 -2.1 l3 -.4z" fill={m.g ?? '#fde68a'} />}
      </g>
    );
  }
  if (k === 'druid') {
    const a = 4 + Math.min(10, t);
    const col = t >= 8 ? '#f5f5f4' : '#d6c3a5';
    return (
      <g filter={t >= 6 ? f : undefined}>
        <path
          d={`M54 10 Q48 2 ${44 - a / 3} ${-6 - a} M49 3 L${40 - a / 3} ${0 - a / 3} M46.5 -2 L${44 - a / 2} ${-12 - a / 2} M${45 - a / 4} ${-4 - a / 2} L${36 - a / 2} ${-6 - a / 2}`}
          stroke={INK}
          strokeWidth="3.6"
          fill="none"
          strokeLinecap="round"
        />
        <path
          d={`M54 10 Q48 2 ${44 - a / 3} ${-6 - a} M49 3 L${40 - a / 3} ${0 - a / 3} M46.5 -2 L${44 - a / 2} ${-12 - a / 2} M${45 - a / 4} ${-4 - a / 2} L${36 - a / 2} ${-6 - a / 2}`}
          stroke={col}
          strokeWidth="2"
          fill="none"
          strokeLinecap="round"
        />
        <path
          d={`M66 10 Q72 2 ${76 + a / 3} ${-6 - a} M71 3 L${80 + a / 3} ${0 - a / 3} M73.5 -2 L${76 + a / 2} ${-12 - a / 2} M${75 + a / 4} ${-4 - a / 2} L${84 + a / 2} ${-6 - a / 2}`}
          stroke={INK}
          strokeWidth="3.6"
          fill="none"
          strokeLinecap="round"
        />
        <path
          d={`M66 10 Q72 2 ${76 + a / 3} ${-6 - a} M71 3 L${80 + a / 3} ${0 - a / 3} M73.5 -2 L${76 + a / 2} ${-12 - a / 2} M${75 + a / 4} ${-4 - a / 2} L${84 + a / 2} ${-6 - a / 2}`}
          stroke={col}
          strokeWidth="2"
          fill="none"
          strokeLinecap="round"
        />
        {/* leaf circlet */}
        <path d="M51 15 Q60 10 69 15" stroke="#3f6212" strokeWidth="2.4" fill="none" />
        {[52, 56, 60, 64, 68].map((x, i) => (
          <path key={i} d={`M${x - 1.5} ${13.5 - (i === 2 ? 1.5 : 0)} q2 -5 4 -1 q-2 3 -4 1z`} fill={i === 2 && t >= 5 ? (m.g ?? '#a3e635') : '#65a30d'} stroke={INK} strokeWidth="0.4" />
        ))}
      </g>
    );
  }
  if (k === 'rogue') {
    const eyes = t >= 9 ? (m.g ?? '#22d3ee') : '#94a3b8';
    return (
      <g>
        {/* deep hood */}
        <P d="M46 30 Q43 2 60 1 Q77 2 74 30 L78 46 Q70 42 68 32 Q68 14 60 14 Q52 14 52 32 Q50 42 42 46 Z" fill={m.c} gid={id} />
        <path d="M60 1 Q67 -6 74 -8 Q70 -1 69 5" fill={m.c} stroke={INK} strokeWidth="1" />
        {/* face in shadow */}
        <path d="M52 15 Q60 13 68 15 L68.5 27 Q60 30 51.5 27Z" fill="#000" opacity="0.55" />
        <g filter={`url(#${id}-glow)`}>
          <path d="M54 23.4 L58 23.9 M66 23.4 L62 23.9" stroke={eyes} strokeWidth={t >= 9 ? 1.6 : 1} strokeLinecap="round" />
        </g>
        {/* face mask */}
        <P d="M51.5 26 Q60 29.5 68.5 26 L68 30 Q66.5 35.5 60 38.5 Q53.5 35.5 52 30Z" fill={shade(m.c, -0.12)} gid={id} />
        <path d="M54 30 Q60 32 66 30" stroke={shade(m.c, 0.15)} strokeWidth="0.7" fill="none" />
      </g>
    );
  }
  // warrior / none
  if (!m.on) return null;
  if (!greatHelm)
    // open nasal helm
    return (
      <g filter={f}>
        <P d="M50.5 21 Q49 5 60 4.5 Q71 5 69.5 21 L67.5 19.5 Q60 15.5 52.5 19.5 Z" fill={m.c} gid={id} />
        <P d="M59 17 h2 v10 l-1 1.5 l-1 -1.5z" fill={m.c} gid={id} sw={0.8} />
        <path d="M51 15.5 Q60 11 69 15.5" stroke={m.t} strokeWidth="1.4" fill="none" />
      </g>
    );
  return (
    <g filter={f}>
      <P d="M49 25 Q47.5 4 60 3.5 Q72.5 4 71 25 L70.5 34 Q66 40 60 40.5 Q54 40 49.5 34 Z" fill={m.c} gid={id} />
      {/* visor */}
      <path d="M51.5 21.5 L68.5 21.5" stroke={INK} strokeWidth="2.6" strokeLinecap="round" />
      <path d="M60 22 V33" stroke={INK} strokeWidth="2" strokeLinecap="round" />
      {[27, 30, 33].map((y) => (
        <path key={y} d={`M54 ${y} h2.5 M63.5 ${y} h2.5`} stroke={INK} strokeWidth="1" />
      ))}
      <path d="M60 3.5 V20" stroke={m.t} strokeWidth="1.6" />
      <path d="M49.5 18 Q60 14.5 70.5 18" stroke={m.t} strokeWidth="1.3" fill="none" />
      {t >= 9 && (
        <g filter={`url(#${id}-glow)`}>
          <path d="M53 21.5 h4.5 M62.5 21.5 h4.5" stroke={m.g ?? '#f97316'} strokeWidth="1.3" strokeLinecap="round" />
        </g>
      )}
      {/* plume / horns / crown */}
      {t < 9 && <P d="M60 4 Q62 -10 80 -8 Q70 -4 72 6 Q66 2 61 8Z" fill={c.k === 'warrior' ? '#b91c1c' : m.t} gid={id} sw={0.9} />}
      {t >= 9 && (
        <>
          <P d="M50 12 Q40 10 36 -6 Q34 -12 38 -16 Q38 -4 52 6Z" fill={shade(m.t, 0.1)} gid={id} sw={0.9} />
          <P d="M70 12 Q80 10 84 -6 Q86 -12 82 -16 Q82 -4 68 6Z" fill={shade(m.t, 0.1)} gid={id} sw={0.9} />
        </>
      )}
      {t >= 12 && <P d="M51 6 L53 -2 L56.5 4 L60 -5 L63.5 4 L67 -2 L69 6 Q60 3 51 6Z" fill={m.g ?? '#fde68a'} gid={id} sw={0.8} />}
    </g>
  );
}

// ---------- weapons ----------
function Greatsword({ m, gid }: { m: Mat; gid: string }) {
  const t = Math.max(0, m.tier);
  const len = t < 4 ? 46 : t < 10 ? 58 : 68;
  const w = t < 4 ? 5 : t < 10 ? 6.5 : 8;
  const x = 91;
  const y = 86; // guard sits just above the hand
  const glowF = m.g ? `url(#${gid}-glow)` : undefined;
  return (
    <g transform={`rotate(14 ${x} ${y + 7})`}>
      <g filter={t >= 6 ? glowF : undefined}>
        <path
          d={`M${x - w / 2} ${y} L${x - w / 2} ${y - len} L${x} ${y - len - w * 1.6} L${x + w / 2} ${y - len} L${x + w / 2} ${y} Z`}
          fill={m.on ? m.c : '#9ca3af'}
          stroke={INK}
          strokeWidth="1.1"
        />
        <path d={`M${x - w / 2} ${y} L${x - w / 2} ${y - len} L${x} ${y - len - w * 1.6} L${x + w / 2} ${y - len} L${x + w / 2} ${y} Z`} fill={`url(#${gid}-blade)`} />
        <path d={`M${x} ${y - 3} L${x} ${y - len}`} stroke={INK} strokeWidth="0.5" opacity="0.6" />
        {t >= 8 &&
          [0.25, 0.45, 0.65].map((p) => (
            <path key={p} d={`M${x - 1.2} ${y - len * p} l1.2 -2.2 l1.2 2.2`} stroke={m.g ?? m.t} strokeWidth="0.9" fill="none" />
          ))}
      </g>
      {/* crossguard */}
      <P d={`M${x - 11} ${y - 1} Q${x - 13} ${y - 5} ${x - 15} ${y - 4} Q${x - 12} ${y + 3} ${x} ${y + 2} Q${x + 12} ${y + 3} ${x + 15} ${y - 4} Q${x + 13} ${y - 5} ${x + 11} ${y - 1} Z`} fill={m.t} gid={gid} sw={0.9} />
      <rect x={x - 2} y={y + 2} width="4" height="13" fill="#2a1a10" stroke={INK} strokeWidth="0.8" />
      <circle cx={x} cy={y + 16.5} r="2.8" fill={m.t} stroke={INK} strokeWidth="0.8" />
      {t >= 6 && <circle cx={x} cy={y - 0.5} r="2" fill={m.g ?? '#fde68a'} stroke={INK} strokeWidth="0.5" />}
    </g>
  );
}

function Staff({ m, gid }: { m: Mat; gid: string }) {
  const t = Math.max(0, m.tier);
  const orb = m.g ?? (m.on ? m.t : '#a78bfa');
  return (
    <g>
      <path d="M90 150 L93 6" stroke={INK} strokeWidth="5" strokeLinecap="round" />
      <path d="M90 150 L93 6" stroke="#4a2f1c" strokeWidth="3.4" strokeLinecap="round" />
      <path d="M89.6 150 L92.4 6" stroke="#fff" strokeWidth="0.7" opacity="0.25" />
      {/* crescent head */}
      <P d="M84 8 Q82 -8 93 -12 Q88 -4 93 2 Q99 -4 96 -12 Q106 -6 102 8 Q98 2 93 6 Q88 2 84 8Z" fill={m.on ? m.c : '#64748b'} gid={gid} sw={0.9} />
      <circle cx="93" cy="-3" r={4 + Math.min(3, t / 3)} fill={orb} filter={`url(#${gid}-glow)`} className={t >= 7 ? 'orb-pulse' : ''} />
      <circle cx="91.8" cy="-4.4" r="1.2" fill="#fff" opacity="0.85" />
      {t >= 10 && <path d="M93 -16 v-5 M83 -8 l-4 -3 M103 -8 l4 -3" stroke={orb} strokeWidth="1.3" strokeLinecap="round" filter={`url(#${gid}-glow)`} />}
    </g>
  );
}

function GnarledStaff({ m, gid }: { m: Mat; gid: string }) {
  const t = Math.max(0, m.tier);
  const d = 'M89 150 Q85 120 91 96 Q96 72 89 50 Q85 34 92 20 Q96 12 91 4';
  return (
    <g>
      <path d={d} stroke={INK} strokeWidth="6" fill="none" strokeLinecap="round" />
      <path d={d} stroke="#5b3a22" strokeWidth="4.2" fill="none" strokeLinecap="round" />
      <path d="M86 4 Q84 -6 91 -8 Q99 -6 97 4" stroke="#5b3a22" strokeWidth="2.6" fill="none" />
      <path d="M90 60 q8 -4 9 3 q-6 3 -9 -3z M88 34 q-8 -3 -9 3 q6 3 9 -3z" fill="#4d7c0f" stroke={INK} strokeWidth="0.6" />
      <circle cx="91.5" cy="-1" r={3.8 + Math.min(3.5, t / 3)} fill={m.g ?? '#bef264'} filter={`url(#${gid}-glow)`} className={t >= 7 ? 'orb-pulse' : ''} />
    </g>
  );
}

function Dagger({ m, gid, x, y, side }: { m: Mat; gid: string; x: number; y: number; side: 1 | -1 }) {
  const t = Math.max(0, m.tier);
  const len = t < 6 ? 20 : 27;
  // reverse grip: blade points down and back along the forearm
  return (
    <g transform={`rotate(${side * 160} ${x} ${y})`} filter={m.g && t >= 6 ? `url(#${gid}-glow)` : undefined}>
      <path d={`M${x - 2.4} ${y - 5} L${x - 2.6} ${y - 5 - len} Q${x + 3} ${y - 8 - len} ${x + 2.4} ${y - 5 - len * 0.6} L${x + 2.4} ${y - 5} Z`} fill={m.on ? m.c : '#9ca3af'} stroke={INK} strokeWidth="1" />
      <path d={`M${x - 2.4} ${y - 5} L${x - 2.6} ${y - 5 - len} Q${x + 3} ${y - 8 - len} ${x + 2.4} ${y - 5 - len * 0.6} L${x + 2.4} ${y - 5} Z`} fill={`url(#${gid}-blade)`} />
      <rect x={x - 6} y={y - 6.5} width="12" height="3" rx="1" fill={m.t} stroke={INK} strokeWidth="0.7" />
      <rect x={x - 1.6} y={y - 3.5} width="3.2" height="8" fill="#1a1410" stroke={INK} strokeWidth="0.6" />
      {t >= 8 && <path d={`M${x} ${y - 8} L${x} ${y - 3 - len}`} stroke={m.g ?? '#22d3ee'} strokeWidth="0.9" />}
    </g>
  );
}

function FrontWeapon({ art, m, gid }: { art: string; m: Mat; gid: string }) {
  switch (art) {
    case 'greatsword':
      return <Greatsword m={m} gid={gid} />;
    case 'dagger':
      return <Dagger m={m} gid={gid} x={91} y={92} side={1} />;
    case 'axe':
      return <Axe m={m} gid={gid} />;
    case 'hammer':
      return <Hammer m={m} gid={gid} />;
    case 'spear':
      return <Halberd m={m} gid={gid} />;
    case 'wand':
      return <Wand m={m} gid={gid} />;
    case 'scepter':
      return <Scepter m={m} gid={gid} />;
    case 'sickle':
      return <Sickle m={m} gid={gid} />;
    case 'bow':
      return <Bow m={m} gid={gid} />;
    case 'shortsword':
      return <Shortsword m={m} gid={gid} />;
    case 'claws':
      return <Claws m={m} gid={gid} />;
    case 'crossbow':
      return <Crossbow m={m} gid={gid} />;
  }
  return <Greatsword m={m} gid={gid} />;
}

const WOOD = '#4a2f1c';
const metal = (m: Mat) => (m.on ? m.c : '#9ca3af');
const glowOf = (m: Mat, gid: string, min = 6) => (m.g && m.tier >= min ? `url(#${gid}-glow)` : undefined);

/** a straight haft held in the right hand, tilted like the greatsword */
function Haft({ top, bottom = 108, w = 3.2 }: { top: number; bottom?: number; w?: number }) {
  return (
    <>
      <rect x={91 - w / 2} y={top} width={w} height={bottom - top} rx={w / 2} fill={WOOD} stroke={INK} strokeWidth="0.9" />
      <path d={`M${91 - w / 4} ${top + 2} V${bottom - 2}`} stroke="#fff" strokeWidth="0.5" opacity="0.2" />
    </>
  );
}

function Axe({ m, gid }: { m: Mat; gid: string }) {
  const t = Math.max(0, m.tier);
  const big = t >= 6;
  return (
    <g transform="rotate(14 91 93)">
      <Haft top={42} />
      <g filter={glowOf(m, gid)}>
        <P d={`M92 46 Q${big ? 114 : 108} 38 ${big ? 113 : 107} 60 Q102 55 92 62 Z`} fill={metal(m)} gid={gid} />
        <path d={`M92 46 Q${big ? 114 : 108} 38 ${big ? 113 : 107} 60 Q102 55 92 62 Z`} fill={`url(#${gid}-blade)`} />
        {big ? (
          <P d="M90 46 Q68 38 69 60 Q78 55 90 62 Z" fill={metal(m)} gid={gid} />
        ) : (
          <P d="M90 48 L80 52 L90 57 Z" fill={m.t} gid={gid} sw={0.8} />
        )}
      </g>
      <rect x="88.6" y="44" width="4.8" height="20" rx="1.5" fill={m.t} stroke={INK} strokeWidth="0.8" />
      {t >= 9 && <path d="M100 48 l3 4 l-3 4" stroke={m.g ?? '#fde68a'} strokeWidth="1" fill="none" />}
    </g>
  );
}

function Hammer({ m, gid }: { m: Mat; gid: string }) {
  const t = Math.max(0, m.tier);
  const w = t >= 6 ? 26 : 20;
  return (
    <g transform="rotate(14 91 93)">
      <Haft top={44} w={3.6} />
      <g filter={glowOf(m, gid)}>
        <P d={`M${91 - w / 2} 36 h${w} v17 h-${w} Z`} fill={metal(m)} gid={gid} sw={1.2} />
        <path d={`M${91 - w / 2} 36 h${w} v17 h-${w} Z`} fill={`url(#${gid}-blade)`} />
        <rect x={91 - w / 2 - 1} y="34.5" width="3.5" height="20" fill={m.t} stroke={INK} strokeWidth="0.7" />
        <rect x={91 + w / 2 - 2.5} y="34.5" width="3.5" height="20" fill={m.t} stroke={INK} strokeWidth="0.7" />
        {t >= 8 && <circle cx="91" cy="44.5" r="3" fill={m.g ?? '#fde68a'} stroke={INK} strokeWidth="0.6" />}
      </g>
      {t >= 4 && <path d="M91 36 L91 28" stroke={metal(m)} strokeWidth="3" strokeLinecap="round" />}
    </g>
  );
}

function Halberd({ m, gid }: { m: Mat; gid: string }) {
  const t = Math.max(0, m.tier);
  return (
    <g transform="rotate(6 91 93)">
      <rect x="89.3" y="4" width="3.4" height="146" rx="1.7" fill={WOOD} stroke={INK} strokeWidth="0.9" />
      <g filter={glowOf(m, gid)}>
        <P d="M91 -12 L95.5 6 L86.5 6 Z" fill={metal(m)} gid={gid} />
        <P d="M93 8 Q110 4 109 22 Q101 19 93 22 Z" fill={metal(m)} gid={gid} />
        <path d="M93 8 Q110 4 109 22 Q101 19 93 22 Z" fill={`url(#${gid}-blade)`} />
        <P d="M89 10 L81 14 L89 18 Z" fill={m.t} gid={gid} sw={0.8} />
      </g>
      <rect x="88" y="5" width="6" height="3" fill={m.t} stroke={INK} strokeWidth="0.6" />
      {t >= 6 && <path d="M88 30 q3 4 6 0 q-3 6 -6 0z" fill={m.g ?? '#b91c1c'} stroke={INK} strokeWidth="0.4" />}
    </g>
  );
}

function Wand({ m, gid }: { m: Mat; gid: string }) {
  const t = Math.max(0, m.tier);
  const tip = m.g ?? (m.on ? m.t : '#c4b5fd');
  return (
    <g>
      <path d="M90 100 L101 66" stroke={INK} strokeWidth="4" strokeLinecap="round" />
      <path d="M90 100 L101 66" stroke={m.on ? m.c : '#3b2a1a'} strokeWidth="2.6" strokeLinecap="round" />
      <path d="M91.5 92 L93.5 86" stroke={m.t} strokeWidth="3.2" strokeLinecap="round" />
      <circle cx="101.5" cy="64.5" r={2.4 + Math.min(2, t / 5)} fill={tip} filter={`url(#${gid}-glow)`} className={t >= 6 ? 'orb-pulse' : ''} />
      {t >= 8 && <path d="M101.5 58 v-4 M96 62 l-3 -2 M107 62 l3 -2" stroke={tip} strokeWidth="1" strokeLinecap="round" />}
    </g>
  );
}

function Scepter({ m, gid }: { m: Mat; gid: string }) {
  const t = Math.max(0, m.tier);
  const gem = m.g ?? '#a78bfa';
  return (
    <g transform="rotate(8 91 93)">
      <rect x="89.6" y="62" width="2.8" height="46" rx="1.4" fill={m.on ? m.t : '#a8a29e'} stroke={INK} strokeWidth="0.8" />
      <g filter={glowOf(m, gid)}>
        <P d="M84 62 Q84 50 91 47 Q98 50 98 62 Q91 58 84 62 Z" fill={metal(m)} gid={gid} />
        <circle cx="91" cy="54" r={3 + Math.min(1.5, t / 6)} fill={gem} stroke={INK} strokeWidth="0.7" />
        <path d="M86 49 l-1 -5 l3 3 l3 -5 l3 5 l3 -3 l-1 5" fill={m.t} stroke={INK} strokeWidth="0.6" />
      </g>
      <circle cx="91" cy="109" r="2.2" fill={m.t} stroke={INK} strokeWidth="0.6" />
    </g>
  );
}

function CrystalStaff({ m, gid }: { m: Mat; gid: string }) {
  const t = Math.max(0, m.tier);
  const glow = m.g ?? '#67e8f9';
  return (
    <g>
      <path d="M90 150 L93 10" stroke={INK} strokeWidth="5" strokeLinecap="round" />
      <path d="M90 150 L93 10" stroke="#e2e8f0" strokeWidth="3.2" strokeLinecap="round" />
      <path d="M86 12 Q93 2 100 12" stroke={m.on ? m.t : '#94a3b8'} strokeWidth="2.4" fill="none" />
      <g className={t >= 6 ? 'orb-pulse' : ''}>
        <path d="M93 -18 L101 -3 L93 10 L85 -3 Z" fill={m.on ? m.c : '#7dd3fc'} stroke={INK} strokeWidth="1" opacity="0.92" filter={`url(#${gid}-glow)`} />
        <path d="M93 -18 L96 -3 L93 10 Z" fill="#fff" opacity="0.35" />
      </g>
      {t >= 8 && [0, 120, 240].map((a) => <circle key={a} cx={93 + 12 * Math.cos((a * Math.PI) / 180)} cy={-4 + 12 * Math.sin((a * Math.PI) / 180)} r="1.6" fill={glow} className="orb-pulse" />)}
    </g>
  );
}

function Totem({ m, gid }: { m: Mat; gid: string }) {
  const t = Math.max(0, m.tier);
  const eye = m.g ?? '#bef264';
  return (
    <g>
      <path d="M90 150 L92 30" stroke={INK} strokeWidth="6.5" strokeLinecap="round" />
      <path d="M90 150 L92 30" stroke="#5b3a22" strokeWidth="5" strokeLinecap="round" />
      <P d="M83 6 h18 v14 h-18 Z" fill={m.on ? m.c : '#6b4423'} gid={gid} />
      <P d="M84.5 20 h15 v12 h-15 Z" fill={m.on ? m.t : '#7c5a3c'} gid={gid} />
      <path d="M80 8 l3 4 M104 8 l-3 4" stroke={INK} strokeWidth="1.4" />
      <circle cx="88" cy="12" r="1.8" fill={eye} filter={t >= 5 ? `url(#${gid}-glow)` : undefined} />
      <circle cx="96" cy="12" r="1.8" fill={eye} filter={t >= 5 ? `url(#${gid}-glow)` : undefined} />
      <path d="M88 17 h8 M88 26 q4 3 8 0" stroke={INK} strokeWidth="1" fill="none" />
      <path d="M83 4 q9 -10 18 0" stroke="#84cc16" strokeWidth="2" fill="none" />
      {t >= 8 && <path d="M80 2 q-4 -6 0 -10 M104 2 q4 -6 0 -10" stroke={eye} strokeWidth="1.2" fill="none" filter={`url(#${gid}-glow)`} />}
    </g>
  );
}

function Sickle({ m, gid }: { m: Mat; gid: string }) {
  const t = Math.max(0, m.tier);
  return (
    <g filter={glowOf(m, gid)}>
      <rect x="89.4" y="80" width="3.2" height="24" rx="1.6" fill={WOOD} stroke={INK} strokeWidth="0.8" />
      <P d="M90 81 Q88 58 110 56 Q97 63 94 81 Z" fill={metal(m)} gid={gid} />
      <path d="M90 81 Q88 58 110 56 Q97 63 94 81 Z" fill={`url(#${gid}-blade)`} />
      <rect x="88" y="78" width="6" height="3.4" rx="1" fill={m.t} stroke={INK} strokeWidth="0.6" />
      {t >= 7 && <path d="M96 64 q4 -3 8 -4" stroke={m.g ?? '#bef264'} strokeWidth="0.9" fill="none" />}
    </g>
  );
}

function Bow({ m, gid }: { m: Mat; gid: string }) {
  const t = Math.max(0, m.tier);
  const limb = m.on ? m.c : '#7c4a24';
  return (
    <g filter={glowOf(m, gid, 7)}>
      <path d="M92 38 L92 146" stroke="#e5e7eb" strokeWidth="0.7" />
      <path d="M92 38 Q114 70 96 92 Q114 116 92 146" stroke={INK} strokeWidth="4.6" fill="none" strokeLinecap="round" />
      <path d="M92 38 Q114 70 96 92 Q114 116 92 146" stroke={limb} strokeWidth="3" fill="none" strokeLinecap="round" />
      <rect x="93.5" y="86" width="5" height="12" rx="2" fill={m.t} stroke={INK} strokeWidth="0.7" />
      {t >= 6 && <circle cx="92" cy="38" r="1.8" fill={m.g ?? '#bef264'} />}
      {t >= 6 && <circle cx="92" cy="146" r="1.8" fill={m.g ?? '#bef264'} />}
    </g>
  );
}

function Shortsword({ m, gid }: { m: Mat; gid: string }) {
  const t = Math.max(0, m.tier);
  const x = 91;
  const y = 88;
  const len = t < 6 ? 28 : 34;
  return (
    <g transform={`rotate(24 ${x} ${y + 6})`} filter={glowOf(m, gid)}>
      <path d={`M${x - 2.5} ${y} L${x - 2.5} ${y - len} L${x} ${y - len - 5} L${x + 2.5} ${y - len} L${x + 2.5} ${y} Z`} fill={metal(m)} stroke={INK} strokeWidth="1" />
      <path d={`M${x - 2.5} ${y} L${x - 2.5} ${y - len} L${x} ${y - len - 5} L${x + 2.5} ${y - len} L${x + 2.5} ${y} Z`} fill={`url(#${gid}-blade)`} />
      <rect x={x - 6} y={y} width="12" height="2.6" rx="1" fill={m.t} stroke={INK} strokeWidth="0.7" />
      <rect x={x - 1.5} y={y + 2.6} width="3" height="9" fill="#1a1410" stroke={INK} strokeWidth="0.6" />
      {t >= 8 && <path d={`M${x} ${y - 3} L${x} ${y - len}`} stroke={m.g ?? '#22d3ee'} strokeWidth="0.8" />}
    </g>
  );
}

function Claws({ m, gid }: { m: Mat; gid: string }) {
  const t = Math.max(0, m.tier);
  const len = t >= 6 ? 20 : 15;
  return (
    <g filter={glowOf(m, gid)}>
      <rect x="86" y="90" width="10" height="6" rx="2" fill={m.t} stroke={INK} strokeWidth="0.8" />
      {[-3, 0, 3].map((o) => (
        <path key={o} d={`M${91 + o} 96 Q${93 + o * 1.4} ${96 + len * 0.6} ${98 + o * 1.6} ${96 + len}`} stroke={INK} strokeWidth="2.6" fill="none" strokeLinecap="round" />
      ))}
      {[-3, 0, 3].map((o) => (
        <path key={`c${o}`} d={`M${91 + o} 96 Q${93 + o * 1.4} ${96 + len * 0.6} ${98 + o * 1.6} ${96 + len}`} stroke={metal(m)} strokeWidth="1.4" fill="none" strokeLinecap="round" />
      ))}
    </g>
  );
}

function Crossbow({ m, gid }: { m: Mat; gid: string }) {
  const t = Math.max(0, m.tier);
  return (
    <g transform="rotate(-18 92 92)" filter={glowOf(m, gid, 7)}>
      <rect x="84" y="89" width="26" height="5" rx="1.5" fill={WOOD} stroke={INK} strokeWidth="0.8" />
      <path d="M106 78 Q112 91.5 106 105" stroke={INK} strokeWidth="3.6" fill="none" />
      <path d="M106 78 Q112 91.5 106 105" stroke={metal(m)} strokeWidth="2.2" fill="none" />
      <path d="M106 78 L98 91.5 L106 105" stroke="#e5e7eb" strokeWidth="0.6" fill="none" />
      <path d="M98 91.5 L116 91.5" stroke={m.t} strokeWidth="1.2" />
      <path d="M116 89.5 L119 91.5 L116 93.5 Z" fill={metal(m)} stroke={INK} strokeWidth="0.5" />
      {t >= 6 && <circle cx="90" cy="91.5" r="1.4" fill={m.g ?? '#22d3ee'} />}
    </g>
  );
}

function OffHand({ c, m }: { c: Ctx; m: Mat }) {
  const { k, id } = c;
  const t = Math.max(0, m.tier);
  const f = m.g ? `url(#${id}-glow)` : undefined;
  if (k === 'mage')
    return (
      <g className="float" filter={t >= 6 ? f : undefined}>
        <P d="M12 66 L25 62 L38 66 L38 84 L25 80 L12 84 Z" fill={m.on ? m.c : '#4c1d95'} gid={id} />
        <path d="M14.5 67.5 L24 64.5 L24 78.5 L14.5 81.5Z M26 64.5 L35.5 67.5 L35.5 81.5 L26 78.5Z" fill="#f5f0e1" stroke={INK} strokeWidth="0.5" />
        <path d="M16 70 l6 -2 M16 73 l6 -2 M16 76 l4 -1.3 M28 68 l6 2 M28 71 l6 2 M28 74 l4 1.3" stroke={m.g ?? '#7c3aed'} strokeWidth="0.8" />
        {t >= 4 && <path d="M25 58 l1 2 l2 .3 l-1.5 1.4 l.4 2 l-1.9 -1 l-1.9 1 l.4 -2 l-1.5 -1.4 l2 -.3z" fill={m.g ?? '#c4b5fd'} filter={`url(#${id}-glow)`} />}
      </g>
    );
  if (k === 'druid')
    return (
      <g className="float">
        <circle cx="29.5" cy="84" r={9 + Math.min(3, t / 4)} fill={m.g ?? '#4ade80'} opacity="0.3" filter={`url(#${id}-glow)`} />
        <circle cx="29.5" cy="84" r={5.5 + Math.min(2.5, t / 4)} fill={m.on ? m.c : '#15803d'} stroke={INK} strokeWidth="0.9" />
        <path d="M29.5 80 q4 3 0 8 q-4 -5 0 -8z" fill="#bef264" />
        {[0, 120, 240].map((r) => (
          <path key={r} d="M29.5 72 q2 -2 3 0 q-1.5 1.5 -3 0z" fill="#84cc16" transform={`rotate(${r} 29.5 84)`} />
        ))}
      </g>
    );
  if (k === 'rogue') return <Dagger m={m} gid={id} x={29.5} y={92} side={-1} />;
  // shield
  if (!m.on && k === 'none') return null;
  const cx = 26;
  const cy = 82;
  const h = t < 10 ? 36 : 42;
  const w = t < 10 ? 15 : 17;
  const d = `M${cx - w} ${cy - h / 2} Q${cx} ${cy - h / 2 - 4} ${cx + w} ${cy - h / 2} L${cx + w} ${cy} Q${cx + w} ${cy + h / 2} ${cx} ${cy + h / 2 + 5} Q${cx - w} ${cy + h / 2} ${cx - w} ${cy} Z`;
  return (
    <g filter={t >= 6 ? f : undefined}>
      <P d={d} fill={m.c} gid={id} sw={1.3} />
      {/* rim */}
      <path d={d} fill="none" stroke={m.t} strokeWidth="2.2" transform={`translate(${cx} ${cy}) scale(0.88) translate(${-cx} ${-cy})`} />
      {/* emblem: chevron + boss */}
      <path d={`M${cx - 9} ${cy + 2} L${cx} ${cy - 7} L${cx + 9} ${cy + 2} L${cx + 9} ${cy + 7} L${cx} ${cy - 2} L${cx - 9} ${cy + 7}Z`} fill={m.t} stroke={INK} strokeWidth="0.7" />
      <circle cx={cx} cy={cy - 10} r={t >= 8 ? 3.4 : 2.4} fill={t >= 8 ? (m.g ?? '#fde68a') : m.t} stroke={INK} strokeWidth="0.7" />
      {t >= 10 &&
        [-1, 1].map((s) => <circle key={s} cx={cx + s * 10} cy={cy - 13} r="1.4" fill={m.g ?? '#fde68a'} stroke={INK} strokeWidth="0.4" />)}
    </g>
  );
}

// ---------- stat visuals ----------
/** biceps / forearm definition on bare arms, stronger with STR */
function Muscles({ c }: { c: Ctx }) {
  const col = shade(c.skin, -0.25);
  if (c.str < 0.2) return null;
  return (
    <g opacity={0.4 + c.str * 0.6} stroke={col} strokeWidth="0.9" fill="none">
      <path d="M36 55 Q40.5 61 37.5 68 M84 55 Q79.5 61 82.5 68" />
      {c.str >= 0.6 && <path d="M29 56 Q31 52 35 50 M91 56 Q89 52 85 50 M28 76 Q30 82 29 87 M92 76 Q90 82 91 87" />}
    </g>
  );
}

/** INT: arcane glyphs orbiting above the head */
function Runes({ stage, id }: { stage: number; id: string }) {
  const n = [0, 1, 2, 3, 5, 7][stage];
  const glyphs = ['M0 -2 L0 2 M-1.5 -1 L1.5 1', 'M-1.5 2 L0 -2 L1.5 2', 'M-1.6 0 a1.6 1.6 0 1 0 3.2 0 a1.6 1.6 0 1 0 -3.2 0 M0 -2.5 V2.5', 'M-1.5 -2 L1.5 -2 L-1.5 2 L1.5 2', 'M0 -2 L1.8 1.2 L-1.8 1.2Z M0 -0.4 V2.4', 'M-1.8 0 H1.8 M0 -2 V2 M-1.2 -1.2 L1.2 1.2', 'M-1.5 -2 Q1.5 0 -1.5 2'];
  const col = stage >= 4 ? '#93c5fd' : '#60a5fa';
  return (
    <g className="rune-orbit" filter={`url(#${id}-glow)`}>
      {Array.from({ length: n }, (_, i) => {
        // alternate sides of the hero, drifting down from shoulder height
        const side = i % 2 ? 1 : -1;
        const row = Math.floor(i / 2);
        const x = 60 + side * (44 - row * 2);
        const y = 36 + row * 16 + (side > 0 ? 6 : 0);
        return (
          <path key={i} d={glyphs[i % glyphs.length]} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${stage >= 5 ? 1.4 : 1.15})`} stroke={col} strokeWidth="0.8" fill="none" strokeLinecap="round" style={{ animationDelay: `${i * 0.4}s` }} />
        );
      })}
    </g>
  );
}

/** VIT: a warm life aura, with rising sparks at high stages */
function LifeAura({ stage, id }: { stage: number; id: string }) {
  return (
    <g>
      <defs>
        <radialGradient id={`${id}-life`} cx="50%" cy="60%" r="50%">
          <stop offset="0%" stopColor="#fb7185" stopOpacity={0.05 + stage * 0.05} />
          <stop offset="70%" stopColor="#f97316" stopOpacity={0.02 + stage * 0.02} />
          <stop offset="100%" stopColor="#f97316" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="60" cy="90" rx={30 + stage * 3} ry={58 + stage * 3} fill={`url(#${id}-life)`} className={stage >= 4 ? 'aura-pulse' : ''} />
      {stage >= 3 && <ellipse cx="60" cy="151" rx={24 + stage * 2} ry="3.5" fill="none" stroke="#fb7185" strokeWidth="0.8" opacity="0.6" />}
      {stage >= 3 &&
        [[38, 120], [84, 110], [44, 70], [80, 64], [34, 96], [88, 130]].slice(0, (stage - 2) * 2).map(([x, y], i) => (
          <path key={i} className="life-spark" d={`M${x} ${y} l1.2 -2.4 l1.2 2.4 l-1.2 2.4z`} fill="#fda4af" style={{ animationDelay: `${i * 0.5}s` }} />
        ))}
    </g>
  );
}

/** WIS: an owl companion that grows into a glowing spirit owl */
function Owl({ stage, id }: { stage: number; id: string }) {
  const spirit = stage >= 4;
  const body = spirit ? '#e0f2fe' : stage >= 3 ? '#a8a29e' : '#8b6b4a';
  const belly = spirit ? '#ffffff' : '#d6c3a5';
  const s = 0.75 + stage * 0.07;
  return (
    <g className={stage >= 3 ? 'float' : ''}>
    <g transform={`translate(14 ${stage >= 3 ? 10 : 128}) scale(${s})`} filter={spirit ? `url(#${id}-glow)` : undefined} opacity={spirit ? 0.92 : 1}>
      {stage < 3 && <path d="M-9 11 Q0 8 9 11" stroke="#4a3020" strokeWidth="2.2" strokeLinecap="round" />}
      {/* wings spread when flying */}
      {stage >= 3 && (
        <>
          <path d="M-5 0 Q-16 -6 -18 4 Q-12 2 -6 6Z" fill={shade(body, -0.15)} stroke={INK} strokeWidth="0.7" />
          <path d="M5 0 Q16 -6 18 4 Q12 2 6 6Z" fill={shade(body, -0.15)} stroke={INK} strokeWidth="0.7" />
        </>
      )}
      <path d="M-6 -5 L-7 -10 L-3 -7 Q0 -8 3 -7 L7 -10 L6 -5 Q8 4 4 9 Q0 11 -4 9 Q-8 4 -6 -5Z" fill={body} stroke={INK} strokeWidth="0.8" />
      <path d="M-3.5 1 Q0 -1 3.5 1 Q3 7 0 8.5 Q-3 7 -3.5 1Z" fill={belly} />
      <circle cx="-2.6" cy="-3.6" r="2.1" fill={spirit ? '#7dd3fc' : '#fde68a'} stroke={INK} strokeWidth="0.5" />
      <circle cx="2.6" cy="-3.6" r="2.1" fill={spirit ? '#7dd3fc' : '#fde68a'} stroke={INK} strokeWidth="0.5" />
      <circle cx="-2.6" cy="-3.6" r="0.8" fill={INK} />
      <circle cx="2.6" cy="-3.6" r="0.8" fill={INK} />
      <path d="M-0.8 -1.6 L0 0 L0.8 -1.6Z" fill="#f59e0b" />
      {stage >= 5 && <ellipse cx="0" cy="-12" rx="5" ry="1.3" fill="none" stroke="#7dd3fc" strokeWidth="0.7" />}
    </g>
    </g>
  );
}
