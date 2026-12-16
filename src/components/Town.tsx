// Town card (World tab): townsfolk with stories and contracts, your quest log, reputation, quartermaster and bestiary.
import { scaled } from '../prices';
import { PinButton } from './Pin';
import { useState } from 'react';
import { playStyle, useStore } from '../store';
import type { Hero } from '../types';
import { RARITY, affixText } from '../gear';
import { lootById } from '../bossloot';
import { repLootTier } from '../loot';
import { speciesById } from '../pets';
import { ZONES, currentZone } from '../world';
import { BEASTS, BEAST_RANK, BEAST_STEPS, LORE, beastRank, masteredCount } from '../bestiary';
import {
  MAX_CONTRACTS, REP_RANKS, TOWNS, contractsFor, goalText, perkValue, qmStock, questReward, repRank, townOf, type ActiveQuest, type Contract, type Town,
} from '../town';
import { dayKey } from '../time';
import { haptic } from '../native';
import { Bar, Sheet } from './ui';
import { rangeText } from './Loot';
import { NpcArt } from '../art/Portrait';
import { CreatureIcon } from '../art/CreatureIcon';

const NONE: ActiveQuest[] = [];
const perkText = (t: Town, v: number) => affixText({ k: t.perk.k, v, src: t.perk.src }, 0);

/** quests ready to turn in + unclaimed Exalted rewards (for badges) */
export function useTownAlerts() {
  return useStore((s) => {
    const h = s.hero;
    const ready = (h.quests ?? []).filter((q) => q.prog >= q.goal.n).length;
    const ex = TOWNS.filter((t) => repRank(h.rep?.[t.zone] ?? 0) >= 4 && !h.exalted?.includes(t.zone)).length;
    return ready + ex;
  });
}

function useOffers(zone: number) {
  const habits = useStore((s) => playStyle(s).habits);
  const timers = useStore((s) => playStyle(s).timers);
  const mornings = useStore((s) => playStyle(s).mornings);
  return contractsFor(zone, dayKey(), { habits, timers, mornings });
}

function RepBar({ hero, zone }: { hero: Hero; zone: number }) {
  const rep = hero.rep?.[zone] ?? 0;
  const r = repRank(rep);
  const next = REP_RANKS[r + 1];
  return (
    <div>
      <div className="row between small">
        <b style={{ color: REP_RANKS[r].color }}>🏅 {REP_RANKS[r].name}</b>
        <span className="muted">{next ? `${rep} / ${next.at} to ${next.name}` : `${rep} · max rank`}</span>
      </div>
      <Bar value={next ? rep - REP_RANKS[r].at : 1} max={next ? next.at - REP_RANKS[r].at : 1} color={REP_RANKS[r].color} height={6} />
    </div>
  );
}

function QuestRow({ q }: { q: ActiveQuest }) {
  const { turnInQuest, abandonQuest } = useStore.getState();
  const t = townOf(q.zone);
  const npc = t.npcs[q.npc];
  const done = q.prog >= q.goal.n;
  return (
    <div className={`quest-row ${done ? 'ready' : ''}`}>
      <span className="quest-npc"><NpcArt n={npc} size={40} fallback={npc.emoji} /></span>
      <div className="grow">
        <div className="small">
          <b>{goalText(q.goal)}</b>
        </div>
        <Bar value={q.prog} max={q.goal.n} color={done ? '#4ade80' : q.story ? '#fbbf24' : '#a78bfa'} height={5} />
        <div className="small muted">
          {q.story ? '📖 Story' : '📋 Contract'} · {npc.name}, {t.name} · {Math.min(q.prog, q.goal.n)}/{q.goal.n}
        </div>
      </div>
      {done ? (
        <button className="btn tiny primary" onClick={() => (haptic.good(), turnInQuest(q.id))}>
          Turn in
        </button>
      ) : (
        <button className="btn tiny ghost" aria-label="Drop quest" onClick={() => confirm('Drop this quest? You can pick it up again later.') && abandonQuest(q.id)}>
          ✕
        </button>
      )}
    </div>
  );
}

