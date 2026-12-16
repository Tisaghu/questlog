import { useState } from 'react';
import { useStore } from '../store';
import { COSMETICS, COSMETIC_KINDS, cosmeticPrice, type Cosmetic, type CosmeticKind } from '../cosmetics';
import { haptic } from '../native';
import { Chips } from './ui';

function Swatch({ c }: { c: Cosmetic }) {
  if (c.kind === 'dye') return <span className="swatch" style={{ background: c.value }} />;
  if (c.kind === 'aura') return <span className="swatch aura" style={{ background: `radial-gradient(circle, ${c.value} 0%, ${c.value}55 45%, transparent 70%)` }} />;
  if (c.kind === 'title') return <span className="swatch title">🏷️</span>;
  const g: Record<string, [string, string]> = { autumn: ['#f59e0b', '#a3a845'], winter: ['#ffffff', '#cbd9e6'], sakura: ['#f9a8d4', '#7cc46f'], twilight: ['#c084fc', '#2f4d3c'] };
  const [t, b] = g[c.value] ?? ['#5fb6f5', '#5cb85c'];
  return <span className="swatch" style={{ background: `linear-gradient(${t} 0 45%, ${b} 45%)` }} />;
}

/** the style shop: dyes, auras, titles and homestead themes for gold. Purely for looks. */
export function StyleShopCard() {
  const hero = useStore((s) => s.hero);
  const buy = useStore((s) => s.buyCosmetic);
  const wear = useStore((s) => s.wearCosmetic);
  const [kind, setKind] = useState<CosmeticKind>('dye');
  const owned = new Set(hero.cosmetics ?? []);
  const wearing = (c: Cosmetic) => (c.kind === 'dye' ? hero.dye === c.id : c.kind === 'aura' ? hero.aura === c.id : c.kind === 'theme' ? hero.homeTheme === c.id : hero.title === c.value);
  return (
    <div className="card">
      <h3>🎨 Style Shop</h3>
      <p className="small muted">Purely for looks: recolor your outfit, wrap your hero in an aura, wear a title or restyle your homestead. Tap something you own to put it on or take it off.</p>
      <Chips options={COSMETIC_KINDS.map((k) => ({ value: k.kind, label: k.label }))} value={kind} onChange={setKind} />
      <div className="shop-list">
        {COSMETICS.filter((c) => c.kind === kind).map((c) => {
          const have = owned.has(c.id);
          const on = have && wearing(c);
          const price = cosmeticPrice(c, hero.level);
          return (
            <div key={c.id} className={`shop-item ${on ? 'sel' : ''}`}>
              <span className="codex-icon">
                <Swatch c={c} />
              </span>
              <div className="grow">
                <b>{c.name}</b>
                <div className="small muted">{c.desc}</div>
              </div>
              {have ? (
                <button className={`btn tiny ${on ? '' : 'primary'}`} onClick={() => (haptic.tap(), wear(c.id))}>
                  {on ? 'Take off' : c.kind === 'theme' ? 'Use' : 'Wear'}
                </button>
              ) : (
                <button className="btn tiny primary" disabled={hero.gold < price} onClick={() => (haptic.good(), buy(c.id))}>
                  {price.toLocaleString()} 🪙
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
