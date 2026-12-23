// Equipment, bag, item details, loadouts, transmog and the collection book.
import { ChestArt } from '../art/ChestArt';
import { useState } from 'react';
import { useStore } from '../store';
import type { EquipSlot, Hero, Slot } from '../types';
import { BOSSES, EQUIP_SLOTS, bossAt, gearColor, gearScore, instItem, itemPower, itemSlotOf, legendaryItem, lookItem, looksFor, outgrownGear, slotsFor, upgradesFor, wornFor, type Item } from '../game';
import { MAX_PLUS, RARITIES, RARITY, SETS, affixText, implicitOf, salvageValue, setById, upgradeCost, weaponKind, type GearInst, type GearSet } from '../gear';
import { UNIQUES, UNIQUE_COLOR, uniqueById, uniquesIn } from '../uniques';
import { CHESTS } from '../bounties';
import { ZONES } from '../world';
import { SET_PAGE_NEED, codexClaimable, codexGoals, codexSets, codexTotal, legsFound, setPiecesFound, uniquesFound } from '../codex';
import { haptic } from '../native';
import { Avatar } from '../art/Avatar';
import { Bar, Chips, Sheet } from './ui';
import { Top } from './Pickers';
import { BonusSummary } from './Progression';
import { SocketRow, LootTableSheet } from './Loot';
import { bossSetName, bossSetSteps, wornSets } from '../bosssets';
import { keyOfLoot, lootById as bdLoot } from '../bossloot';
import { fxText } from '../talents';

function SetInfo({ bd }: { bd?: string }) {
  const hero = useStore((s) => s.hero);
  const l = bdLoot(bd);
  if (!l || l.from.kind === 'rep') return null;
  const key = keyOfLoot(l.id);
  const n = wornSets(hero).get(key) ?? 0;
  return (
    <div className="luck-box">
      <b>
        🧩 {bossSetName(key)} · {n} worn
      </b>
      {bossSetSteps(key).map((st) => (
        <div key={st.pieces} className={`small set-step ${n >= st.pieces ? 'on' : ''}`}>
          <b>{st.pieces} pieces:</b> {st.fx.map((f) => fxText(f)).join(' · ')}
        </div>
      ))}
    </div>
  );
}
import { ALL_LOOT, lootById } from '../bossloot';
import { gemEmoji } from '../gems';
import { townOf } from '../town';
import { LOOT_COUNT, lootFound, zoneLoot } from '../codex';
import { Creature } from '../art/creatures';
import { GearIcon, SlotGhost } from '../art/ItemArt';
import { GemArt } from '../art/GemArt';
import { CreatureIcon } from '../art/CreatureIcon';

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

