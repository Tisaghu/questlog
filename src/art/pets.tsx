// Pets in the lit-silhouette style: every species drawn at three life stages (baby, grown, legendary).
// Babies are small with big heads and eyes; grown pets are full size; legendary pets gain glowing marks,
// extra features (nine tails, frost spikes, flames, stars) and an aura. Canvas 200 x 200, lit from the upper right.
import type { ReactNode } from 'react';
import { S, MatDefs, Lit, useArt, ellipse, spark, mix, light, dark, f1, xf, tierMat, type Material } from './kit';
import { BLK, body, gl, wings, horns, crown, tentacle, fangs, type C, type Spec } from './creatures';
import { speciesById } from '../pets';

type Kind = 'canine' | 'feline' | 'bear' | 'horse' | 'owl' | 'bird' | 'turtle' | 'octo' | 'dragon' | 'shroom' | 'seal' | 'wisp' | 'ray' | 'void' | 'geode' | 'fish';
interface PetSpec {
  k: Kind;
  c: string;
  g: string;
  /** features per stage (cumulative lists are written out per stage) */
  f?: [string[], string[], string[]];
}

const PETS: Record<string, PetSpec> = {
  wolf: { k: 'canine', c: '#7b8794', g: '#93c5fd', f: [['pup'], [], ['dire', 'mane', 'runes']] },
  fox: { k: 'canine', c: '#d9772f', g: '#fdba74', f: [['pup', 'foxears', 'brush'], ['foxears', 'brush'], ['foxears', 'nine', 'runes']] },
  turtle: { k: 'turtle', c: '#3f8a4e', g: '#86efac', f: [['pup'], [], ['ancient', 'runes']] },
  cat: { k: 'feline', c: '#8a7a6a', g: '#fde68a', f: [['pup'], [], ['panther', 'runes']] },
  bear: { k: 'bear', c: '#6b4a32', g: '#fcd34d', f: [['pup'], [], ['frost', 'runes']] },
  owl: { k: 'owl', c: '#8b6b4a', g: '#fde047', f: [['pup'], [], ['elder', 'runes']] },
  octopus: { k: 'octo', c: '#b0457a', g: '#f9a8d4', f: [['pup'], [], ['kraken', 'runes']] },
  dragon: { k: 'dragon', c: '#3f7a4a', g: '#fb923c', f: [['pup'], ['wings'], ['wings', 'elder', 'fire']] },
  phoenix: { k: 'bird', c: '#d9542f', g: '#fbbf24', f: [['pup'], ['plume'], ['plume', 'fire', 'crest']] },
  unicorn: { k: 'horse', c: '#d6d3e8', g: '#c4b5fd', f: [['pup'], ['horn'], ['horn', 'stars', 'mane']] },
  mossling: { k: 'shroom', c: '#7a5a3a', g: '#86efac', f: [['pup'], ['moss'], ['moss', 'tree']] },
  tidepup: { k: 'seal', c: '#5f7f96', g: '#67e8f9', f: [['pup'], [], ['tide', 'runes']] },
  cinderkit: { k: 'feline', c: '#4a2a1e', g: '#fb923c', f: [['pup', 'embers'], ['embers', 'flametail'], ['lynx', 'embers', 'flametail', 'runes']] },
  snowkit: { k: 'canine', c: '#d8e2ec', g: '#a5f3fc', f: [['pup', 'foxears', 'brush'], ['foxears', 'brush'], ['foxears', 'brush', 'aurora', 'runes']] },
  cogpup: { k: 'canine', c: '#9a7a44', g: '#fcd34d', f: [['pup', 'cog'], ['cog'], ['cog', 'clock', 'runes']] },
  wisp: { k: 'wisp', c: '#7dd3fc', g: '#e0f2fe', f: [['pup'], [], ['lantern']] },
  skyray: { k: 'ray', c: '#4a6a9a', g: '#bae6fd', f: [['pup'], [], ['manta', 'runes']] },
  voidling: { k: 'void', c: '#2a1a44', g: '#c084fc', f: [['pup'], [], ['starless']] },
  geodling: { k: 'geode', c: '#6a6470', g: '#67e8f9', f: [['pup'], ['crystals'], ['crystals', 'golem']] },
  drakelet: { k: 'dragon', c: '#9a3a22', g: '#fdba74', f: [['egg'], ['pup'], ['wings', 'fire']] },
  starfry: { k: 'fish', c: '#3a4a8a', g: '#fde68a', f: [['pup'], ['dolphin'], ['whale', 'stars']] },
  raven: { k: 'bird', c: '#24222e', g: '#a5b4fc', f: [['pup'], ['crest'], ['crest', 'runes']] },
  lynx: { k: 'feline', c: '#a89676', g: '#fde68a', f: [['pup'], [], ['panther', 'runes']] },
  moonhound: { k: 'canine', c: '#2e2a5a', g: '#c7d2fe', f: [['pup'], [], ['dire', 'aurora', 'runes']] },
  koi: { k: 'fish', c: '#e0605a', g: '#fecdd3', f: [['pup'], ['dolphin'], ['whale', 'stars']] },
  kirin: { k: 'horse', c: '#b08a3a', g: '#fde68a', f: [['pup'], ['horn'], ['horn', 'stars', 'mane']] },
  levcalf: { k: 'fish', c: '#155e75', g: '#7dd3fc', f: [['pup'], ['dolphin'], ['whale', 'stars']] },
  shellfin: { k: 'turtle', c: '#0f766e', g: '#5eead4', f: [['pup'], [], ['ancient', 'runes']] },
  dunefox: { k: 'canine', c: '#d4a24a', g: '#fde68a', f: [['pup', 'foxears', 'brush'], ['foxears', 'brush'], ['foxears', 'nine', 'runes']] },
  thornkit: { k: 'feline', c: '#2f4a1a', g: '#a3e635', f: [['pup'], [], ['panther', 'runes']] },
  brassowl: { k: 'owl', c: '#8a7444', g: '#fde68a', f: [['pup'], [], ['elder', 'runes']] },
  moonmare: { k: 'horse', c: '#3b2a6b', g: '#e9d5ff', f: [['pup'], ['horn'], ['horn', 'stars', 'mane']] },
  dawnling: { k: 'bird', c: '#e0607a', g: '#fecdd3', f: [['pup'], ['plume'], ['plume', 'fire', 'crest']] },
  gryphling: { k: 'bird', c: '#a07a3a', g: '#fde047', f: [['pup'], ['gryph'], ['gryph', 'crest', 'crown']] },
};

/** cute eyes: dark with a highlight; legendary pets get glowing irises */
function petEyes(c: C, pts: [number, number][], r: number, glow: boolean) {
  return (
    <g>
      {pts.map(([x, y], i) => (
        <g key={i}>
          <ellipse cx={x} cy={y} rx={r + 1} ry={r * 1.12 + 1} fill={BLK} />
          {!glow && <circle cx={x + r * 0.35} cy={y - r * 0.4} r={r * 0.34} fill="#fff" opacity="0.9" />}
        </g>
      ))}
      {glow &&
        gl(
          c,
          <g filter={c.a.url('glow')}>
            {pts.map(([x, y], i) => (
              <ellipse key={i} cx={x} cy={y} rx={r * 0.8} ry={r} fill={c.g} />
            ))}
          </g>,
        )}
    </g>
  );
}

/** glowing rune marks on a legendary pet */
const runes = (c: C, pts: [number, number][]) =>
  gl(
    c,
    <g stroke={c.g} strokeWidth="1.6" fill="none" strokeLinecap="round" filter={c.a.url('glow')} opacity="0.9">
      {pts.map(([x, y], i) => (
        <path key={i} d={`M${x - 4} ${y - 5} L${x} ${y + 5} L${x + 4} ${y - 5} M${x - 3} ${y} L${x + 3} ${y}`} />
      ))}
    </g>,
  );

