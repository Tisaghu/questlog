// Talents, adventures, gear bag / upgrades / sets, ascension.
import { useState } from 'react';
import { useStore } from '../store';
import type { Slot } from '../types';
import { MAX_LEVEL, instItem, slotsFor, type Item } from '../game';
import { MAX_PLUS, RARITIES, RARITY, affixText, salvageValue, setFor, upgradeCost, type GearInst, type Rarity } from '../gear';
import { ADV_SIZE, REROLL_COST, makeBoard } from '../adventures';
import { RESPEC_COST, fxText, specsFor, spentIn, spentTotal, talentPoints, TALENT_EVERY } from '../talents';
import { stat, bonusesFor } from '../effects';
import { classInfo } from '../classes';
import { haptic } from '../native';
import { dayKey } from '../time';
import { Bar, Chips, Sheet } from './ui';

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
          <button className="btn tiny ghost" onClick={() => confirm(`Reset all talents for ${RESPEC_COST} gold?`) && respecTalents()}>
            🔄 Reset ({RESPEC_COST}🪙)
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
  return (
    <>
      {a ? (
        <button className="card adv-card" onClick={() => setOpen(true)}>
          <div className="small upper muted">
            Adventure · {a.def.zoneName} · {ADV_SIZE[a.def.size].label}
          </div>
          <div className="boss-row">
            <span className="boss-icon">{a.def.emoji}</span>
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
          <div className="small muted">Every quest, habit, good thing and good minute you track slays monsters.</div>
        </button>
      ) : (
        <button className="card adv-card empty" onClick={() => setOpen(true)}>
          <span className="adv-cta-icon">🗺️</span>
          <div className="grow">
            <b>Choose an adventure</b>
            <div className="small muted">Hunt monsters alongside the boss for XP, gold and guaranteed loot.</div>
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
        One adventure at a time. Monsters fall as you do good things: bigger actions slay more. New offers every day; zones unlock as you beat bosses.
      </p>
      {offers.map((o) => (
        <div key={o.id} className={`adv-offer size-${o.size}`}>
          <span className="adv-emoji">{o.emoji}</span>
          <div className="grow">
            <div className="small upper muted">
              {ADV_SIZE[o.size].label} · {o.zoneName} · {ADV_SIZE[o.size].blurb}
            </div>
            <b>
              Slay {o.count} {o.mob}
            </b>
            <div className="small">
              ⭐ {o.xp} XP · 🪙 {o.gold} · 🎁 <b style={{ color: RARITY[o.floor].color }}>{RARITY[o.floor].name}+</b>
            </div>
          </div>
          <button className="btn tiny primary" disabled={!!a} onClick={() => (startAdventure(o), haptic.good(), onClose())}>
            Start
          </button>
        </div>
      ))}
      <button className="btn ghost" onClick={rerollAdventures}>
        🎲 New offers ({REROLL_COST}🪙)
      </button>
    </Sheet>
  );
}

// =============== EQUIPMENT / BAG ===============
export function EquipmentCard({ onArmory }: { onArmory: () => void }) {
  const hero = useStore((s) => s.hero);
  const [bag, setBag] = useState<Slot | 'all' | null>(() => (import.meta.env.DEV && location.hash.includes('bag') ? 'all' : null));
  const [detail, setDetail] = useState<string | null>(null);
  const set = setFor(hero.cls);
  const setCount = set ? Object.values(hero.equipped).filter((u) => hero.inventory?.find((g) => g.uid === u)?.set === set.id).length : 0;
  const inv = hero.inventory ?? [];
  const newCount = inv.filter((g) => g.at && Date.now() - g.at < 86400_000 && !Object.values(hero.equipped).includes(g.uid)).length;
  return (
    <div className="card">
      <div className="row between">
        <h3>Equipment</h3>
        <div className="row gap">
          <button className="btn tiny" onClick={() => setBag('all')}>
            🎒 Bag {inv.length}
            {newCount > 0 && <span className="new-dot">{newCount}</span>}
          </button>
          <button className="btn tiny primary" onClick={onArmory}>
            🛒 Armory
          </button>
        </div>
      </div>
      <div className="equip-grid">
        {slotsFor(hero.cls).map((s) => {
          const g = inv.find((x) => x.uid === hero.equipped[s.slot]);
          const it = g && instItem(g, hero.cls);
          return (
            <button
              key={s.slot}
              className="equip-slot"
              style={g ? { borderColor: RARITY[g.rarity].color, boxShadow: RARITIES.indexOf(g.rarity) >= 3 ? `0 0 12px ${RARITY[g.rarity].color}55` : undefined } : undefined}
              onClick={() => (g ? setDetail(g.uid) : setBag(s.slot))}
            >
              <span className="equip-icon" style={{ color: it?.color }}>
                {s.icon}
              </span>
              <span className="small" style={{ color: g ? RARITY[g.rarity].color : undefined }}>
                {it ? it.name : `No ${s.name.toLowerCase()}`}
              </span>
              {it && <span className="tiny-stats">{statStr(it)}</span>}
            </button>
          );
        })}
      </div>
      <div className="row between small">
        <span>💎 {hero.shards ?? 0} shards</span>
        {set && (
          <span className={setCount ? '' : 'muted'}>
            {set.name}: {setCount}/6
          </span>
        )}
      </div>
      {set && setCount > 0 && (
        <div className="set-bonuses">
          {set.bonuses.map((b) => (
            <div key={b.pieces} className={`small ${setCount >= b.pieces ? 'on' : 'muted'}`}>
              ({b.pieces}) {b.text}
            </div>
          ))}
        </div>
      )}
      <BonusSummary />
      {bag && <BagSheet initial={bag} onClose={() => setBag(null)} onPick={setDetail} />}
      {detail && <ItemSheet uid={detail} onClose={() => setDetail(null)} />}
    </div>
  );
}

function BonusSummary() {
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
  ].filter(Boolean);
  if (!parts.length) return null;
  return <div className="small muted bonus-summary">All bonuses (skills, talents, gear, sets): {parts.join(' · ')}</div>;
}

