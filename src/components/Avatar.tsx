import type { Hero, Slot } from '../types';
import { itemById, type Item } from '../game';

interface Props {
  hero: Hero;
  size?: number;
  preview?: Partial<Record<Slot, string>>;
}

export function Avatar({ hero, size = 160, preview }: Props) {
  const eq = { ...hero.equipped, ...preview };
  const get = (s: Slot): Item | undefined => itemById(eq[s]);
  const weapon = get('weapon');
  const helmet = get('helmet');
  const armor = get('armor');
  const shield = get('shield');
  const boots = get('boots');
  const cape = get('cape');
  const items = [weapon, helmet, armor, shield, boots, cape].filter(Boolean) as Item[];
  const topTier = Math.max(-1, ...items.map((i) => i.tier + (i.legendary ? 2 : 0)));
  const glow = items.filter((i) => i.glow).sort((a, b) => b.tier - a.tier)[0]?.glow;
  const skin = hero.skin;
  const hair = hero.hair;
  const id = 'av' + size;

  return (
    <svg viewBox="0 0 120 140" width={size} height={size * (140 / 120)} className="avatar">
      <defs>
        <radialGradient id={`${id}-aura`}>
          <stop offset="0%" stopColor={glow ?? '#000'} stopOpacity={glow ? 0.55 : 0} />
          <stop offset="100%" stopColor={glow ?? '#000'} stopOpacity={0} />
        </radialGradient>
        <filter id={`${id}-glow`} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="1.6" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* aura */}
      {glow && (
        <ellipse cx="60" cy="72" rx="58" ry="66" fill={`url(#${id}-aura)`} className={topTier >= 10 ? 'aura-pulse' : ''} />
      )}
      {/* ground shadow */}
      <ellipse cx="60" cy="132" rx="30" ry="5" fill="#000" opacity="0.35" />

      {/* cape */}
      {cape && (
        <path
          d={`M42 50 Q60 46 78 50 L${84 + cape.tier} ${100 + cape.tier * 1.5} Q60 ${108 + cape.tier * 1.5} ${36 - cape.tier} ${100 + cape.tier * 1.5} Z`}
          fill={cape.color}
          stroke={cape.trim}
          strokeWidth="2"
          filter={cape.glow ? `url(#${id}-glow)` : undefined}
        />
      )}

      {/* legs */}
      <rect x="48" y="96" width="10" height="26" rx="3" fill={armor ? armor.trim : '#4b5563'} />
      <rect x="62" y="96" width="10" height="26" rx="3" fill={armor ? armor.trim : '#4b5563'} />
      {/* boots */}
      <path d="M45 118 h14 v9 h-17 q0 -6 3 -9z" fill={boots ? boots.color : '#5b3a22'} stroke={boots ? boots.trim : '#3b2414'} strokeWidth="1.5" />
      <path d="M61 118 h14 q3 3 3 9 h-17z" fill={boots ? boots.color : '#5b3a22'} stroke={boots ? boots.trim : '#3b2414'} strokeWidth="1.5" />
      {boots && boots.tier >= 8 && (
        <>
          <path d="M42 122 l-6 -3 l6 -2z" fill={boots.trim} />
          <path d="M78 122 l6 -3 l-6 -2z" fill={boots.trim} />
        </>
      )}

      {/* body */}
      <path d="M40 56 Q60 50 80 56 L78 100 Q60 104 42 100 Z" fill={armor ? armor.color : '#7c6a55'} stroke={armor ? armor.trim : '#4a3f33'} strokeWidth="2" />
      {!armor && <path d="M44 84 h32" stroke="#4a3f33" strokeWidth="3" />}
      {armor && armor.tier >= 3 && (
        <>
          <path d="M60 54 L60 100" stroke={armor.trim} strokeWidth="1.5" opacity="0.6" />
          <path d="M44 84 Q60 88 76 84" stroke={armor.trim} strokeWidth="2.5" fill="none" />
        </>
      )}
      {armor && armor.tier >= 7 && (
        <path d="M60 64 l5 7 l-5 7 l-5 -7z" fill={armor.glow ?? armor.trim} filter={`url(#${id}-glow)`} />
      )}
      {/* pauldrons */}
      {armor && armor.tier >= 3 && (
        <>
          <ellipse cx="40" cy="58" rx={9 + Math.min(4, armor.tier / 3)} ry="7" fill={armor.color} stroke={armor.trim} strokeWidth="2" />
          <ellipse cx="80" cy="58" rx={9 + Math.min(4, armor.tier / 3)} ry="7" fill={armor.color} stroke={armor.trim} strokeWidth="2" />
          {armor.tier >= 9 && (
            <>
              <path d="M32 54 l-5 -8 l9 4z" fill={armor.trim} />
              <path d="M88 54 l5 -8 l-9 4z" fill={armor.trim} />
            </>
          )}
        </>
      )}

      {/* arms */}
      <rect x="31" y="60" width="9" height="30" rx="4" fill={armor && armor.tier >= 3 ? armor.trim : skin} />
      <rect x="80" y="60" width="9" height="30" rx="4" fill={armor && armor.tier >= 3 ? armor.trim : skin} />
      <circle cx="35.5" cy="92" r="5" fill={skin} />
      <circle cx="84.5" cy="92" r="5" fill={skin} />

      {/* weapon (right side of image) */}
      {weapon && <Weapon it={weapon} gid={id} />}

      {/* shield (left side of image) */}
      {shield && <Shield it={shield} gid={id} />}

      {/* head */}
      <circle cx="60" cy="36" r="17" fill={skin} />
      {/* hair */}
      {(!helmet || helmet.tier < 3) && <path d="M43 34 Q44 17 60 17 Q76 17 77 34 Q70 25 60 26 Q50 25 43 34z" fill={hair} />}
      {/* eyes */}
      <circle cx="54" cy="38" r="2.2" fill="#1f1a2e" />
      <circle cx="66" cy="38" r="2.2" fill="#1f1a2e" />
      <path d="M55 45 Q60 48 65 45" stroke="#1f1a2e" strokeWidth="1.5" fill="none" strokeLinecap="round" />
      {/* helmet */}
      {helmet && <Helmet it={helmet} gid={id} />}
    </svg>
  );
}