export function TownCard() {
  const hero = useStore((s) => s.hero);
  const quests = useStore((s) => s.hero.quests) ?? NONE;
  const z = currentZone(hero);
  const t = townOf(z.id);
  const offers = useOffers(z.id);
  const hash = import.meta.env.DEV ? location.hash : '';
  const [npc, setNpc] = useState<number | null>(() => (hash.includes('npc') ? 0 : null));
  const [sheet, setSheet] = useState<'qm' | 'rep' | 'beast' | null>(() => (hash.match(/town=(\w+)/)?.[1] as 'qm') ?? null);
  const step = hero.story?.[z.id] ?? 0;
  const taken = new Set(hero.taken ?? []);
  const rank = repRank(hero.rep?.[z.id] ?? 0);
  const marker = (i: number) => {
    if (quests.some((q) => q.zone === z.id && q.npc === i && q.prog >= q.goal.n)) return <span className="npc-mark ready">?</span>;
    const storyHere = t.story[step]?.npc === i && !quests.some((q) => q.id === `story:${z.id}:${step}`);
    if (storyHere) return <span className="npc-mark story">!</span>;
    if (offers.some((c) => c.npc === i && !taken.has(c.id))) return <span className="npc-mark">!</span>;
    return null;
  };
  const exReady = rank >= 4 && !hero.exalted?.includes(z.id);
  return (
    <div className="card town-card" style={{ ['--zc' as string]: z.color }}>
      <div className="row between">
        <div>
          <div className="small upper muted">Town · {z.name}</div>
          <h3>🏘️ {t.name}</h3>
        </div>
        <span className="small muted">
          📖 Story {Math.min(step, t.story.length)}/{t.story.length}
        </span>
      </div>
      <RepBar hero={hero} zone={z.id} />
      <div className="small muted">
        Perk: {rank ? perkText(t, perkValue(t, rank)) : `${perkText(t, t.perk.v[0])} at Friendly`}
        {rank < 4 && ` → ${perkText(t, t.perk.v[3])} at Exalted`}
      </div>
      <div className="npc-list">
        {t.npcs.map((p, i) => (
          <button key={p.id} className="npc" onClick={() => (haptic.tap(), setNpc(i))}>
            <span className="npc-emoji"><NpcArt n={p} size={44} fallback={p.emoji} /></span>
            <span className="grow">
              <b>{p.name}</b>
              <span className="small muted"> · {p.role}</span>
            </span>
            {marker(i)}
          </button>
        ))}
        <button className="npc" onClick={() => (haptic.tap(), setSheet('qm'))}>
          <span className="npc-emoji"><NpcArt n={{ name: t.qm.name, role: 'Quartermaster', rank: 1 + Math.floor(t.zone / 3) }} size={44} fallback={t.qm.emoji} /></span>
          <span className="grow">
            <b>{t.qm.name}</b>
            <span className="small muted"> · Quartermaster</span>
          </span>
          {exReady ? <span className="npc-mark ready">★</span> : <span className="small muted">🛒</span>}
        </button>
      </div>
      {quests.length > 0 && (
        <>
          <div className="small upper muted">
            Quest log · {quests.filter((q) => !q.story).length}/{MAX_CONTRACTS} contracts
          </div>
          {[...quests].sort((a, b) => Number(b.prog >= b.goal.n) - Number(a.prog >= a.goal.n)).map((q) => (
            <QuestRow key={q.id} q={q} />
          ))}
        </>
      )}
      <div className="row gap wrap">
        <button className="btn tiny" onClick={() => setSheet('rep')}>
          🏅 Reputation
        </button>
        <button className="btn tiny" onClick={() => setSheet('beast')}>
          🐾 Bestiary
        </button>
      </div>
      <div className="small muted">Talk to townsfolk to pick up quests (! = something to offer, ? = ready to turn in). Progress counts from when you accept. Travel to visit other towns.</div>
      {npc !== null && <NpcSheet zone={z.id} i={npc} offers={offers} onClose={() => setNpc(null)} />}
      {sheet === 'qm' && <QmSheet zone={z.id} onClose={() => setSheet(null)} />}
      {sheet === 'rep' && <RepSheet onClose={() => setSheet(null)} />}
      {sheet === 'beast' && <BestiarySheet onClose={() => setSheet(null)} />}
    </div>
  );
}

