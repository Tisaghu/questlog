import { cosmeticById } from '../cosmetics';
import { scaled } from '../prices';
import { CHRONICLE_TOTAL, chronicleCount } from '../chronicle';
import { ZoneScene } from '../art/ZoneScene';
import { ChestArt } from '../art/ChestArt';
// World tab (bounties, chests, zones, boss, dungeon, shadow) and Items tab (pets, materials, crafting).
import { Fragment, useState } from 'react';
import { snapshot, useStore } from '../store';
import type { Slot } from '../types';
import { bossAt, gearItem, heroPower, slotsFor, titleFor } from '../game';
import { GearIcon } from '../art/ItemArt';
import { WEAPON_KINDS, affixText, weaponKind } from '../gear';
import { ZONES, currentZone, dungeonBossPower, invasion, mechText, powerFactor, zonePower, zoneRating } from '../world';
import { MATS, RECIPES, STAT_MAT, canAfford, recipeCost, type Recipe } from '../crafting';
import { MatArt, CostView } from '../art/MatArt';
import { RecipeArt } from '../art/RecipeArt';
import { Avatar } from '../art/Avatar';
import { EggArt } from '../art/EggArt';
import { EGG, PET_MAX, petBonusText, petForm, petStage, petXpToNext, speciesById, type Pet } from '../pets';
import { FLOOR_TEXT, bossHp, dungeonOf, floorNeed } from '../dungeons';
import { darkBase, darkPerMin, newShadow, shadowName, weekScore } from '../shadow';
import { CHESTS, REROLL_BOUNTY, bountyText, progress, type Bounty, type ChestTier } from '../bounties';
import { masteryOf, RANKS } from '../mastery';
import { classInfo } from '../classes';
import { haptic } from '../native';
import { stat } from '../effects';
import { DAY, MIN, addDays, dayKey, fmtDur, minutesIn, startOfDay, startOfWeek } from '../time';
import { Bar, Chips, Empty, Info, Sheet, useNow } from './ui';
import { LootTableSheet } from './Loot';
import { TOWNS, repRank } from '../town';
import { BEASTS, BEAST_STEPS } from '../bestiary';
import { Creature } from '../art/creatures';
import { PetArt } from '../art/pets';
import { CreatureIcon, PetIcon } from '../art/CreatureIcon';
import { BountyArt } from '../art/BountyArt';
export { TownCard } from './Town';

