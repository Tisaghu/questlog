import { StyleShopCard } from '../components/StyleShop';
import { MerchantCard, StallCard } from '../components/Merchant';
import { scaled } from '../prices';
import { useEffect, useState } from 'react';
import { exportData, useStore, type Data } from '../store';
import type { Slot, StatKey } from '../types';
import {
  ACHIEVEMENTS, BODY_MAX, BODY_STEPS, bodyStage, POTION, STAT_INFO, slotsFor, TIERS, TRAIN_PER_POINT, bossAt, critChance, damageReduction, gearItem, instItem, itemById, itemPower, JEWELRY, maxHp,
  titleFor, totalStats, xpToNext, type Item,
} from '../game';
import { alarmSoundName, exactAlarmHint, haptic, liveUpdateStatus, openExactAlarmSettings, openLiveUpdateSettings, pickAlarmSound } from '../native';
import { uid } from '../time';
import { Avatar } from '../art/Avatar';
import { Bar, Chips, Info, Sheet } from '../components/ui';
import { DeedListEditor } from '../components/DeedEditor';
import { NudgeSettingsBox } from '../components/AppLinker';
import { PcLinkBox } from '../components/PcLink';
import { ClassSkillsCard } from '../components/Skills';
import { AdventureCard, AscendCard, EquipmentCard, TalentsCard } from '../components/Progression';
import { armorTotal, bonusesFor } from '../effects';
import { classInfo } from '../classes';
import { RARITY } from '../gear';
import { GemsCard } from '../components/Loot';
import { TownCard } from '../components/Town';
import { BestDrops } from '../components/BestDrops';
import { EpicQuestsCard, HomeCard } from '../components/Home';
import { BossCard } from '../components/Loot';
import { BountiesCard, ChestsCard, CraftingCard, DungeonCard, MasteryCard, PetBuddy, ShadowCard, TitlePicker, ZoneCard } from '../components/World';
import { GearIcon } from '../art/ItemArt';
import { nextLevelGift } from '../game';
import { ChronicleCard } from '../components/Chronicle';
import { StatArt } from '../art/StatArt';
import { Medal } from '../art/Medal';
import { JourneyCard } from '../components/Journey';
import { UpdateRow } from '../components/Updates';
import { FeedbackRow } from '../components/Feedback';
import { useOpenItem } from '../components/Hub';

function AvatarGallery() {
  const hero = useStore((s) => s.hero);
  const classes = [undefined, 'warrior', 'mage', 'druid', 'rogue'] as const;
  const tiers = [-1, 4, 8, 13];
  if (location.hash.includes('weapons')) {
    return (
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 4 }}>
        {classes.flatMap((c) =>
          [0, 1, 2, 3, 4, 5, 6].map((wk) => {
            const g = { uid: `w${wk}`, slot: 'weapon' as const, tier: 9, rarity: 'epic' as const, plus: 0, affixes: [], wk };
            return (
              <div key={`${c}${wk}`} style={{ textAlign: 'center', fontSize: 10 }}>
                <Avatar hero={{ ...hero, cls: c, inventory: [g], equipped: { weapon: g.uid } }} size={110} />
                <div>
                  {c ?? 'none'} {wk}
                </div>
              </div>
            );
          }),
        )}
      </div>
    );
  }
  if (location.hash.includes('bodies')) {
    const steps = [0, 7, 21, 32];
    const zero = { STR: 0, INT: 0, VIT: 0, WIS: 0 };
    return (
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: 4 }}>
        {classes.flatMap((c) =>
          steps.map((v) => (
            <div key={`${c}${v}`} style={{ textAlign: 'center', fontSize: 10 }}>
              <Avatar hero={{ ...hero, cls: c, equipped: {}, stats: { STR: v, INT: v, VIT: v, WIS: v }, trained: zero }} size={110} />
              <div>
                {c ?? 'none'} stats {v}
              </div>
            </div>
          )),
        )}
      </div>
    );
  }
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 4 }}>
      {classes.flatMap((c) =>
        tiers.map((t) => {
          const eq = t < 0 ? {} : Object.fromEntries((['weapon', 'helmet', 'armor', 'shield', 'boots', 'cape'] as const).map((sl) => [sl, `${sl}:${t}`]));
          return (
            <div key={`${c}${t}`} style={{ textAlign: 'center', fontSize: 10 }}>
              <Avatar hero={{ ...hero, cls: c, equipped: eq }} size={110} />
              <div>{c ?? 'none'} {t < 0 ? 'bare' : TIERS[t].name}</div>
            </div>
          );
        }),
      )}
    </div>
  );
}