function NpcSheet({ zone, i, offers, onClose }: { zone: number; i: number; offers: Contract[]; onClose: () => void }) {
  const hero = useStore((s) => s.hero);
  const { acceptStory, acceptContract } = useStore.getState();
  const t = townOf(zone);
  const p = t.npcs[i];
  const quests = hero.quests ?? NONE;
  const step = hero.story?.[zone] ?? 0;
  const st = t.story[step];
  const storyId = `story:${zone}:${step}`;
  const storyActive = quests.find((q) => q.id === storyId);
  const mine = quests.filter((q) => q.zone === zone && q.npc === i);
  const myOffers = offers.filter((c) => c.npc === i);
  const taken = new Set(hero.taken ?? []);
  const contracts = quests.filter((q) => !q.story).length;
  const sr = questReward(zone, hero.level, true);
  const cr = questReward(zone, hero.level, false);
  return (
    <Sheet open onClose={onClose} title={`${p.emoji} ${p.name}`}>
      <div className="small muted">
        {p.role} · {t.name}
      </div>
      {mine.map((q) => (
        <QuestRow key={q.id} q={q} />
      ))}
      {st && st.npc === i && !storyActive && (
        <div className="npc-offer story">
          <div className="small upper" style={{ color: '#fbbf24' }}>
            📖 Chapter {Math.floor(step / 6) + 1} · part {(step % 6) + 1} of 6
          </div>
          <p className="npc-say">“{st.ask}”</p>
          <div className="small">
            <b>{goalText(st.goal)}</b>
          </div>
          <div className="small muted">
            Reward: +{sr.xp} XP · +{sr.gold} 🪙 · +{sr.rep} rep{(step + 1) % 6 === 0 ? ` · Epic Chest${step >= 6 ? ' · a unique item' : ''}` : ''}
          </div>
          <button className="btn primary" onClick={() => (haptic.good(), acceptStory(zone))}>
            Accept
          </button>
        </div>
      )}
      {!st && i === 0 && <p className="npc-say">“You’ve done everything we asked and more. {t.name} is proud of you.”</p>}
      {st && st.npc !== i && !mine.length && (
        <p className="npc-say">“{t.npcs[st.npc].name} was looking for you{storyActive ? '. Looks like you’re already on it' : ''}.”</p>
      )}
      {myOffers.length > 0 && <div className="small upper muted">📋 Today’s contracts</div>}
      {myOffers.map((c) => {
        const has = taken.has(c.id);
        return (
          <div key={c.id} className={`npc-offer ${has ? 'taken' : ''}`}>
            <p className="npc-say">“{c.line}”</p>
            <div className="small">
              <b>{goalText(c.goal)}</b>
            </div>
            <div className="small muted">
              Reward: +{cr.xp} XP · +{cr.gold} 🪙 · +{cr.rep} rep · maybe a gem
            </div>
            {has ? (
              <span className="pill">{quests.some((q) => q.id === c.id) ? 'In your quest log' : 'Done today ✓'}</span>
            ) : (
              <button className="btn" disabled={contracts >= MAX_CONTRACTS} onClick={() => (haptic.good(), acceptContract(c))}>
                {contracts >= MAX_CONTRACTS ? `Quest log full (${MAX_CONTRACTS})` : 'Accept contract'}
              </button>
            )}
          </div>
        );
      })}
      <p className="small muted">Contracts are optional: take them when you want. They don’t expire, and dropping one costs nothing. New ones are posted every day.</p>
    </Sheet>
  );
}

function QmSheet({ zone, onClose }: { zone: number; onClose: () => void }) {
  const hero = useStore((s) => s.hero);
  const { buyFromQm, claimExalted } = useStore.getState();
  const t = townOf(zone);
  const rank = repRank(hero.rep?.[zone] ?? 0);
  const pet = speciesById(t.pet);
  const exDone = hero.exalted?.includes(zone);
  return (
    <Sheet open onClose={onClose} title={`${t.qm.emoji} ${t.qm.name}`}>
      <RepBar hero={hero} zone={zone} />
      <div className={`npc-offer ${rank >= 4 ? 'story' : 'taken'}`}>
        <div className="small upper" style={{ color: '#fbbf24' }}>
          👑 Exalted reward
        </div>
        <div className="small">
          {pet.stages[0]} A Mythic Egg that hatches a {pet.name} (only from here) · 🏷️ title “{t.title}” · {1000 * (zone + 1)} 🪙
        </div>
        {exDone ? (
          <span className="pill">Claimed ✓</span>
        ) : (
          <button className="btn primary" disabled={rank < 4} onClick={() => (haptic.good(), claimExalted(zone))}>
            {rank < 4 ? 'Reach Exalted' : 'Claim'}
          </button>
        )}
      </div>
      <div className="shop-list">
        {qmStock(zone).map((it) => {
          const locked = rank < it.rank;
          const def = it.kind === 'gear' ? lootById(it.loot) : undefined;
          const label =
            it.kind === 'drill'
              ? ['🪛', 'Socket Drill', 'Adds a gem socket to an item']
              : it.kind === 'gems'
                ? ['💎', 'Gem Satchel', '3 random gems (better than most drops)']
                : it.kind === 'key'
                  ? ['🗝️', 'Dungeon Key', `Opens ${ZONES[zone].dungeon.name} (or wherever you are)`]
                  : [def!.rare ? '🌟' : '🛡️', def!.name, `${def!.rare ? 'Legendary' : 'Epic'} · ${def!.fx.map((f) => rangeText(f, repLootTier(zone), def!.rare)).join(' · ')}`];
          return (
            <div key={it.id} className={`shop-item ${locked ? 'locked' : ''}`}>
              <span className="codex-icon">{label[0]}</span>
              <div className="grow">
                <b style={def ? { color: RARITY[def.rare ? 'legendary' : 'epic'].color } : undefined}>{label[1]}</b>
                <div className="small muted">{label[2]}</div>
                {def && <div className="small muted">Tier {repLootTier(zone) + 1} · bonuses roll each purchase</div>}
                <div className="small" style={{ color: REP_RANKS[it.rank].color }}>
                  {locked ? '🔒 ' : ''}
                  {REP_RANKS[it.rank].name}
                </div>
              </div>
              <button className="btn tiny primary" disabled={locked || hero.gold < scaled(it.gold, hero.level)} onClick={() => (haptic.good(), buyFromQm(zone, it.id))}>
                {scaled(it.gold, hero.level)} 🪙
              </button>
            </div>
          );
        })}
      </div>
      <p className="small muted">Earn reputation with story quests, contracts, slaying this land’s monsters, beating its bosses and clearing its dungeon.</p>
    </Sheet>
  );
}