const hm = (ms: number) => {
  const m = Math.max(0, Math.round(ms / MIN));
  return m >= 60 * 24 ? `${Math.floor(m / 1440)}d ${Math.floor((m % 1440) / 60)}h` : m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m}m`;
};

/** claimable bounties + unopened chests (for the nav badge) */
export function useWorldAlerts() {
  return useStore((s) => {
    const b = s.bounty;
    let n = (s.hero.chests ?? []).reduce((a, x) => a + x, 0);
    n += (s.hero.quests ?? []).filter((q) => q.prog >= q.goal.n).length;
    n += TOWNS.filter((t) => repRank(s.hero.rep?.[t.zone] ?? 0) >= 4 && !s.hero.exalted?.includes(t.zone)).length;
    if (b && b.day === dayKey()) {
      const snap = snapshot(s);
      n += b.list.filter((x) => !b.claimed.includes(x.id) && progress(x, snap) >= x.target).length;
      if (!b.weeklyClaimed && progress(b.weekly, snap, true) >= b.weekly.target) n++;
    }
    return n;
  });
}

// ================= BOUNTIES + CHESTS =================
export function BountiesCard() {
  const s = useStore();
  const b = s.bounty;
  const now = useNow(60_000);
  if (!b) return null;
  const snap = snapshot(s);
  const row = (bt: Bounty, weekly: boolean) => {
    const done = weekly ? !!b.weeklyClaimed : b.claimed.includes(bt.id);
    const p = Math.min(bt.target, progress(bt, snap, weekly));
    const t = bountyText(bt, snap, weekly);
    const ready = !done && p >= bt.target;
    return (
      <div key={bt.id} className={`bounty ${done ? 'done' : ''} ${ready ? 'ready' : ''}`}>
        <span className="bounty-emoji">
          <BountyArt e={t.emoji} size={30} />
        </span>
        <div className="grow">
          <div className="bounty-text">{t.text}</div>
          <Bar value={p} max={bt.target} color={done ? '#22c55e' : ready ? '#fbbf24' : '#8b5cf6'} height={5} />
          <div className="small muted">
            {done ? 'Claimed' : `${p} / ${bt.target}`} · <span className="chest-inline"><ChestArt tier={bt.chest} size={16} /></span> {CHESTS[bt.chest].name}
          </div>
        </div>
        {ready ? (
          <button className="btn tiny primary" onClick={() => (haptic.good(), s.claimBounty(bt.id))}>
            Claim
          </button>
        ) : (
          !done &&
          !weekly && (
            <button className="btn tiny ghost" title="Swap this bounty" onClick={() => confirm(`Swap this bounty for ${scaled(REROLL_BOUNTY * ((b.rerolls ?? 0) + 1), s.hero.level)} gold?`) && s.rerollBounty(bt.id)}>
              ↻
            </button>
          )
        )}
      </div>
    );
  };
  const left = startOfDay(now) + DAY - now;
  return (
    <div className="card bounty-card">
      <div className="row between">
        <h3>🎯 Bounties</h3>
        <span className="small muted">new in {hm(left)}</span>
      </div>
      {b.list.map((x) => row(x, false))}
      <div className="small muted bounty-sweep">{b.sweep ? '🌟 All done today! Bonus chest earned.' : <>Finish all 3 for a bonus <span className="chest-inline"><ChestArt tier={2} size={16} /></span> {CHESTS[2].name}</>}</div>
      <div className="small upper muted" style={{ marginTop: 8 }}>
        Weekly · resets in {hm(startOfWeek(now) + 7 * DAY - now)}
      </div>
      {row(b.weekly, true)}
    </div>
  );
}

export function ChestsCard() {
  const hero = useStore((s) => s.hero);
  const open = useStore((s) => s.openChest);
  const chests = hero.chests ?? [0, 0, 0, 0];
  const total = chests.reduce((a, b) => a + b, 0);
  if (!total) return null;
  return (
    <div className="card chest-card">
      <h3>🎁 Chests to open</h3>
      <div className="chest-row">
        {chests.map((n, t) =>
          n ? (
            <button key={t} className="chest" style={{ ['--cc' as string]: CHESTS[t].color }} onClick={() => (haptic.heavy(), open(t as ChestTier))}>
              <span className="chest-emoji"><ChestArt tier={t} size={52} /></span>
              <b>{CHESTS[t].name}</b>
              <small>×{n} · tap to open</small>
            </button>
          ) : null,
        )}
      </div>
    </div>
  );
}

// ================= ZONES =================
export function ZoneCard() {
  const hero = useStore((s) => s.hero);
  const [map, setMap] = useState(() => import.meta.env.DEV && location.hash.includes('worldmap'));
  const z = currentZone(hero);
  const power = heroPower(hero);
  const rating = zoneRating(power, z);
  const inv = invasion(hero.level, startOfWeek());
  const travel = useStore((s) => s.travel);
  return (
    <>
      <button className="card zone-card" style={{ ['--zc' as string]: z.color }} onClick={() => setMap(true)}>
        <div className="zone-vista">
          <ZoneScene zone={z.id} color={z.color} height={112} />
        </div>
        <div className="zone-top">
          <div className="grow">
            <div className="small upper muted">Current zone · Lv {z.level}+</div>
            <div className="zone-name">{z.name}</div>
          </div>
          <span className="btn tiny">🗺️ Map</span>
        </div>
        <div className="small muted">{z.blurb}</div>
        <div className="zone-stats">
          <span>
            ⚡ Your power <b>{power}</b> vs <b>{zonePower(z)}</b>
          </span>
          <span className={`rating ${rating.tone}`}>{rating.label}</span>
        </div>
        <div className="small muted">
          Monsters:{' '}
          {z.mobs.map(([n, e]) => (
            <Fragment key={n}>
              <span className="mob-inline">
                <CreatureIcon name={n} size={20} fallback={e} /> {n} ·
              </span>{' '}
            </Fragment>
          ))}
          <span className="mob-inline">
            drop <MatArt id={z.mat} size={14} /> {MATS[z.mat].name}
          </span>
        </div>
        {inv && (
          <div className={`invasion ${inv.id === z.id ? 'here' : ''}`} style={{ ['--ic' as string]: inv.color }}>
            <span>⚔️</span>
            <div className="grow small">
              <b>Invasion this week: {inv.name}</b>
              <div className="muted">Double materials and +20% rare elites there until Monday.</div>
            </div>
            {inv.id !== z.id && (
              <span
                className="btn tiny primary"
                onClick={(e) => {
                  e.stopPropagation();
                  haptic.tap();
                  travel(inv.id);
                }}
              >
                Go
              </span>
            )}
          </div>
        )}
      </button>
      {map && <WorldMap onClose={() => setMap(false)} />}
    </>
  );
}

function WorldMap({ onClose }: { onClose: () => void }) {
  const hero = useStore((s) => s.hero);
  const travel = useStore((s) => s.travel);
  const cur = currentZone(hero).id;
  const power = heroPower(hero);
  const inv = invasion(hero.level, startOfWeek())?.id;
  return (
    <Sheet open onClose={onClose} title="🗺️ The World">
      <p className="small muted">Zones open as you level up. Harder zones have tougher monsters (slower progress if you’re under-powered) but pay out far more XP, gold and rarer materials. Raise your power with levels, stats and gear.</p>
      <div className="world-path">
        {ZONES.map((z) => {
          const open = hero.level >= z.level;
          const bossesDone = Math.max(0, Math.min(3, hero.bossIndex - z.id * 3));
          const rating = zoneRating(power, z);
          const clears = hero.dungeonClears?.[z.id] ?? 0;
          return (
            <div key={z.id} className={`world-zone ${open ? '' : 'locked'} ${z.id === cur ? 'here' : ''}`} style={{ ['--zc' as string]: z.color }}>
              <span className="zone-thumb">{open ? <ZoneScene zone={z.id} color={z.color} height={44} /> : <span className="zone-emoji">🔒</span>}</span>
              <div className="grow">
                <b>{z.name}</b>{z.id === inv && <span className="pill invasion-pill">⚔️ Invasion</span>}
                <div className="small muted">
                  Lv {z.level}+ · power {zonePower(z)} {open && <span className={`rating ${rating.tone}`}>{rating.label}</span>}
                </div>
                <div className="small muted">
                  👹 Bosses {bossesDone}/3{bossesDone === 3 ? ' ✓' : ''} · {z.dungeon.emoji} Dungeon{clears ? ` ×${clears}` : ''} · <MatArt id={z.mat} size={14} />
                </div>
              </div>
              {z.id === cur ? (
                <span className="pill">You’re here</span>
              ) : open ? (
                <button className="btn tiny primary" onClick={() => (haptic.tap(), travel(z.id))}>
                  Travel
                </button>
              ) : (
                <span className="small muted">Lv {z.level}</span>
              )}
            </div>
          );
        })}
      </div>
    </Sheet>
  );
}

// ================= BOSS =================
export { BossCard } from './Loot';

// ================= DUNGEON =================
export function DungeonCard() {
  const hero = useStore((s) => s.hero);
  const { enterDungeon, abandonDungeon } = useStore.getState();
  const now = useNow(60_000);
  const [loot, setLoot] = useState(false);
  const dg = hero.dungeon;
  const lootSheet = loot && <LootTableSheet kind="dungeon" i={dg ? dg.zone : currentZone(hero).id} onClose={() => setLoot(false)} />;
  if (!dg) {
    const z = currentZone(hero);
    const def = z.dungeon;
    const keys = hero.keys ?? 0;
    // no key: a slim line instead of the full card
    if (!keys)
      return (
        <div className="card dungeon-card slim">
          <div className="row gap">
            <span className="boss-icon small-icon"><CreatureIcon name={def.boss} size={44} fallback={def.emoji} /></span>
            <div className="grow">
              <b>{def.name}</b>
              <div className="small muted">Needs a 🗝️ key: craft one in Hero → Gear, or find one in chests.</div>
            </div>
            <button className="btn tiny" onClick={() => setLoot(true)}>
              📜
            </button>
          </div>
          {lootSheet}
        </div>
      );
    return (
      <div className="card dungeon-card">
        <div className="small upper muted">Dungeon · {z.name}</div>
        <div className="boss-row">
          <span className="boss-icon boss-art"><CreatureIcon name={def.boss} size={72} fallback={def.emoji} /></span>
          <div className="grow">
            <div className="boss-name">{def.name}</div>
            <div className="small muted">
              4 floors of real-life challenges, then {def.bossEmoji} <b>{def.boss}</b>. 7 days to clear it.
            </div>
            <div className="small">{mechText(def.mech)}</div>
          </div>
        </div>
        <div className="row between">
          <Info label="Rewards">A piece from {def.boss}’s loot table, 2 gems, gold chest, lots of <MatArt id={z.mat} size={14} /> {MATS[z.mat].name}, maybe a unique, legendary or egg</Info>
          <div className="col gap">
            <button className="btn primary" disabled={!keys} onClick={() => (haptic.good(), enterDungeon())}>
              🗝️ Enter ({keys})
            </button>
            {(hero.dungeonClears?.[z.id] ?? 0) > 0 && (
              <button className="btn heroic" disabled={!keys} onClick={() => confirm('Heroic: every floor asks 50% more, but the rewards are much better (more XP and gold, an Epic Chest, 4 gems, double materials, better odds of a unique or legendary). Use a key?') && (haptic.good(), enterDungeon(true))}>
                🔥 Heroic
              </button>
            )}
            <button className="btn tiny" onClick={() => setLoot(true)}>
              📜 Loot table
            </button>
          </div>
        </div>
        {lootSheet}
      </div>
    );
  }
  const def = dungeonOf(dg.zone);
  const need = floorNeed(dg);
  const f = dg.floors[dg.at];
  const boss = f.kind === 'boss';
  return (
    <div className={`card dungeon-card active ${boss ? 'boss' : ''}`}>
      <div className="row between">
        <div className="small upper muted">
          {dg.heroic && <span style={{ color: '#f97316' }}>🔥 Heroic · </span>}
          {def.emoji} {def.name}
        </div>
        <span className="small muted">⏳ {hm(dg.expires - now)} left</span>
      </div>
      <div className="floors">
        {dg.floors.map((x, i) => (
          <span key={i} className={`floor ${i < dg.at ? 'done' : i === dg.at ? 'cur' : ''} ${x.kind === 'boss' ? 'b' : ''}`}>
            {i < dg.at ? '✓' : x.kind === 'boss' ? def.bossEmoji : i + 1}
          </span>
        ))}
      </div>
      <div className="boss-row">
        {boss ? <span className="boss-art"><Creature name={def.boss} size={92} /></span> : <span className="boss-icon">{FLOOR_TEXT[f.kind].icon}</span>}
        <div className="grow">
          <div className="boss-name">{boss ? def.boss : `Floor ${dg.at + 1}: ${FLOOR_TEXT[f.kind].text(f.need)}`}</div>
          <Bar value={boss ? need - dg.prog : Math.min(dg.prog, need)} max={boss ? bossHp(dg) : need} color={boss ? '#ef4444' : '#a78bfa'} height={12} />
          <div className="small muted">{boss ? `${Math.max(0, need - dg.prog)} / ${bossHp(dg)} HP${dg.enraged ? ' · 😡 enraged' : ''}` : `${Math.min(dg.prog, need)} / ${need} ${FLOOR_TEXT[f.kind].unit}`}</div>
        </div>
      </div>
      {boss && <div className="small">{mechText(def.mech)}</div>}
      {boss && (
        <div className="small muted">
          ⚡ Power {heroPower(hero)} vs {dungeonBossPower(dg.zone)}: ×{powerFactor(heroPower(hero), dungeonBossPower(dg.zone), dg.zone === 0).toFixed(2)} damage
        </div>
      )}
      <div className="row between">
        <button className="btn tiny" onClick={() => setLoot(true)}>
          📜 Loot table
        </button>
        <button className="btn tiny ghost danger-text" onClick={() => confirm('Leave the dungeon? The key is lost.') && abandonDungeon()}>
          Leave dungeon
        </button>
      </div>
      {lootSheet}
    </div>
  );
}

// ================= SHADOW =================
export function ShadowCard() {
  const s = useStore();
  const sh = s.hero.shadow ?? newShadow();
  const now = useNow(60_000);
  const from = startOfWeek(now);
  let xp = 0;
  for (let t = from; t <= now; t = addDays(t, 1)) xp += s.xpByDay[dayKey(t)] ?? 0;
  const bad = new Set(s.activities.filter((a) => a.kind === 'bad').map((a) => a.id));
  const sink = minutesIn(s.sessions.filter((x) => bad.has(x.activityId)), from, from + 7 * DAY);
  const sc = weekScore(sh, s.hero.level, Math.round(xp * (1 + stat(s.hero, 'light') / 100)), sink);
  const pct = sc.light + sc.dark ? (sc.light / (sc.light + sc.dark)) * 100 : 50;
  const winning = sc.light >= sc.dark;
  return (
    <div className="card shadow-card">
      <div className="row between">
        <h3>👤 Your {shadowName(sh.level)}</h3>
        <span className="small muted">
          Lv {sh.level} · {sh.wins}W {sh.losses}L
        </span>
      </div>
      <div className="shadow-duel">
        <span className={`duelist ${winning ? 'ahead' : ''}`}>
          <Avatar hero={s.hero} size={64} />
        </span>
        <span className="duel-vs">VS</span>
        <span className={`duelist dark ${winning ? '' : 'ahead'}`}>
          <Avatar hero={s.hero} size={64} />
        </span>
      </div>
      <div className="tug">
        <div className="tug-light" style={{ width: `${pct}%` }} />
        <div className="tug-mark" style={{ left: `${pct}%` }}>
          {winning ? '🦸' : '👤'}
        </div>
      </div>
      <div className="row between small">
        <span>
          ☀️ Light <b>{sc.light}</b>
        </span>
        <span className={winning ? 'good-text' : 'muted'}>{winning ? 'You’re winning' : `${sc.dark - sc.light} more light to win · ${Math.max(1, Math.ceil((from + 7 * DAY - now) / DAY))}d left`}</span>
        <span>
          Darkness <b>{sc.dark}</b> 🌑
        </span>
      </div>
      <Info>
        It grows from every time-sink minute (+{darkPerMin(sh.level).toFixed(1)} each, {fmtDur(sink)} this week) on top of {darkBase(sh.level, s.hero.level)} base. Your XP this week is the light. The fight settles Monday: win for a Gold Chest
        (Epic every 3rd win) plus {40 * sh.level} gold. If it wins, it grows stronger, and so do its rewards.
      </Info>
    </div>
  );
}

// ================= ITEMS: PETS =================
export function PetsCard() {
  const hero = useStore((s) => s.hero);
  const { setActivePet, renamePet } = useStore.getState();
  const pets = hero.pets ?? [];
  const eggs = hero.eggs ?? [];
  const active = pets.find((p) => p.uid === hero.pet);
  if (!pets.length && !eggs.length)
    return (
      <div className="card">
        <h3>🐾 Pets</h3>
        <Empty icon="🥚" text="No pets yet. Eggs come from 7 / 30 / 100-day habit streaks, chests and dungeons, or craft a Mystery Egg.">
          <button className="btn tiny" onClick={() => useStore.getState().setTab('gear')}>
            🧺 Go to crafting
          </button>
        </Empty>
      </div>
    );
  return (
    <div className="card pets-card">
      <h3>🐾 Pets</h3>
      {active && <PetRow p={active} active onRename={(n) => renamePet(active.uid, n)} />}
      {pets
        .filter((p) => p.uid !== hero.pet)
        .map((p) => (
          <PetRow key={p.uid} p={p} onPick={() => (haptic.tap(), setActivePet(p.uid))} onRename={(n) => renamePet(p.uid, n)} />
        ))}
      {eggs.map((e, i) => (
        <div key={e.uid} className="egg-row">
          <span className={`egg ${i === 0 ? 'warm' : ''}`}><EggArt rarity={e.rarity} size={34} /></span>
          <div className="grow">
            <b>{EGG[e.rarity].name}</b>
            {i === 0 ? (
              <>
                <Bar value={e.prog} max={EGG[e.rarity].hatch} color={EGG[e.rarity].color} height={6} />
                <div className="small muted">
                  Incubating: {Math.floor(e.prog)} / {EGG[e.rarity].hatch} XP. Every XP you earn warms it.
                </div>
              </>
            ) : (
              <div className="small muted">Waiting its turn in the incubator</div>
            )}
          </div>
        </div>
      ))}
      <div className="small muted">Your companion earns 30% of your XP (double from its favourite stat) and its bonus grows every level. It evolves at levels 10 and 20.</div>
    </div>
  );
}

function PetRow({ p, active, onPick, onRename }: { p: Pet; active?: boolean; onPick?: () => void; onRename: (n: string) => void }) {
  const sp = speciesById(p.sp);
  const stage = petStage(p.level);
  return (
    <div className={`pet-row ${active ? 'active' : ''}`} style={{ ['--pc' as string]: sp.color }}>
      <span className={`pet-emoji st${stage}`}><PetIcon sp={p.sp} stage={stage} size={52} /></span>
      <div className="grow">
        <div className="row between">
          <b onClick={() => {
            const n = prompt('Name your pet', p.name);
            if (n) onRename(n);
          }}>
            {p.name} ✏️
          </b>
          <span className="small muted">Lv {p.level}{p.level >= PET_MAX ? ' (max)' : ''}</span>
        </div>
        <div className="small muted">
          {petForm(p)} · loves {sp.stat} · {petBonusText(p)}
        </div>
        {p.level < PET_MAX && <Bar value={p.xp} max={petXpToNext(p.level)} color={sp.color} height={4} />}
      </div>
      {active ? <span className="pill">Companion</span> : <button className="btn tiny" onClick={onPick}>Choose</button>}
    </div>
  );
}

/** the companion standing next to the avatar */
export function PetBuddy() {
  const hero = useStore((s) => s.hero);
  const p = hero.pets?.find((x) => x.uid === hero.pet);
  if (!p) return null;
  return (
    <div className={`pet-buddy st${petStage(p.level)}`} style={{ ['--pc' as string]: speciesById(p.sp).color }} title={`${p.name} · Lv ${p.level}`}>
      <span><PetArt sp={p.sp} stage={petStage(p.level)} size={[46, 56, 64][petStage(p.level)]} ring={false} /></span>
      <small>{p.level}</small>
    </div>
  );
}

// ================= ITEMS: MATERIALS + CRAFTING =================
export function CraftingCard() {
  const hero = useStore((s) => s.hero);
  const craft = useStore((s) => s.craft);
  const [forge, setForge] = useState(() => import.meta.env.DEV && location.hash.includes('forge'));
  const z = currentZone(hero);
  const mats = hero.mats ?? {};
  const shown = Object.keys(MATS).filter((k) => (mats[k] ?? 0) > 0 || Object.values(STAT_MAT).includes(k) || k === z.mat);
  const have = { gold: hero.gold, shards: hero.shards, mats };
  return (
    <>
      <div className="card">
        <h3>🧺 Materials</h3>
        <div className="mat-grid">
          {shown.map((k) => (
            <div key={k} className={`mat ${(mats[k] ?? 0) ? '' : 'none'}`} title={MATS[k].from} style={{ ['--mc' as string]: MATS[k].color }}>
              <span><MatArt id={k} size={26} /></span>
              <b>{mats[k] ?? 0}</b>
              <small>{MATS[k].name}</small>
            </div>
          ))}
        </div>
        <div className="small muted">
          Actions gather the material of the stat they train (⛏️ STR · 🖋️ INT · 🌿 VIT · 🔮 WIS). Monsters drop their zone’s material. Mastery finds more. You have {hero.shards ?? 0} 💎 · {hero.keys ?? 0} 🗝️
          {(hero.pouch?.reroll ?? 0) > 0 && ` · ${hero.pouch!.reroll} 📜`}
        </div>
      </div>
      <div className="card">
        <h3>⚒️ Crafting</h3>
        <div className="small muted" style={{ marginBottom: 6 }}>
          Recipes use {z.emoji} {z.name} materials. Travel to change them.
        </div>
        {RECIPES.map((rc) => {
          const cost = recipeCost(rc, z.id, hero.level);
          const ok = canAfford(cost, have);
          return (
            <div key={rc.id} className="recipe">
              <span className="recipe-emoji"><RecipeArt id={rc.id} size={34} fallback={rc.emoji} /></span>
              <div className="grow">
                <b>{rc.name}</b>
                <div className="small muted">{rc.desc}</div>
                <div className={`small ${ok ? '' : 'danger-text'}`}><CostView cost={cost} /></div>
              </div>
              <button className={`btn tiny ${ok ? 'primary' : ''}`} disabled={!ok} onClick={() => (rc.id === 'forge' ? setForge(true) : (haptic.good(), craft(rc.id)))}>
                {rc.id === 'forge' ? 'Forge…' : 'Craft'}
              </button>
            </div>
          );
        })}
      </div>
      {forge && <ForgeSheet recipe={RECIPES.find((r) => r.id === 'forge')!} onClose={() => setForge(false)} />}
    </>
  );
}

function ForgeSheet({ recipe, onClose }: { recipe: Recipe; onClose: () => void }) {
  const hero = useStore((s) => s.hero);
  const craft = useStore((s) => s.craft);
  const [slot, setSlot] = useState<Slot>('weapon');
  const [wk, setWk] = useState(0);
  const z = currentZone(hero);
  const cost = recipeCost(recipe, z.id, hero.level);
  const ok = canAfford(cost, { gold: hero.gold, shards: hero.shards, mats: hero.mats });
  const kinds = WEAPON_KINDS[hero.cls ?? 'none'];
  return (
    <Sheet open onClose={onClose} title="⚒️ Forge">
      <p className="small muted">Pick what to smith. It comes out at your best tier, Uncommon or better, with random bonus effects.</p>
      <Chips options={slotsFor(hero.cls).map((s) => ({ value: s.slot, label: `${s.icon} ${s.name}` }))} value={slot} onChange={setSlot} />
      {slot === 'weapon' && (
        <div className="wk-list">
          {kinds.map((k, i) => (
            <button key={k.name} className={`wk ${wk === i ? 'on' : ''}`} onClick={() => setWk(i)}>
              <span className="wk-icon"><GearIcon it={gearItem('weapon', Math.max(2, z.id + 2), hero.cls, i)} cls={hero.cls} rim={wk === i ? '#a78bfa' : '#3f3f46'} size={46} fallback={k.icon} /></span>
              <b>{k.name}</b>
              <small>{affixText(k.implicit)}</small>
            </button>
          ))}
        </div>
      )}
      <div className={`small ${ok ? '' : 'danger-text'}`} style={{ margin: '10px 0' }}>
        Cost: <CostView cost={cost} />
      </div>
      <button className="btn primary wide" disabled={!ok} onClick={() => (haptic.good(), craft('forge', { slot, wk }), onClose())}>
        ⚒️ Forge {slot === 'weapon' ? weaponKind(hero.cls, wk).name : slotsFor(hero.cls).find((s) => s.slot === slot)!.name}
      </button>
    </Sheet>
  );
}

// ================= MASTERY + TITLES =================
export function MasteryCard() {
  const activities = useStore((s) => s.activities);
  const sessions = useStore((s) => s.sessions);
  const good = activities.filter((a) => !a.archived && a.kind === 'good');
  if (!good.length) return null;
  return (
    <div className="card">
      <h3>📈 Mastery</h3>
      <div className="small muted" style={{ marginBottom: 6 }}>
        Every activity (your own too) levels up from the time you put in. Each level: +1% XP and +5% materials from that activity. Titles at {RANKS.map(([l, n]) => `${l} ${n}`).join(' · ')}.
      </div>
      {good.map((a) => {
        const m = masteryOf(sessions, a);
        return (
          <div key={a.id} className="mastery-row">
            <span className="mastery-emoji">{a.emoji}</span>
            <div className="grow">
              <div className="row between">
                <b>
                  {a.name} <span className="small muted">{m.rank ?? 'Untrained'}</span>
                </b>
                <span className="small">Lv {m.level}</span>
              </div>
              <Bar value={m.minutes - m.cur} max={Math.max(1, m.next - m.cur)} color={a.color} height={4} />
              <div className="small muted">
                {fmtDur(m.minutes)} total{m.level < 50 ? ` · ${fmtDur(m.next - m.minutes)} to Lv ${m.level + 1}` : ''}
                {m.level > 0 && ` · +${m.level}% XP`}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

/** every title you've unlocked */
export function useTitles(): string[] {
  const s = useStore();
  const h = s.hero;
  const out = new Set<string>();
  for (let l = 0; l <= h.level; l += 5) out.add(titleFor(l));
  const c = classInfo(h.cls);
  if (c) out.add(c.name);
  for (const a of s.activities.filter((x) => x.kind === 'good')) {
    const t = masteryOf(s.sessions, a).title;
    if (t) out.add(t);
  }
  for (const id of h.cosmetics ?? []) if (id.startsWith('title:')) out.add(cosmeticById(id)!.value);
  if ((h.shadow?.wins ?? 0) >= 1) out.add('Shadowbane');
  if ((h.shadow?.wins ?? 0) >= 10) out.add('Bane of the Dark');
  for (const z of ZONES) if (h.bossIndex >= (z.id + 1) * 3) out.add(`Conqueror of ${z.name.replace(/^The /, '')}`);
  const clears = Object.values(h.dungeonClears ?? {}).reduce((a, b) => a + b, 0);
  if (clears >= 1) out.add('Dungeon Delver');
  if (clears >= 10) out.add('Dungeon Master');
  if ((h.pets?.length ?? 0) >= 3) out.add('Beastmaster');
  if (h.pets?.some((p) => p.level >= 20)) out.add('Tamer of Legends');
  if ((h.ascensions ?? 0) > 0) out.add('Ascended');
  for (const t of TOWNS) if (h.exalted?.includes(t.zone)) out.add(t.title);
  const b = h.bestiary ?? {};
  if (BEASTS.filter((x) => (b[x.name] ?? 0) >= BEAST_STEPS[1]).length >= 10) out.add('Monster Hunter');
  // Loremaster stays earned as new monsters arrive: it asks for as many kinds as the original world had
  const seen = BEASTS.filter((x) => (b[x.name] ?? 0) >= BEAST_STEPS[0]).length;
  if (seen >= 36) out.add('Loremaster');
  if (seen >= BEASTS.length) out.add('Grand Loremaster');
  if ((h.elites ?? 0) >= 10) out.add('Elite Hunter');
  if ((h.elites ?? 0) >= 50) out.add('Bane of Champions');
  const pages = chronicleCount(h);
  if (pages >= 36) out.add('Chronicler');
  if (pages >= CHRONICLE_TOTAL) out.add('Keeper of the Chronicle');
  if (Object.values(h.story ?? {}).filter((n) => n >= 12).length >= 3) out.add('Beloved of the Realm');
  if (h.bossIndex >= 54) out.add('Reborn');
  if ((h.heroicClears ?? 0) >= 1) out.add('the Heroic');
  if ((h.heroicClears ?? 0) >= 10) out.add('Unbreakable');
  return [...out];
}

export function TitlePicker({ onClose }: { onClose: () => void }) {
  const hero = useStore((s) => s.hero);
  const setTitle = useStore((s) => s.setTitle);
  const titles = useTitles();
  return (
    <Sheet open onClose={onClose} title="🏷️ Your title">
      <p className="small muted">Shown under your hero’s name. Unlock more with mastery, bosses, dungeons, pets and beating your Shadow.</p>
      <div className="title-list">
        <button className={`chip ${!hero.title ? 'on' : ''}`} onClick={() => (setTitle(undefined), onClose())}>
          Auto ({titleFor(hero.level)})
        </button>
        {titles.map((t) => (
          <button key={t} className={`chip ${hero.title === t ? 'on' : ''}`} onClick={() => (haptic.tap(), setTitle(t), onClose())}>
            {t}
          </button>
        ))}
      </div>
    </Sheet>
  );
}

export const usePowerNote = () => {
  const hero = useStore((s) => s.hero);
  return heroPower(hero);
};