export function HeroScreen() {
  if (import.meta.env.DEV && location.hash.includes('avatars')) return <AvatarGallery />;
  const hero = useStore((s) => s.hero);
  const { buyPotion, allocate } = useStore.getState();
  const [spending, setSpending] = useState(() => import.meta.env.DEV && location.hash.includes('spend'));
  const [titles, setTitles] = useState(false);
  useOpenItem((id) => id === 'spend' && setSpending(true));
  const st = totalStats(hero);
  const mhp = maxHp(hero);

  return (
    <div className="screen">
      <div className="hero-card">
        <div className="avatar-wrap">
          <Avatar hero={hero} size={150} />
          <PetBuddy />
        </div>
        <div className="hero-name">{hero.name}</div>
        <div className="hero-title" onClick={() => setTitles(true)}>
          {(hero.ascensions ?? 0) > 0 && <span className="asc-stars">{'★'.repeat(Math.min(hero.ascensions!, 5))} </span>}
          Level {hero.level} · <u>{hero.title ?? titleFor(hero.level)}</u> 🏷️
          {classInfo(hero.cls) && ` · ${classInfo(hero.cls)!.icon} ${classInfo(hero.cls)!.name}`}
        </div>
        <div className="hero-bars wide">
          <div className="bar-label">
            <span>⭐ XP</span>
            <span>
              {hero.xp} / {xpToNext(hero.level)}
            </span>
          </div>
          <Bar value={hero.xp} max={xpToNext(hero.level)} color="linear-gradient(90deg,#8b5cf6,#ec4899)" height={10} />
          {nextLevelGift(hero.level) && (
            <div className="next-gift">
              🎁 Level {nextLevelGift(hero.level)!.at}: {nextLevelGift(hero.level)!.text}
            </div>
          )}
          <div className="bar-label">
            <span>❤️ HP</span>
            <span>
              {hero.hp} / {mhp}
            </span>
          </div>
          <Bar value={hero.hp} max={mhp} color="linear-gradient(90deg,#dc2626,#f87171)" height={10} />
        </div>
        <div className="row gap center">
          <span className="gold-pill big">🪙 {hero.gold}</span>
          <button className="btn tiny" onClick={buyPotion}>
            🧪 Potion ({scaled(POTION.price, hero.level)}🪙, +{scaled(POTION.heal, hero.level)} HP)
          </button>
        </div>
      </div>

      <AscendCard />
      <ClassSkillsCard />
      <TalentsCard />
      <div className="card">
        <div className="row between">
          <h3>Stats</h3>
          {hero.statPoints > 0 && (
            <button className="pill gold" onClick={() => setSpending(true)}>
              ✨ {hero.statPoints} point{hero.statPoints > 1 ? 's' : ''} to spend
            </button>
          )}
        </div>
        {(Object.keys(STAT_INFO) as StatKey[]).map((k) => (
          <div key={k} className="stat-line">
            <span className="stat-icon">
              <StatArt stat={k} size={30} />
            </span>
            <div className="grow">
              <div className="row between">
                <b>
                  {STAT_INFO[k].name} <span style={{ color: STAT_INFO[k].color }}>{st[k]}</span>
                </b>
                <span className="small muted">
                  training {Math.floor(hero.training[k])}/{TRAIN_PER_POINT}
                </span>
              </div>
              <Bar value={hero.training[k]} max={TRAIN_PER_POINT} color={STAT_INFO[k].color} height={4} />
            </div>
            {hero.statPoints > 0 && (
              <button className="btn tiny primary" aria-label={`Put a point in ${STAT_INFO[k].name}`} onClick={() => (allocate(k), haptic.good())}>
                +1
              </button>
            )}
          </div>
        ))}
        <div className="small muted">
          💥 {(critChance(hero) * 100).toFixed(1)}% crit · 🛡️ {(armorTotal(hero) * 100).toFixed(0)}% armor · ⭐ +{st.INT}% XP · 🪙 +{st.WIS}% gold
        </div>
        <Info label="What stats do">
          {(Object.keys(STAT_INFO) as StatKey[]).map((k) => (
            <div key={k}>
              {STAT_INFO[k].icon} <b>{STAT_INFO[k].name}</b>: {STAT_INFO[k].desc}
            </div>
          ))}
          <div style={{ marginTop: 6 }}>Your hero’s look shows the stats you’ve earned (not gear): 💪 STR builds muscle, 🔮 INT summons runes, ❤️ VIT grows a life aura, 🦉 WIS brings an owl companion.</div>
        </Info>
      </div>

      {spending && <SpendPoints onClose={() => setSpending(false)} />}
      {titles && <TitlePicker onClose={() => setTitles(false)} />}
    </div>
  );
}

