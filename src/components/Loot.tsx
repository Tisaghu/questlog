// Boss loot tables, re-fights, gem sockets and the gem pouch.
import { scaled } from '../prices';
import { useState } from 'react';
import { useStore, advFocus, bossTarget, lootUnlocked, refightHp, wornDown } from '../store';
import type { Hero } from '../types';
import { bossAt, heroPower, slotsFor } from '../game';
import { RARITY, WHEN_TEXT, affixRange } from '../gear';
import { BONUS_ROLL, MARKS, RARE_PITY, SIGNATURE_REPEAT, dungeonTable, markCost, markZone, rareChance, storyTable, tableKey, type BossLoot } from '../bossloot';
import { bossSetName, bossSetSteps, wornSets } from '../bosssets';
import { fxText } from '../talents';
import { GEMS, GEM_MAXQ, GEM_QUALITIES, GEM_TYPES, combineCost, gemEmoji, gemId, gemName, gemText, parseGem } from '../gems';
import { dungeonLootTier, storyLootTier } from '../loot';
import { ZONES, bossPower, powerFactor } from '../world';
import { haptic } from '../native';
import { Bar, Info, Sheet } from './ui';
import { Creature } from '../art/creatures';
import { GemArt } from '../art/GemArt';
import { CreatureIcon } from '../art/CreatureIcon';

const SRC_NAME: Record<string, string> = { timer: 'tracked time', task: 'quests', habit: 'habits', deed: 'deeds', note: 'notes' };
/** "+8–14% XP from quests" */
export function rangeText(l: BossLoot['fx'][number], tier: number, rare: boolean) {
  const [lo, hi] = affixRange(l.k, l.src, l.when, tier, rare ? 'legendary' : 'epic');
  const v = `${lo}–${hi}`;
  const w = l.when ? ` ${WHEN_TEXT[l.when]}` : '';
  switch (l.k) {
    case 'xp':
      return `+${v}% XP from ${l.src ? SRC_NAME[l.src] : 'everything'}${w}`;
    case 'gold':
      return `+${v}% gold${w}`;
    case 'crit':
      return `+${v}% crit${w}`;
    case 'boss':
      return `+${v}% boss damage${w}`;
    case 'armor':
      return `${v}% less damage taken${w}`;
    case 'bank':
      return `+${v}% time banked${w}`;
    case 'loot':
      return `+${v}% loot find${w}`;
    case 'mobs':
      return `+${v}% adventure progress${w}`;
    case 'cdr':
      return `${v}% faster cooldowns${w}`;
    case 'mats':
      return `+${v}% materials${w}`;
    case 'petxp':
      return `+${v}% pet XP${w}`;
    case 'dungeon':
      return `+${v}% dungeon progress${w}`;
    case 'light':
      return `+${v}% light vs Shadow${w}`;
  }
}

/** what you have of a loot piece: best roll in your bag, or found before */
function ownedOf(h: Hero, id: string) {
  const mine = (h.inventory ?? []).filter((g) => g.bd === id);
  const best = mine.reduce((a, g) => Math.max(a, g.rq ?? 0), -1);
  return { n: mine.length, best, found: (h.found ?? []).includes(`bd:${id}`) };
}

