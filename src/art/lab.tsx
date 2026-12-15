// Dev-only gallery of the hero art: open /artlab.html#tiers, #weapons, #stats, #mix
import { createRoot } from 'react-dom/client';
import type { Hero, Slot } from '../types';
import type { ClassId } from '../classes';
import type { Rarity } from '../gear';
import { Avatar } from './Avatar';
import { CREATURES, Creature } from './creatures';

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
    const only = view.split('-')[1] as ClassId | undefined;
    const tiers = [-1, 0, 2, 4, 6, 8, 10, 12, 14];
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
  if (view.startsWith('creatures')) {
    const page = Number(view.split('-')[1] ?? 0);
    const names = Object.keys(CREATURES).slice(page * 42, page * 42 + 42);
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
