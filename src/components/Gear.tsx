// Equipment, bag, item details, loadouts, transmog and the collection book.
import { useState } from 'react';
import { useStore } from '../store';
import type { EquipSlot, Hero, Slot } from '../types';
import { BOSSES, EQUIP_SLOTS, bossAt, gearColor, instItem, itemPower, itemSlotOf, legendaryItem, lookItem, looksFor, slotsFor, wornFor, type Item } from '../game';
import { MAX_PLUS, RARITIES, RARITY, SETS, affixText, implicitOf, salvageValue, setById, upgradeCost, weaponKind, type GearInst, type GearSet, type Rarity } from '../gear';
import { UNIQUES, UNIQUE_COLOR, uniqueById, uniquesIn } from '../uniques';
import { CHESTS } from '../bounties';
import { ZONES } from '../world';
import { SET_PAGE_NEED, codexClaimable, codexGoals, codexSets, codexTotal, legsFound, setPiecesFound, uniquesFound } from '../codex';
import { haptic } from '../native';
import { Avatar } from './Avatar';
import { Bar, Chips, Sheet } from './ui';
import { BonusSummary } from './Progression';

const statStr = (it: Item) =>
  Object.entries(it.stats)
    .map(([k, v]) => `+${v} ${k}`)
    .join(' ');
const NONE: string[] = [];

/** name + icon of a worn slot (the second ring is "Ring II") */
function slotLabel(s: EquipSlot, cls: Hero['cls']) {
  const info = slotsFor(cls).find((x) => x.slot === itemSlotOf(s))!;
  return { name: s === 'ring2' ? `${info.name} II` : s === 'ring' ? `${info.name} I` : info.name, icon: info.icon };
}
const wornSlotOf = (h: Hero, uid: string) => (Object.keys(h.equipped) as EquipSlot[]).find((k) => h.equipped[k] === uid);

export const useCodexAlerts = () => useStore((s) => codexClaimable(s.hero).length);

/** sets you're wearing pieces of, with how many */
function activeSets(h: Hero): [GearSet, number][] {
  const counts = new Map<string, number>();
  for (const u of Object.values(h.equipped)) {
    const g = h.inventory?.find((x) => x.uid === u);
    if (g?.set) counts.set(g.set, (counts.get(g.set) ?? 0) + 1);
  }
  return [...counts].map(([id, n]) => [setById(id)!, n] as [GearSet, number]).filter(([s]) => s);
}