function Weapon({ it, gid }: { it: Item; gid: string }) {
  const len = it.tier < 4 ? 34 : it.tier < 10 ? 46 : 56;
  const w = it.tier < 4 ? 5 : it.tier < 10 ? 6 : 9;
  const x = 86;
  const y = 92;
  return (
    <g filter={it.glow ? `url(#${gid}-glow)` : undefined}>
      <path
        d={`M${x - w / 2} ${y - 6} L${x - w / 2} ${y - 6 - len} L${x} ${y - 12 - len} L${x + w / 2} ${y - 6 - len} L${x + w / 2} ${y - 6} Z`}
        fill={it.color}
        stroke={it.trim}
        strokeWidth="1.5"
      />
      {it.tier >= 10 && <path d={`M${x} ${y - 10} L${x} ${y - 4 - len}`} stroke={it.glow ?? it.trim} strokeWidth="1.5" />}
      <rect x={x - 9} y={y - 7} width="18" height="4" rx="2" fill={it.trim} />
      <rect x={x - 2} y={y - 3} width="4" height="10" fill="#3b2414" />
      {it.tier >= 6 && <circle cx={x} cy={y - 5} r="2.5" fill={it.glow ?? '#fde68a'} />}
    </g>
  );
}

function Shield({ it, gid }: { it: Item; gid: string }) {
  const cx = 32;
  const cy = 82;
  const filter = it.glow ? `url(#${gid}-glow)` : undefined;
  if (it.tier < 4)
    return (
      <g filter={filter}>
        <circle cx={cx} cy={cy} r="14" fill={it.color} stroke={it.trim} strokeWidth="3" />
        <circle cx={cx} cy={cy} r="4" fill={it.trim} />
      </g>
    );
  const h = it.tier < 10 ? 30 : 36;
  return (
    <g filter={filter}>
      <path
        d={`M${cx - 15} ${cy - h / 2} H${cx + 15} V${cy} Q${cx + 15} ${cy + h / 2} ${cx} ${cy + h / 2 + 4} Q${cx - 15} ${cy + h / 2} ${cx - 15} ${cy} Z`}
        fill={it.color}
        stroke={it.trim}
        strokeWidth="3"
      />
      <path d={`M${cx} ${cy - h / 2 + 4} V${cy + h / 2}`} stroke={it.trim} strokeWidth="2.5" />
      <path d={`M${cx - 11} ${cy - 3} H${cx + 11}`} stroke={it.trim} strokeWidth="2.5" />
      {it.tier >= 10 && <circle cx={cx} cy={cy - 3} r="4" fill={it.glow ?? it.trim} />}
    </g>
  );
}

function Helmet({ it, gid }: { it: Item; gid: string }) {
  const filter = it.glow ? `url(#${gid}-glow)` : undefined;
  if (it.tier < 3)
    return <path d="M41 36 Q41 15 60 15 Q79 15 79 36 L74 34 Q60 24 46 34 Z" fill={it.color} stroke={it.trim} strokeWidth="2" filter={filter} />;
  return (
    <g filter={filter}>
      <path d="M41 42 Q40 14 60 14 Q80 14 79 42 L75 44 L75 34 Q60 30 45 34 L45 44 Z" fill={it.color} stroke={it.trim} strokeWidth="2" />
      <path d="M60 14 V30" stroke={it.trim} strokeWidth="2" />
      {it.tier >= 6 && it.tier < 9 && <path d="M60 14 Q66 4 76 6 Q68 10 62 18z" fill={it.trim} />}
      {it.tier >= 9 && (
        <>
          <path d="M43 24 Q34 14 34 4 Q42 12 48 18z" fill={it.trim} />
          <path d="M77 24 Q86 14 86 4 Q78 12 72 18z" fill={it.trim} />
        </>
      )}
      {(it.tier >= 12 || it.legendary) && (
        <path d="M50 14 L53 6 L57 12 L60 4 L63 12 L67 6 L70 14 Z" fill={it.glow ?? '#fde68a'} stroke={it.trim} strokeWidth="1" />
      )}
    </g>
  );
}