const flame = (x: number, y: number, h: number, w: number) => `M${f1(x - w)} ${f1(y)} Q${f1(x - w * 1.1)} ${f1(y - h * 0.5)} ${f1(x)} ${f1(y - h)} Q${f1(x + w * 0.3)} ${f1(y - h * 0.55)} ${f1(x + w * 0.5)} ${f1(y - h * 0.6)} Q${f1(x + w * 1.2)} ${f1(y - h * 0.3)} ${f1(x + w)} ${f1(y)}Z`;

/** a seated four-legged body: back haunches, body, fluffy chest, two slim front legs with toes */
function seated(c: C, m: Material, chest: Material, wide = 1) {
  const { a } = c;
  const w = (x: number) => f1(100 + (x - 100) * wide);
  return (
    <g>
      <S a={a} d={`M${w(70)} 186 Q${w(62)} 150 ${w(80)} 124 Q100 112 ${w(120)} 124 Q${w(138)} 150 ${w(130)} 186Z`} m={m} fabric="fur" />
      <S a={a} d={`M${w(64)} 187 Q${w(58)} 160 ${w(76)} 150 Q${w(90)} 158 ${w(88)} 187Z M${w(136)} 187 Q${w(142)} 160 ${w(124)} 150 Q${w(110)} 158 ${w(112)} 187Z`} m={m} fabric="fur" />
      <S a={a} d="M86 120 Q100 114 114 120 L116 134 L110 130 L106 142 L100 134 L94 142 L90 130 L84 134Z" m={chest} fabric="fur" />
      <S a={a} d="M87 146 Q85 170 85 180 Q83 188 92 188 Q98 188 97 182 L97 148Z M103 148 L103 182 Q102 188 108 188 Q117 188 115 180 Q115 170 113 146Z" m={m} fabric="fur" />
      <path d="M89 186 L89 183 M93 186 L93 183 M107 186 L107 183 M111 186 L111 183" stroke={BLK} strokeWidth="1" />
    </g>
  );
}

/** a bushy tail plume, rotated about its base by deg */
const plume = (deg: number) => {
  const d = 'M118 182 Q156 190 166 158 Q172 130 158 110 Q148 128 152 146 Q148 164 120 166Z';
  if (!deg) return d;
  const r = (deg * Math.PI) / 180;
  const [cx, cy] = [120, 174];
  return xf(d, (x, y) => [cx + (x - cx) * Math.cos(r) - (y - cy) * Math.sin(r), cy + (x - cx) * Math.sin(r) + (y - cy) * Math.cos(r)]);
};
const plumeTip = (deg: number) => {
  const d = 'M158 110 Q170 124 166 140 Q158 132 154 126 Q154 118 158 110Z';
  if (!deg) return d;
  const r = (deg * Math.PI) / 180;
  const [cx, cy] = [120, 174];
  return xf(d, (x, y) => [cx + (x - cx) * Math.cos(r) - (y - cy) * Math.sin(r), cy + (x - cx) * Math.sin(r) + (y - cy) * Math.cos(r)]);
};

