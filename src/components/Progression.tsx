import { scaled } from '../prices';
import { INVASION_ELITE, invasion } from '../world';
// Talents, adventures, gear bag / upgrades / sets, ascension.
import { CreatureIcon } from '../art/CreatureIcon';
import { useState } from 'react';
import { useStore } from '../store';
import type { Slot } from '../types';
import { ASCEND_LEVEL, instItem, slotsFor, type Item } from '../game';
import { MAX_PLUS, RARITIES, RARITY, affixText, implicitOf, salvageValue, setFor, upgradeCost, weaponKind, type GearInst, type Rarity } from '../gear';
import { ADV_SIZE, ELITE_CHANCE, REROLL_COST, makeBoard } from '../adventures';
import { RESPEC_COST, fxText, specsFor, spentIn, spentTotal, talentPoints, TALENT_EVERY } from '../talents';
import { stat, bonusesFor } from '../effects';
import { classInfo } from '../classes';
import { haptic } from '../native';
import { dayKey, startOfWeek } from '../time';
import { Bar, Chips, Sheet } from './ui';
import { Creature } from '../art/creatures';

const statStr = (it: Item) =>
  Object.entries(it.stats)
    .map(([k, v]) => `+${v} ${k}`)
    .join(' ');
const statSum = (it?: Item) => (it ? Object.values(it.stats).reduce((a, b) => a + (b ?? 0), 0) : 0);

// =============== TALENTS ===============
export function TalentsCard() {
  const hero = useStore((s) => s.hero);
  const [open, setOpen] = useState(() => import.meta.env.DEV && location.hash.includes('talents'));
  if (!hero.cls) return null;
  const total = talentPoints(hero.level, hero.ascensions);
  const free = total - spentTotal(hero.talents);
  const specs = specsFor(hero.cls);
  const main = [...specs].sort((a, b) => spentIn(hero.talents, b) - spentIn(hero.talents, a))[0];
  return (
    <>
      <button className="card talent-card" onClick={() => setOpen(true)}>
        <div className="row between">
          <h3>🌳 Talents</h3>
          {free > 0 ? <span className="pill gold">✨ {free} point{free > 1 ? 's' : ''} to spend</span> : <span className="small muted">{total} points spent</span>}
        </div>
        <div className="spec-strip">
          {specs.map((s) => (
            <div key={s.id} className={`spec-chip ${s === main && spentIn(hero.talents, s) ? 'main' : ''}`}>
              <span>{s.icon}</span>
              <b>{s.name}</b>
              <small>{spentIn(hero.talents, s)}</small>
            </div>
          ))}
        </div>
        <div className="small muted">A point every {TALENT_EVERY} levels. Mix specializations or go deep for a capstone.</div>
      </button>
      {open && <TalentSheet onClose={() => setOpen(false)} />}
    </>
  );
}

function TalentSheet({ onClose }: { onClose: () => void }) {
  const hero = useStore((s) => s.hero);
  const { learnTalent, respecTalents } = useStore.getState();
  const specs = specsFor(hero.cls);
  const [tab, setTab] = useState(() => [...specs].sort((a, b) => spentIn(hero.talents, b) - spentIn(hero.talents, a))[0].id);
  const spec = specs.find((s) => s.id === tab)!;
  const free = talentPoints(hero.level, hero.ascensions) - spentTotal(hero.talents);
  const inSpec = spentIn(hero.talents, spec);
  return (
    <Sheet open onClose={onClose} title={`🌳 ${classInfo(hero.cls)!.name} talents`}>
      <div className="row between">
        <span className={`pill ${free ? 'gold' : ''}`}>
          {free} point{free === 1 ? '' : 's'} left
        </span>
        {spentTotal(hero.talents) > 0 && (
          <button className="btn tiny ghost" onClick={() => confirm(`Reset all talents for ${scaled(RESPEC_COST, hero.level)} gold?`) && respecTalents()}>
            🔄 Reset ({scaled(RESPEC_COST, hero.level)}🪙)
          </button>
        )}
      </div>
      <div className="spec-tabs">
        {specs.map((s) => (
          <button key={s.id} className={`spec-tab ${s.id === tab ? 'on' : ''}`} onClick={() => setTab(s.id)}>
            <span>{s.icon}</span>
            {s.name}
            <small>{spentIn(hero.talents, s)}</small>
          </button>
        ))}
      </div>
      <p className="small muted">{spec.blurb}</p>
      <div className="talent-tree">
        {spec.talents.map((t, i) => {
          const r = hero.talents?.[t.id] ?? 0;
          const locked = inSpec < t.req;
          const capstone = t.max === 1;
          const can = !locked && free > 0 && r < t.max;
          return (
            <div key={t.id} className={`talent ${locked ? 'locked' : ''} ${r ? 'has' : ''} ${capstone ? 'capstone' : ''}`}>
              {i > 0 && <div className={`talent-link ${locked ? '' : 'on'}`} />}
              <span className="talent-icon">{locked ? '🔒' : t.icon}</span>
              <div className="grow">
                <b>
                  {t.name} {capstone && <span className="pill tiny-pill gold">Capstone</span>}
                </b>
                <div className="small">{t.per.map((f) => fxText(f, Math.max(1, r))).join(' · ')}</div>
                {r > 0 && r < t.max && <div className="small muted">Next rank: {t.per.map((f) => fxText(f, r + 1)).join(' · ')}</div>}
                {locked && <div className="small muted">Spend {t.req} points in {spec.name} to unlock</div>}
                {!capstone && (
                  <div className="pips">
                    {Array.from({ length: t.max }, (_, k) => (
                      <i key={k} className={k < r ? 'on' : ''} />
                    ))}
                  </div>
                )}
              </div>
              <button className={`btn tiny ${can ? 'primary' : ''}`} disabled={!can} onClick={() => (learnTalent(t.id), haptic.tap())}>
                {r >= t.max ? '✓' : '+1'}
              </button>
            </div>
          );
        })}
      </div>
    </Sheet>
  );
}