export function LootTableSheet({ kind, i, onClose }: { kind: 'story' | 'dungeon'; i: number; onClose: () => void }) {
  const hero = useStore((s) => s.hero);
  const table = kind === 'story' ? storyTable(i) : dungeonTable(i);
  const tier = kind === 'story' ? storyLootTier(i) : dungeonLootTier(i);
  const title = kind === 'story' ? `${bossAt(i).icon} ${bossAt(i).name}` : `${ZONES[i].dungeon.bossEmoji} ${ZONES[i].dungeon.boss}`;
  const slotName = (s: string) => slotsFor(hero.cls).find((x) => x.slot === s)?.name ?? s;
  const { buyLoot, setPin } = useStore.getState();
  const key = tableKey(kind, i);
  const dry = hero.luck?.[key] ?? 0;
  const z = markZone(kind, i);
  const marks = hero.marks?.[z] ?? 0;
  const open = table[0] ? lootUnlocked(hero, table[0]) : false;
  const worn = wornSets(hero).get(key) ?? 0;
  const pr = rareChance(table, dry);
  const regW = table.filter((x) => !x.rare).reduce((a, x) => a + x.weight, 0);
  const pieceChance = (l: BossLoot) => (l.rare ? pr : ((1 - pr) * l.weight) / regW);
  return (
    <Sheet open onClose={onClose} title={`📜 ${title}`}>
      <div className="luck-box">
        <div className="row between">
          <b>🍀 Luck</b>
          <span className="small muted">
            {dry}/{RARE_PITY} · {Math.round(rareChance(table, dry) * 100)}% rare next kill
          </span>
        </div>
        <Bar value={dry} max={RARE_PITY - 1} color="linear-gradient(90deg,#22c55e,#fbbf24)" height={6} />
        <div className="small muted">Every kill without the 🌟 rare piece makes it likelier; it’s guaranteed by kill {RARE_PITY}.</div>
      </div>
      <div className="luck-box">
        <div className="row between">
          <b>🎖️ {ZONES[z].name} Marks</b>
          <span className="pill gold">{marks}</span>
        </div>
        <div className="small muted">
          {kind === 'story' ? `First kill +${MARKS.first}, re-fights +${MARKS.refight}` : `Each clear +${MARKS.dungeon}`}. Spend them below on the exact piece you want{open ? '' : ' (opens once you’ve beaten this boss)'}.
        </div>
      </div>
      <p className="small muted">
        Every kill drops 1 piece from this table ({Math.round(BONUS_ROLL * 100)}% chance of a 2nd regular piece). Each drop rolls its bonuses, so a second copy can be stronger: the <b>roll %</b> shows how close to perfect it is.
        {kind === 'story' && ` Its 👑 legendary ${bossAt(i).drop.name} drops on the first kill, then ${Math.round(SIGNATURE_REPEAT * 100)}% of re-fights.`}
      </p>
      <div className="shop-list">
        {table.map((l) => {
          const o = ownedOf(hero, l.id);
          const color = RARITY[l.rare ? 'legendary' : 'epic'].color;
          return (
            <div key={l.id} className={`shop-item loot-row ${o.n ? 'worn' : ''}`}>
              <div className="grow">
                <div className="row between">
                  <b style={{ color }}>{l.name}</b>
                  <span className={`pill ${l.rare ? 'gold' : 'purple'}`}>{Math.round(pieceChance(l) * 100)}%</span>
                </div>
                <div className="small muted">
                  {l.rare ? '🌟 Rare · Legendary' : 'Epic'} · {slotName(l.slot)}
                </div>
                {l.fx.map((f, n) => (
                  <div key={n} className="small affix">
                    ✦ {rangeText(f, tier, l.rare)}
                  </div>
                ))}
                <div className="small" style={{ color: o.n ? '#4ade80' : undefined }}>
                  {o.n ? `✓ In your bag${o.n > 1 ? ` ×${o.n}` : ''} · best roll ${o.best}%` : o.found ? '📖 Found before (not in your bag)' : <span className="muted">Not found yet</span>}
                </div>
                <div className="row gap" style={{ marginTop: 4 }}>
                  <button className="btn tiny primary" disabled={!open || marks < markCost(l)} onClick={() => (haptic.good(), buyLoot(l.id))}>
                    🎖️ Buy · {markCost(l)}
                  </button>
                  <button className={`btn tiny ${hero.pin?.id === l.id ? '' : 'ghost'}`} onClick={() => (haptic.tap(), setPin(hero.pin?.id === l.id ? undefined : { k: 'loot', id: l.id }))}>
                    {hero.pin?.id === l.id ? '📌 Pinned' : '📌 Pin'}
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
      <h3>
        🧩 {bossSetName(key)} ({worn}/{table.length} worn)
      </h3>
      <div className="small muted">Wear several pieces from this table at once for set bonuses.</div>
      {bossSetSteps(key).map((st) => (
        <div key={st.pieces} className={`small set-step ${worn >= st.pieces ? 'on' : ''}`}>
          <b>{st.pieces} pieces:</b> {st.fx.map((f) => fxText(f)).join(' · ')}
        </div>
      ))}
    </Sheet>
  );
}

/** the story boss card: current target (story or re-fight), power check, loot + re-fight buttons */
export function BossCard() {
  const hero = useStore((s) => s.hero);
  const setRefight = useStore((s) => s.setRefight);
  const [sheet, setSheet] = useState<'loot' | 'refight' | null>(() => (import.meta.env.DEV ? ((location.hash.match(/boss=(\w+)/)?.[1] as 'loot') ?? null) : null));
  const t = bossTarget(hero);
  const paused = advFocus(hero);
  const setFocus = useStore((s) => s.setFocus);
  const power = heroPower(hero);
  const worn = wornDown(hero);
  const f = powerFactor(power, t.power, t.i < 3) * (1 + worn);
  const tone = f >= 1.1 ? 'easy' : f >= 0.9 ? 'even' : f >= 0.65 ? 'hard' : 'deadly';
  const found = storyTable(t.i).filter((l) => (hero.found ?? []).includes(`bd:${l.id}`)).length;
  return (
    <div className={`card boss-card ${paused ? 'paused' : ''}`} style={{ ['--c' as string]: t.boss.color }}>
      <div className="row between">
        <div className="small upper muted">{t.refight ? `🔁 Re-fight · ${t.boss.zone}` : `Story boss #${t.i + 1} · ${t.boss.zone}`}</div>
        {(hero.bossKills?.[t.i] ?? 0) > 0 && <span className="small muted">Killed ×{hero.bossKills![t.i]}</span>}
      </div>
      <div className="boss-row">
        <span className="boss-art"><Creature name={t.boss.name} size={92} /></span>
        <div className="grow">
          <div className="boss-name">{t.boss.name}</div>
          <div className="bar" style={{ height: 12 }}>
            <div className="bar-fill" style={{ width: `${Math.max(0, 100 - (t.dmg / t.hp) * 100)}%`, background: t.boss.color }} />
          </div>
          <div className="small muted">
            {Math.max(0, t.hp - t.dmg)} / {t.hp} HP · {found}/3 loot found{!t.refight && <> · 👑 {t.boss.drop.name}</>}
          </div>
          <div className="small muted">
            🍀 Luck {hero.luck?.[tableKey('story', t.i)] ?? 0}/{RARE_PITY} · 🎖️ {hero.marks?.[markZone('story', t.i)] ?? 0} marks
          </div>
        </div>
      </div>
      <div className="zone-stats">
        <span>
          ⚡ Power <b>{power}</b> vs <b>{t.power}</b>
        </span>
        <span className={`rating ${tone}`}>×{f.toFixed(2)} damage</span>
      </div>
      {worn > 0 && <div className="small good-text">🪓 Worn down: +{Math.round(worn * 100)}% damage, growing each day this fight goes on</div>}
      {paused ? (
        <div className="row between">
          <span className="small muted">⏸️ Waiting: your actions are hunting on your adventure</span>
          <button className="btn tiny primary" onClick={() => (haptic.tap(), setFocus('boss'))}>
            🎯 Focus here
          </button>
        </div>
      ) : (
        hero.adventure && <span className="focus-pill">🎯 Focus: your actions hit this boss</span>
      )}
      <div className="row gap wrap">
        <button className="btn tiny" onClick={() => setSheet('loot')}>
          📜 Loot table
        </button>
        {hero.bossIndex > 0 && (
          <button className="btn tiny" onClick={() => setSheet('refight')}>
            🔁 Re-fight a boss
          </button>
        )}
        {t.refight && (
          <button className="btn tiny primary" onClick={() => (haptic.tap(), setRefight(undefined))}>
            📖 Back to the story
          </button>
        )}
      </div>
      <Info>
        {t.refight
          ? 'Every good action hits this boss instead of the story boss. It comes back after each kill, so you can farm its loot.'
          : 'Every good action deals damage. Better gear = more power = more damage. Time sinks and missed habits let it hit back. A long fight wears it down: from the 4th day you deal +15% more damage each day, up to double.'}
      </Info>
      {sheet === 'loot' && <LootTableSheet kind="story" i={t.i} onClose={() => setSheet(null)} />}
      {sheet === 'refight' && <RefightSheet onClose={() => setSheet(null)} />}
    </div>
  );
}

function RefightSheet({ onClose }: { onClose: () => void }) {
  const hero = useStore((s) => s.hero);
  const setRefight = useStore((s) => s.setRefight);
  const [loot, setLoot] = useState<number | null>(null);
  const power = heroPower(hero);
  const list = Array.from({ length: hero.bossIndex }, (_, i) => i).reverse();
  return (
    <Sheet open onClose={onClose} title="🔁 Re-fight a boss">
      <p className="small muted">
        Beaten bosses can be fought again for their loot tables. A re-fight has 30% of the boss’s HP. Your story boss keeps its damage while you’re away, and so does a re-fight you switch off.
      </p>
      <div className="shop-list">
        {list.map((i) => {
          const b = bossAt(i);
          const f = powerFactor(power, bossPower(i), i < 3);
          const tone = f >= 1.1 ? 'easy' : f >= 0.9 ? 'even' : f >= 0.65 ? 'hard' : 'deadly';
          const found = storyTable(i).filter((l) => (hero.found ?? []).includes(`bd:${l.id}`)).length;
          const on = hero.refight?.i === i;
          const saved = hero.refightProg?.[i];
          return (
            <div key={i} className={`shop-item ${on ? 'sel' : ''}`}>
              <span className="codex-art"><CreatureIcon name={b.name} size={46} fallback={b.icon} /></span>
              <div className="grow">
                <b>{b.name}</b>
                <div className="small muted">
                  {b.zone} · {refightHp(i) - (saved ?? 0)} HP{saved ? ' left' : ''} · <span className={`rating ${tone}`}>×{f.toFixed(2)}</span>
                </div>
                <div className="small muted">
                  📜 {found}/3 loot · 👑 {(hero.found ?? []).includes(`leg:${i}`) ? '✓' : '—'} · killed ×{hero.bossKills?.[i] ?? 1}
                </div>
              </div>
              <div className="col gap">
                <button className="btn tiny" onClick={() => setLoot(i)}>
                  📜
                </button>
                {on ? (
                  <span className="pill">Fighting</span>
                ) : (
                  <button className="btn tiny primary" onClick={() => (haptic.good(), setRefight(i), onClose())}>
                    Fight
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
      {loot !== null && <LootTableSheet kind="story" i={loot} onClose={() => setLoot(null)} />}
    </Sheet>
  );
}

// ================= GEMS =================
/** sockets on an item: tap an empty one to fill it, a filled one to take the gem out */
export function SocketRow({ uid }: { uid: string }) {
  const hero = useStore((s) => s.hero);
  const { socketGem, unsocketGem, drillSocket } = useStore.getState();
  const [pick, setPick] = useState<number | null>(null);
  const g = hero.inventory?.find((x) => x.uid === uid);
  if (!g) return null;
  const drills = hero.pouch?.drill ?? 0;
  if (!g.gems?.length && !drills) return null;
  return (
    <div className="sockets">
      {(g.gems ?? []).map((gid, i) => (
        <button key={i} className={`socket ${gid ? 'full' : ''}`} style={gid ? { borderColor: parseGem(gid)?.info.color } : undefined} onClick={() => (gid ? (unsocketGem(uid, i), haptic.tap()) : setPick(i))}>
          {gid ? (
            <>
              <GemArt id={gid} size={18} /> <span className="small">{gemText(gid)}</span> <span className="small muted">✕</span>
            </>
          ) : (
            <span className="small muted">◯ Empty socket</span>
          )}
        </button>
      ))}
      {drills > 0 && (g.gems?.length ?? 0) < 3 && (
        <button className="socket add" onClick={() => (drillSocket(uid), haptic.good())}>
          <span className="small">🪛 Add socket ({drills})</span>
        </button>
      )}
      {pick !== null && (
        <GemPicker
          onClose={() => setPick(null)}
          onPick={(gem) => {
            socketGem(uid, pick, gem);
            haptic.good();
            setPick(null);
          }}
        />
      )}
    </div>
  );
}

function sortedGems(h: Hero) {
  return Object.entries(h.gems ?? {})
    .filter(([, n]) => n > 0)
    .sort(([a], [b]) => {
      const pa = parseGem(a)!;
      const pb = parseGem(b)!;
      return GEM_TYPES.indexOf(pa.t) - GEM_TYPES.indexOf(pb.t) || pb.q - pa.q;
    });
}

function GemPicker({ onClose, onPick }: { onClose: () => void; onPick: (gem: string) => void }) {
  const hero = useStore((s) => s.hero);
  const list = sortedGems(hero);
  return (
    <Sheet open onClose={onClose} title="💎 Pick a gem">
      {!list.length && <p className="small muted">No gems yet. They come from actions (the stat you train), chests and bosses.</p>}
      <div className="shop-list">
        {list.map(([id, n]) => (
          <button key={id} className="shop-item" onClick={() => onPick(id)}>
            <span className="codex-icon"><GemArt id={id} size={28} /></span>
            <div className="grow">
              <b style={{ color: parseGem(id)?.info.color }}>{gemName(id)}</b>
              <div className="small muted">{gemText(id)}</div>
            </div>
            <span className="pill">×{n}</span>
          </button>
        ))}
      </div>
    </Sheet>
  );
}

/** the gem pouch (Items tab): what you have, and fusing 3 into 1 better gem */
export function GemsCard() {
  const hero = useStore((s) => s.hero);
  const combine = useStore((s) => s.combineGems);
  const [open, setOpen] = useState(() => import.meta.env.DEV && location.hash.includes('gems'));
  const list = sortedGems(hero);
  const total = list.reduce((a, [, n]) => a + n, 0);
  const fusable = list.filter(([id, n]) => n >= 3 && parseGem(id)!.q < GEM_MAXQ).length;
  return (
    <div className="card">
      <div className="row between">
        <h3>💎 Gems</h3>
        <button className="btn tiny" onClick={() => setOpen(!open)}>
          {open ? 'Hide' : `Pouch (${total})`}
          {fusable > 0 && <i className="badge">{fusable}</i>}
        </button>
      </div>
      <div className="gem-strip">
        {GEM_TYPES.map((t) => {
          const n = list.filter(([id]) => id.startsWith(`${t}:`)).reduce((a, [, c]) => a + c, 0);
          return (
            <span key={t} className={`gem-chip ${n ? '' : 'dim'}`} title={GEMS[t].name}>
              <GemArt type={t} q={2} size={16} /> {n}
            </span>
          );
        })}
      </div>
      <Info>
        Socket gems into gear from the item’s page. Gems move with you when you swap gear, and taking one out is free. Ruby/Sapphire/Emerald/Amethyst add STR/INT/VIT/WIS; Topaz, Diamond and Onyx add gold, XP and boss damage.
      </Info>
      {open && (
        <div className="shop-list">
          {!list.length && <p className="small muted">No gems yet: actions that train a stat sometimes turn one up, and chests and bosses drop them.</p>}
          {list.map(([id, n]) => {
            const p = parseGem(id)!;
            const can = n >= 3 && p.q < GEM_MAXQ;
            return (
              <div key={id} className="shop-item">
                <span className="codex-icon"><GemArt id={id} size={28} /></span>
                <div className="grow">
                  <b style={{ color: p.info.color }}>{gemName(id)}</b>
                  <div className="small muted">
                    {gemText(id)}
                    {p.q < GEM_MAXQ && ` · 3 → ${GEM_QUALITIES[p.q + 1]} (${gemText(gemId(p.t, p.q + 1))})`}
                  </div>
                </div>
                <span className="pill">×{n}</span>
                {p.q < GEM_MAXQ && (
                  <button className={`btn tiny ${can ? 'primary' : ''}`} disabled={!can} onClick={() => (combine(id), haptic.good())}>
                    Fuse · {scaled(combineCost(p.q), hero.level)}🪙
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