// =============================================================================================
// pet archetypes, drawn sitting and facing the viewer
// =============================================================================================
const P: Record<Kind, (c: C, st: number) => ReactNode> = {
  canine: (c, st) => {
    const { a, m, m2 } = c;
    const fox = c.has('foxears');
    const dire = c.has('dire');
    const hx = 100, hy = dire ? 74 : 80;
    const hr = 30;
    return (
      <g>
        {/* tails behind */}
        {(c.has('nine') ? [-64, -48, -32, -16, 0, 14, 28, 40, 52] : [0]).map((deg) => (
          <g key={deg}>
            <S a={a} d={plume(deg)} m={m} fabric="fur" />
            {(fox || c.has('brush') || c.has('nine')) && <path d={plumeTip(deg)} fill={c.has('nine') ? c.g : '#efe6da'} stroke={BLK} strokeWidth="0.6" />}
          </g>
        ))}
        {seated(c, m, fox || c.has('brush') ? body('#efe6da', 'bone') : m2, dire ? 1.08 : 1)}
        {(dire || c.has('mane')) && <S a={a} d="M66 96 L60 110 L70 110 L64 124 L80 118 L80 132 L92 122 L100 136 L108 122 L120 132 L120 118 L136 124 L130 110 L140 110 L134 96Z" m={body(dark(c.s.c, 0.25), 'bone')} fabric="fur" />}
        {/* ears */}
        {fox ? (
          <S a={a} d={`M${hx - 26} ${hy - 6} L${hx - 30} ${hy - 44} L${hx - 6} ${hy - 22}Z M${hx + 26} ${hy - 6} L${hx + 30} ${hy - 44} L${hx + 6} ${hy - 22}Z`} m={m} fabric="fur" />
        ) : (
          <S a={a} d={`M${hx - 24} ${hy - 8} L${hx - 24} ${hy - 38} L${hx - 6} ${hy - 22}Z M${hx + 24} ${hy - 8} L${hx + 24} ${hy - 38} L${hx + 6} ${hy - 22}Z`} m={m} fabric="fur" />
        )}
        <path d={`M${hx - 22} ${hy - 14} L${hx - 22} ${hy - 28} L${hx - 12} ${hy - 20}Z M${hx + 22} ${hy - 14} L${hx + 22} ${hy - 28} L${hx + 12} ${hy - 20}Z`} fill={dark(c.s.c, 0.6)} />
        {/* head */}
        <S a={a} d={`M${hx - hr} ${hy + 4} Q${hx - hr} ${hy - hr + 2} ${hx} ${hy - hr + 2} Q${hx + hr} ${hy - hr + 2} ${hx + hr} ${hy + 4} Q${hx + hr - 4} ${hy + 18} ${hx + 14} ${hy + 22} L${hx - 14} ${hy + 22} Q${hx - hr + 4} ${hy + 18} ${hx - hr} ${hy + 4}Z`} m={m} fabric="fur" />
        {fox && <path d={`M${hx - hr + 4} ${hy + 8} Q${hx - 12} ${hy + 6} ${hx - 8} ${hy + 22} L${hx + 8} ${hy + 22} Q${hx + 12} ${hy + 6} ${hx + hr - 4} ${hy + 8} Q${hx + 10} ${hy + 30} ${hx} ${hy + 30} Q${hx - 10} ${hy + 30} ${hx - hr + 4} ${hy + 8}Z`} fill="#efe6da" opacity="0.85" stroke={BLK} strokeWidth="0.6" />}
        {/* muzzle */}
        <S a={a} d={`M${hx - 12} ${hy + 8} Q${hx} ${hy + 2} ${hx + 12} ${hy + 8} Q${hx + 14} ${hy + 22} ${hx} ${hy + 26} Q${hx - 14} ${hy + 22} ${hx - 12} ${hy + 8}Z`} m={m2} fabric="fur" />
        <path d={`M${hx - 5} ${hy + 10} Q${hx} ${hy + 7} ${hx + 5} ${hy + 10} Q${hx} ${hy + 16} ${hx - 5} ${hy + 10}Z`} fill={BLK} />
        <path d={`M${hx} ${hy + 15} L${hx} ${hy + 19} M${hx - 6} ${hy + 20} Q${hx} ${hy + 24} ${hx + 6} ${hy + 20}`} stroke={BLK} strokeWidth="1.3" fill="none" />
        {dire && fangs(hx, hy + 20, 6, 2)}
        {petEyes(c, [[hx - 12, hy - 4], [hx + 12, hy - 4]], st === 0 ? 5 : 4, st === 2)}
        {c.has('cog') && (
          <g>
            <S a={a} d={ellipse(hx + 22, hy - 24, 8, 8)} m={tierMat(2)} sw={0.8} />
            <circle cx={hx + 22} cy={hy - 24} r="3" fill={BLK} />
            <S a={a} d="M84 128 L116 128 L116 136 L84 136Z" m={tierMat(2)} sw={0.8} />
            {gl(c, <circle cx="100" cy="132" r="2.4" fill={c.g} filter={a.url('glow')} />)}
          </g>
        )}
        {c.has('clock') && gl(c, <g filter={a.url('glow')} stroke={c.g} fill="none" strokeWidth="1.4"><circle cx="100" cy="142" r="9" /><path d="M100 142 L100 136 M100 142 L105 145" /></g>)}
        {c.has('aurora') && gl(c, <path d="M40 60 Q70 30 100 44 Q130 58 160 30" stroke={c.g} strokeWidth="5" fill="none" opacity="0.6" filter={a.url('glow')} strokeLinecap="round" />)}
        {c.has('runes') && runes(c, [[78, 150], [122, 150]])}
      </g>
    );
  },
  feline: (c, st) => {
    const { a, m, m2 } = c;
    const big = c.has('panther') || c.has('lynx');
    const hx = 100, hy = big ? 78 : 84, hr = big ? 28 : 30;
    return (
      <g>
        {/* tail curling up the side */}
        <S a={a} d="M126 182 Q166 182 166 140 Q166 110 148 100 Q146 108 152 116 Q158 128 156 142 Q154 170 124 170Z" m={m} fabric="fur" />
        {c.has('flametail') && gl(c, <path d={flame(150, 110, 34, 10)} fill={c.g} opacity="0.85" filter={a.url('glow')} />)}
        {seated(c, m, c.has('panther') ? m : m2, big ? 1.06 : 0.94)}
        {/* ears */}
        <S a={a} d={`M${hx - 26} ${hy - 4} L${hx - 24} ${hy - 36} L${hx - 4} ${hy - 24}Z M${hx + 26} ${hy - 4} L${hx + 24} ${hy - 36} L${hx + 4} ${hy - 24}Z`} m={m} fabric="fur" />
        {c.has('lynx') && <path d={`M${hx - 24} ${hy - 36} L${hx - 26} ${hy - 48} M${hx + 24} ${hy - 36} L${hx + 26} ${hy - 48}`} stroke={BLK} strokeWidth="2.4" strokeLinecap="round" />}
        <path d={`M${hx - 22} ${hy - 10} L${hx - 21} ${hy - 28} L${hx - 10} ${hy - 22}Z M${hx + 22} ${hy - 10} L${hx + 21} ${hy - 28} L${hx + 10} ${hy - 22}Z`} fill={mix(c.s.c, '#f9a8d4', 0.35)} opacity="0.7" />
        <S a={a} d={ellipse(hx, hy, hr, hr * 0.86)} m={m} fabric="fur" />
        {!big && <path d={`M${hx - 10} ${hy - 24} L${hx - 6} ${hy - 14} M${hx} ${hy - 26} L${hx} ${hy - 15} M${hx + 10} ${hy - 24} L${hx + 6} ${hy - 14}`} stroke={dark(c.s.c, 0.5)} strokeWidth="2" strokeLinecap="round" />}
        <path d={`M${hx - 4} ${hy + 8} L${hx + 4} ${hy + 8} L${hx} ${hy + 12}Z`} fill={mix(c.s.c, '#f9a8d4', 0.5)} stroke={BLK} strokeWidth="0.8" />
        <path d={`M${hx} ${hy + 12} Q${hx - 4} ${hy + 17} ${hx - 8} ${hy + 14} M${hx} ${hy + 12} Q${hx + 4} ${hy + 17} ${hx + 8} ${hy + 14}`} stroke={BLK} strokeWidth="1.2" fill="none" />
        <path d={`M${hx - 10} ${hy + 10} L${hx - 30} ${hy + 6} M${hx - 10} ${hy + 13} L${hx - 30} ${hy + 15} M${hx + 10} ${hy + 10} L${hx + 30} ${hy + 6} M${hx + 10} ${hy + 13} L${hx + 30} ${hy + 15}`} stroke={light(c.s.c, 0.5)} strokeWidth="0.6" />
        {c.has('panther') || c.has('lynx') ? (
          gl(c, <g filter={a.url('glow')} fill={c.g}><path d={`M${hx - 18} ${hy - 2} Q${hx - 11} ${hy - 8} ${hx - 5} ${hy - 1} Q${hx - 12} ${hy + 2} ${hx - 18} ${hy - 2}Z`} /><path d={`M${hx + 18} ${hy - 2} Q${hx + 11} ${hy - 8} ${hx + 5} ${hy - 1} Q${hx + 12} ${hy + 2} ${hx + 18} ${hy - 2}Z`} /></g>)
        ) : (
          petEyes(c, [[hx - 11, hy - 2], [hx + 11, hy - 2]], st === 0 ? 5.5 : 4.5, false)
        )}
        {c.has('embers') && gl(c, <g fill={c.g} filter={a.url('glow')}>{[[70, 100], [136, 92], [128, 64], [62, 140]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={1.6 + (i % 2)} />)}</g>)}
        {c.has('runes') && runes(c, [[84, 166], [116, 166]])}
      </g>
    );
  },
  bear: (c, st) => {
    const { a, m, m2 } = c;
    const frost = c.has('frost');
    const mm = frost ? body('#dbe7f0', 'bone') : m;
    const hx = 100, hy = 80;
    return (
      <g>
        <S a={a} d="M58 186 Q48 140 72 116 Q100 98 128 116 Q152 140 142 186Z" m={mm} fabric="fur" />
        <S a={a} d="M80 130 Q100 118 120 130 Q124 166 100 172 Q76 166 80 130Z" m={frost ? body('#f1f5f9', 'bone') : m2} fabric="fur" />
        <S a={a} d="M66 146 Q60 176 70 188 L90 188 Q94 170 86 144Z M134 146 Q140 176 130 188 L110 188 Q106 170 114 144Z" m={mm} fabric="fur" />
        <path d="M72 186 L72 182 M78 187 L78 183 M84 186 L84 182 M116 186 L116 182 M122 187 L122 183 M128 186 L128 182" stroke={BLK} strokeWidth="1.2" />
        <S a={a} d={`${ellipse(hx - 26, hy - 24, 11, 11)} ${ellipse(hx + 26, hy - 24, 11, 11)}`} m={mm} fabric="fur" />
        <path d={`${ellipse(hx - 26, hy - 24, 5, 5)} ${ellipse(hx + 26, hy - 24, 5, 5)}`} fill={dark(frost ? '#dbe7f0' : c.s.c, 0.5)} />
        <S a={a} d={ellipse(hx, hy, 34, 30)} m={mm} fabric="fur" />
        <S a={a} d={ellipse(hx, hy + 12, 15, 12)} m={frost ? body('#f8fafc', 'bone') : m2} fabric="fur" />
        <path d={`M${hx - 6} ${hy + 6} Q${hx} ${hy + 3} ${hx + 6} ${hy + 6} Q${hx} ${hy + 12} ${hx - 6} ${hy + 6}Z`} fill={BLK} />
        <path d={`M${hx} ${hy + 10} L${hx} ${hy + 15} M${hx - 5} ${hy + 17} Q${hx} ${hy + 20} ${hx + 5} ${hy + 17}`} stroke={BLK} strokeWidth="1.3" fill="none" />
        {petEyes(c, [[hx - 13, hy - 6], [hx + 13, hy - 6]], st === 0 ? 4.6 : 3.8, st === 2)}
        {frost && (
          <g>
            <S a={a} d="M70 112 L66 94 L78 108 L82 88 L90 106 L96 92 L100 108 L106 92 L110 106 L118 88 L122 108 L134 94 L130 112Z" m={tierMat(4)} sw={0.8} />
            {gl(c, <path d="M66 94 L70 112 M82 88 L84 108 M118 88 L116 108 M134 94 L130 112" stroke={c.g} strokeWidth="1.2" filter={a.url('glow')} />)}
          </g>
        )}
        {c.has('runes') && runes(c, [[100, 150]])}
      </g>
    );
  },
  horse: (c, st) => {
    const { a, m } = c;
    const mane = body(c.has('stars') ? '#6d5bd0' : mix(c.s.c, '#a78bfa', 0.5), 'bone');
    return (
      <g>
        {/* tail */}
        <S a={a} d="M132 150 Q170 150 166 186 Q156 176 150 184 Q148 166 128 164Z" m={mane} fabric="fur" />
        {/* body, sitting/folded */}
        <S a={a} d="M60 186 Q52 150 76 134 Q110 124 136 140 Q156 160 146 186Z" m={m} fabric="fur" />
        <S a={a} d="M76 156 L74 184 Q74 188 80 188 L88 188 L88 158Z M96 158 L96 188 L104 188 Q108 188 108 184 L108 156Z" m={m} fabric="fur" />
        <path d="M74 182 L88 182 M96 182 L108 182" stroke={tierMat(st === 2 ? 6 : 3).c[1]} strokeWidth="5" />
        {/* neck and head */}
        <S a={a} d="M72 140 Q70 100 86 70 Q96 54 112 58 Q126 64 128 78 Q130 96 118 100 Q108 104 104 98 Q100 122 110 140Z" m={m} fabric="fur" />
        <S a={a} d="M112 58 Q130 64 134 84 Q136 100 124 102 Q112 100 114 88Z" m={m} fabric="fur" />
        <path d="M124 94 Q128 96 130 92" stroke={BLK} strokeWidth="1.4" fill="none" />
        <circle cx="128" cy="88" r="1.6" fill={BLK} />
        <S a={a} d="M98 62 L94 44 L106 56Z" m={m} fabric="fur" />
        {/* mane */}
        <S a={a} d={c.has('mane') ? 'M92 56 Q70 70 66 100 Q60 120 70 140 Q74 120 80 108 Q78 128 84 138 Q86 110 94 92 Q96 74 104 60Z' : 'M92 58 Q76 72 74 96 Q72 112 78 124 Q82 108 86 98 Q88 80 102 62Z'} m={mane} fabric="fur" />
        {petEyes(c, [[112, 74]], st === 0 ? 4.6 : 3.8, st === 2)}
        {c.has('horn') && (
          <g>
            <S a={a} d="M108 58 L118 22 L114 60Z" m={tierMat(st === 2 ? 11 : 6)} sw={0.9} />
            <path d="M110 52 L116 48 M111 44 L117 40 M113 36 L118 32" stroke={BLK} strokeWidth="0.8" />
            {gl(c, <circle cx="118" cy="22" r="2.6" fill={c.g} filter={a.url('glow')} />)}
          </g>
        )}
        {c.has('stars') && gl(c, <g fill={c.g} filter={a.url('glow')}>{[[80, 160], [120, 150], [132, 172], [70, 110]].map(([x, y], i) => <path key={i} d={spark(x, y, 3 + (i % 2))} />)}</g>)}
      </g>
    );
  },
  owl: (c, st) => {
    const { a, m, m2 } = c;
    const elder = c.has('elder');
    return (
      <g>
        {/* branch */}
        <S a={a} d="M30 176 Q100 168 172 178 L172 186 Q100 178 30 186Z" m={body('#3b2613', 'wood')} />
        <S a={a} d="M62 176 Q50 120 70 86 Q84 62 100 62 Q116 62 130 86 Q150 120 138 176Z" m={m} fabric="fur" />
        <S a={a} d="M78 120 Q100 108 122 120 Q128 160 100 172 Q72 160 78 120Z" m={m2} fabric="fur" />
        {[0, 1, 2, 3].map((i) => (
          <path key={i} d={`M${86 + (i % 2) * 4} ${128 + i * 10} Q${90 + (i % 2) * 4} ${132 + i * 10} ${94 + (i % 2) * 4} ${128 + i * 10} M${106 + (i % 2) * 4} ${128 + i * 10} Q${110 + (i % 2) * 4} ${132 + i * 10} ${114 + (i % 2) * 4} ${128 + i * 10}`} stroke={dark(c.s.c, 0.5)} strokeWidth="1.2" fill="none" />
        ))}
        {/* folded wings */}
        <S a={a} d="M64 110 Q52 140 62 178 L80 172 Q72 140 76 114Z M136 110 Q148 140 138 178 L120 172 Q128 140 124 114Z" m={m} fabric="fur" />
        {/* tufts */}
        <S a={a} d={elder ? 'M70 84 L58 48 L86 72Z M130 84 L142 48 L114 72Z' : 'M72 80 L66 60 L86 72Z M128 80 L134 60 L114 72Z'} m={m} fabric="fur" />
        {/* face disc */}
        <path d={`${ellipse(86, 92, 15, 15)} ${ellipse(114, 92, 15, 15)}`} fill={light(c.s.c, 0.25)} stroke={BLK} strokeWidth="1" />
        <S a={a} d="M96 98 L104 98 L100 110Z" m={tierMat(6)} sw={0.8} />
        {petEyes(c, [[86, 92], [114, 92]], st === 0 ? 8 : 7, st === 2)}
        <path d="M84 178 L82 186 M88 178 L88 186 M112 178 L112 186 M116 178 L118 186" stroke={tierMat(6).c[2]} strokeWidth="2" strokeLinecap="round" />
        {elder && gl(c, <path d="M58 48 L50 40 M142 48 L150 40" stroke={c.g} strokeWidth="1.4" filter={a.url('glow')} />)}
        {c.has('runes') && runes(c, [[100, 144]])}
      </g>
    );
  },
  bird: (c, st) => {
    const { a, m, m2 } = c;
    const gryph = c.has('gryph');
    const fire = c.has('fire');
    const chick = st === 0;
    return (
      <g>
        {/* tail plumes */}
        {!chick && (fire ? (
          gl(c, <g filter={a.url('glow')} opacity="0.95">{[-1, 0, 1].map((s) => <path key={s} d={flame(100 + s * 18, 188, 40 + (s === 0 ? 14 : 0), 9)} fill={s === 0 ? '#fde68a' : c.g} />)}</g>)
        ) : (
          <S a={a} d={c.has('plume') ? 'M84 170 Q70 186 60 196 Q86 190 100 180 Q114 190 140 196 Q130 186 116 170Z' : 'M88 170 L82 190 L100 182 L118 190 L112 170Z'} m={m2} />
        ))}
        {gryph && <S a={a} d="M120 168 Q150 172 160 150 Q164 142 172 146 Q166 154 164 164 Q150 186 118 182Z" m={body('#b08a4a', 'bone')} fabric="fur" />}
        {/* wings */}
        {chick ? (
          <S a={a} d="M60 130 Q50 150 66 160 L74 140Z M140 130 Q150 150 134 160 L126 140Z" m={m} fabric="fur" />
        ) : (
          wings(c, 100, 120, st === 2 ? 74 : 56, st === 2 ? 70 : 52, m2)
        )}
        <S a={a} d={chick ? ellipse(100, 140, 40, 42) : 'M70 176 Q58 130 78 104 Q100 92 122 104 Q142 130 130 176 Q100 186 70 176Z'} m={m} fabric="fur" />
        <S a={a} d={chick ? ellipse(100, 150, 22, 24) : 'M84 120 Q100 112 116 120 Q120 160 100 172 Q80 160 84 120Z'} m={gryph ? body('#efe6da', 'bone') : m2} fabric="fur" />
        {/* head (separate for grown birds) */}
        {!chick && <S a={a} d={ellipse(100, 84, 24, 22)} m={m} fabric="fur" />}
        <S a={a} d={chick ? 'M94 124 L106 124 L100 134Z' : 'M92 90 Q100 84 110 88 Q114 96 104 104 Q100 98 92 90Z'} m={tierMat(gryph ? 6 : 1)} sw={0.8} />
        {petEyes(c, chick ? [[86, 114], [114, 114]] : [[90, 80], [110, 80]], chick ? 6 : 4, st === 2)}
        {c.has('crest') && <S a={a} d="M88 66 L80 40 L96 58 L100 32 L104 58 L120 40 L112 66Z" m={fire ? body(c.g, 'glass') : m2} />}
        {fire && gl(c, <path d="M80 40 L84 48 M100 32 L100 42 M120 40 L116 48" stroke="#fde68a" strokeWidth="2" filter={a.url('glow')} />)}
        {c.has('crown') && crown(c, 100, 50, 14)}
        <path d="M88 178 L86 188 M94 178 L94 188 M106 178 L106 188 M112 178 L114 188" stroke={tierMat(6).c[2]} strokeWidth="2.2" strokeLinecap="round" />
      </g>
    );
  },
  turtle: (c, st) => {
    const { a, m } = c;
    const ancient = c.has('ancient');
    const shell = body(ancient ? '#5a4a2a' : mix(c.s.c, '#5a3a1a', 0.5), 'bone');
    return (
      <g>
        <S a={a} d="M150 140 Q178 128 184 112 Q188 104 180 100 Q170 98 160 110 Q150 124 140 128Z" m={m} fabric="leather" />
        {petEyes(c, [[176, 108]], st === 0 ? 4.4 : 3.4, st === 2)}
        <path d="M180 116 Q176 120 170 118" stroke={BLK} strokeWidth="1.2" fill="none" />
        <S a={a} d="M46 170 L40 188 L64 188 L66 172Z M134 170 L136 188 L160 188 L154 168Z" m={m} fabric="leather" />
        <S a={a} d="M30 170 Q28 110 100 96 Q170 110 168 170 Q100 182 30 170Z" m={shell} />
        {[[64, 140], [100, 128], [136, 140], [82, 160], [118, 160]].map(([x, y], i) => (
          <path key={i} d={`M${x - 14} ${y} L${x - 7} ${y - 12} L${x + 7} ${y - 12} L${x + 14} ${y} L${x + 7} ${y + 12} L${x - 7} ${y + 12}Z`} fill="none" stroke={BLK} strokeWidth="1.6" opacity="0.8" />
        ))}
        <path d="M30 170 Q100 182 168 170" stroke={light(shell.c[2], 0.3)} strokeWidth="2" fill="none" />
        {ancient && (
          <g>
            <path d="M60 108 Q66 96 74 106 M118 100 Q126 90 132 102" stroke="#4a7a3a" strokeWidth="4" fill="none" strokeLinecap="round" />
            <S a={a} d="M88 98 L92 78 L98 96 L104 70 L110 96 L116 80 L118 100Z" m={tierMat(10)} sw={0.8} />
            {gl(c, <path d="M92 78 L94 86 M104 70 L104 82 M116 80 L114 88" stroke={c.g} strokeWidth="1.2" filter={a.url('glow')} />)}
          </g>
        )}
        {c.has('runes') && runes(c, [[64, 140], [100, 128], [136, 140]])}
      </g>
    );
  },
  octo: (c, st) => {
    const { a, m } = c;
    const kr = c.has('kraken');
    const n = kr ? 8 : 6;
    return (
      <g>
        {Array.from({ length: n }, (_, i) => {
          const u = i / (n - 1);
          const x0 = 70 + u * 60;
          const x1 = 30 + u * 140;
          return <S key={i} a={a} d={tentacle(x0, 128, x1, 180 - Math.abs(u - 0.5) * 30, (u - 0.5) * -50 + (i % 2 ? 12 : -12), kr ? 11 : 8)} m={m} />;
        })}
        <S a={a} d={st === 0 ? 'M62 136 Q56 70 100 66 Q144 70 138 136 Q100 148 62 136Z' : 'M64 134 Q52 54 100 48 Q148 54 136 134 Q100 146 64 134Z'} m={m} />
        {[[80, 80, 5], [118, 70, 4], [124, 100, 3]].map(([x, y, r], i) => (
          <circle key={i} cx={x} cy={y} r={r} fill={dark(c.s.c, 0.4)} opacity="0.7" />
        ))}
        {petEyes(c, [[86, 112], [114, 112]], st === 0 ? 7 : 6, st === 2)}
        <path d="M94 126 Q100 130 106 126" stroke={BLK} strokeWidth="1.6" fill="none" />
        {kr && crown(c, 100, 34, 14)}
        {c.has('runes') && runes(c, [[100, 88]])}
      </g>
    );
  },
  dragon: (c, st) => {
    const { a, m, m2 } = c;
    if (c.has('egg')) {
      return (
        <g>
          <S a={a} d="M60 150 Q56 70 100 52 Q144 70 140 150 Q140 190 100 190 Q60 190 60 150Z" m={body(c.s.c, 'crystal')} />
          <path d="M66 120 L80 112 L88 124 L100 108 L110 122 L122 110 L134 122" stroke={BLK} strokeWidth="2" fill="none" />
          {gl(c, <path d="M80 112 L88 124 L100 108 L110 122" stroke={c.g} strokeWidth="1.4" fill="none" filter={a.url('glow')} />)}
          <S a={a} d="M84 112 Q84 92 100 90 Q116 92 116 112Z" m={m} />
          {petEyes(c, [[94, 102], [106, 102]], 3.4, false)}
        </g>
      );
    }
    const big = c.has('elder');
    return (
      <g>
        <S a={a} d="M120 176 Q160 186 176 160 Q184 144 176 136 Q178 156 160 166 Q140 172 124 164Z" m={m} />
        <S a={a} d="M174 138 L186 128 L180 144Z" m={m2} />
        {c.has('wings') && wings(c, 100, 112, big ? 80 : 60, big ? 74 : 56, m2)}
        <S a={a} d="M66 186 Q56 140 78 116 Q100 104 122 116 Q144 140 134 186Z" m={m} />
        <S a={a} d="M86 124 Q100 116 114 124 L116 182 L84 182Z" m={body(mix(c.s.c, '#f5d0a0', 0.55), 'bone')} />
        {[132, 142, 152, 162, 172].map((y) => (
          <path key={y} d={`M86 ${y} Q100 ${y + 4} 114 ${y}`} stroke={BLK} strokeWidth="1" fill="none" opacity="0.6" />
        ))}
        <S a={a} d="M72 150 Q64 176 70 188 L86 188 L86 156Z M128 150 Q136 176 130 188 L114 188 L114 156Z" m={m} />
        <path d="M70 188 L68 192 M76 188 L76 193 M82 188 L84 192 M118 188 L116 192 M124 188 L124 193 M130 188 L132 192" stroke="#e7dccb" strokeWidth="1.6" />
        {horns(c, 100, 58, 16, big ? 30 : 18, tierMat(big ? 9 : 6))}
        <S a={a} d={st === 0 ? ellipse(100, 82, 30, 28) : 'M74 74 Q74 50 100 50 Q126 50 128 72 L140 84 Q140 98 124 100 L84 102 Q72 96 74 74Z'} m={m} />
        {st > 0 && <path d="M128 92 L134 90 M120 98 L134 96" stroke={BLK} strokeWidth="1.2" />}
        {st > 0 && fangs(124, 99, 5, 2)}
        {petEyes(c, st === 0 ? [[88, 80], [112, 80]] : [[92, 70], [114, 70]], st === 0 ? 6 : 4, st === 2)}
        {c.has('fire') && gl(c, <g filter={a.url('glow')}><path d={flame(144, 104, 22, 8)} fill={c.g} transform="" /><path d="M140 96 Q160 92 172 98 Q160 100 140 102Z" fill="#fde68a" /></g>)}
      </g>
    );
  },
  shroom: (c, st) => {
    const { a, m } = c;
    const tree = c.has('tree');
    const cap = body(mix(c.s.c, '#b91c1c', 0.45), 'bone');
    return (
      <g>
        {tree && (
          <g>
            <S a={a} d="M90 96 Q86 60 70 44 Q82 46 94 66 Q96 40 108 26 Q106 50 108 70 Q118 52 134 48 Q116 64 112 96Z" m={body('#4a3220', 'wood')} fabric="bark" />
            <S a={a} d={`${ellipse(66, 42, 22, 16)} ${ellipse(108, 22, 24, 16)} ${ellipse(140, 46, 22, 15)}`} m={body('#2f6b2a', 'bone')} fabric="fur" />
            {gl(c, <g fill={c.g} filter={a.url('glow')}>{[[60, 38], [112, 18], [144, 44], [96, 28]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="2" />)}</g>)}
          </g>
        )}
        <S a={a} d="M74 186 Q70 140 80 114 L120 114 Q130 140 126 186Z" m={body('#e7dcc4', 'bone')} fabric="fur" />
        <S a={a} d="M72 160 L58 176 L70 178Z M128 160 L142 176 L130 178Z" m={body('#e7dcc4', 'bone')} />
        <S a={a} d={tree ? 'M50 118 Q50 84 100 80 Q150 84 150 118 Q100 128 50 118Z' : 'M40 120 Q42 62 100 58 Q158 62 160 120 Q100 132 40 120Z'} m={cap} />
        {[[72, 92, 7], [104, 76, 6], [136, 98, 6], [92, 104, 4]].map(([x, y, r], i) => (
          <path key={i} d={ellipse(x, y + (tree ? 10 : 0), r, r * 0.8)} fill="#f3ead8" stroke={BLK} strokeWidth="0.6" opacity="0.9" />
        ))}
        {c.has('moss') && <S a={a} d="M44 118 Q60 108 74 118 Q90 110 104 120 Q122 110 140 118 Q150 114 158 120 Q140 130 100 130 Q60 130 44 118Z" m={m} fabric="fur" />}
        {petEyes(c, [[88, 146], [112, 146]], st === 0 ? 6 : 5, st === 2)}
        <path d="M94 162 Q100 166 106 162" stroke={BLK} strokeWidth="1.6" fill="none" />
      </g>
    );
  },
  seal: (c, st) => {
    const { a, m, m2 } = c;
    return (
      <g>
        {c.has('tide') && gl(c, <path d="M20 184 Q50 166 80 184 Q110 166 140 184 Q170 166 190 184" stroke={c.g} strokeWidth="5" fill="none" filter={a.url('glow')} opacity="0.8" />)}
        <S a={a} d="M150 170 L180 150 L176 168 L190 176 L150 184Z" m={m} />
        <S a={a} d="M40 160 Q40 96 90 88 Q130 90 146 130 Q160 170 150 184 L60 186 Q40 182 40 160Z" m={m} fabric="leather" />
        <S a={a} d="M60 130 Q80 118 104 128 Q116 160 96 178 Q70 176 60 130Z" m={m2} fabric="leather" />
        <S a={a} d="M58 158 L36 184 L70 182Z M110 162 L126 186 L94 184Z" m={m} />
        {[[66, 110], [92, 112], [120, 120]].map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r="2.2" fill={dark(c.s.c, 0.5)} opacity="0.6" />
        ))}
        <path d="M74 116 Q80 120 86 116" stroke={BLK} strokeWidth="1.4" fill="none" />
        <ellipse cx="80" cy="112" rx="3" ry="2" fill={BLK} />
        <path d="M70 116 L50 112 M70 118 L50 120 M90 116 L110 112 M90 118 L110 120" stroke={light(c.s.c, 0.5)} strokeWidth="0.6" />
        {petEyes(c, [[68, 100], [92, 100]], st === 0 ? 6 : 5, st === 2)}
        {c.has('runes') && runes(c, [[120, 150]])}
      </g>
    );
  },
  wisp: (c, st) => {
    const { a } = c;
    const lantern = c.has('lantern');
    const size = st === 0 ? 0.7 : 1;
    const flameD = flame(100, lantern ? 136 : 160, 90 * size, 30 * size);
    return (
      <g>
        {lantern && (
          <g>
            <S a={a} d="M96 30 L104 30 L104 48 L96 48Z" m={tierMat(3)} sw={0.8} />
            <S a={a} d="M70 50 L130 50 L124 62 L76 62Z M76 150 L124 150 L130 162 L70 162Z" m={tierMat(6)} sw={0.8} />
            <path d="M78 62 L76 150 M122 62 L124 150 M100 62 L100 150" stroke={tierMat(6).c[1]} strokeWidth="3" />
          </g>
        )}
        {gl(
          c,
          <g filter={a.url('glow')}>
            <path d={flameD} fill={c.s.c} opacity="0.8" />
            <path d={flame(100, lantern ? 132 : 154, 56 * size, 16 * size)} fill={c.g} />
          </g>,
        )}
        <g>
          <ellipse cx="92" cy={lantern ? 112 : 132} rx="3.4" ry="4.4" fill={BLK} />
          <ellipse cx="108" cy={lantern ? 112 : 132} rx="3.4" ry="4.4" fill={BLK} />
        </g>
        {!lantern && gl(c, <g fill={c.g} filter={a.url('glow')}>{[[60, 120], [146, 96], [140, 150], [56, 70]].map(([x, y], i) => <path key={i} d={spark(x, y, 2.5 + (i % 2) * 1.5)} />)}</g>)}
      </g>
    );
  },
  ray: (c, st) => {
    const { a, m, m2 } = c;
    const w = c.has('manta') ? 92 : st === 0 ? 56 : 76;
    return (
      <g>
        <path d={`M100 140 Q104 170 126 194`} stroke={c.s.c} strokeWidth="3" fill="none" />
        <S a={a} d={`M100 60 Q${100 + w * 0.5} 80 ${100 + w} 110 Q${100 + w * 0.5} 120 100 150 Q${100 - w * 0.5} 120 ${100 - w} 110 Q${100 - w * 0.5} 80 100 60Z`} m={m} fabric="leather" />
        <S a={a} d="M86 90 Q100 82 114 90 Q116 120 100 134 Q84 120 86 90Z" m={m2} />
        {c.has('manta') && <S a={a} d="M84 70 L78 50 L92 62Z M116 70 L122 50 L108 62Z" m={m} />}
        {petEyes(c, [[90, 86], [110, 86]], st === 0 ? 5 : 4, st === 2)}
        <path d="M94 100 Q100 104 106 100" stroke={BLK} strokeWidth="1.4" fill="none" />
        {gl(c, <path d={`M${100 - w + 14} 110 Q${100 - w / 2} 104 92 116 M${100 + w - 14} 110 Q${100 + w / 2} 104 108 116`} stroke={c.g} strokeWidth="1.4" fill="none" filter={a.url('glow')} opacity="0.8" />)}
        {c.has('runes') && runes(c, [[100, 116]])}
        <path d="M30 170 Q60 160 80 170 M120 176 Q150 166 176 176" stroke="#cbd5e1" strokeWidth="3" fill="none" opacity="0.25" strokeLinecap="round" />
      </g>
    );
  },
  void: (c, st) => {
    const { a, m } = c;
    const big = c.has('starless');
    const R = st === 0 ? 36 : big ? 58 : 48;
    return (
      <g>
        {big && gl(c, <circle cx="100" cy="112" r={R + 14} fill="none" stroke={c.g} strokeWidth="1.4" strokeDasharray="3 6" filter={a.url('glow')} opacity="0.7" />)}
        <S a={a} d={`M${100 - R} 112 Q${100 - R} ${112 - R} 100 ${112 - R} Q${100 + R} ${112 - R} ${100 + R} 112 Q${100 + R} ${130 + R * 0.4} ${100 + R * 0.6} ${150 + R * 0.3} L${100 + R * 0.3} ${130 + R * 0.4} L100 ${154 + R * 0.3} L${100 - R * 0.3} ${130 + R * 0.4} L${100 - R * 0.6} ${150 + R * 0.3} Q${100 - R} ${130 + R * 0.4} ${100 - R} 112Z`} m={m} />
        {gl(c, <g fill="#fff" filter={a.url('glow')} opacity="0.8">{[[-0.5, -0.3], [0.4, -0.5], [0.55, 0.2], [-0.3, 0.4], [0.05, -0.75]].map(([u, v], i) => <circle key={i} cx={100 + u * R} cy={112 + v * R} r={1 + (i % 2)} />)}</g>)}
        <ellipse cx="100" cy="108" rx={R * 0.34} ry={R * 0.3} fill={BLK} />
        {gl(c, <ellipse cx="100" cy="108" rx={R * 0.22} ry={R * 0.2} fill={c.g} filter={a.url('glow')} />)}
        <circle cx={100 + R * 0.06} cy={108 - R * 0.06} r={R * 0.07} fill="#fff" />
      </g>
    );
  },
  geode: (c, st) => {
    const { a, m } = c;
    const golem = c.has('golem');
    const cry = body(c.g, 'crystal');
    return (
      <g>
        {golem && <S a={a} d="M40 120 Q30 150 44 170 L60 166 Q52 146 60 126Z M160 120 Q170 150 156 170 L140 166 Q148 146 140 126Z" m={m} />}
        <S a={a} d={st === 0 ? 'M62 186 Q52 140 76 124 Q100 112 124 124 Q148 140 138 186Z' : 'M52 186 L46 140 Q56 100 100 94 Q144 100 154 140 L148 186Z'} m={m} />
        <path d="M70 140 L84 150 L78 168 M130 132 L120 152 L134 164" stroke={BLK} strokeWidth="1.4" fill="none" opacity="0.7" />
        {c.has('crystals') && (
          <g>
            <S a={a} d="M74 104 L70 74 L82 64 L88 100Z M96 98 L98 52 L110 44 L112 96Z M118 102 L126 70 L138 74 L130 106Z" m={cry} sw={0.9} />
            {gl(c, <path d="M82 64 L84 96 M110 44 L108 92 M138 74 L130 100" stroke="#fff" strokeWidth="1" filter={a.url('glow')} opacity="0.8" />)}
          </g>
        )}
        {petEyes(c, st === 0 ? [[88, 150], [112, 150]] : [[86, 136], [114, 136]], st === 0 ? 5 : 4.6, st >= 1)}
        {golem && gl(c, <path d="M90 162 L100 152 L110 162 L100 172Z" fill={c.g} filter={a.url('glow')} />)}
      </g>
    );
  },
  fish: (c, st) => {
    const { a, m, m2 } = c;
    const whale = c.has('whale');
    const dol = c.has('dolphin');
    return (
      <g>
        <path d="M24 176 Q60 164 96 176 Q132 188 176 172" stroke="#93c5fd" strokeWidth="2" fill="none" opacity="0.3" />
        {whale ? (
          <g>
            <S a={a} d="M20 112 Q30 64 100 66 Q160 70 170 110 L188 92 L192 124 L172 122 Q150 158 90 156 Q26 152 20 112Z" m={m} />
            <S a={a} d="M30 122 Q60 150 110 148 Q80 140 30 122Z" m={m2} />
            {[0, 1, 2, 3].map((i) => <path key={i} d={`M${40 + i * 14} ${128 + i * 3} L${60 + i * 12} ${132 + i * 3}`} stroke={BLK} strokeWidth="1" opacity="0.6" />)}
            <S a={a} d="M90 140 L80 168 L106 148Z" m={m} />
            {petEyes(c, [[52, 108]], 4.4, true)}
          </g>
        ) : dol ? (
          <g>
            <S a={a} d="M26 128 Q50 92 100 92 Q140 94 160 112 L184 96 L180 124 L190 142 L162 130 Q130 150 80 146 Q50 144 30 136 L18 136Z" m={m} />
            <S a={a} d="M100 92 L112 68 L118 96Z" m={m} />
            <S a={a} d="M40 134 Q80 146 120 138 Q80 138 40 134Z" m={m2} />
            <S a={a} d="M90 140 L84 162 L104 144Z" m={m} />
            {petEyes(c, [[54, 116]], 4.2, false)}
            <path d="M24 130 Q34 134 44 130" stroke={BLK} strokeWidth="1.2" fill="none" />
          </g>
        ) : (
          <g>
            <S a={a} d="M130 120 L168 96 L162 124 L168 150Z" m={m2} />
            <S a={a} d="M42 120 Q60 82 110 86 Q140 92 138 120 Q140 150 110 154 Q60 158 42 120Z" m={m} />
            <S a={a} d="M86 86 Q96 64 116 72 L108 90Z M88 152 L98 168 L106 152Z" m={m2} />
            {[0, 1, 2].map((i) => <path key={i} d={`M${86 + i * 12} 96 Q${80 + i * 12} 120 ${86 + i * 12} 146`} stroke={BLK} strokeWidth="1" fill="none" opacity="0.5" />)}
            {petEyes(c, [[64, 112]], st === 0 ? 7 : 6, false)}
            <path d="M46 128 Q52 132 58 128" stroke={BLK} strokeWidth="1.4" fill="none" />
          </g>
        )}
        {gl(c, <g fill={c.g} filter={a.url('glow')}>{(whale ? [[70, 86], [110, 80], [140, 96], [96, 104], [128, 120], [60, 132]] : [[100, 110], [118, 100], [80, 104]]).map(([x, y], i) => <path key={i} d={spark(x, y, whale ? 3 + (i % 2) : 2.4)} />)}</g>)}
      </g>
    );
  },
};