// =============== EQUIPMENT CARD ===============
export function EquipmentCard({ onArmory }: { onArmory: () => void }) {
  const hero = useStore((s) => s.hero);
  const [bag, setBag] = useState<Slot | 'all' | null>(() => (import.meta.env.DEV && location.hash.includes('bag') ? 'all' : null));
  const [detail, setDetail] = useState<string | null>(null);
  const [sheet, setSheet] = useState<'loadouts' | 'looks' | 'codex' | null>(() => (import.meta.env.DEV ? ((location.hash.match(/gear=(\w+)/)?.[1] as 'codex') ?? null) : null));
  const claim = useCodexAlerts();
  const inv = hero.inventory ?? [];
  const newCount = inv.filter((g) => g.at && Date.now() - g.at < 86400_000 && !Object.values(hero.equipped).includes(g.uid)).length;
  const sets = activeSets(hero);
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
        {EQUIP_SLOTS.map((s) => {
          const g = inv.find((x) => x.uid === hero.equipped[s]);
          const it = g && instItem(g, hero.cls);
          const lab = slotLabel(s, hero.cls);
          const slot = itemSlotOf(s);
          const better = inv.some((x) => x.slot === slot && !Object.values(hero.equipped).includes(x.uid) && itemPower(instItem(x, hero.cls)) > itemPower(it));
          return (
            <button
              key={s}
              className={`equip-slot ${g ? '' : 'empty'}`}
              style={g ? { borderColor: gearColor(g), boxShadow: g.uq || RARITIES.indexOf(g.rarity) >= 3 ? `0 0 12px ${gearColor(g)}55` : undefined } : undefined}
              onClick={() => (g ? setDetail(g.uid) : setBag(slot))}
            >
              <span className="equip-icon" style={{ color: it?.color }}>
                {g?.uq ? uniqueById(g.uq)!.icon : lab.icon}
              </span>
              <span className="small" style={{ color: g ? gearColor(g) : undefined }}>
                {it ? it.name : `No ${lab.name.toLowerCase()}`}
              </span>
              {it && <span className="tiny-stats">{statStr(it)}</span>}
              {better && <span className="slot-better" title="Something stronger is in your bag">▲</span>}
            </button>
          );
        })}
      </div>
      <div className="gear-tools">
        <button className="btn tiny" onClick={() => setSheet('loadouts')}>
          🎽 Loadouts
        </button>
        <button className="btn tiny" onClick={() => setSheet('looks')}>
          🪞 Looks
        </button>
        <button className="btn tiny" onClick={() => setSheet('codex')}>
          📖 Collection {claim > 0 && <i className="badge">{claim}</i>}
        </button>
      </div>
      <div className="row between small">
        <span>💎 {hero.shards ?? 0} shards</span>
        <span className="muted">📖 {codexTotal(hero)} found</span>
      </div>
      {sets.map(([set, n]) => (
        <div key={set.id} className="set-bonuses">
          <div className="small">
            <b>
              {set.emoji ?? '◆'} {set.name}
            </b>{' '}
            <span className="muted">
              {n}/{SET_PAGE_NEED}
            </span>
          </div>
          {set.bonuses.map((b) => (
            <div key={b.pieces} className={`small ${n >= b.pieces ? 'on' : 'muted'}`}>
              ({b.pieces}) {b.text}
            </div>
          ))}
        </div>
      ))}
      <BonusSummary />
      {bag && <BagSheet initial={bag} onClose={() => setBag(null)} onPick={setDetail} />}
      {detail && <ItemSheet uid={detail} onClose={() => setDetail(null)} />}
      {sheet === 'loadouts' && <LoadoutsSheet onClose={() => setSheet(null)} />}
      {sheet === 'looks' && <LooksSheet onClose={() => setSheet(null)} />}
      {sheet === 'codex' && <CodexSheet onClose={() => setSheet(null)} />}
    </div>
  );
}