function BagSheet({ initial, onClose, onPick }: { initial: Slot | 'all'; onClose: () => void; onPick: (uid: string) => void }) {
  const hero = useStore((s) => s.hero);
  const locks = useStore((s) => s.gearLocks);
  const { salvageGear } = useStore.getState();
  const [slot, setSlot] = useState<Slot | 'all'>(initial);
  const eq = new Set(Object.values(hero.equipped));
  const items = (hero.inventory ?? [])
    .filter((g) => slot === 'all' || g.slot === slot)
    .sort((a, b) => Number(eq.has(b.uid)) - Number(eq.has(a.uid)) || RARITIES.indexOf(b.rarity) - RARITIES.indexOf(a.rarity) || b.tier + b.plus - (a.tier + a.plus));
  const junk = (r: Rarity) => (hero.inventory ?? []).filter((g) => !eq.has(g.uid) && !locks?.includes(g.uid) && RARITIES.indexOf(g.rarity) <= RARITIES.indexOf(r)).map((g) => g.uid);
  const junkC = junk('common');
  const junkU = junk('uncommon');
  return (
    <Sheet open onClose={onClose} title={`🎒 Bag (${hero.inventory?.length ?? 0}/60)`}>
      <Chips options={[{ value: 'all' as Slot | 'all', label: 'All' }, ...slotsFor(hero.cls).map((s) => ({ value: s.slot as Slot | 'all', label: s.icon }))]} value={slot} onChange={setSlot} />
      {items.length === 0 && <p className="muted">Nothing here yet. Loot drops from quests, habits, good things, adventures and bosses.</p>}
      <div className="shop-list">
        {items.map((g) => {
          const it = instItem(g, hero.cls);
          const cur = hero.inventory?.find((x) => x.uid === hero.equipped[g.slot]);
          const diff = statSum(it) - statSum(cur && instItem(cur, hero.cls));
          const isNew = g.at && Date.now() - g.at < 86400_000 && !eq.has(g.uid);
          return (
            <button key={g.uid} className={`shop-item gear-row ${eq.has(g.uid) ? 'sel' : ''}`} style={{ ['--rc' as string]: RARITY[g.rarity].color }} onClick={() => onPick(g.uid)}>
              <span className="swatch" style={{ background: it.color, borderColor: RARITY[g.rarity].color }} />
              <div className="grow">
                <b style={{ color: RARITY[g.rarity].color }}>
                  {locks?.includes(g.uid) && '🔒 '}
                  {it.name}
                </b>
                <div className="small muted">
                  {statStr(it)}
                  {g.affixes.length > 0 && ` · ${g.affixes.length} bonus${g.affixes.length > 1 ? 'es' : ''}`}
                </div>
              </div>
              {eq.has(g.uid) ? (
                <span className="pill">Worn</span>
              ) : isNew ? (
                <span className="pill gold">New</span>
              ) : diff !== 0 ? (
                <span className={`small ${diff > 0 ? 'good' : 'bad'}`}>
                  {diff > 0 ? '▲' : '▼'}
                  {Math.abs(diff)}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>
      <div className="row gap wrap">
        {junkC.length > 0 && (
          <button className="btn tiny ghost" onClick={() => confirm(`Salvage ${junkC.length} unused common item(s)?`) && salvageGear(junkC)}>
            ♻️ Salvage commons ({junkC.length})
          </button>
        )}
        {junkU.length > junkC.length && (
          <button className="btn tiny ghost" onClick={() => confirm(`Salvage ${junkU.length} unused common + uncommon item(s)?`) && salvageGear(junkU)}>
            ♻️ Salvage commons + uncommons ({junkU.length})
          </button>
        )}
      </div>
      <p className="small muted">Worn and 🔒 locked items are never salvaged. Shards 💎 upgrade gear.</p>
    </Sheet>
  );
}

function ItemSheet({ uid, onClose }: { uid: string; onClose: () => void }) {
  const hero = useStore((s) => s.hero);
  const locks = useStore((s) => s.gearLocks);
  const { equip, upgradeGear, salvageGear, toggleLock } = useStore.getState();
  const g = hero.inventory?.find((x) => x.uid === uid);
  if (!g) return null;
  const it = instItem(g, hero.cls);
  const worn = hero.equipped[g.slot] === g.uid;
  const cur = hero.inventory?.find((x) => x.uid === hero.equipped[g.slot]);
  const curIt = cur && !worn ? instItem(cur, hero.cls) : undefined;
  const cost = upgradeCost(g);
  const set = setFor(hero.cls);
  const locked = locks?.includes(g.uid);
  const canUp = g.plus < MAX_PLUS;
  return (
    <Sheet open onClose={onClose} title=" ">
      <div className={`item-hero r-${g.rarity}`} style={{ ['--rc' as string]: RARITY[g.rarity].color }}>
        <div className="small upper" style={{ color: RARITY[g.rarity].color }}>
          {RARITY[g.rarity].name} · {slotsFor(hero.cls).find((s) => s.slot === g.slot)!.name}
          {g.plus > 0 && ` · +${g.plus}`}
        </div>
        <div className="item-name" style={{ color: RARITY[g.rarity].color }}>
          {it.name}
        </div>
        <div className="item-stats">{statStr(it)}</div>
        {curIt && (
          <div className="small muted">
            vs worn {curIt.name}: {statStr(curIt)}
          </div>
        )}
        {g.affixes.map((a, i) => (
          <div key={i} className="affix">
            ✦ {affixText(a, g.plus)}
          </div>
        ))}
        {g.set && set && g.set === set.id && <div className="affix set">◆ Part of {set.name}</div>}
        {canUp && <Bar value={g.plus} max={MAX_PLUS} color={RARITY[g.rarity].color} height={4} />}
      </div>
      <div className="item-actions">
        {!worn ? (
          <button className="btn primary" onClick={() => (equip(g.slot, g.uid), haptic.tap(), onClose())}>
            Equip
          </button>
        ) : (
          <button className="btn ghost" onClick={() => (equip(g.slot, undefined), onClose())}>
            Unequip
          </button>
        )}
        {canUp ? (
          <button className="btn" onClick={() => (upgradeGear(g.uid), haptic.good())}>
            ⚒️ Upgrade to +{g.plus + 1} · {cost.gold}🪙 {cost.shards}💎
          </button>
        ) : (
          <span className="pill gold">Max +{MAX_PLUS}</span>
        )}
        <div className="row gap">
          <button className="btn tiny ghost" onClick={() => toggleLock(g.uid)}>
            {locked ? '🔓 Unlock' : '🔒 Lock'}
          </button>
          {!worn && !locked && (
            <button className="btn tiny ghost danger-text" onClick={() => confirm(`Salvage ${it.name} for ${salvageValue(g)} shards?`) && (salvageGear([g.uid]), onClose())}>
              ♻️ Salvage ({salvageValue(g)}💎)
            </button>
          )}
        </div>
        <p className="small muted">Upgrades add +10% stats and +8% to bonuses per level. You have {hero.shards ?? 0} 💎 and {hero.gold} 🪙.</p>
      </div>
    </Sheet>
  );
}

// =============== ASCENSION ===============
export function AscendCard() {
  const hero = useStore((s) => s.hero);
  const ascend = useStore((s) => s.ascend);
  const n = hero.ascensions ?? 0;
  if (hero.level < MAX_LEVEL && !n) {
    if (hero.level < 100) return null;
    return (
      <div className="card ascend-card dim">
        <b>🌟 Ascension at level {MAX_LEVEL}</b>
        <div className="small muted">Restart at level 1 with permanent +10% XP, +5% gold and +3 talent points each time. Keep your gear and gold.</div>
        <Bar value={hero.level} max={MAX_LEVEL} color="linear-gradient(90deg,#fbbf24,#f472b6)" height={6} />
      </div>
    );
  }
  return (
    <div className="card ascend-card">
      <div className="row between">
        <b>🌟 Ascension {n > 0 && `· ${'★'.repeat(Math.min(n, 10))}${n > 10 ? `×${n}` : ''}`}</b>
        {hero.level >= MAX_LEVEL && (
          <button className="btn tiny primary" onClick={() => confirm('Ascend? You go back to level 1 and your talents reset, but you keep gear, gold and stats, and gain permanent bonuses.') && ascend()}>
            Ascend
          </button>
        )}
      </div>
      <div className="small muted">
        {n > 0 ? `Permanent: +${10 * n}% XP, +${5 * n}% gold, +${3 * n} talent points.` : ''}
        {hero.level >= MAX_LEVEL ? ' You’ve reached the peak. Ascend for permanent power.' : ` Next ascension at level ${MAX_LEVEL}.`}
      </div>
    </div>
  );
}
