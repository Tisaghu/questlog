// The pinned goal: one thing you're chasing, shown on the Track screen with how close you are.
import { useStore, lootUnlocked } from '../store';
import type { Hero } from '../types';
import { RARITY } from '../gear';
import { bossAt } from '../game';
import { MATS } from '../crafting';
import { RARE_PITY, lootById, markCost, markZone, keyOfLoot } from '../bossloot';
import { MAX_BLEVEL, buildingById, homeOf, upgradeCostB, type BuildingId } from '../homestead';
import { REP_RANKS, TOWNS, repRank } from '../town';
import { ZONES } from '../world';
import { haptic } from '../native';
import { Bar } from './ui';

interface PinInfo {
  icon: string;
  title: string;
  color?: string;
  lines: string[];
  pct: number;
  done?: string;
  ready?: { label: string; act: () => void };
  block?: string;
}

function pinInfo(h: Hero): PinInfo | null {
  const pin = h.pin;
  if (!pin) return null;
  const st = useStore.getState();
  if (pin.k === 'loot') {
    const l = lootById(pin.id);
    if (!l || l.from.kind === 'rep') return null;
    const z = markZone(l.from.kind, l.from.i);
    const marks = h.marks?.[z] ?? 0;
    const cost = markCost(l);
    const dry = h.luck?.[keyOfLoot(l.id)] ?? 0;
    const from = l.from.kind === 'story' ? bossAt(l.from.i).name : ZONES[l.from.i].dungeon.boss;
    const got = (h.inventory ?? []).some((g) => g.bd === l.id);
    const lines = [`From ${from}${l.rare ? ' · 🌟 rare' : ''}`, `🎖️ ${marks}/${cost} ${ZONES[z].name} Marks${l.rare ? ` · 🍀 luck ${dry}/${RARE_PITY}` : ''}`];
    const pct = Math.max(Math.min(1, marks / cost), l.rare ? dry / (RARE_PITY - 1) : 0);
    const open = lootUnlocked(h, l);
    return {
      icon: l.rare ? '🌟' : '🎁',
      title: l.name,
      color: RARITY[l.rare ? 'legendary' : 'epic'].color,
      lines,
      pct,
      done: got ? 'You have it! Keep farming for a better roll, or pin something new.' : undefined,
      ready: !got && open && marks >= cost ? { label: `🎖️ Buy it now (${cost})`, act: () => st.buyLoot(l.id) } : undefined,
      block: open ? undefined : `Beat ${from} once to open its marks shop`,
    };
  }
  if (pin.k === 'bld') {
    const id = pin.id as BuildingId;
    const b = buildingById(id);
    const home = homeOf(h);
    const lv = home.lv[id] ?? 0;
    if (lv >= MAX_BLEVEL) return { icon: b.emoji, title: b.names[lv], lines: [], pct: 1, done: 'Fully upgraded!' };
    const c = upgradeCostB(id, lv, h.level);
    const parts: [string, number, number][] = [['🪙', h.gold, c.gold], ['🪵', home.timber, c.timber]];
    for (const [k, v] of Object.entries(c.mats)) parts.push([MATS[k].emoji, h.mats?.[k] ?? 0, v]);
    if (c.shards) parts.push(['💎', h.shards ?? 0, c.shards]);
    const pct = parts.reduce((a, [, have, need]) => a + Math.min(1, have / need), 0) / parts.length;
    const capped = id !== 'house' && lv >= (home.lv.house ?? 1);
    const ok = parts.every(([, have, need]) => have >= need);
    return {
      icon: b.emoji,
      title: `${lv ? 'Upgrade to' : 'Build'} ${b.names[lv + 1]}`,
      lines: [parts.map(([e, have, need]) => `${e} ${Math.min(have, need)}/${need}`).join(' · ')],
      pct,
      ready: ok && !capped ? { label: lv ? 'Upgrade now' : 'Build now', act: () => st.upgradeBuilding(id) } : undefined,
      block: capped ? `Upgrade your house first (Lv ${home.lv.house ?? 1})` : undefined,
    };
  }
  const zone = Number(pin.id);
  const t = TOWNS[zone];
  if (!t) return null;
  const rep = h.rep?.[zone] ?? 0;
  const r = repRank(rep);
  if (r >= REP_RANKS.length - 1) return { icon: '🏅', title: `${t.name}: Exalted`, lines: [], pct: 1, done: 'Exalted! The best a town can think of you.' };
  const cur = REP_RANKS[r];
  const next = REP_RANKS[r + 1];
  return {
    icon: '🏅',
    title: `${next.name} with ${t.name}`,
    color: next.color,
    lines: [`${rep - cur.at}/${next.at - cur.at} reputation · from quests, kills and bosses in ${ZONES[zone].name}`],
    pct: (rep - cur.at) / (next.at - cur.at),
  };
}

export function PinCard() {
  const hero = useStore((s) => s.hero);
  const setPin = useStore((s) => s.setPin);
  const p = pinInfo(hero);
  if (!p) return null;
  const almost = !p.done && !p.ready && p.pct >= 0.8;
  return (
    <div className={`card pin-card ${p.ready ? 'ready' : almost ? 'almost' : ''}`}>
      <div className="row between">
        <span className="small upper muted">📌 Chasing</span>
        <button className="btn tiny ghost" onClick={() => setPin(undefined)} aria-label="Unpin">
          ✕
        </button>
      </div>
      <div className="row gap">
        <span className="pin-icon">{p.icon}</span>
        <div className="grow">
          <b style={{ color: p.color }}>{p.title}</b>
          <Bar value={Math.round(p.pct * 100)} max={100} color={p.ready || p.done ? '#22c55e' : 'linear-gradient(90deg,#a78bfa,#fbbf24)'} height={8} />
          {p.lines.map((l) => (
            <div key={l} className="small muted">
              {l}
            </div>
          ))}
          {p.done && <div className="small" style={{ color: '#4ade80' }}>✓ {p.done}</div>}
          {p.block && <div className="small muted">🔒 {p.block}</div>}
          {almost && <div className="small almost-text">🔥 Almost there! {Math.round(p.pct * 100)}%</div>}
        </div>
      </div>
      {p.ready && (
        <button className="btn primary" onClick={() => (haptic.heavy(), p.ready!.act())}>
          {p.ready.label}
        </button>
      )}
    </div>
  );
}

/** small pin toggle for sheets */
export function PinButton({ pin }: { pin: NonNullable<Hero['pin']> }) {
  const cur = useStore((s) => s.hero.pin);
  const setPin = useStore((s) => s.setPin);
  const on = cur?.k === pin.k && cur.id === pin.id;
  return (
    <button className={`btn tiny ${on ? '' : 'ghost'}`} onClick={() => (haptic.tap(), setPin(on ? undefined : pin))}>
      {on ? '📌 Pinned' : '📌 Pin as goal'}
    </button>
  );
}