// =============== BAG ===============
function BagSheet({ initial, onClose, onPick }: { initial: Slot | 'all'; onClose: () => void; onPick: (uid: string) => void }) {
  const hero = useStore((s) => s.hero);
  const locks = useStore((s) => s.gearLocks) ?? NONE;
  const { salvageGear } = useStore.getState();
  const [slot, setSlot] = useState<Slot | 'all'>(initial);
  const eq = new Set(Object.values(hero.equipped));
  const items = (hero.inventory ?? [])
    .filter((g) => slot === 'all' || g.slot === slot)
    .sort((a, b) => Number(eq.has(b.uid)) - Number(eq.has(a.uid)) || Number(!!b.uq) - Number(!!a.uq) || RARITIES.indexOf(b.rarity) - RARITIES.indexOf(a.rarity) || b.tier + b.plus - (a.tier + a.plus));
  const junk = (r: Rarity) => (hero.inventory ?? []).filter((g) => !eq.has(g.uid) && !locks.includes(g.uid) && !g.uq && !g.set && RARITIES.indexOf(g.rarity) <= RARITIES.indexOf(r)).map((g) => g.uid);
  const junkC = junk('common');
  const junkU = junk('uncommon');
  return (
    <Sheet open onClose={onClose} title={`🎒 Bag (${hero.inventory?.length ?? 0}/60)`}>
      <Chips options={[{ value: 'all' as Slot | 'all', label: 'All' }, ...slotsFor(hero.cls).map((s) => ({ value: s.slot as Slot | 'all', label: s.icon }))]} value={slot} onChange={setSlot} />
      {items.length === 0 && <p className="muted">Nothing here yet. Loot drops from quests, habits, deeds, adventures, chests and bosses.</p>}
      <div className="shop-list">
        {items.map((g) => {
          const it = instItem(g, hero.cls);
          const cur = wornFor(hero, g.slot);
          const diff = itemPower(it) - itemPower(cur && instItem(cur, hero.cls));
          const isNew = g.at && Date.now() - g.at < 86400_000 && !eq.has(g.uid);
          const set = setById(g.set);
          return (
            <button key={g.uid} className={`shop-item gear-row ${eq.has(g.uid) ? 'sel' : ''}`} style={{ ['--rc' as string]: gearColor(g) }} onClick={() => onPick(g.uid)}>
              <span className="swatch" style={{ background: it.color, borderColor: gearColor(g) }}>
                {g.uq && uniqueById(g.uq)!.icon}
              </span>
              <div className="grow">
                <b style={{ color: gearColor(g) }}>
                  {locks.includes(g.uid) && '🔒 '}
                  {it.name}
                </b>
                <div className="small muted">
                  {statStr(it)}
                  {g.uq ? ' · ★ Unique' : g.affixes.length > 0 && ` · ${g.affixes.length} bonus${g.affixes.length > 1 ? 'es' : ''}`}
                  {set && ` · ${set.emoji ?? '◆'} set`}
                </div>
              </div>
              {eq.has(g.uid) ? (
                <span className="pill green">Worn</span>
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
      <p className="small muted">
        Clear upgrades are equipped for you automatically. When the bag is full, your weakest spare item is salvaged to make room. Worn, 🔒 locked, set and unique items are never bulk-salvaged.
      </p>
    </Sheet>
  );
}

// =============== ITEM ===============
function ItemSheet({ uid, onClose }: { uid: string; onClose: () => void }) {
  const hero = useStore((s) => s.hero);
  const locks = useStore((s) => s.gearLocks) ?? NONE;
  const { equip, upgradeGear, salvageGear, toggleLock, reforge } = useStore.getState();
  const g = hero.inventory?.find((x) => x.uid === uid);
  if (!g) return null;
  const it = instItem(g, hero.cls);
  const wornAt = wornSlotOf(hero, g.uid);
  const cur = wornFor(hero, g.slot);
  const curIt = cur && !wornAt ? instItem(cur, hero.cls) : undefined;
  const cost = upgradeCost(g);
  const set = setById(g.set);
  const setN = set ? activeSets(hero).find(([s]) => s.id === set.id)?.[1] ?? 0 : 0;
  const u = uniqueById(g.uq);
  const locked = locks.includes(g.uid);
  const canUp = g.plus < MAX_PLUS;
  const color = gearColor(g);
  const label = slotsFor(hero.cls).find((s) => s.slot === g.slot)!.name;
  return (
    <Sheet open onClose={onClose} title=" ">
      <div className={`item-hero r-${g.rarity}`} style={{ ['--rc' as string]: color }}>
        <div className="small upper" style={{ color }}>
          {u ? '★ Unique' : RARITY[g.rarity].name} · {label}
          {g.plus > 0 && ` · +${g.plus}`}
        </div>
        <div className="item-name" style={{ color }}>
          {u && <span className="item-icon">{u.icon} </span>}
          {it.name}
        </div>
        {u && <div className="small item-flavor">“{u.flavor}”</div>}
        <div className="item-stats">{statStr(it)}</div>
        {curIt && (
          <div className="small muted">
            vs worn {curIt.name}: {statStr(curIt)}
          </div>
        )}
        {g.slot === 'weapon' && g.leg === undefined && !u && (
          <div className="affix implicit">
            {weaponKind(hero.cls, g.wk).icon} {weaponKind(hero.cls, g.wk).name}: {affixText(implicitOf(g, hero.cls)!, g.plus)}
          </div>
        )}
        {u?.fx.map((a, i) => (
          <div key={`u${i}`} className="affix unique">
            ★ {affixText(a, g.plus)}
          </div>
        ))}
        {g.affixes.map((a, i) => (
          <div key={i} className="affix">
            ✦ {affixText(a, g.plus)}
          </div>
        ))}
        {set && (
          <div className="affix set">
            {set.emoji ?? '◆'} {set.name} ({setN}/{SET_PAGE_NEED} worn)
            {set.bonuses.map((b) => (
              <div key={b.pieces} className={`small ${setN >= b.pieces ? '' : 'muted'}`}>
                ({b.pieces}) {b.text}
              </div>
            ))}
          </div>
        )}
        {canUp && <Bar value={g.plus} max={MAX_PLUS} color={color} height={4} />}
      </div>
      <div className="item-actions">
        {wornAt ? (
          <button className="btn ghost" onClick={() => (equip(wornAt, undefined), onClose())}>
            Unequip
          </button>
        ) : g.slot === 'ring' ? (
          <div className="row gap">
            {(['ring', 'ring2'] as EquipSlot[]).map((s) => {
              const on = hero.inventory?.find((x) => x.uid === hero.equipped[s]);
              return (
                <button key={s} className="btn primary grow" onClick={() => (equip(s, g.uid), haptic.tap(), onClose())}>
                  {s === 'ring' ? 'Ring I' : 'Ring II'}
                  {on ? <small> (replaces {instItem(on, hero.cls).name})</small> : <small> (empty)</small>}
                </button>
              );
            })}
          </div>
        ) : (
          <button className="btn primary" onClick={() => (equip(g.slot, g.uid), haptic.tap(), onClose())}>
            Equip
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
          {(hero.pouch?.reroll ?? 0) > 0 && g.affixes.length > 0 && (
            <button className="btn tiny ghost" onClick={() => (reforge(g.uid), haptic.good())}>
              📜 Reforge ({hero.pouch!.reroll})
            </button>
          )}
          {!wornAt && !locked && (
            <button className="btn tiny ghost danger-text" onClick={() => confirm(`Salvage ${it.name} for ${salvageValue(g)} shards?`) && (salvageGear([g.uid]), onClose())}>
              ♻️ Salvage ({salvageValue(g)}💎)
            </button>
          )}
        </div>
        <p className="small muted">
          Upgrades add +10% stats and +8% to bonuses per level. 🔒 Locked gear is never swapped out automatically. You have {hero.shards ?? 0} 💎 and {hero.gold} 🪙.
        </p>
      </div>
    </Sheet>
  );
}

// =============== LOADOUTS ===============
function LoadoutsSheet({ onClose }: { onClose: () => void }) {
  const hero = useStore((s) => s.hero);
  const { saveLoadout, applyLoadout, deleteLoadout } = useStore.getState();
  const [name, setName] = useState('');
  const list = hero.loadouts ?? [];
  const same = (eq: Hero['equipped']) => EQUIP_SLOTS.every((s) => (eq[s] ?? '') === (hero.equipped[s] ?? ''));
  return (
    <Sheet open onClose={onClose} title="🎽 Loadouts">
      <p className="small muted">Save gear setups and swap between them in one tap, e.g. a boss-fighting kit, a dungeon kit or an XP kit.</p>
      {list.length === 0 && <p className="muted">No loadouts yet.</p>}
      <div className="shop-list">
        {list.map((lo, i) => {
          const pieces = Object.values(lo.eq).filter(Boolean).length;
          const missing = Object.values(lo.eq).filter((v) => v && !hero.inventory?.some((g) => g.uid === v)).length;
          const active = same(lo.eq);
          return (
            <div key={i} className={`shop-item ${active ? 'sel' : ''}`}>
              <div className="grow">
                <b>{lo.name}</b>
                <div className="small muted">
                  {pieces} pieces{missing ? ` · ${missing} missing` : ''}
                  {active && ' · wearing now'}
                </div>
              </div>
              <div className="row gap">
                {!active && (
                  <button className="btn tiny primary" onClick={() => (applyLoadout(i), haptic.good())}>
                    Wear
                  </button>
                )}
                <button className="btn tiny ghost" onClick={() => confirm(`Overwrite "${lo.name}" with what you're wearing now?`) && saveLoadout(lo.name, i)}>
                  Update
                </button>
                <button className="btn tiny ghost danger-text" onClick={() => confirm(`Delete "${lo.name}"?`) && deleteLoadout(i)}>
                  ✕
                </button>
              </div>
            </div>
          );
        })}
      </div>
      {list.length < 6 && (
        <div className="row gap">
          <input className="grow" placeholder="Name, e.g. Boss fight" value={name} onChange={(e) => setName(e.target.value)} />
          <button className="btn primary" onClick={() => (saveLoadout(name), setName(''), haptic.good())}>
            Save current
          </button>
        </div>
      )}
    </Sheet>
  );
}

// =============== LOOKS (TRANSMOG) ===============
const LOOK_SLOTS: Slot[] = ['weapon', 'helmet', 'armor', 'shield', 'boots', 'cape', 'gloves', 'belt', 'amulet'];
function LooksSheet({ onClose }: { onClose: () => void }) {
  const hero = useStore((s) => s.hero);
  const setMog = useStore((s) => s.setMog);
  const [slot, setSlot] = useState<Slot>('weapon');
  const looks = looksFor(hero, slot);
  const cur = hero.mog?.[slot];
  const worn = hero.inventory?.find((g) => g.uid === hero.equipped[slot]);
  return (
    <Sheet open onClose={onClose} title="🪞 Looks">
      <div className="shop-preview">
        <Avatar hero={hero} size={120} />
        <p className="small muted">Wear the look of anything you've found while keeping your best gear's stats. Only shows on slots where you're wearing something.</p>
      </div>
      <Chips options={LOOK_SLOTS.map((s) => ({ value: s, label: slotsFor(hero.cls).find((x) => x.slot === s)!.icon }))} value={slot} onChange={setSlot} />
      {!worn && <p className="small muted">Equip something in this slot to show a look.</p>}
      <div className="look-grid">
        <button className={`look ${!cur ? 'on' : ''}`} onClick={() => setMog(slot, undefined)}>
          <span className="swatch" style={{ background: worn ? instItem(worn, hero.cls).color : 'transparent' }} />
          <span className="small">Your gear</span>
        </button>
        {looks.map((k) => {
          const it = lookItem(k, hero.cls)!;
          return (
            <button key={k} className={`look ${cur === k ? 'on' : ''}`} onClick={() => (setMog(slot, k), haptic.tap())}>
              <span className="swatch" style={{ background: it.color, borderColor: it.trim, boxShadow: it.glow ? `0 0 8px ${it.glow}` : undefined }} />
              <span className="small">{it.name}</span>
            </button>
          );
        })}
      </div>
      {looks.length === 0 && <p className="small muted">Looks unlock as you find gear for this slot.</p>}
    </Sheet>
  );
}

// =============== COLLECTION BOOK ===============
function CodexSheet({ onClose }: { onClose: () => void }) {
  const hero = useStore((s) => s.hero);
  const claim = useStore((s) => s.claimCodex);
  const [tab, setTab] = useState<'rewards' | 'sets' | 'uniques' | 'legends'>(() => (import.meta.env.DEV ? ((location.hash.match(/ctab=(\w+)/)?.[1] as 'sets') ?? 'rewards') : 'rewards'));
  const found = new Set(hero.found ?? []);
  const claimed = new Set(hero.codexClaimed ?? []);
  const goals = codexGoals(hero);
  const ready = goals.filter((g) => g.have >= g.need && !claimed.has(g.key));
  return (
    <Sheet open onClose={onClose} title="📖 Collection">
      <div className="codex-head small">
        <span>★ {uniquesFound(hero)}/{UNIQUES.length} uniques</span>
        <span>👑 {legsFound(hero)}/{BOSSES.length} legendaries</span>
        <span>◆ {codexSets(hero).filter((s) => setPiecesFound(hero, s.id).size >= SET_PAGE_NEED).length}/{codexSets(hero).length} sets</span>
      </div>
      <Chips
        options={[
          { value: 'rewards' as const, label: `🎁 Rewards${ready.length ? ` (${ready.length})` : ''}` },
          { value: 'sets' as const, label: '◆ Sets' },
          { value: 'uniques' as const, label: '★ Uniques' },
          { value: 'legends' as const, label: '👑 Legends' },
        ]}
        value={tab}
        onChange={setTab}
      />
      {tab === 'rewards' && (
        <div className="shop-list">
          {[...goals]
            .sort((a, b) => Number(claimed.has(a.key)) - Number(claimed.has(b.key)) || b.have / b.need - a.have / a.need)
            .map((g) => {
              const done = claimed.has(g.key);
              const can = g.have >= g.need && !done;
              return (
                <div key={g.key} className={`shop-item codex-goal ${done ? 'locked' : ''}`}>
                  <div className="grow">
                    <b>{g.label}</b>
                    <Bar value={g.have} max={g.need} color={can ? '#4ade80' : '#a78bfa'} height={5} />
                    <div className="small muted">
                      {g.have}/{g.need} · {CHESTS[g.chest].emoji} {CHESTS[g.chest].name} + {g.gold} 🪙
                    </div>
                  </div>
                  {done ? (
                    <span className="pill">✓</span>
                  ) : (
                    <button className={`btn tiny ${can ? 'primary' : ''}`} disabled={!can} onClick={() => (claim(g.key), haptic.good())}>
                      Claim
                    </button>
                  )}
                </div>
              );
            })}
        </div>
      )}
      {tab === 'sets' &&
        codexSets(hero).map((s) => {
          const have = setPiecesFound(hero, s.id);
          const z = s.zone !== undefined ? ZONES[s.zone] : undefined;
          return (
            <div key={s.id} className="codex-set">
              <div className="row between">
                <b>
                  {s.emoji ?? '◆'} {s.name}
                </b>
                <span className="small muted">{z ? `${z.emoji} ${z.name}` : 'Class set · anywhere'}</span>
              </div>
              <div className="codex-slots">
                {slotsFor(hero.cls).map((x) => (
                  <span key={x.slot} className={`codex-slot ${have.has(x.slot) ? 'on' : ''}`} title={x.name}>
                    {x.icon}
                  </span>
                ))}
              </div>
              {s.bonuses.map((b) => (
                <div key={b.pieces} className="small muted">
                  ({b.pieces}) {b.text}
                </div>
              ))}
              <div className="small muted">
                {have.size}/{SET_PAGE_NEED} different pieces found · rare+ drops {z ? `while you're in ${z.name}` : 'anywhere'}
              </div>
            </div>
          );
        })}
      {tab === 'uniques' &&
        ZONES.map((z) => (
          <div key={z.id} className="codex-zone">
            <div className="small upper muted">
              {z.emoji} {z.name} · Lv {z.level}+
            </div>
            {uniquesIn(z.id).map((u) => {
              const got = found.has(`uq:${u.id}`);
              const label = slotsFor(hero.cls).find((x) => x.slot === u.slot)!.name;
              return (
                <div key={u.id} className={`codex-item ${got ? 'on' : ''}`}>
                  <span className="codex-icon" style={got ? { borderColor: u.color, boxShadow: `0 0 10px ${u.color}66` } : undefined}>
                    {got ? u.icon : '❔'}
                  </span>
                  <div className="grow">
                    <b style={{ color: got ? UNIQUE_COLOR : undefined }}>{got ? u.name : `Unknown ${label.toLowerCase()}`}</b>
                    <div className="small muted">{u.fx.map((a) => affixText(a)).join(' · ')}</div>
                  </div>
                </div>
              );
            })}
          </div>
        ))}
      {tab === 'legends' && (
        <div className="shop-list">
          {BOSSES.map((b, i) => {
            const got = found.has(`leg:${i}`);
            const it = legendaryItem(i, hero.cls);
            return (
              <div key={i} className={`codex-item ${got ? 'on' : ''}`}>
                <span className="codex-icon" style={got ? { borderColor: b.color, boxShadow: `0 0 10px ${b.color}66` } : undefined}>
                  {got ? b.icon : '❔'}
                </span>
                <div className="grow">
                  <b style={{ color: got ? RARITY.legendary.color : undefined }}>{got ? it.name : '???'}</b>
                  <div className="small muted">
                    {got ? statStr(it) : `Defeat ${i <= hero.bossIndex ? bossAt(i).name : `story boss #${i + 1}`}`} · {b.zone}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
      <p className="small muted">Uniques drop only in their home zone, from epic-or-better loot, dungeon bosses and epic chests. Set pieces drop from rare-or-better loot in their zone.</p>
    </Sheet>
  );
}
