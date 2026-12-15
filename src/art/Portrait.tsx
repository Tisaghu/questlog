// Townsfolk portraits: head-and-shoulders busts drawn with the hero renderer.
// Each look comes from the person's name, job and favourite stat, so the same NPC always looks the same:
// the stat picks their style (fighter, scholar, herbalist, sneak), the name picks skin, hair, beard,
// clothes and whether they wear a hat or helm. "Old", "Elder" and "Grand" folk go grey.
import { useArt, Lit, MatDefs, clothMat, tierMat } from './kit';
import { gripFor, poseFor, type Cls } from './pose';
import { type G, type VSlot, type X } from './hero';
import { figure } from './Avatar';
import { weaponKind } from '../gear';
import { CachedArt, svgUrl } from './ItemArt';

const SKINS = ['#f1c9a5', '#e0ac85', '#c68b62', '#a5704a', '#7d4f33', '#5b3824', '#d9a37c', '#b98260'];
const HAIRS = ['#1d140e', '#3a2618', '#5a3a22', '#8a5a2e', '#b9824a', '#d8b06a', '#2a2a30', '#6b2a1a', '#a04a24'];
const GREYS = ['#9a9aa2', '#c8c8cc', '#e2e2e6', '#7a7a84'];
const CLOTH = ['#6b3a2a', '#2f4a6b', '#3a5a32', '#5a3a6b', '#7a6a3a', '#2f5a5a', '#6b2a3a', '#4a4a5a', '#8a5a2a', '#2a3a4a'];
const SLOTS: VSlot[] = ['weapon', 'helmet', 'armor', 'shield', 'boots', 'cape', 'gloves', 'belt', 'amulet'];

function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

export interface NpcLook {
  name: string;
  role?: string;
  stat?: string;
  /** for quest masters and other important folk: finer clothes */
  rank?: number;
}

function npcX(a: X['a'], n: NpcLook): X {
  const h = hash(n.name + '|' + (n.role ?? ''));
  const pick = <T,>(arr: T[], salt: number) => arr[(h >>> salt) % arr.length];
  const role = (n.role ?? '').toLowerCase();
  const nm = n.name.toLowerCase();
  const k: Cls =
    /sailor|captain|guard|smith|knight|warden|hunter|soldier|miner|mayor|chief/.test(role + nm) ? 'warrior'
    : /scholar|archiv|keeper|sage|wizard|mage|alchem|astro|tinker|book|scribe|clock/.test(role + nm) ? 'mage'
    : /herb|druid|garden|farmer|shepherd|healer|ranger|grove|moss/.test(role + nm) ? 'druid'
    : /thief|rogue|spy|smuggl|shadow|merchant|trader|whisper/.test(role + nm) ? 'rogue'
    : n.stat === 'STR' ? 'warrior' : n.stat === 'INT' ? 'mage' : n.stat === 'VIT' ? 'druid' : n.stat === 'WIS' ? 'rogue' : 'none';
  const old = /\bold\b|elder|grand|granny|gran\b|grandpa|ancient|tilly/.test(nm + ' ' + role);
  const rank = n.rank ?? 0;
  const t = Math.min(8, rank * 2 + ((h >>> 3) % 3));
  const cloth = pick(CLOTH, 5);
  const hatOn = rank > 0 ? (h >>> 9) % 2 === 0 : (h >>> 9) % 3 === 0;
  const g = Object.fromEntries(
    SLOTS.map((s) => {
      const on = s === 'armor' || s === 'amulet' ? (s === 'armor' || (h >>> 11) % 2 === 0) : s === 'helmet' ? hatOn : s === 'cape' ? rank > 0 || (h >>> 13) % 3 === 0 : false;
      const p: G = { t: s === 'helmet' && (k === 'warrior' || k === 'none') ? Math.min(t, 3) : t, m: tierMat(t), f: clothMat(s === 'cape' ? pick(CLOTH, 15) : cloth, t), on, jewel: pick(['#ef4444', '#3b82f6', '#22c55e', '#eab308', '#a855f7'], 17) };
      return [s, p];
    }),
  ) as Record<VSlot, G>;
  const art = weaponKind(k === 'none' ? undefined : k, 0).art;
  const grip = gripFor(art);
  const j = poseFor(k, grip);
  const beards: X['beard'][] = [false, 'short', 'long', false, 'short'];
  const fem = /tilly|nell|wren|granny|mother|lady|queen|sister|aunt|widow|matron|maid|ma\b|mrs|miss|witch|she\b/.test(nm + ' ' + role) || (h >>> 19) % 2 === 0;
  return {
    a, k, j,
    skin: pick(SKINS, 21),
    hair: old ? pick(GREYS, 23) : pick(HAIRS, 23),
    str: 0.5, mw: 1, g, art, grip,
    rim: pick(['#fde68a', '#93c5fd', '#86efac', '#f9a8d4', '#c4b5fd'], 25),
    cc: '#ffffff', glows: [], fx: [],
    beard: fem ? false : old ? 'long' : beards[(h >>> 27) % beards.length],
  };
}

function NpcFig({ n }: { n: NpcLook }) {
  const a = useArt();
  const x = npcX(a, n);
  const f = figure(x, ['weapon', 'offhand', 'back']);
  const [hx, hy] = x.j.head;
  const size = x.g.helmet.on && x.k === 'mage' ? 118 : x.g.helmet.on && x.k === 'druid' ? 120 : 92;
  const vb = [hx - size / 2, hy - size * 0.42 - (x.g.helmet.on && (x.k === 'mage' || x.k === 'druid') ? 12 : 0), size, size];
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox={vb.join(' ')} width="100" height="100">
      <MatDefs a={a} mats={[...f.mats]} rim={x.rim} w={vb[2]} h={vb[3]} y={vb[1]} x={vb[0]} />
      <Lit a={a} glows={<g>{x.glows}</g>}>
        {f.node}
      </Lit>
    </svg>
  );
}

/** a townsperson's portrait (cached image); `fallback` is their old emoji, shown for a moment */
export function NpcArt({ n, size = 44, fallback }: { n: NpcLook; size?: number; fallback?: string }) {
  const k = `npc|${n.name}|${n.role ?? ''}|${n.stat ?? ''}|${n.rank ?? 0}`;
  return <CachedArt k={k} make={() => svgUrl(k, () => <NpcFig n={n} />)} size={size} fallback={fallback} className="npc-art" />;
}