/** extra features the ascended form gains on top of the legendary one */
const ASCENDED: Record<string, string[]> = {
  wolf: ['aurora'], fox: ['aurora', 'mane'], cat: ['flametail'], cinderkit: ['panther'], snowkit: ['nine', 'mane'], cogpup: ['mane', 'dire'], moonhound: ['nine', 'mane'],
  lynx: ['lynx', 'flametail'], dunefox: ['aurora', 'mane'], thornkit: ['flametail', 'embers'], dragon: ['runes'], drakelet: ['elder'], phoenix: ['crown'], dawnling: ['crown'], raven: ['fire', 'crown'],
};
/** where the head is (halo and crown), and whether the body needs wings of light */
const HEAD: Record<Kind, { x: number; y: number; r: number; wings: boolean }> = {
  canine: { x: 100, y: 72, r: 46, wings: false }, feline: { x: 100, y: 76, r: 46, wings: true }, bear: { x: 100, y: 78, r: 48, wings: true }, horse: { x: 110, y: 78, r: 46, wings: true },
  owl: { x: 100, y: 90, r: 50, wings: false }, bird: { x: 100, y: 82, r: 42, wings: false }, turtle: { x: 100, y: 112, r: 66, wings: false }, octo: { x: 100, y: 92, r: 60, wings: false },
  dragon: { x: 100, y: 74, r: 46, wings: false }, shroom: { x: 100, y: 84, r: 62, wings: false }, seal: { x: 80, y: 104, r: 50, wings: true }, wisp: { x: 100, y: 106, r: 70, wings: true },
  ray: { x: 100, y: 104, r: 58, wings: false }, void: { x: 100, y: 110, r: 80, wings: false }, geode: { x: 100, y: 120, r: 66, wings: false }, fish: { x: 100, y: 112, r: 72, wings: false },
};
const at = (cx: number, cy: number, r: number, deg: number) => [cx + r * Math.cos((deg * Math.PI) / 180), cy + r * Math.sin((deg * Math.PI) / 180)] as const;
/** behind an ascended pet: a sun-ring halo, and wings of light for those without their own */
function AscendedBack({ c, k }: { c: C; k: Kind }) {
  const h = HEAD[k];
  const wing = (s: number) =>
    [0, 1, 2, 3].map((i) => {
      const [x0, y0] = [100 + s * 20, 130 - i * 4];
      const [x1, y1] = [100 + s * (92 - i * 7), 118 - i * 26];
      return `M${f1(x0)} ${f1(y0)} Q${f1(100 + s * 50)} ${f1(y1 - 4)} ${f1(x1)} ${f1(y1)} Q${f1(100 + s * 66)} ${f1(y1 + 22)} ${f1(x0)} ${f1(y0 + 12)}Z`;
    }).join(' ');
  return (
    <g>
      <circle cx={h.x} cy={h.y} r={h.r} fill={c.g} opacity="0.14" />
      <g filter={c.a.url('glow')}>
        <circle cx={h.x} cy={h.y} r={h.r} fill="none" stroke={c.g} strokeWidth="2.6" opacity="0.95" />
        <circle cx={h.x} cy={h.y} r={h.r - 6} fill="none" stroke={c.g} strokeWidth="0.9" strokeDasharray="2 5" opacity="0.8" />
        {Array.from({ length: 12 }, (_, i) => {
          const d = i * 30 - 90;
          const [x1, y1] = at(h.x, h.y, h.r + (i % 3 ? 8 : 15), d);
          const [x2, y2] = at(h.x, h.y, h.r + 2, d - 4);
          const [x3, y3] = at(h.x, h.y, h.r + 2, d + 4);
          return <path key={i} d={`M${f1(x2)} ${f1(y2)} L${f1(x1)} ${f1(y1)} L${f1(x3)} ${f1(y3)}Z`} fill={i % 3 ? c.g : '#fff7d6'} />;
        })}
        {h.wings && <path d={`${wing(-1)} ${wing(1)}`} fill={mix(c.g, '#ffffff', 0.35)} opacity="0.5" stroke={c.g} strokeWidth="1" />}
      </g>
    </g>
  );
}
/** in front of an ascended pet: orbiting shards and sparks */
function AscendedFront({ c }: { c: C }) {
  return (
    <g filter={c.a.url('glow')}>
      {([[22, 150, 9], [178, 150, 9], [34, 52, 6], [168, 48, 6]] as const).map(([x, y, r], i) => (
        <path key={i} d={`M${x} ${y - r * 1.6} L${x + r * 0.7} ${y} L${x} ${y + r * 1.6} L${x - r * 0.7} ${y}Z`} fill={i % 2 ? c.g : '#fff7d6'} opacity="0.95" />
      ))}
      {([[52, 24, 4], [150, 20, 5], [12, 104, 4], [188, 100, 4], [60, 182, 3], [142, 184, 3]] as const).map(([x, y, r], i) => (
        <path key={i} d={spark(x, y, r)} fill="#fff" />
      ))}
    </g>
  );
}

