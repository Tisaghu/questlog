import { ZoneScene } from './ZoneScene';
import { MatArt } from './MatArt';
import { MATS } from '../crafting';
import { ZONES } from '../world';
import { ChestArt } from './ChestArt';
// Dev-only gallery of the hero art: open /artlab.html#tiers, #weapons, #stats, #mix
import { createRoot } from 'react-dom/client';
import type { Hero, Slot } from '../types';
import type { ClassId } from '../classes';
import type { Rarity } from '../gear';
import { Avatar } from './Avatar';
import { CREATURES, Creature } from './creatures';
import { PetArt, PET_ART_IDS } from './pets';
import { ItemIcon } from './ItemArt';
import { ALL_LOOT } from '../bossloot';
import { styleColor } from '../game';
import { styleOf } from './kit';
import { DecorIcon } from './DecorArt';
import { DECOR } from '../homestead';
import { NpcArt } from './Portrait';
import { townOf } from '../town';

const SLOTS: Slot[] = ['weapon', 'helmet', 'armor', 'shield', 'boots', 'cape', 'gloves', 'belt', 'amulet'];
const CLASSES: (ClassId | undefined)[] = [undefined, 'warrior', 'mage', 'druid', 'rogue'];
const RAR: Rarity[] = ['common', 'uncommon', 'rare', 'epic', 'legendary'];

function hero(cls: ClassId | undefined, tier: number, opts: { wk?: number; stat?: number; only?: Slot[]; skin?: string; hair?: string } = {}): Hero {
  const inventory = tier < 0 ? [] : (opts.only ?? SLOTS).map((slot) => ({ uid: slot, slot, tier, rarity: RAR[Math.min(4, Math.floor(tier / 3))], plus: 0, affixes: [], wk: slot === 'weapon' ? opts.wk ?? 0 : undefined }));
  const v = opts.stat ?? 0;
  return {
    cls,
    skin: opts.skin ?? '#c68642',
    hair: opts.hair ?? '#1f1a17',
    inventory,
    equipped: Object.fromEntries(inventory.map((g) => [g.slot, g.uid])),
    stats: { STR: v, INT: v, VIT: v, WIS: v },
    trained: { STR: 0, INT: 0, VIT: 0, WIS: 0 },
  } as unknown as Hero;
}