function RepSheet({ onClose }: { onClose: () => void }) {
  const hero = useStore((s) => s.hero);
  return (
    <Sheet open onClose={onClose} title="🏅 Reputation">
      <p className="small muted">Every town gives a permanent perk that grows with your rank, and the perks from all towns stack. Exalted gives a unique pet and a title.</p>
      <div className="shop-list">
        {TOWNS.map((t) => {
          const z = ZONES[t.zone];
          const rank = repRank(hero.rep?.[t.zone] ?? 0);
          return (
            <div key={t.zone} className={`shop-item ${hero.level < z.level ? 'locked' : ''}`}>
              <span className="codex-icon">{hero.level < z.level ? '🔒' : z.emoji}</span>
              <div className="grow">
                <b>{t.name}</b> <span className="small muted">· {z.name}</span>
                <RepBar hero={hero} zone={t.zone} />
                <div className="small muted">
                  {rank ? `✓ ${perkText(t, perkValue(t, rank))}` : `Friendly: ${perkText(t, t.perk.v[0])}`} · story {Math.min(hero.story?.[t.zone] ?? 0, t.story.length)}/{t.story.length}
                  {hero.exalted?.includes(t.zone) && ' · 👑'}
                </div>
                {hero.level >= z.level && rank < 4 && <PinButton pin={{ k: 'rep', id: String(t.zone) }} />}
              </div>
            </div>
          );
        })}
      </div>
    </Sheet>
  );
}

function BestiarySheet({ onClose }: { onClose: () => void }) {
  const hero = useStore((s) => s.hero);
  const b = hero.bestiary ?? {};
  const m = masteredCount(b);
  return (
    <Sheet open onClose={onClose} title="🐾 Bestiary">
      <p className="small muted">
        Monsters you slay on adventures. At {BEAST_STEPS.join(' / ')} kills you learn more about them and get gold and reputation. Each mastered monster gives +1% adventure progress forever ({m} so far).
      </p>
      {ZONES.map((z) => (
        <div key={z.id} className="codex-zone">
          <div className="small upper muted">
            {z.emoji} {z.name}
          </div>
          {BEASTS.filter((x) => x.zone === z.id).map((x) => {
            const n = b[x.name] ?? 0;
            const r = beastRank(n);
            const next = BEAST_STEPS[r];
            return (
              <div key={x.name} className={`codex-item ${n ? 'on' : ''}`}>
                <span className="codex-icon">{n ? <CreatureIcon name={x.name} size={40} fallback={x.emoji} /> : '❔'}</span>
                <div className="grow">
                  <div className="row between">
                    <b>{n ? x.name : '???'}</b>
                    <span className="small muted">{BEAST_RANK[r]}</span>
                  </div>
                  {next && <Bar value={n} max={next} color={r === 2 ? '#fbbf24' : '#a78bfa'} height={4} />}
                  <div className="small muted">{r >= 1 ? LORE[x.name] : n ? `${n} slain · lore at ${BEAST_STEPS[0]}` : 'Not met yet'}</div>
                  {r >= 1 && <div className="small muted">{n} slain{next ? ` · next at ${next}` : ' · mastered'}</div>}
                </div>
              </div>
            );
          })}
        </div>
      ))}
    </Sheet>
  );
}