// =============== ADVENTURES ===============
export function AdventureCard() {
  const hero = useStore((s) => s.hero);
  const [open, setOpen] = useState(() => import.meta.env.DEV && location.hash.includes('advboard'));
  const a = hero.adventure;
  const focused = !!a && hero.focus === 'adventure';
  const setFocus = useStore((s) => s.setFocus);
  return (
    <>
      {a ? (
        <div className={`card adv-card ${focused ? 'focused' : 'paused'}`}>
          <div onClick={() => setOpen(true)}>
          <div className="small upper muted">
            Adventure · {a.def.zoneName} · {ADV_SIZE[a.def.size].label}
          </div>
          <div className="boss-row">
            <span className="boss-art"><Creature name={a.def.mob} size={80} /></span>
            <div className="grow">
              <div className="boss-name">
                Slay {a.def.count} {a.def.mob}
              </div>
              <Bar value={Math.floor(a.kills)} max={a.def.count} color="linear-gradient(90deg,#22c55e,#a3e635)" height={12} />
              <div className="small muted">
                {Math.floor(a.kills)} / {a.def.count} slain · reward {a.def.xp} XP, {a.def.gold} 🪙,{' '}
                <b style={{ color: RARITY[a.def.floor].color }}>{RARITY[a.def.floor].name}+ loot</b>
              </div>
            </div>
          </div>
          </div>
          {focused ? (
            <div className="row between">
              <span className="focus-pill">🎯 Focus: your actions slay monsters</span>
              <button className="btn tiny" onClick={() => (haptic.tap(), setFocus('boss'))}>
                Switch to boss
              </button>
            </div>
          ) : (
            <div className="row between">
              <span className="small muted">⏸️ Waiting: your actions are hitting the boss</span>
              <button className="btn tiny primary" onClick={() => (haptic.tap(), setFocus('adventure'))}>
                🎯 Focus here
              </button>
            </div>
          )}
        </div>
      ) : (
        <button className="card adv-card empty" onClick={() => setOpen(true)}>
          <span className="adv-cta-icon">🗺️</span>
          <div className="grow">
            <b>Choose an adventure</b>
            <div className="small muted">Hunt monsters for XP, gold and guaranteed loot (your actions go to either the hunt or the boss).</div>
          </div>
          <span className="btn tiny primary">Go</span>
        </button>
      )}
      {open && <AdventureBoard onClose={() => setOpen(false)} />}
    </>
  );
}

