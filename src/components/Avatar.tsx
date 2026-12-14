import type { Hero, Slot } from '../types';
import { itemById, type Item } from '../game';
import { classInfo, type ClassId } from '../classes';

interface Props {
  hero: Hero;
  size?: number;
  preview?: Partial<Record<Slot, string>>;
}

/** material for a slot: equipped item colors, or the class's plain cloth look */
interface Mat {
  c: string; // main color
  t: string; // trim / accent
  g?: string; // glow
  tier: number;
}

const BASE: Record<ClassId | 'none', { body: string; trim: string; cape: string; boots: string }> = {
  none: { body: '#7c6a55', trim: '#4a3f33', cape: '#7f1d1d', boots: '#5b3a22' },
  warrior: { body: '#8b7355', trim: '#4a3f33', cape: '#991b1b', boots: '#5b3a22' },
  mage: { body: '#4338ca', trim: '#c4b5fd', cape: '#312e81', boots: '#3b2f6b' },
  druid: { body: '#4d7c3a', trim: '#a3e635', cape: '#365314', boots: '#5b3a22' },
  rogue: { body: '#2f3340', trim: '#64748b', cape: '#1e1b2e', boots: '#1f2937' },
};

const shade = (hex: string, amt: number) => {
  const n = parseInt(hex.slice(1), 16);
  const f = (v: number) => Math.max(0, Math.min(255, Math.round(v + amt * 255)));
  return `#${((f(n >> 16) << 16) | (f((n >> 8) & 255) << 8) | f(n & 255)).toString(16).padStart(6, '0')}`;
};

