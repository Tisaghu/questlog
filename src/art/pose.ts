// Skeletons for each class's heroic pose (240 x 380 canvas, lit from the upper right).
import type { Pt } from './kit';

export type Cls = 'none' | 'warrior' | 'mage' | 'druid' | 'rogue';
/** how the weapon is held */
export type Grip = 'planted' | 'side' | 'short' | 'dual' | 'claws' | 'crossbow' | 'bow';

export interface Joints {
  head: Pt;
  hr: number;
  neck: Pt;
  sL: Pt;
  sR: Pt;
  eL: Pt;
  eR: Pt;
  hL: Pt;
  hR: Pt;
  hipL: Pt;
  hipR: Pt;
  kL: Pt;
  kR: Pt;
  aL: Pt;
  aR: Pt;
  /** robe / skirt hem line (mage, druid) */
  hem?: number;
}

/** the art name each weapon kind uses → how it's held */
export function gripFor(art: string): Grip {
  if (['greatsword', 'axe', 'hammer'].includes(art)) return 'planted';
  if (['spear', 'staff', 'crystalstaff', 'livingstaff', 'totem', 'scythe', 'lanternstaff'].includes(art)) return 'side';
  if (['wand', 'scepter', 'sickle', 'flail', 'orb', 'chakram', 'falchion', 'runeblade', 'thornwhip', 'mace', 'fangclub', 'tomahawk'].includes(art)) return 'short';
  if (art === 'bow') return 'bow';
  if (art === 'claws') return 'claws';
  if (art === 'crossbow') return 'crossbow';
  return 'dual';
}

const P = (x: number, y: number): Pt => [x, y];

/** heroic proportions: a shorter neck and torso and a slightly bigger head, legs only a touch longer */
function proportion(j: Joints): Joints {
  const up = (p: Pt, d: number): Pt => [p[0], p[1] - d];
  // the torso shortens by lowering the upper body (D) rather than raising the hips,
  // so the legs stay close to their natural length; feet stay planted
  const D = 16;
  const HIP = 6;
  return {
    ...j,
    head: up(j.head, -(D + 6)),
    hr: j.hr * 1.08,
    neck: up(j.neck, -(D + 3)),
    sL: up(j.sL, -D),
    sR: up(j.sR, -D),
    eL: up(j.eL, -(D - 4)),
    eR: up(j.eR, -(D - 4)),
    hL: up(j.hL, -(D - 8)),
    hR: up(j.hR, -(D - 8)),
    hipL: up(j.hipL, HIP),
    hipR: up(j.hipR, HIP),
    kL: up(j.kL, 3),
    kR: up(j.kR, 3),
    // short tunics end at the upper thigh
    hem: j.hem && j.hem < 300 ? j.hem - HIP + 10 : j.hem,
  };
}

export function poseFor(cls: Cls, grip: Grip): Joints {
  return proportion(rawPose(cls, grip));
}

function rawPose(cls: Cls, grip: Grip): Joints {
  if (cls === 'rogue') {
    // low, wide ready stance: blade held out on the lit side, off-hand dagger reversed by the hip
    const j: Joints = {
      head: P(116, 90), hr: 16, neck: P(118, 112),
      sL: P(93, 124), sR: P(147, 122),
      eL: P(72, 162), eR: P(172, 148),
      hL: P(72, 200), hR: P(188, 170),
      hipL: P(104, 218), hipR: P(136, 218),
      kL: P(82, 276), kR: P(160, 272),
      aL: P(84, 338), aR: P(156, 338),
    };
    if (grip === 'crossbow') return { ...j, eL: P(84, 168), hL: P(100, 194), eR: P(166, 160), hR: P(152, 188) };
    return j;
  }
  if (cls === 'mage') {
    // left hand raised with a spell, right hand on the staff
    return {
      head: P(120, 62), hr: 16.5, neck: P(120, 86),
      sL: P(93, 102), sR: P(147, 102),
      eL: P(70, 138), eR: P(162, 146),
      hL: P(64, 108), hR: P(170, 176),
      hipL: P(106, 204), hipR: P(134, 204),
      kL: P(104, 272), kR: P(136, 272),
      aL: P(102, 336), aR: P(138, 336),
      hem: 334,
    };
  }
  if (cls === 'druid') {
    // staff in the right hand, left hand open low with living magic
    return {
      head: P(120, 64), hr: 16.5, neck: P(120, 88),
      sL: P(92, 104), sR: P(148, 104),
      eL: P(74, 152), eR: P(162, 146),
      hL: P(68, 192), hR: P(170, 176),
      hipL: P(105, 204), hipR: P(135, 204),
      kL: P(100, 272), kR: P(140, 272),
      aL: P(97, 336), aR: P(143, 336),
      hem: 234,
    };
  }
  // warrior / classless: hands resting on a planted weapon
  const j: Joints = {
    head: P(120, 62), hr: 17, neck: P(120, 86),
    sL: P(89, 100), sR: P(151, 100),
    eL: P(79, 148), eR: P(161, 148),
    hL: P(110, 186), hR: P(130, 186),
    hipL: P(104, 202), hipR: P(136, 202),
    kL: P(98, 270), kR: P(142, 270),
    aL: P(94, 334), aR: P(146, 334),
  };
  if (grip === 'side') return { ...j, eL: P(80, 150), hL: P(94, 194), eR: P(164, 142), hR: P(170, 178) };
  return j;
}