function AdventureBoard({ onClose }: { onClose: () => void }) {
  const hero = useStore((s) => s.hero);
  const board = useStore((s) => s.advBoard);
  const { startAdventure, abandonAdventure, rerollAdventures } = useStore.getState();
  const day = dayKey();
  const n = board?.day === day ? board.n : 0;
  const offers = makeBoard(hero, `${day}-${n}`);
  const a = hero.adventure;
  const invaded = invasion(hero.level, startOfWeek())?.id;
  return (
    <Sheet open onClose={onClose} title="🗺️ Adventures">
      {a && (
        <div className="adv-current">
          <div className="row between">
            <b>
              {a.def.emoji} {Math.floor(a.kills)} / {a.def.count} {a.def.mob}
            </b>
            <button className="btn tiny ghost" onClick={() => confirm('Abandon this adventure? Progress is lost.') && (abandonAdventure(), onClose())}>
              Abandon
            </button>
          </div>
          <Bar value={Math.floor(a.kills)} max={a.def.count} color="linear-gradient(90deg,#22c55e,#a3e635)" height={8} />
        </div>
      )}
      <p className="small muted">
        One adventure at a time. While it’s your focus, monsters fall as you do good stuff (bigger actions slay more) and the boss waits; switch focus any time, nothing is lost. New offers every day; zones unlock as you beat bosses.
      </p>
      {offers.map((o) => (
        <div key={o.id} className={`adv-offer size-${o.size}`}>
          <span className="adv-emoji"><CreatureIcon name={o.mob} size={44} fallback={o.emoji} /></span>
          <div className="grow">
            <div className="small upper muted">
              {ADV_SIZE[o.size].label} · {o.zoneName} · {ADV_SIZE[o.size].blurb}
            </div>
            <b>
              Slay {o.count} {o.mob}
            </b>
            <div className="small">
              ⭐ {o.xp} XP · 🪙 {o.gold} · 🎁 <b style={{ color: RARITY[o.floor].color }}>{RARITY[o.floor].name}+</b>
            <span className="muted"> · ⚠️ {Math.round((ELITE_CHANCE[o.size] + (invaded === o.zone ? INVASION_ELITE : 0)) * 100)}% elite{invaded === o.zone ? ' · ⚔️ invasion: 2× materials' : ''}</span>
            </div>
          </div>
          <button
            className="btn tiny primary"
            disabled={!!a}
            onClick={() => (startAdventure(o, confirm('Focus on this adventure now?\n\nOK: your actions slay monsters (the boss waits).\nCancel: keep hitting the boss; switch any time in World → Fight.')), haptic.good(), onClose())}
          >
            Start
          </button>
        </div>
      ))}
      <button className="btn ghost" onClick={rerollAdventures}>
        🎲 New offers ({scaled(REROLL_COST, hero.level)}🪙)
      </button>
    </Sheet>
  );
}

export { EquipmentCard } from './Gear';

export function BonusSummary() {
  const hero = useStore((s) => s.hero);
  const b = bonusesFor(hero);
  const parts = [
    b.xp && `+${Math.round(b.xp)}% XP`,
    b.gold && `+${Math.round(b.gold)}% gold`,
    b.crit && `+${Math.round(b.crit * 10) / 10}% crit`,
    stat(hero, 'boss') && `+${stat(hero, 'boss')}% boss dmg`,
    stat(hero, 'armor') && `${stat(hero, 'armor')}% less damage`,
    stat(hero, 'loot') && `+${stat(hero, 'loot')}% loot`,
    stat(hero, 'mobs') && `+${stat(hero, 'mobs')}% adventure`,
    stat(hero, 'cdr') && `${stat(hero, 'cdr')}% faster cooldowns`,
    stat(hero, 'bank') && `+${stat(hero, 'bank')}% time banked`,
    stat(hero, 'mats') && `+${stat(hero, 'mats')}% materials`,
    stat(hero, 'petxp') && `+${stat(hero, 'petxp')}% pet XP`,
    stat(hero, 'dungeon') && `+${stat(hero, 'dungeon')}% dungeon`,
    stat(hero, 'light') && `+${stat(hero, 'light')}% light vs Shadow`,
  ].filter(Boolean);
  if (!parts.length) return null;
  return <div className="small muted bonus-summary">All bonuses (skills, talents, gear, sets): {parts.join(' · ')}</div>;
}


// =============== ASCENSION ===============
export function AscendCard() {
  const hero = useStore((s) => s.hero);
  const ascend = useStore((s) => s.ascend);
  const n = hero.ascensions ?? 0;
  if (hero.level < ASCEND_LEVEL && !n) {
    if (hero.level < 100) return null;
    return (
      <div className="card ascend-card dim">
        <b>🌟 Ascension at level {ASCEND_LEVEL}</b>
        <div className="small muted">Restart at level 1 with permanent +10% XP, +5% gold and +3 talent points each time. Keep your gear and gold.</div>
        <Bar value={hero.level} max={ASCEND_LEVEL} color="linear-gradient(90deg,#fbbf24,#f472b6)" height={6} />
      </div>
    );
  }
  return (
    <div className="card ascend-card">
      <div className="row between">
        <b>🌟 Ascension {n > 0 && `· ${'★'.repeat(Math.min(n, 10))}${n > 10 ? `×${n}` : ''}`}</b>
        {hero.level >= ASCEND_LEVEL && (
          <button className="btn tiny primary" onClick={() => confirm('Ascend? You go back to level 1 and your talents reset, but you keep gear, gold and stats, and gain permanent bonuses.') && ascend()}>
            Ascend
          </button>
        )}
      </div>
      <div className="small muted">
        {n > 0 ? `Permanent: +${10 * n}% XP, +${5 * n}% gold, +${3 * n} talent points.` : ''}
        {hero.level >= ASCEND_LEVEL ? ' You can ascend for permanent power now, or keep climbing toward level 200 first.' : ` Next ascension at level ${ASCEND_LEVEL}.`}
      </div>
    </div>
  );
}