/** gear: what you wear, the armory, gems and materials */
export function GearScreen() {
  const setTab = useStore((s) => s.setTab);
  return (
    <div className="screen">
      <EquipmentCard onArmory={() => setTab('armory')} />
      <BestDrops />
      <GemsCard />
      <CraftingCard />
    </div>
  );
}

/** the armory: plain gear for gold, with a try-on preview */
export function ArmoryScreen() {
  return (
    <div className="screen">
      <div className="card">
        <Armory />
      </div>
    </div>
  );
}

/** the general shop: the traveling merchant's daily wares and the style shop */
export function ShopScreen() {
  return (
    <div className="screen">
      <StallCard />
      <MerchantCard />
      <StyleShopCard />
    </div>
  );
}

/** trophies: activity mastery and achievements */
export function TrophiesScreen() {
  const achievements = useStore((s) => s.achievements);
  return (
    <div className="screen">
      <JourneyCard />
      <MasteryCard />
      <div className="card">
        <h3>
          Achievements {Object.keys(achievements).length}/{ACHIEVEMENTS.length}
        </h3>
        <div className="ach-grid">
          {ACHIEVEMENTS.map((a) => (
            <div key={a.id} className={`ach ${achievements[a.id] ? 'on' : ''}`} title={a.desc}>
              <Medal icon={a.icon} on={!!achievements[a.id]} size={34} />
              <b>{a.name}</b>
              <small>{a.desc}</small>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/** the world, split three ways */
export function FightScreen() {
  return (
    <div className="screen">
      <ZoneCard />
      <BossCard />
      <AdventureCard />
      <DungeonCard />
      <ShadowCard />
    </div>
  );
}
export function TownScreen() {
  return (
    <div className="screen">
      <ChestsCard />
      <BountiesCard />
      <TownCard />
      <ChronicleCard />
    </div>
  );
}
export function HomeScreen() {
  return (
    <div className="screen">
      <HomeCard />
      <EpicQuestsCard />
    </div>
  );
}

const statStr = (it: Item) =>
  Object.entries(it.stats)
    .map(([k, v]) => `+${v} ${k}`)
    .join(' ');

function Armory() {
  const hero = useStore((s) => s.hero);
  const buy = useStore((s) => s.buyItem);
  const equip = useStore((s) => s.equip);
  const [slot, setSlot] = useState<Slot>('weapon');
  const [preview, setPreview] = useState<string | null>(null);
  const prevItem = itemById(preview ?? undefined, hero.cls);
  return (
    <>
      <h3>🗡️ Armory</h3>
      <div className="shop-preview">
        <Avatar hero={hero} size={110} preview={preview ? { [slot]: preview } : undefined} />
        <div>
          <div className="gold-pill big">🪙 {hero.gold}</div>
          {prevItem && (
            <div className="small">
              <b>{prevItem.name}</b>
              <br />
              {statStr(prevItem)}
            </div>
          )}
        </div>
      </div>
      <Chips options={slotsFor(hero.cls).filter((s) => !JEWELRY.includes(s.slot)).map((s) => ({ value: s.slot, label: s.icon }))} value={slot} onChange={(s) => (setSlot(s), setPreview(null))} />
      {(() => {
        const wornG = (hero.inventory ?? []).find((g) => g.uid === hero.equipped[slot]);
        const w = wornG && instItem(wornG, hero.cls);
        return (
          <div className="small muted">
            Wearing: {w ? <b style={{ color: RARITY[wornG!.rarity].color }}>{w.name}</b> : 'nothing'}
            {w && ` (${statStr(w)})`}
          </div>
        );
      })()}
      <div className="shop-list">
        {TIERS.map((_, i) => {
          const it = gearItem(slot, i, hero.cls);
          const mine = (hero.inventory ?? []).filter((g) => g.slot === slot && g.tier === i && g.rarity === 'common' && g.leg === undefined && !g.affixes.length && !g.plus && (slot !== 'weapon' || !g.wk));
          const wornG = (hero.inventory ?? []).find((g) => g.uid === hero.equipped[slot]);
          const wearing = mine.find((g) => g.uid === hero.equipped[slot]);
          const owned = mine.length > 0;
          const diff = itemPower(it) - itemPower(wornG && instItem(wornG, hero.cls));
          const locked = hero.level < it.level;
          const afford = hero.gold >= it.price;
          return (
            <div key={it.id} className={`shop-item ${locked ? 'locked' : ''} ${preview === it.id ? 'sel' : ''}`} onClick={() => setPreview(it.id)}>
              <span className="gear-ico" style={{ borderColor: it.trim }}>
                <GearIcon it={it} cls={hero.cls} rim={it.glow ?? it.trim} size={42} />
              </span>
              <div className="grow">
                <b>{it.name}</b>
                <div className="small muted">
                  {statStr(it)}
                  {locked && ` · 🔒 Lv ${it.level}`}
                  {!wearing && diff !== 0 && <span className={diff > 0 ? 'good' : 'bad'}> · {diff > 0 ? '▲' : '▼'}{Math.abs(diff)} vs worn</span>}
                </div>
              </div>
              {wearing ? (
                <span className="pill green">✓ Equipped</span>
              ) : owned ? (
                <button
                  className="btn tiny"
                  onClick={(e) => {
                    e.stopPropagation();
                    equip(slot, mine[0].uid);
                    haptic.tap();
                  }}
                >
                  Owned · Equip
                </button>
              ) : (
                <button
                  className={`btn tiny ${afford && !locked ? 'primary' : ''}`}
                  disabled={locked || !afford}
                  onClick={(e) => {
                    e.stopPropagation();
                    buy(it.id);
                    haptic.good();
                  }}
                >
                  🪙 {it.price}
                </button>
              )}
            </div>
          );
        })}
      </div>
      <p className="small muted">Amulets and rings are never sold: find them as loot. Armory gear is always Common. Rarer gear with bonus effects drops from quests, habits, deeds, adventures and bosses.</p>
    </>
  );
}

/** spend stat points with the hero in view, so body changes are visible */
function SpendPoints({ onClose }: { onClose: () => void }) {
  const hero = useStore((s) => s.hero);
  const allocate = useStore((s) => s.allocate);
  const st = totalStats(hero);
  const stages = (Object.keys(STAT_INFO) as StatKey[]).map((k) => bodyStage(hero, k)).join('');
  const [first] = useState(stages); // only flash when the look actually changes
  return (
    <Sheet open onClose={onClose} title="✨ Spend stat points">
      <div className="spend-hero">
        <div key={stages} className={stages === first ? '' : 'avatar-pop'}>
          <Avatar hero={hero} size={130} />
        </div>
        <div className={`spend-left ${hero.statPoints ? '' : 'done'}`}>
          <b>{hero.statPoints}</b>
          <small>point{hero.statPoints === 1 ? '' : 's'} left</small>
        </div>
      </div>
      {(Object.keys(STAT_INFO) as StatKey[]).map((k) => {
        const own = hero.stats[k] + hero.trained[k];
        const stage = bodyStage(hero, k);
        const next = BODY_STEPS[stage + 1];
        return (
          <div key={k} className="stat-line">
            <span className="stat-icon">
              <StatArt stat={k} size={30} />
            </span>
            <div className="grow">
              <b>
                {STAT_INFO[k].name} <span style={{ color: STAT_INFO[k].color }}>{st[k]}</span>
              </b>
              <div className="small muted">
                {BODY_LOOK[k]} · {next !== undefined ? `next change in ${next - own} point${next - own === 1 ? '' : 's'}` : 'maxed out!'}
              </div>
              <div className="pips">
                {Array.from({ length: BODY_MAX }, (_, i) => (
                  <i key={i} className={i < stage ? 'on' : ''} />
                ))}
              </div>
            </div>
            <button className="btn tiny primary" disabled={hero.statPoints <= 0} onClick={() => (allocate(k), haptic.tap())}>
              +1
            </button>
          </div>
        );
      })}
      <p className="small muted">Only points you earn change your hero’s look; gear stats don’t.</p>
      <button className="btn big primary" onClick={onClose}>
        Done
      </button>
    </Sheet>
  );
}
const BODY_LOOK: Record<StatKey, string> = { STR: '💪 Muscle', INT: '🔮 Runes', VIT: '❤️ Life aura', WIS: '🦉 Owl' };

const SKINS = ['#f1c27d', '#e0ac69', '#c68642', '#8d5524', '#ffdbac', '#a1665e'];
const HAIRS = ['#4a3020', '#1f1a17', '#d6b370', '#a0522d', '#e5e5e5', '#7c3aed', '#ef4444', '#22d3ee'];

export function SettingsSheet({ onClose }: { onClose: () => void }) {
  const hero = useStore((s) => s.hero);
  const settings = useStore((s) => s.settings);
  const deeds = useStore((s) => s.deeds);
  const { updateHero, saveDeeds, importData, resetAll, toast } = useStore.getState();
  const [hint, setHint] = useState<string | null>(null);
  const [sound, setSound] = useState<string | null>(null);
  const [live, setLive] = useState<{ supported: boolean; allowed: boolean } | null>(null);
  useEffect(() => {
    exactAlarmHint().then(setHint);
    alarmSoundName().then(setSound);
    liveUpdateStatus().then(setLive);
    const t = setInterval(() => liveUpdateStatus().then(setLive), 2000);
    return () => clearInterval(t);
  }, []);

  const doExport = async () => {
    const json = JSON.stringify(exportData());
    try {
      await navigator.clipboard.writeText(json);
      toast('Backup copied to clipboard. Paste it somewhere safe.', 'good');
    } catch {
      prompt('Copy this backup:', json);
    }
  };
  const doImport = () => {
    const raw = prompt('Paste your backup JSON:');
    if (!raw) return;
    try {
      const d = JSON.parse(raw) as Data;
      if (!d.hero || !d.activities) throw new Error('bad');
      if (confirm('Replace ALL current data with this backup?')) {
        importData(d);
        toast('Backup restored', 'good');
      }
    } catch {
      toast('That doesn’t look like a valid backup', 'bad');
    }
  };

  return (
    <Sheet open onClose={onClose} title="⚙️ Settings" reportPage>
      <FeedbackRow onClose={onClose} />
      <label className="field">
        <span>Hero name</span>
        <input value={hero.name} onChange={(e) => updateHero({ name: e.target.value.slice(0, 24) })} />
      </label>
      <h3>Appearance</h3>
      <div className="color-pick">
        {SKINS.map((c) => (
          <button key={c} className={hero.skin === c ? 'on' : ''} style={{ background: c }} onClick={() => updateHero({ skin: c })} />
        ))}
      </div>
      <div className="color-pick">
        {HAIRS.map((c) => (
          <button key={c} className={hero.hair === c ? 'on' : ''} style={{ background: c }} onClick={() => updateHero({ hair: c })} />
        ))}
      </div>
      <label className="check-row">
        <input type="checkbox" checked={settings.haptics} onChange={(e) => useStore.setState({ settings: { ...settings, haptics: e.target.checked } })} />
        Vibration feedback
      </label>
      {live && (
        <div className={live.supported && live.allowed ? 'ok-box' : 'warn-box'}>
          <b>📌 Pinned timer notification</b>
          <div className="small">
            {!live.supported
              ? 'Your Android version doesn’t support Live Updates. Running timers are still pinned high in the shade and shown on the lock screen.'
              : live.allowed
                ? 'Live Updates are on: running timers sit at the very top of your notifications and lock screen, with a time chip in the status bar.'
                : 'Turn on Live Updates to pin running timers to the very top of your notifications and lock screen.'}
          </div>
          {live.supported && !live.allowed && (
            <button className="btn tiny primary" style={{ marginTop: 8 }} onClick={openLiveUpdateSettings}>
              Turn on Live Updates
            </button>
          )}
        </div>
      )}
      {hint && (
        <div className="warn-box">
          {hint}{' '}
          <button className="btn tiny" onClick={openExactAlarmSettings}>
            Allow exact alarms
          </button>
        </div>
      )}

      {sound !== null && (
        <div className="setting-row">
          <div className="grow">
            <b>⏰ Break timer alarm sound</b>
            <div className="small muted">{sound}</div>
          </div>
          <button className="btn tiny" onClick={() => pickAlarmSound().then((n) => n && setSound(n))}>
            Change
          </button>
        </div>
      )}

      <NudgeSettingsBox />
      <PcLinkBox />

      <h3>Deeds list (break timer)</h3>
      <DeedListEditor />

      <UpdateRow />

      <h3>Backup</h3>
      <div className="row gap">
        <button className="btn grow" onClick={doExport}>
          ⬆️ Export
        </button>
        <button className="btn grow" onClick={doImport}>
          ⬇️ Import
        </button>
      </div>
      <button
        className="btn ghost danger-text"
        onClick={() => confirm('Erase EVERYTHING and start over?') && confirm('Really? This cannot be undone.') && (resetAll(), onClose())}
      >
        Reset all data
      </button>
    </Sheet>
  );
}