/** a pet portrait by species id and life stage (0 baby, 1 grown, 2 legendary, 3 ascended) */
export function PetArt({ sp, stage = 1, size = 64, ring = true }: { sp: string; stage?: number; size?: number; ring?: boolean }) {
  const a = useArt();
  const base: PetSpec = PETS[sp] ?? { k: 'canine', c: speciesById(sp).color ?? '#8a8a8a', g: '#fde68a' };
  const asc = stage >= 3;
  const st = Math.max(0, Math.min(2, stage));
  // the ascended form shines: its coat takes on some of its own light
  const ps: PetSpec = asc ? { ...base, c: mix(base.c, base.g, 0.14) } : base;
  const feats = [...(ps.f?.[st] ?? []), ...(asc ? (ASCENDED[sp] ?? []) : [])];
  const s: Spec = { k: 'beast', c: ps.c, g: ps.g, f: feats };
  const tex: Material['tex'] = ps.k === 'geode' ? 'crystal' : ps.k === 'void' ? 'void' : ps.k === 'octo' || ps.k === 'fish' ? 'glass' : ps.k === 'dragon' ? 'crystal' : 'bone';
  const m = body(ps.c, tex);
  const m2 = body(mix(ps.c, '#f5ead8', 0.45), 'bone');
  const c: C = { a, s, m, m2, g: ps.g, has: (f) => feats.includes(f), glows: [], mats: [] };
  const fig = P[ps.k](c, st);
  // babies are smaller; legendary pets get an aura
  const k = st === 0 && !feats.includes('egg') ? 0.8 : 1;
  const mats = [m, m2, body('#3b2613', 'wood'), body('#4a3220', 'wood'), body('#2f6b2a', 'bone'), body('#e7dcc4', 'bone'), body('#efe6da', 'bone'), body('#dbe7f0', 'bone'), body('#f1f5f9', 'bone'), body('#f8fafc', 'bone'), body('#b08a4a', 'bone'), body('#5a4a2a', 'bone'), body(mix(ps.c, '#5a3a1a', 0.5), 'bone'), body(mix(ps.c, '#b91c1c', 0.45), 'bone'), body(mix(ps.c, '#f5d0a0', 0.55), 'bone'), body('#6d5bd0', 'bone'), body(mix(ps.c, '#a78bfa', 0.5), 'bone'), body(dark(ps.c, 0.25), 'bone'), body(ps.g, 'crystal'), body(ps.g, 'glass'), body(ps.c, 'crystal'), ...[0, 1, 2, 3, 4, 6, 9, 10, 11].map(tierMat)];
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width={size} height={size} className="creature pet-art">
      <MatDefs a={a} mats={mats} rim={ps.g} w={200} h={200} lift={0.8} />
      <defs>
        <radialGradient id={`${a.u}-bg`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor={ps.g} stopOpacity={asc ? 0.55 : st === 2 ? 0.4 : 0.2} />
          <stop offset="0.6" stopColor={ps.g} stopOpacity={st === 2 ? 0.1 : 0.04} />
          <stop offset="1" stopColor={ps.g} stopOpacity="0" />
        </radialGradient>
      </defs>
      {ring && <circle cx="100" cy="100" r="98" fill={`url(#${a.u}-bg)`} />}
      <ellipse cx="100" cy="190" rx={56 * k} ry="5" fill="#000" opacity="0.55" filter={a.url('soft')} />
      <g transform={k === 1 ? undefined : `translate(${100 - 100 * k} ${190 - 190 * k}) scale(${k})`}>
        {asc && <AscendedBack c={c} k={ps.k} />}
        <Lit a={a} glows={<g>{c.glows}</g>}>
          {fig}
        </Lit>
        {asc && <AscendedFront c={c} />}
      </g>
    </svg>
  );
}

export const PET_ART_IDS = Object.keys(PETS);