function Lab() {
  const view = location.hash.slice(1) || 'tiers';
  const size = Number(new URLSearchParams(location.search).get('size') ?? 150);
  if (view.startsWith('tiers')) {
    const only = (view.split('-')[1] === 'top' ? view.split('-')[2] : view.split('-')[1]) as ClassId | undefined;
    const tiers = view.includes('top') ? [14, 15, 16, 17, 18, 19, 20] : [-1, 0, 2, 4, 6, 8, 10, 12, 14];
    return (
      <div>
        {CLASSES.filter((c) => !only || c === only).map((c) => (
          <div className="row" key={c ?? 'none'}>
            {tiers.map((t) => (
              <div className="cell" key={t}>
                <Avatar hero={hero(c, t)} size={size} />
                <b>{(c ?? 'none') + ' ' + (t < 0 ? 'bare' : 't' + t)}</b>
              </div>
            ))}
          </div>
        ))}
      </div>
    );
  }
  if (view.startsWith('hstyles')) {
    // hstyles-<cls>-<slot>-<wk>-<tier>: a hero wearing each named style of one slot
    const [, c, slot, wk, tier] = view.split('-');
    const pick = (n: number) => ALL_LOOT.find((l) => l.slot === slot && styleOf(l.name) === n);
    return (
      <div className="row" style={{ flexWrap: 'wrap' }}>
        {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((n) => {
          const h = hero(c as ClassId, Number(tier ?? 9), { wk: Number(wk ?? 0) });
          if (n) h.inventory = h.inventory!.map((g) => (g.slot === slot ? { ...g, bd: pick(n)?.id } : g)) as typeof h.inventory;
          return (
            <div className="cell" key={n}>
              <Avatar hero={h} size={size} />
              <b>{n ? `${n} ${pick(n)?.name ?? '-'}` : 'plain'}</b>
            </div>
          );
        })}
      </div>
    );
  }
  if (view === 'decor') {
    return (
      <div className="row" style={{ flexWrap: 'wrap' }}>
        {DECOR.map((d) => (
          <div className="cell" key={d.id} style={{ background: '#4ade80' }}>
            <DecorIcon id={d.id} size={size} fallback={d.emoji} />
            <b>{d.name}</b>
          </div>
        ))}
      </div>
    );
  }
  if (view.startsWith('drops')) {
    // drops-<cls>: heroes in epic drops with different ids (each drop keeps its own shape)
    const c = view.split('-')[1] as ClassId;
    return (
      <div className="row" style={{ flexWrap: 'wrap' }}>
        {Array.from({ length: 8 }, (_, n) => {
          const h = hero(c, 9);
          h.inventory = h.inventory!.map((g) => ({ ...g, uid: `${g.slot}-${n}x`, rarity: 'epic' as const }));
          h.equipped = Object.fromEntries(h.inventory.map((g) => [g.slot, g.uid]));
          return (
            <div className="cell" key={n}>
              <Avatar hero={h} size={size} />
              <b>drop set {n}</b>
            </div>
          );
        })}
      </div>
    );
  }
  if (view.startsWith('clssets')) {
    return (
      <div className="row" style={{ flexWrap: 'wrap' }}>
        {(['warrior', 'mage', 'druid', 'rogue'] as ClassId[]).flatMap((c, i) =>
          [false, true].map((on) => {
            const h = hero(c, 9);
            if (on) h.inventory = h.inventory!.map((g) => ({ ...g, set: ['warlord', 'archmage', 'grovewarden', 'nightblade'][i] }));
            return (
              <div className="cell" key={c + on}>
                <Avatar hero={h} size={size} />
                <b>{c} {on ? 'set' : 'plain'}</b>
              </div>
            );
          }),
        )}
      </div>
    );
  }
  if (view.startsWith('sets')) {
    // sets-<cls>: a hero in each full zone set
    const c = view.split('-')[1] as ClassId;
    return (
      <div className="row" style={{ flexWrap: 'wrap' }}>
        {ZONES.map((z) => {
          const h = hero(c, 9);
          h.inventory = h.inventory!.map((g) => ({ ...g, set: ['mossweave', 'tidecaller', 'emberforged', 'rimeguard', 'cogwright', 'duskborn', 'galewing', 'riftwalker', 'prismatic', 'wyrmscale', 'starweaver', 'sovereign', 'tidewrought', 'sunscorched', 'thornbound', 'gilded', 'dreamweave', 'dawnforged'][z.id] }));
          return (
            <div className="cell" key={z.id}>
              <Avatar hero={h} size={size} />
              <b>{z.name}</b>
            </div>
          );
        })}
      </div>
    );
  }
  if (view.startsWith('mats')) {
    return (
      <div className="row" style={{ flexWrap: 'wrap' }}>
        {Object.entries(MATS).map(([id, m]) => (
          <div className="cell" key={id}>
            <MatArt id={id} size={size} />
            <b>{m.name}</b>
            <MatArt id={id} size={20} />
          </div>
        ))}
      </div>
    );
  }
  if (view.startsWith('every')) {
    const c = view.split('-')[1] as ClassId | undefined;
    return (
      <div className="row" style={{ flexWrap: 'wrap' }}>
        {Array.from({ length: 15 }, (_, t) => (
          <div className="cell" key={t}>
            <Avatar hero={hero(c, t)} size={size} />
            <b>t{t}</b>
          </div>
        ))}
      </div>
    );
  }
  if (view.startsWith('named')) {
    const cls = (view.split('-')[1] || 'warrior') as ClassId;
    const list = ALL_LOOT.filter((l) => (view.includes('slot_') ? [view.split('slot_')[1]] : view.includes('wk') ? ['weapon'] : ['weapon', 'shield', 'helmet']).includes(l.slot)).slice(0, 60);
    return (
      <div className="row" style={{ flexWrap: 'wrap' }}>
        {list.map((l) => {
          const c = styleColor(l.name) ?? '#8a7a9a';
          const z = l.from.kind === 'story' ? Math.floor(l.from.i / 3) : l.from.i;
          return (
            <div className="cell" key={l.id} style={{ width: size + 8 }}>
              <ItemIcon spec={{ slot: l.slot, cls, tier: Math.min(20, z + 2), color: c, tint: c, glow: z >= 6 ? c : undefined, wk: view.includes('wk') ? Number(view.split('wk')[1]) : 0, rim: l.rare ? '#f59e0b' : '#a855f7', style: styleOf(l.name) }} size={size} />
              <b>{l.name}</b>
            </div>
          );
        })}
      </div>
    );
  }
  if (view.startsWith('zones')) {
    return (
      <div className="row" style={{ flexWrap: 'wrap' }}>
        {ZONES.map((z) => (
          <div className="cell" key={z.id} style={{ width: 340 }}>
            <ZoneScene zone={z.id} color={z.color} height={100} />
            <b>{z.name}</b>
          </div>
        ))}
      </div>
    );
  }
  if (view.startsWith('chests')) {
    return (
      <div className="row" style={{ flexWrap: 'wrap' }}>
        {[0, 1, 2, 3, 0, 1, 2, 3].map((t, i) => (
          <div className="cell" key={i} style={{ width: size + 8 }}>
            <ChestArt tier={t} size={size} open={i >= 4} />
          </div>
        ))}
      </div>
    );
  }
  if (view.startsWith('npcs')) {
    const all = Array.from({ length: 12 }, (_, z) => townOf(z)).flatMap((t) => [...t.npcs.map((n) => ({ ...n, rank: 0 })), { name: t.qm.name, role: 'Quartermaster', stat: undefined, rank: 1 + Math.floor(t.zone / 3), id: 'qm' + t.zone, emoji: '' }]);
    return (
      <div className="row" style={{ flexWrap: 'wrap' }}>
        {all.map((n) => (
          <div className="cell" key={n.id} style={{ width: size + 8 }}>
            <NpcArt n={n} size={size} />
            <b>{n.name}</b>
          </div>
        ))}
      </div>
    );
  }
  if (view.startsWith('items')) {
    const cls = (view.split('-')[1] || 'warrior') as ClassId;
    const slots: Slot[] = ['weapon', 'helmet', 'armor', 'shield', 'gloves', 'boots', 'belt', 'cape', 'amulet', 'ring'];
    const cols = ['#7a3b2a', '#3b5a8a', '#2f6b3a', '#6b2f7a', '#8a6a2a', '#2a6a7a', '#7a2a3a', '#4a4a8a'];
    const tiers = [0, 2, 4, 6, 8, 10, 12, 14];
    return (
      <div>
        {slots.map((sl) => (
          <div className="row" key={sl}>
            {tiers.map((t, i) => (
              <div className="cell" key={t} style={{ width: size + 8 }}>
                <ItemIcon spec={{ slot: sl, cls, tier: t, color: cols[i], glow: t >= 6 ? '#7dd3fc' : undefined, wk: i % 4, rim: ['#9ca3af', '#22c55e', '#3b82f6', '#a855f7', '#f59e0b'][Math.min(4, Math.floor(i / 2))] }} size={size} fallback="…" />
                <b>
                  {sl} t{t}
                </b>
              </div>
            ))}
          </div>
        ))}
      </div>
    );
  }
  if (view.startsWith('pets')) {
    return (
      <div className="row" style={{ flexWrap: 'wrap' }}>
        {(view.includes('-new') ? ['raven', 'lynx', 'moonhound', 'koi', 'kirin', 'levcalf'] : PET_ART_IDS).flatMap((id) =>
          [0, 1, 2, 3].map((st) => (
            <div className="cell" key={id + st} style={{ width: size + 8 }}>
              <PetArt sp={id} stage={st} size={size} />
              <b>
                {id} {st}
              </b>
            </div>
          )),
        )}
      </div>
    );
  }
  if (view.startsWith('creatures')) {
    const page = Number(view.split('-')[1] ?? 0);
    const only = view.split('-')[2];
    const names = Object.keys(CREATURES).filter((n) => !only || CREATURES[n].k === only).slice(page * 42, page * 42 + 42);
    return (
      <div className="row" style={{ flexWrap: 'wrap' }}>
        {names.map((n) => (
          <div className="cell" key={n} style={{ width: size + 8 }}>
            <Creature name={n} size={size} />
            <b>{n}</b>
          </div>
        ))}
      </div>
    );
  }
  if (view.startsWith('big')) {
    const [, c, t, wk] = view.split('-');
    return <Avatar hero={hero(c === 'none' ? undefined : (c as ClassId), Number(t), { wk: Number(wk ?? 0) })} size={size} />;
  }
  if (view === 'weapons') {
    return (
      <div>
        {CLASSES.map((c) => (
          <div className="row" key={c ?? 'none'}>
            {[0, 1, 2, 3].map((wk) =>
              [3, 9].map((t) => (
                <div className="cell" key={wk + '-' + t}>
                  <Avatar hero={hero(c, t, { wk })} size={size} />
                  <b>{(c ?? 'none') + ' wk' + wk + ' t' + t}</b>
                </div>
              )),
            )}
          </div>
        ))}
      </div>
    );
  }
  if (view === 'stats') {
    return (
      <div>
        {CLASSES.slice(1).map((c) => (
          <div className="row" key={c}>
            {[0, 3, 7, 13, 21, 32].map((v) => (
              <div className="cell" key={v}>
                <Avatar hero={hero(c, 5, { stat: v })} size={size} />
                <b>{c + ' stats ' + v}</b>
              </div>
            ))}
          </div>
        ))}
      </div>
    );
  }
  // single slots, to check each piece on its own
  return (
    <div>
      {CLASSES.slice(1).map((c) => (
        <div className="row" key={c}>
          {SLOTS.map((s) => (
            <div className="cell" key={s}>
              <Avatar hero={hero(c, 8, { only: [s] })} size={size} />
              <b>{c + ' ' + s}</b>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

createRoot(document.getElementById('root')!).render(<Lab />);