/** how many slots have something stronger waiting in the bag */
export const useGearUpgrades = () => useStore((s) => upgradesFor(s.hero, s.gearLocks).length);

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
  const [detail, setDetail] = useState<string | null>(() => (import.meta.env.DEV && location.hash.includes('item') ? (useStore.getState().hero.inventory?.find((g) => g.gems?.some(Boolean))?.uid ?? null) : null));
  const [sheet, setSheet] = useState<'loadouts' | 'looks' | 'codex' | null>(() => (import.meta.env.DEV ? ((location.hash.match(/gear=(\w+)/)?.[1] as 'codex') ?? null) : null));
  const claim = useCodexAlerts();
  const locks = useStore((s) => s.gearLocks) ?? NONE;
  const ups = upgradesFor(hero, locks);
  const [slotOpen, setSlotOpen] = useState<EquipSlot | null>(() => (import.meta.env.DEV ? ((location.hash.match(/slot=(\w+)/)?.[1] as EquipSlot) ?? null) : null));
  const [comparing, setComparing] = useState(() => import.meta.env.DEV && location.hash.includes('upgrades'));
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
            🗡️ Armory
          </button>
        </div>
      </div>
      {ups.length > 0 && (
        <button className="upgrade-bar" onClick={() => (haptic.tap(), setComparing(true))}>
          <span className="grow">
            <b>
              ▲ {ups.length} upgrade{ups.length > 1 ? 's' : ''} in your bag
            </b>
            <span className="small muted">Stronger than what you're wearing</span>
          </span>
          <span className="btn tiny primary">Compare</span>
        </button>
      )}
      <div className="gear-hero">
        <Avatar hero={hero} size={118} />
      </div>
      <div className="equip-grid">
        {EQUIP_SLOTS.map((s) => {
          const g = inv.find((x) => x.uid === hero.equipped[s]);
          const it = g && instItem(g, hero.cls);
          const lab = slotLabel(s, hero.cls);
          const slot = itemSlotOf(s);
          const better = ups.some((x) => x.at === s);
          return (
            <button
              key={s}
              className={`equip-slot ${g ? '' : 'empty'}`}
              style={g ? { borderColor: gearColor(g), boxShadow: g.uq || RARITIES.indexOf(g.rarity) >= 3 ? `0 0 12px ${gearColor(g)}55` : undefined } : undefined}
              onClick={() => (haptic.tap(), setSlotOpen(s))}
            >
              <span className="equip-icon" style={{ color: it?.color }}>
                {g && it ? <GearIcon it={it} cls={hero.cls} rim={gearColor(g)} size={44} fallback={g.uq ? uniqueById(g.uq)!.icon : lab.icon} /> : <SlotGhost slot={slot} cls={hero.cls} size={44} fallback={lab.icon} />}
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
      {slotOpen && <SlotSheet initial={slotOpen} onClose={() => setSlotOpen(null)} onDetails={setDetail} />}
      {comparing && <UpgradesSheet onClose={() => setComparing(false)} />}
      {detail && <ItemSheet uid={detail} onClose={() => setDetail(null)} />}
      {sheet === 'loadouts' && <LoadoutsSheet onClose={() => setSheet(null)} />}
      {sheet === 'looks' && <LooksSheet onClose={() => setSheet(null)} />}
      {sheet === 'codex' && <CodexSheet onClose={() => setSheet(null)} />}
    </div>
  );
}

// =============== ONE SLOT ===============
/** everything that fits one slot, tried on your hero before you equip it */
function SlotSheet({ initial, onClose, onDetails }: { initial: EquipSlot; onClose: () => void; onDetails: (uid: string) => void }) {
  const hero = useStore((s) => s.hero);
  const locks = useStore((s) => s.gearLocks) ?? NONE;
  const { equip, setMog } = useStore.getState();
  const [at, setAt] = useState<EquipSlot>(initial);
  const [sel, setSel] = useState<string | null>(null);
  const slot = itemSlotOf(at);
  const inv = hero.inventory ?? [];
  const cur = inv.find((g) => g.uid === hero.equipped[at]);
  const list = inv.filter((g) => g.slot === slot).sort((a, b) => Number(b === cur) - Number(a === cur) || gearScore(b, hero.cls) - gearScore(a, hero.cls));
  const pick = list.find((g) => g.uid === sel) ?? cur;
  const it = pick && instItem(pick, hero.cls);
  const trying = !!pick && pick !== cur;
  const curPower = itemPower(cur && instItem(cur, hero.cls));
  const lab = slotLabel(at, hero.cls);
  const covered = hero.mog?.[slot];
  return (
    <Sheet open onClose={onClose} title={`${lab.icon} ${lab.name}`}>
      <div className="slot-tabs">
        {EQUIP_SLOTS.map((s) => (
          <button key={s} className={`chip ${s === at ? 'on' : ''}`} aria-label={slotLabel(s, hero.cls).name} onClick={() => (haptic.tap(), setAt(s), setSel(null))}>
            {slotLabel(s, hero.cls).icon}
          </button>
        ))}
      </div>
      <div className="try-on">
        <Avatar hero={hero} size={128} preview={trying ? { [slot]: pick.uid } : undefined} />
        <div className="try-info">
          {pick && it ? (
            <>
              <span className="small muted">{trying ? 'Trying on' : 'Wearing'}</span>
              <b style={{ color: gearColor(pick) }}>{it.name}</b>
              <span className="item-stats small">{statStr(it)}</span>
              {trying && (
                <button className="btn primary" onClick={() => (equip(at, pick.uid), setSel(null), haptic.good())}>
                  Equip
                </button>
              )}
              <button className="btn tiny" onClick={() => onDetails(pick.uid)}>
                Details & upgrades
              </button>
              {!trying && (
                <button className="btn tiny ghost" onClick={() => (equip(at, undefined), haptic.tap())}>
                  Take off
                </button>
              )}
            </>
          ) : (
            <span className="muted">{list.length ? 'Nothing worn here. Tap a piece to try it on.' : `No ${lab.name.toLowerCase()} yet. They drop from quests, habits, deeds and bosses.`}</span>
          )}
        </div>
      </div>
      {slot === 'ring' && <p className="small muted">Rings don’t show on your hero.</p>}
      {covered && cur && (
        <div className="dup-bar">
          <span className="small">🪞 A look you picked covers this slot</span>
          <button className="btn tiny" onClick={() => setMog(slot, undefined)}>
            Show real gear
          </button>
        </div>
      )}
      <div className="shop-list">
        {list.map((g) => {
          const x = instItem(g, hero.cls);
          const diff = itemPower(x) - curPower;
          const wornAt = wornSlotOf(hero, g.uid);
          const set = setNameOf(g);
          return (
            <button key={g.uid} className={`shop-item gear-row ${wornAt ? 'worn' : ''} ${pick === g ? 'picked' : ''}`} style={{ ['--rc' as string]: gearColor(g) }} onClick={() => (haptic.tap(), setSel(g.uid))}>
              <GearPic g={g} />
              <span className="grow">
                <b style={{ color: gearColor(g) }}>
                  {locks.includes(g.uid) && '🔒 '}
                  {x.name}
                </b>
                <span className="small muted block">
                  {statStr(x)}
                  {g.uq ? ' · ★ Unique' : set ? ` · 🧩 ${set}` : ''}
                </span>
                {g.affixes.length > 0 && <span className="small muted block">{g.affixes.map((a) => affixText(a, g.plus)).join(' · ')}</span>}
              </span>
              {wornAt ? (
                <span className="worn-tag">✓ {wornAt === at ? 'Worn' : slotLabel(wornAt, hero.cls).name}</span>
              ) : (
                diff !== 0 && (
                  <span className={`small ${diff > 0 ? 'good' : 'bad'}`}>
                    {diff > 0 ? '▲' : '▼'}
                    {Math.abs(diff)}
                  </span>
                )
              )}
            </button>
          );
        })}
      </div>
    </Sheet>
  );
}

// =============== UPGRADES & CLEAN UP ===============
function GearPic({ g, size = 42 }: { g: GearInst; size?: number }) {
  const cls = useStore((s) => s.hero.cls);
  return (
    <span className="gear-ico" style={{ borderColor: gearColor(g) }}>
      <GearIcon it={instItem(g, cls)} cls={cls} rim={gearColor(g)} size={size} fallback={g.uq ? uniqueById(g.uq)!.icon : slotsFor(cls).find((x) => x.slot === g.slot)!.icon} />
    </span>
  );
}
/** the set a piece belongs to: a class or zone set, or a boss's set */
const setNameOf = (g: GearInst) => {
  if (g.set) return setById(g.set)?.name;
  const l = bdLoot(g.bd);
  return l && l.from.kind !== 'rep' ? bossSetName(keyOfLoot(l.id)) : undefined;
};

function CompareSide({ g, label }: { g?: GearInst; label: string }) {
  const hero = useStore((s) => s.hero);
  const u = uniqueById(g?.uq);
  const set = g && setNameOf(g);
  const implicit = g && g.slot === 'weapon' && g.leg === undefined && !u ? implicitOf(g, hero.cls) : undefined;
  return (
    <div className="cmp-side">
      <span className="small muted">{label}</span>
      {g ? (
        <>
          <GearPic g={g} />
          <b style={{ color: gearColor(g) }}>{instItem(g, hero.cls).name}</b>
          <span className="item-stats small">{statStr(instItem(g, hero.cls))}</span>
          {[...(implicit ? [implicit] : []), ...(u?.fx ?? []), ...g.affixes].map((a, i) => (
            <span key={i} className="small muted">
              {affixText(a, g.plus)}
            </span>
          ))}
          {set && <span className="small muted">🧩 {set}</span>}
        </>
      ) : (
        <span className="muted">Nothing</span>
      )}
    </div>
  );
}

/** old and new side by side for every slot with something stronger in the bag */
function UpgradesSheet({ onClose }: { onClose: () => void }) {
  const hero = useStore((s) => s.hero);
  const locks = useStore((s) => s.gearLocks) ?? NONE;
  const { equip, toggleLock } = useStore.getState();
  const ups = upgradesFor(hero, locks);
  return (
    <Sheet open onClose={onClose} title="▲ Upgrades in your bag">
      <div className="try-on center" style={{ justifyContent: 'center' }}>
        <Avatar hero={hero} size={110} />
      </div>
      {ups.length === 0 && <p className="muted">All done. You're wearing the strongest gear you have.</p>}
      {ups.map(({ at, cur, next }) => (
        <div key={at} className="cmp">
          <div className="row between">
            <b>{slotLabel(at, hero.cls).name}</b>
            <span className="good">▲{itemPower(instItem(next, hero.cls)) - itemPower(cur && instItem(cur, hero.cls))} stats</span>
          </div>
          <div className="cmp-pair">
            <CompareSide g={cur} label="Wearing" />
            <CompareSide g={next} label="In your bag" />
          </div>
          <div className="row gap">
            {cur && (
              <button className="btn tiny ghost" onClick={() => (haptic.tap(), toggleLock(cur.uid))}>
                🔒 Keep mine
              </button>
            )}
            <button className="btn tiny primary grow" onClick={() => (equip(at, next.uid), haptic.good())}>
              Equip
            </button>
          </div>
        </div>
      ))}
      {ups.length > 0 && <p className="small muted">🔒 Keep mine locks what you're wearing, so nothing is suggested for that slot until you unlock it. Gems move to the new piece.</p>}
      {ups.length > 1 && (
        <button className="btn big primary" onClick={() => (ups.forEach((x) => equip(x.at, x.next.uid)), haptic.good(), onClose())}>
          Equip all {ups.length}
        </button>
      )}
      {ups.length === 0 && (
        <button className="btn big primary" onClick={onClose}>
          Done
        </button>
      )}
    </Sheet>
  );
}

/** pick which outgrown pieces to turn into shards; set pieces and uniques start unticked */
function CleanUpSheet({ onClose }: { onClose: () => void }) {
  const hero = useStore((s) => s.hero);
  const locks = useStore((s) => s.gearLocks) ?? NONE;
  const list = outgrownGear(hero, locks);
  const [picked, setPicked] = useState<Set<string>>(() => new Set(list.filter((g) => !g.uq && !setNameOf(g)).map((g) => g.uid)));
  const chosen = list.filter((g) => picked.has(g.uid));
  const shards = chosen.reduce((a, g) => a + salvageValue(g), 0);
  const all = chosen.length === list.length;
  const toggle = (uid: string) => {
    const n = new Set(picked);
    if (!n.delete(uid)) n.add(uid);
    setPicked(n);
    haptic.tap();
  };
  return (
    <Sheet open onClose={onClose} title="🧹 Clean up">
      <p className="small muted">
        These are no stronger than what you're wearing. Ticked pieces become 💎 shards, which pay for ⚒️ upgrades on the gear you keep. Set pieces and uniques start unticked.
      </p>
      <p className="small muted">🪞 You keep the look of everything you salvage. Find it under Looks. Only rings have no look on your hero.</p>
      <div className="row between">
        <span className="small muted">
          {chosen.length} of {list.length} ticked
        </span>
        <button className="btn tiny ghost" onClick={() => setPicked(new Set(all ? [] : list.map((g) => g.uid)))}>
          {all ? 'Untick all' : 'Tick all'}
        </button>
      </div>
      <div className="shop-list">
        {list.map((g) => {
          const on = picked.has(g.uid);
          const it = instItem(g, hero.cls);
          const set = setNameOf(g);
          return (
            <button key={g.uid} role="checkbox" aria-checked={on} className={`shop-item gear-row clean-row ${on ? 'on' : ''}`} style={{ ['--rc' as string]: gearColor(g) }} onClick={() => toggle(g.uid)}>
              <span className="tick">{on ? '✓' : ''}</span>
              <GearPic g={g} />
              <span className="grow">
                <b style={{ color: gearColor(g) }}>{it.name}</b>
                <span className="small muted">
                  {statStr(it)}
                  {g.uq ? ' · ★ Unique' : set ? ` · 🧩 ${set}` : ''}
                </span>
              </span>
              <span className="small">{salvageValue(g)} 💎</span>
            </button>
          );
        })}
      </div>
      <p className="small muted">🔒 Locked gear and pieces saved in a loadout aren't listed. Gems go back to your pouch.</p>
      <button className="btn big primary clean-go" disabled={!chosen.length} onClick={() => (useStore.getState().salvageGear(chosen.map((g) => g.uid)), haptic.good(), onClose())}>
        {chosen.length ? `♻️ Salvage ${chosen.length} for ${shards} 💎` : 'Nothing ticked'}
      </button>
    </Sheet>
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
  const outgrown = outgrownGear(hero, locks).length;
  const [cleaning, setCleaning] = useState(() => import.meta.env.DEV && location.hash.includes('cleanup'));
  // duplicates: pieces with the same name (same slot, material, weapon type, set/unique/legendary)
  const dupKey = (g: GearInst) => `${g.slot}|${g.tier}|${g.slot === 'weapon' ? (g.wk ?? 0) : 0}|${g.set ?? ''}|${g.uq ?? ''}|${g.leg ?? ''}|${g.bd ?? ''}`;
  const groups = new Map<string, GearInst[]>();
  for (const g of hero.inventory ?? []) groups.set(dupKey(g), [...(groups.get(dupKey(g)) ?? []), g]);
  const dupCount = (g: GearInst) => groups.get(dupKey(g))!.length;
  // keep the best copy of each (worn and locked copies are always kept)
  const extras: string[] = [];
  for (const list of groups.values()) {
    if (list.length < 2) continue;
    const best = [...list].sort((a, b) => Number(eq.has(b.uid)) - Number(eq.has(a.uid)) || gearScore(b, hero.cls) - gearScore(a, hero.cls))[0];
    for (const g of list) if (g !== best && !eq.has(g.uid) && !locks.includes(g.uid)) extras.push(g.uid);
  }
  const extraShards = (hero.inventory ?? []).filter((g) => extras.includes(g.uid)).reduce((a, g) => a + salvageValue(g), 0);
  return (
    <Sheet open onClose={onClose} title={`🎒 Bag (${hero.inventory?.length ?? 0}/60)`}>
      <Chips options={[{ value: 'all' as Slot | 'all', label: 'All' }, ...slotsFor(hero.cls).map((s) => ({ value: s.slot as Slot | 'all', label: s.icon }))]} value={slot} onChange={setSlot} />
      {outgrown > 0 && (
        <div className="dup-bar">
          <span className="small">
            🧹 {outgrown} spare piece{outgrown > 1 ? 's are' : ' is'} no stronger than what you wear
          </span>
          <button className="btn tiny primary" onClick={() => (haptic.tap(), setCleaning(true))}>
            Clean up
          </button>
        </div>
      )}
      {extras.length > 0 && (
        <div className="dup-bar">
          <span className="small">
            🔁 {extras.length} spare duplicate{extras.length > 1 ? 's' : ''} (marked ×2, ×3…)
          </span>
          <button
            className="btn tiny primary"
            onClick={() => confirm(`Salvage ${extras.length} duplicate${extras.length > 1 ? 's' : ''} for ${extraShards} 💎? Your best copy of each is kept (worn and locked items are never touched).`) && (salvageGear(extras), haptic.good())}
          >
            ♻️ Salvage extras · keep best
          </button>
        </div>
      )}
      {items.length === 0 && <p className="muted">Nothing here yet. Loot drops from quests, habits, deeds, adventures, chests and bosses.</p>}
      {(() => {
        const row = (g: GearInst) => {
          const it = instItem(g, hero.cls);
          const wornAt = wornSlotOf(hero, g.uid);
          const cur = wornFor(hero, g.slot);
          const diff = itemPower(it) - itemPower(cur && instItem(cur, hero.cls));
          const isNew = g.at && Date.now() - g.at < 86400_000 && !wornAt;
          const set = setById(g.set);
          const slotIcon = slotsFor(hero.cls).find((x) => x.slot === g.slot)!.icon;
          return (
            <button key={g.uid} className={`shop-item gear-row ${wornAt ? 'worn' : ''}`} style={{ ['--rc' as string]: gearColor(g) }} onClick={() => onPick(g.uid)}>
              <span className="gear-ico" style={{ borderColor: gearColor(g) }}>
                <GearIcon it={it} cls={hero.cls} rim={gearColor(g)} size={42} fallback={g.uq ? uniqueById(g.uq)!.icon : slotIcon} />
              </span>
              <div className="grow">
                <b style={{ color: gearColor(g) }}>
                  {locks.includes(g.uid) && '🔒 '}
                  {it.name}
                  {dupCount(g) > 1 && <span className="dup-tag">×{dupCount(g)}</span>}
                </b>
                <div className="small muted">
                  {statStr(it)}
                  {g.uq ? ' · ★ Unique' : g.affixes.length > 0 && ` · ${g.affixes.length} bonus${g.affixes.length > 1 ? 'es' : ''}`}
                  {set && ` · ${set.emoji ?? '◆'} set`}
                  {g.bd && ` · 📜 roll ${g.rq ?? 0}%`}
                  {!!g.gems?.length && <> · {g.gems.map((x, i) => (x ? <GemArt key={i} id={x} size={13} /> : <span key={i}>◯</span>))}</>}
                </div>
              </div>
              {wornAt ? (
                <span className="worn-tag">✓ {slotLabel(wornAt, hero.cls).name}</span>
              ) : (
                <span className="row gap">
                  {isNew && <span className="pill gold">New</span>}
                  {diff !== 0 && (
                    <span className={`small ${diff > 0 ? 'good' : 'bad'}`}>
                      {diff > 0 ? '▲' : '▼'}
                      {Math.abs(diff)}
                    </span>
                  )}
                </span>
              )}
            </button>
          );
        };
        const worn = items.filter((g) => eq.has(g.uid)).sort((a, b) => EQUIP_SLOTS.indexOf(wornSlotOf(hero, a.uid)!) - EQUIP_SLOTS.indexOf(wornSlotOf(hero, b.uid)!));
        // copies of the same item sit together
        const spare = items.filter((g) => !eq.has(g.uid)).sort((a, b) => dupCount(b) - dupCount(a) || dupKey(a).localeCompare(dupKey(b)) || gearScore(b, hero.cls) - gearScore(a, hero.cls));
        return (
          <>
            {worn.length > 0 && <div className="bag-head worn">✓ Equipped ({worn.length})</div>}
            <div className="shop-list">{worn.map(row)}</div>
            {spare.length > 0 && <div className="bag-head">🎒 In your bag ({spare.length}) · ▲▼ vs what you're wearing</div>}
            <div className="shop-list">{spare.map(row)}</div>
          </>
        );
      })()}
      <p className="small muted">
        Clear upgrades are equipped for you automatically. When the bag is full, your weakest spare item is salvaged to make room. 🧹 Clean up never touches worn or 🔒 locked items.
      </p>
      {cleaning && (
        <Top>
          <CleanUpSheet onClose={() => setCleaning(false)} />
        </Top>
      )}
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
  const bd = lootById(g.bd);
  const locked = locks.includes(g.uid);
  const canUp = true;
  const beyond = g.plus >= MAX_PLUS;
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
        <div className="item-pair">
          <div className="item-art-big">
            <GearIcon it={it} cls={hero.cls} rim={color} size={112} />
          </div>
          {g.slot !== 'ring' && <Avatar hero={hero} size={104} preview={{ [g.slot]: g.uid }} />}
        </div>
        {u && <div className="small item-flavor">“{u.flavor}”</div>}
        {bd && (
          <div className="small muted">
            {bd.from.kind === 'rep'
              ? `🏅 Sold by ${townOf(bd.from.i).qm.emoji} ${townOf(bd.from.i).qm.name}, ${townOf(bd.from.i).name}`
              : `${bd.rare ? '🌟 Rare drop' : '📜 Boss loot'} from ${bd.from.kind === 'story' ? `${bossAt(bd.from.i).icon} ${bossAt(bd.from.i).name}` : `${ZONES[bd.from.i].dungeon.bossEmoji} ${ZONES[bd.from.i].dungeon.boss}`}`}{' '}
            ·{' '}
            <span className="roll-tag" style={{ color: (g.rq ?? 0) >= 85 ? '#fbbf24' : (g.rq ?? 0) >= 60 ? '#4ade80' : undefined }}>
              roll {g.rq ?? 0}%
            </span>
          </div>
        )}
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
        <SocketRow uid={g.uid} />
        <SetInfo bd={g.bd} />
        {!beyond && <Bar value={g.plus} max={MAX_PLUS} color={color} height={4} />}
        {beyond && <div className="small muted">Past +{MAX_PLUS}: every upgrade still helps, at 40% of a normal step.</div>}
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
          Upgrades add +10% stats and +8% to bonuses per level. 🔒 Locked gear is never swapped out automatically. {bd ? 'Reforging boss loot keeps its bonuses and re-rolls their strength. ' : ''}You have {hero.shards ?? 0} 💎 and {hero.gold} 🪙.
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
  const looks = looksFor(hero, slot).reverse(); // newest finds first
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
              <span className="gear-ico" style={{ borderColor: it.trim }}>
                <GearIcon it={it} cls={hero.cls} rim={it.glow ?? it.trim} size={42} />
              </span>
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
  const [lootOf, setLootOf] = useState<{ kind: 'story' | 'dungeon'; i: number } | null>(null);
  const [tab, setTab] = useState<'rewards' | 'loot' | 'sets' | 'uniques' | 'legends'>(() => (import.meta.env.DEV ? ((location.hash.match(/ctab=(\w+)/)?.[1] as 'sets') ?? 'rewards') : 'rewards'));
  const found = new Set(hero.found ?? []);
  const claimed = new Set(hero.codexClaimed ?? []);
  const goals = codexGoals(hero);
  const ready = goals.filter((g) => g.have >= g.need && !claimed.has(g.key));
  return (
    <Sheet open onClose={onClose} title="📖 Collection">
      <div className="codex-head small">
        <span>📜 {lootFound(hero)}/{LOOT_COUNT} loot</span>
        <span>★ {uniquesFound(hero)}/{UNIQUES.length} uniques</span>
        <span>👑 {legsFound(hero)}/{BOSSES.length} legendaries</span>
        <span>◆ {codexSets(hero).filter((s) => setPiecesFound(hero, s.id).size >= SET_PAGE_NEED).length}/{codexSets(hero).length} sets</span>
      </div>
      <Chips
        options={[
          { value: 'rewards' as const, label: `🎁 Rewards${ready.length ? ` (${ready.length})` : ''}` },
          { value: 'loot' as const, label: '📜 Boss loot' },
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
                      {g.have}/{g.need} · <span className="chest-inline"><ChestArt tier={g.chest} size={16} /></span> {CHESTS[g.chest].name} + {g.gold} 🪙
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
      {tab === 'loot' &&
        ZONES.map((z) => {
          const list = zoneLoot(z.id);
          const have = list.filter((x) => found.has(`bd:${x.id}`)).length;
          const sources: { kind: 'story' | 'dungeon'; i: number; name: string; icon: string }[] = [
            ...[0, 1, 2].map((n) => ({ kind: 'story' as const, i: z.id * 3 + n, name: bossAt(z.id * 3 + n).name, icon: bossAt(z.id * 3 + n).icon })),
            { kind: 'dungeon' as const, i: z.id, name: z.dungeon.boss, icon: z.dungeon.bossEmoji },
          ];
          return (
            <div key={z.id} className="codex-zone">
              <div className="row between small upper muted">
                <span>
                  {z.emoji} {z.name}
                </span>
                <span>
                  {have}/{list.length}
                </span>
              </div>
              {sources.map((src) => {
                const items = ALL_LOOT.filter((x) => x.from.kind === src.kind && x.from.i === src.i);
                const locked = src.kind === 'story' ? src.i > hero.bossIndex : hero.level < z.level;
                return (
                  <button key={`${src.kind}${src.i}`} className={`codex-item ${items.some((x) => found.has(`bd:${x.id}`)) ? 'on' : ''}`} onClick={() => setLootOf(src)}>
                    <span className="codex-icon">{locked ? '❔' : src.icon}</span>
                    <div className="grow">
                      <b>{locked ? (src.kind === 'dungeon' ? 'Dungeon boss' : `Story boss #${src.i + 1}`) : src.name}</b>
                      <div className="codex-slots">
                        {items.map((x) => (
                          <span key={x.id} className={`codex-slot ${found.has(`bd:${x.id}`) ? 'on' : ''}`} style={x.rare && found.has(`bd:${x.id}`) ? { borderColor: RARITY.legendary.color } : undefined} title={x.name}>
                            {slotsFor(hero.cls).find((sl) => sl.slot === x.slot)!.icon}
                          </span>
                        ))}
                      </div>
                    </div>
                    <span className="small muted">{src.kind === 'dungeon' ? 'Dungeon' : 'Story'} ›</span>
                  </button>
                );
              })}
            </div>
          );
        })}
      {lootOf && <LootTableSheet kind={lootOf.kind} i={lootOf.i} onClose={() => setLootOf(null)} />}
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
                    {have.has(x.slot) ? (
                      <GearIcon it={instItem({ uid: `set-${s.id}-${x.slot}`, slot: x.slot, tier: 8, rarity: 'epic', plus: 0, affixes: [], set: s.id }, hero.cls)} cls={hero.cls} rim="#a78bfa" size={28} fallback={x.icon} />
                    ) : (
                      <SlotGhost slot={x.slot} cls={hero.cls} size={28} fallback={x.icon} />
                    )}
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
                    {got ? <GearIcon it={lookItem(`uq:${u.id}`, hero.cls)!} cls={hero.cls} rim={u.color} size={40} fallback={u.icon} /> : '❔'}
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
                  {got ? <CreatureIcon name={b.name} size={40} fallback={b.icon} /> : '❔'}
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