export function Avatar({ hero, size = 160, preview }: Props) {
  const cls = hero.cls;
  const k: ClassId | 'none' = cls ?? 'none';
  const base = BASE[k];
  const eq = { ...hero.equipped, ...preview };
  const get = (s: Slot): Item | undefined => itemById(eq[s], cls);
  const items: Partial<Record<Slot, Item>> = {};
  for (const s of ['weapon', 'helmet', 'armor', 'shield', 'boots', 'cape'] as Slot[]) items[s] = get(s);
  const mat = (s: Slot, c: string, t: string): Mat => {
    const it = items[s];
    return it ? { c: it.color, t: it.trim, g: it.glow, tier: it.tier + (it.legendary ? 2 : 0) } : { c, t, tier: -1 };
  };
  const all = Object.values(items).filter(Boolean) as Item[];
  const topTier = Math.max(-1, ...all.map((i) => i.tier + (i.legendary ? 2 : 0)));
  const glow = all.filter((i) => i.glow).sort((a, b) => b.tier - a.tier)[0]?.glow;
  const classColor = classInfo(cls)?.color ?? '#8b5cf6';
  const id = 'av' + size + k;
  const P = { id, skin: hero.skin, hair: hero.hair };

  const armor = mat('armor', base.body, base.trim);
  const helmet = mat('helmet', base.body, base.trim);
  const weapon = mat('weapon', '#9a6b3f', '#6b4423');
  const shield = mat('shield', '#9a6b3f', '#6b4423');
  const boots = mat('boots', base.boots, shade(base.boots, -0.12));
  const cape = mat('cape', base.cape, shade(base.cape, -0.15));
  const has = (s: Slot) => !!items[s];

  return (
    <svg viewBox="0 0 120 140" width={size} height={size * (140 / 120)} className="avatar">
      <defs>
        <radialGradient id={`${id}-bg`} cx="50%" cy="45%" r="55%">
          <stop offset="0%" stopColor={classColor} stopOpacity="0.35" />
          <stop offset="70%" stopColor={classColor} stopOpacity="0.08" />
          <stop offset="100%" stopColor={classColor} stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${id}-aura`}>
          <stop offset="0%" stopColor={glow ?? '#000'} stopOpacity={glow ? 0.6 : 0} />
          <stop offset="100%" stopColor={glow ?? '#000'} stopOpacity={0} />
        </radialGradient>
        <linearGradient id={`${id}-shine`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#fff" stopOpacity="0.28" />
          <stop offset="45%" stopColor="#fff" stopOpacity="0" />
          <stop offset="100%" stopColor="#000" stopOpacity="0.22" />
        </linearGradient>
        <filter id={`${id}-glow`} x="-60%" y="-60%" width="220%" height="220%">
          <feGaussianBlur stdDeviation="1.8" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* backdrop + aura */}
      <circle cx="60" cy="68" r="56" fill={`url(#${id}-bg)`} />
      {glow && <ellipse cx="60" cy="72" rx="58" ry="66" fill={`url(#${id}-aura)`} className={topTier >= 10 ? 'aura-pulse' : ''} />}
      {topTier >= 7 && <Sparkles color={glow ?? classColor} many={topTier >= 11} />}
      <ellipse cx="60" cy="131" rx="30" ry="5" fill="#000" opacity="0.4" />

      {/* behind the body */}
      <Cape k={k} m={cape} show={has('cape') || k !== 'none'} gid={id} />
      {k === 'mage' && <Staff m={weapon} gid={id} />}
      {k === 'druid' && <LivingStaff m={weapon} gid={id} />}

      {/* legs + boots */}
      {k !== 'mage' && (
        <>
          <rect x="49" y="98" width="9" height="22" rx="3" fill={shade(armor.c, -0.25)} />
          <rect x="62" y="98" width="9" height="22" rx="3" fill={shade(armor.c, -0.25)} />
        </>
      )}
      <Boots m={boots} k={k} />

      {/* torso */}
      <Torso k={k} m={armor} gid={id} />

      {/* arms */}
      <Arms k={k} m={armor} skin={P.skin} />

      {/* head */}
      <Head {...P} k={k} m={helmet} hasHelm={has('helmet')} />

      {/* hands' items in front */}
      {k === 'warrior' || k === 'none' ? <Sword m={weapon} gid={id} /> : null}
      {k === 'rogue' && <Dagger m={weapon} gid={id} x={88} flip={false} />}
      <OffHand k={k} m={shield} show={has('shield') || k !== 'none'} gid={id} />
    </svg>
  );
}

// ---------- pieces ----------

function Sparkles({ color, many }: { color: string; many: boolean }) {
  const pts = many
    ? [[18, 40], [100, 30], [14, 92], [106, 84], [30, 16], [92, 110], [60, 8]]
    : [[20, 44], [100, 36], [16, 96], [104, 90]];
  return (
    <g className="sparkles">
      {pts.map(([x, y], i) => (
        <path
          key={i}
          d={`M${x} ${y - 3.5} L${x + 1} ${y - 1} L${x + 3.5} ${y} L${x + 1} ${y + 1} L${x} ${y + 3.5} L${x - 1} ${y + 1} L${x - 3.5} ${y} L${x - 1} ${y - 1} Z`}
          fill={color}
          style={{ animationDelay: `${i * 0.37}s` }}
        />
      ))}
    </g>
  );
}

function Cape({ k, m, show, gid }: { k: ClassId | 'none'; m: Mat; show: boolean; gid: string }) {
  if (!show) return null;
  const t = Math.max(0, m.tier);
  const f = m.g ? `url(#${gid}-glow)` : undefined;
  const bottom = 104 + Math.min(14, t * 1.2);
  if (k === 'rogue')
    return (
      <path
        d={`M42 54 Q60 50 78 54 L84 ${bottom - 8} L78 ${bottom - 3} L72 ${bottom} L66 ${bottom - 4} L60 ${bottom + 1} L54 ${bottom - 4} L48 ${bottom} L42 ${bottom - 3} L36 ${bottom - 8} Z`}
        fill={m.c}
        stroke={m.t}
        strokeWidth="1.5"
        filter={f}
      />
    );
  if (k === 'druid')
    return (
      <g filter={f}>
        <path d={`M41 54 Q60 50 79 54 L86 ${bottom} Q60 ${bottom + 8} 34 ${bottom} Z`} fill={m.c} stroke={m.t} strokeWidth="1.5" />
        {[38, 48, 60, 72, 82].map((x, i) => (
          <path key={i} d={`M${x} ${bottom - 2} q4 6 0 10 q-4 -4 0 -10z`} fill={shade(m.c, 0.12)} stroke={m.t} strokeWidth="0.8" />
        ))}
      </g>
    );
  const wide = k === 'mage' ? 6 : 0;
  return (
    <g filter={f}>
      <path d={`M42 54 Q60 49 78 54 L${86 + wide} ${bottom} Q60 ${bottom + 7} ${34 - wide} ${bottom} Z`} fill={m.c} stroke={m.t} strokeWidth="1.8" />
      <path d={`M${36 - wide} ${bottom - 3} Q60 ${bottom + 4} ${84 + wide} ${bottom - 3}`} stroke={m.t} strokeWidth="1.5" fill="none" opacity="0.7" />
    </g>
  );
}

function Boots({ m, k }: { m: Mat; k: ClassId | 'none' }) {
  const tall = k === 'warrior' || k === 'none';
  const y = tall ? 114 : 118;
  return (
    <g>
      <path d={`M46 ${y} h13 v${126 - y} h-16 q0 -5 3 -${126 - y}z`} fill={m.c} stroke={m.t} strokeWidth="1.5" />
      <path d={`M61 ${y} h13 q3 ${126 - y - 3} 3 ${126 - y} h-16z`} fill={m.c} stroke={m.t} strokeWidth="1.5" />
      {m.tier >= 8 && (
        <>
          <path d="M43 121 l-6 -3 l6 -2z" fill={m.t} />
          <path d="M77 121 l6 -3 l-6 -2z" fill={m.t} />
        </>
      )}
    </g>
  );
}

function Torso({ k, m, gid }: { k: ClassId | 'none'; m: Mat; gid: string }) {
  const f = m.g && m.tier >= 7 ? `url(#${gid}-glow)` : undefined;
  if (k === 'mage')
    return (
      <g>
        <path d="M42 58 Q60 52 78 58 L88 124 Q60 130 32 124 Z" fill={m.c} stroke={m.t} strokeWidth="2" />
        <path d="M42 58 Q60 52 78 58 L88 124 Q60 130 32 124 Z" fill={`url(#${gid}-shine)`} />
        <path d="M60 60 L60 126" stroke={m.t} strokeWidth="2" opacity="0.8" />
        <path d="M45 86 Q60 91 75 86" stroke={m.t} strokeWidth="3.5" fill="none" />
        <path d="M34 120 Q60 127 86 120" stroke={m.t} strokeWidth="2" fill="none" />
        {m.tier >= 4 && [70, 100, 112].map((y, i) => <circle key={i} cx={i % 2 ? 50 : 70} cy={y} r="1.6" fill={m.g ?? m.t} filter={f} />)}
        {m.tier >= 8 && <path d="M60 64 l4 6 l-4 6 l-4 -6z" fill={m.g ?? m.t} filter={`url(#${gid}-glow)`} />}
      </g>
    );
  if (k === 'druid')
    return (
      <g>
        <path d="M41 58 Q60 52 79 58 L80 100 L74 106 L68 100 L62 107 L56 100 L50 106 L44 100 L40 100 Z" fill={m.c} stroke={m.t} strokeWidth="2" />
        <path d="M41 58 Q60 52 79 58 L80 100 L40 100 Z" fill={`url(#${gid}-shine)`} />
        <path d="M43 88 Q60 92 77 88" stroke="#6b4423" strokeWidth="3.5" fill="none" />
        <circle cx="60" cy="90" r="2.6" fill={m.g ?? '#a3e635'} />
        <path d="M33 58 q7 -8 14 -2 q-6 7 -14 2z" fill="#65a30d" stroke={m.t} strokeWidth="1" />
        <path d="M87 58 q-7 -8 -14 -2 q6 7 14 2z" fill="#65a30d" stroke={m.t} strokeWidth="1" />
        {m.tier >= 7 && <path d="M60 64 q5 6 0 12 q-5 -6 0 -12z" fill={m.g ?? '#bef264'} filter={`url(#${gid}-glow)`} />}
      </g>
    );
  if (k === 'rogue')
    return (
      <g>
        <path d="M42 58 Q60 53 78 58 L77 102 Q60 106 43 102 Z" fill={m.c} stroke={m.t} strokeWidth="2" />
        <path d="M42 58 Q60 53 78 58 L77 102 Q60 106 43 102 Z" fill={`url(#${gid}-shine)`} />
        <path d="M44 60 L76 96 M76 60 L44 96" stroke={shade(m.c, -0.2)} strokeWidth="3.5" />
        <path d="M44 92 H76" stroke="#3f2a1a" strokeWidth="4" />
        <rect x="66" y="89" width="6" height="7" rx="1.5" fill="#6b4423" />
        <rect x="48" y="89" width="6" height="7" rx="1.5" fill="#6b4423" />
        {m.tier >= 7 && <circle cx="60" cy="78" r="2.4" fill={m.g ?? m.t} filter={`url(#${gid}-glow)`} />}
      </g>
    );
  // warrior / none: plate
  const plated = m.tier >= 3 || k === 'warrior';
  return (
    <g>
      <path d="M40 58 Q60 52 80 58 L78 102 Q60 106 42 102 Z" fill={m.c} stroke={m.t} strokeWidth="2" />
      <path d="M40 58 Q60 52 80 58 L78 102 Q60 106 42 102 Z" fill={`url(#${gid}-shine)`} />
      {plated ? (
        <>
          <path d="M60 56 L60 102" stroke={m.t} strokeWidth="1.5" opacity="0.6" />
          <path d="M44 86 Q60 90 76 86" stroke={m.t} strokeWidth="2.5" fill="none" />
          <path d="M46 72 Q60 76 74 72" stroke={m.t} strokeWidth="1.5" fill="none" opacity="0.6" />
          <ellipse cx="40" cy="60" rx={9 + Math.min(4, Math.max(0, m.tier) / 3)} ry="7.5" fill={m.c} stroke={m.t} strokeWidth="2" />
          <ellipse cx="80" cy="60" rx={9 + Math.min(4, Math.max(0, m.tier) / 3)} ry="7.5" fill={m.c} stroke={m.t} strokeWidth="2" />
          {m.tier >= 9 && (
            <>
              <path d="M31 56 l-5 -9 l10 5z" fill={m.t} />
              <path d="M89 56 l5 -9 l-10 5z" fill={m.t} />
            </>
          )}
        </>
      ) : (
        <path d="M44 86 h32" stroke={m.t} strokeWidth="3" />
      )}
      {m.tier >= 7 && <path d="M60 64 l5 7 l-5 7 l-5 -7z" fill={m.g ?? m.t} filter={`url(#${gid}-glow)`} />}
    </g>
  );
}

function Arms({ k, m, skin }: { k: ClassId | 'none'; m: Mat; skin: string }) {
  const sleeve = k === 'mage' || k === 'druid' ? m.c : k === 'rogue' ? shade(m.c, -0.1) : m.tier >= 3 || k === 'warrior' ? m.t : skin;
  return (
    <g>
      <path d="M33 62 q-3 14 1 28 h8 q2 -14 -1 -28z" fill={sleeve} stroke={shade(sleeve, -0.25)} strokeWidth="1" />
      <path d="M87 62 q3 14 -1 28 h-8 q-2 -14 1 -28z" fill={sleeve} stroke={shade(sleeve, -0.25)} strokeWidth="1" />
      {k === 'mage' && (
        <>
          <path d="M31 84 l13 0 l-2 8 h-9z" fill={sleeve} stroke={m.t} strokeWidth="1" />
          <path d="M89 84 l-13 0 l2 8 h9z" fill={sleeve} stroke={m.t} strokeWidth="1" />
        </>
      )}
      <circle cx="37.5" cy="93" r="5" fill={skin} />
      <circle cx="82.5" cy="93" r="5" fill={skin} />
    </g>
  );
}

function Head({ skin, hair, id, k, m, hasHelm }: { skin: string; hair: string; id: string; k: ClassId | 'none'; m: Mat; hasHelm: boolean }) {
  const masked = k === 'rogue';
  return (
    <g>
      {/* neck */}
      <rect x="55" y="50" width="10" height="8" fill={shade(skin, -0.12)} />
      {/* hair back */}
      {/* side locks */}
      {k !== 'rogue' && (
        <>
          <path d="M40 34 Q37 46 42 52 Q44 44 44 36z" fill={shade(hair, -0.08)} />
          <path d="M80 34 Q83 46 78 52 Q76 44 76 36z" fill={shade(hair, -0.08)} />
        </>
      )}
      <circle cx="60" cy="38" r="20" fill={skin} />
      <ellipse cx="51" cy="45" rx="3.6" ry="2" fill="#f472b6" opacity="0.35" />
      <ellipse cx="69" cy="45" rx="3.6" ry="2" fill="#f472b6" opacity="0.35" />
      {/* eyes */}
      <Eyes glow={masked && m.tier >= 9 ? m.g ?? '#22d3ee' : undefined} gid={id} />
      {!masked && <path d="M56 47 Q60 50 64 47" stroke="#1f1a2e" strokeWidth="1.6" fill="none" strokeLinecap="round" />}
      {/* fringe */}
      {(k === 'none' || k === 'warrior') && !(hasHelm && m.tier >= 3) && (
        <path d="M40 36 Q41 16 60 16 Q79 16 80 36 Q74 26 66 27 Q63 22 58 27 Q49 25 40 36z" fill={hair} />
      )}
      {(k === 'mage' || k === 'druid') && <path d="M41 36 Q44 22 60 22 Q76 22 79 36 Q72 29 60 30 Q48 29 41 36z" fill={hair} />}
      <Headgear k={k} m={m} gid={id} hasHelm={hasHelm} />
    </g>
  );
}

function Eyes({ glow, gid }: { glow?: string; gid: string }) {
  if (glow)
    return (
      <g filter={`url(#${gid}-glow)`}>
        <path d="M50 39 q4 -3 8 0 q-4 2 -8 0z" fill={glow} />
        <path d="M62 39 q4 -3 8 0 q-4 2 -8 0z" fill={glow} />
      </g>
    );
  return (
    <g>
      <ellipse cx="53" cy="39" rx="3" ry="3.6" fill="#1f1a2e" />
      <ellipse cx="67" cy="39" rx="3" ry="3.6" fill="#1f1a2e" />
      <circle cx="54.2" cy="37.6" r="1.2" fill="#fff" />
      <circle cx="68.2" cy="37.6" r="1.2" fill="#fff" />
    </g>
  );
}

function Headgear({ k, m, gid, hasHelm }: { k: ClassId | 'none'; m: Mat; gid: string; hasHelm: boolean }) {
  const f = m.g ? `url(#${gid}-glow)` : undefined;
  const t = Math.max(0, m.tier);
  if (k === 'mage') {
    const h = 30 + Math.min(10, t);
    return (
      <g filter={f}>
        <path d={`M38 28 Q60 ${30 - h} 74 ${18 - h * 0.7} Q70 ${8 - h * 0.3} 76 4 Q62 ${18 - h * 0.6} 82 28 Z`} fill={m.c} stroke={m.t} strokeWidth="2" />
        <ellipse cx="60" cy="28" rx="27" ry="6" fill={m.c} stroke={m.t} strokeWidth="2" />
        <path d="M41 25 Q60 19 79 25" stroke={m.t} strokeWidth="3" fill="none" />
        {(t >= 6 || hasHelm) && <path d="M60 10 l2 4 l4 0.5 l-3 3 l1 4 l-4 -2 l-4 2 l1 -4 l-3 -3 l4 -0.5z" fill={m.g ?? '#fde68a'} />}
      </g>
    );
  }
  if (k === 'druid') {
    const a = 6 + Math.min(10, t);
    return (
      <g filter={f}>
        {/* antlers */}
        <path d={`M47 22 Q40 ${14 - a / 2} ${38 - a / 3} ${6 - a} M43 ${14 - a / 3} l-7 -2 M45 ${10 - a / 2} l-6 -6`} stroke={shade(m.c, -0.05)} strokeWidth="3" fill="none" strokeLinecap="round" />
        <path d={`M73 22 Q80 ${14 - a / 2} ${82 + a / 3} ${6 - a} M77 ${14 - a / 3} l7 -2 M75 ${10 - a / 2} l6 -6`} stroke={shade(m.c, -0.05)} strokeWidth="3" fill="none" strokeLinecap="round" />
        {/* leaf circlet */}
        <path d="M40 30 Q60 22 80 30" stroke="#4d7c0f" strokeWidth="3.5" fill="none" />
        {[44, 52, 60, 68, 76].map((x, i) => (
          <path key={i} d={`M${x} ${27 - (i === 2 ? 2 : 0)} q3 -6 6 -1 q-3 4 -6 1z`} fill={i === 2 && t >= 5 ? m.g ?? '#a3e635' : '#65a30d'} />
        ))}
      </g>
    );
  }
  if (k === 'rogue')
    return (
      <g filter={t >= 7 ? f : undefined}>
        {/* hood */}
        <path d="M37 44 Q34 12 60 12 Q86 12 83 44 L80 60 Q72 52 72 40 Q72 26 60 26 Q48 26 48 40 Q48 52 40 60 Z" fill={m.c} stroke={m.t} strokeWidth="2" />
        <path d="M60 12 Q66 4 72 2 Q68 10 68 16z" fill={m.c} stroke={m.t} strokeWidth="1.5" />
        {/* mask */}
        <path d="M44 44 Q60 50 76 44 L74 54 Q60 60 46 54 Z" fill={shade(m.c, -0.15)} stroke={m.t} strokeWidth="1.2" />
      </g>
    );
  // warrior / none
  if (!hasHelm && k === 'none') return null;
  if (t < 3 && k === 'none')
    return <path d="M40 34 Q40 14 60 14 Q80 14 80 34 L75 32 Q60 22 45 32 Z" fill={m.c} stroke={m.t} strokeWidth="2" filter={f} />;
  return (
    <g filter={f}>
      <path d="M39 42 Q38 12 60 12 Q82 12 81 42 L76 44 L76 33 Q60 28 44 33 L44 44 Z" fill={m.c} stroke={m.t} strokeWidth="2" />
      <path d="M39 42 Q38 12 60 12 Q82 12 81 42 L76 44 L76 33 Q60 28 44 33 L44 44 Z" fill={`url(#${gid}-shine)`} />
      <path d="M60 12 V30" stroke={m.t} strokeWidth="2" />
      {/* plume */}
      {t < 9 && <path d="M60 12 Q66 -2 80 2 Q70 6 64 16z" fill={k === 'warrior' ? '#dc2626' : m.t} />}
      {t >= 9 && (
        <>
          <path d="M42 24 Q32 14 32 2 Q41 11 48 17z" fill={m.t} />
          <path d="M78 24 Q88 14 88 2 Q79 11 72 17z" fill={m.t} />
        </>
      )}
      {t >= 12 && <path d="M50 13 L53 5 L57 11 L60 3 L63 11 L67 5 L70 13 Z" fill={m.g ?? '#fde68a'} stroke={m.t} strokeWidth="1" />}
    </g>
  );
}

function Sword({ m, gid }: { m: Mat; gid: string }) {
  const t = Math.max(0, m.tier);
  const len = t < 4 ? 36 : t < 10 ? 46 : 56;
  const w = t < 4 ? 5 : t < 10 ? 7 : 9;
  const x = 88;
  const y = 92;
  return (
    <g filter={m.g ? `url(#${gid}-glow)` : undefined}>
      <path d={`M${x - w / 2} ${y - 6} L${x - w / 2} ${y - 6 - len} L${x} ${y - 13 - len} L${x + w / 2} ${y - 6 - len} L${x + w / 2} ${y - 6} Z`} fill={m.c} stroke={m.t} strokeWidth="1.5" />
      <path d={`M${x - w / 2 + 1.2} ${y - 8} L${x - w / 2 + 1.2} ${y - 4 - len}`} stroke="#fff" strokeWidth="1" opacity="0.5" />
      {t >= 10 && <path d={`M${x} ${y - 10} L${x} ${y - 4 - len}`} stroke={m.g ?? m.t} strokeWidth="1.5" />}
      <path d={`M${x - 10} ${y - 7} Q${x} ${y - 3} ${x + 10} ${y - 7} L${x + 10} ${y - 4} Q${x} 0 ${x - 10} ${y - 4} Z`} fill={m.t} />
      <rect x={x - 2} y={y - 3} width="4" height="10" fill="#3b2414" />
      <circle cx={x} cy={y + 8} r="2.5" fill={m.t} />
      {t >= 6 && <circle cx={x} cy={y - 5} r="2.4" fill={m.g ?? '#fde68a'} />}
    </g>
  );
}

function Staff({ m, gid }: { m: Mat; gid: string }) {
  const t = Math.max(0, m.tier);
  const orb = m.g ?? (t >= 0 ? m.t : '#a78bfa');
  return (
    <g>
      <path d="M86 126 L88 30" stroke="#5b3a22" strokeWidth="4" strokeLinecap="round" />
      <path d="M86 126 L88 30" stroke={m.c} strokeWidth="2" strokeLinecap="round" opacity="0.6" />
      <path d={`M80 34 Q88 18 96 34`} stroke={m.t} strokeWidth="2.5" fill="none" />
      <circle cx="88" cy="28" r={5 + Math.min(4, t / 3)} fill={orb} filter={`url(#${gid}-glow)`} className={t >= 7 ? 'orb-pulse' : ''} />
      <circle cx="86.5" cy="26.5" r="1.6" fill="#fff" opacity="0.8" />
      {t >= 10 && <path d="M88 14 v-6 M78 22 l-5 -4 M98 22 l5 -4" stroke={orb} strokeWidth="1.5" strokeLinecap="round" />}
    </g>
  );
}

function LivingStaff({ m, gid }: { m: Mat; gid: string }) {
  const t = Math.max(0, m.tier);
  return (
    <g>
      <path d="M86 126 Q82 100 88 80 Q93 60 86 44 Q82 34 90 26" stroke="#6b4423" strokeWidth="4.5" fill="none" strokeLinecap="round" />
      <path d="M88 26 Q96 22 98 30 Q92 34 88 26z" fill="#65a30d" />
      <path d="M86 44 Q78 40 76 46 Q82 50 86 44z" fill="#84cc16" />
      <path d="M90 70 Q98 66 99 73 Q93 76 90 70z" fill="#65a30d" />
      <circle cx="90" cy="24" r={3.5 + Math.min(4, t / 3)} fill={m.g ?? '#bef264'} filter={`url(#${gid}-glow)`} className={t >= 7 ? 'orb-pulse' : ''} />
    </g>
  );
}

function Dagger({ m, gid, x, flip }: { m: Mat; gid: string; x: number; flip: boolean }) {
  const t = Math.max(0, m.tier);
  const len = t < 6 ? 18 : 24;
  const y = 92;
  const s = flip ? -1 : 1;
  return (
    <g filter={m.g ? `url(#${gid}-glow)` : undefined} transform={`rotate(${s * 28} ${x} ${y})`}>
      <path d={`M${x - 2.5} ${y - 5} L${x - 2.5} ${y - 5 - len} L${x} ${y - 10 - len} L${x + 2.5} ${y - 5 - len} L${x + 2.5} ${y - 5} Z`} fill={m.c} stroke={m.t} strokeWidth="1.2" />
      <rect x={x - 6} y={y - 6} width="12" height="3" rx="1.5" fill={m.t} />
      <rect x={x - 1.5} y={y - 3} width="3" height="8" fill="#1f1a2e" />
      {t >= 8 && <path d={`M${x} ${y - 8} L${x} ${y - 4 - len}`} stroke={m.g ?? '#22d3ee'} strokeWidth="1" />}
    </g>
  );
}

function OffHand({ k, m, show, gid }: { k: ClassId | 'none'; m: Mat; show: boolean; gid: string }) {
  if (!show) return null;
  const t = Math.max(0, m.tier);
  const f = m.g ? `url(#${gid}-glow)` : undefined;
  if (k === 'mage')
    return (
      <g filter={f} className="float">
        <path d="M18 74 L32 70 L46 74 L46 92 L32 88 L18 92 Z" fill={m.c} stroke={m.t} strokeWidth="1.8" />
        <path d="M32 70 V88" stroke={m.t} strokeWidth="1.5" />
        <path d="M21 77 L30 74.5 M21 81 L30 78.5 M34 74.5 L43 77 M34 78.5 L43 81" stroke="#f5f3ff" strokeWidth="1" opacity="0.8" />
        {t >= 6 && <circle cx="32" cy="66" r="2.5" fill={m.g ?? '#c4b5fd'} />}
      </g>
    );
  if (k === 'druid')
    return (
      <g className="float">
        <circle cx="30" cy="82" r={8 + Math.min(3, t / 4)} fill={m.g ?? '#4ade80'} opacity="0.35" filter={`url(#${gid}-glow)`} />
        <circle cx="30" cy="82" r={6 + Math.min(3, t / 4)} fill={m.c} stroke={m.t} strokeWidth="1.5" />
        <path d="M30 78 q4 3 0 8 q-4 -5 0 -8z" fill="#a3e635" />
      </g>
    );
  if (k === 'rogue') return <Dagger m={m} gid={gid} x={34} flip />;
  // shield
  const cx = 32;
  const cy = 82;
  if (t < 4 && k === 'none')
    return (
      <g filter={f}>
        <circle cx={cx} cy={cy} r="14" fill={m.c} stroke={m.t} strokeWidth="3" />
        <circle cx={cx} cy={cy} r="4" fill={m.t} />
      </g>
    );
  const h = t < 10 ? 32 : 38;
  return (
    <g filter={f}>
      <path d={`M${cx - 15} ${cy - h / 2} H${cx + 15} V${cy} Q${cx + 15} ${cy + h / 2} ${cx} ${cy + h / 2 + 4} Q${cx - 15} ${cy + h / 2} ${cx - 15} ${cy} Z`} fill={m.c} stroke={m.t} strokeWidth="3" />
      <path d={`M${cx - 15} ${cy - h / 2} H${cx + 15} V${cy} Q${cx + 15} ${cy + h / 2} ${cx} ${cy + h / 2 + 4} Q${cx - 15} ${cy + h / 2} ${cx - 15} ${cy} Z`} fill={`url(#${gid}-shine)`} />
      <path d={`M${cx} ${cy - h / 2 + 4} V${cy + h / 2}`} stroke={m.t} strokeWidth="2.5" />
      <path d={`M${cx - 11} ${cy - 3} H${cx + 11}`} stroke={m.t} strokeWidth="2.5" />
      {t >= 10 && <circle cx={cx} cy={cy - 3} r="4" fill={m.g ?? m.t} />}
    </g>
  );
}
