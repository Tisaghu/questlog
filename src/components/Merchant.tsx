import { useStore } from '../store';
import { merchantStock, type MerchantOffer } from '../merchant';
import { dayKey, DAY, startOfDay } from '../time';
import { ChestArt } from '../art/ChestArt';
import { EggArt } from '../art/EggArt';
import { GemArt } from '../art/GemArt';
import { haptic } from '../native';
import { useNow } from './ui';
import { STALL, stallPrice } from '../stall';
import { homeOf } from '../homestead';
import { MATS } from '../crafting';
import { MatArt } from '../art/MatArt';

function OfferArt({ o }: { o: MerchantOffer }) {
  if (o.kind === 'chest') return <ChestArt tier={o.n} size={40} />;
  if (o.kind === 'egg') return <EggArt rarity={o.n === 2 ? 'mythic' : 'rare'} size={38} />;
  if (o.kind === 'gems') return <GemArt type="ruby" q={3} size={32} />;
  return <span className="merchant-emoji">{{ timber: '🪵', key: '🗝️', scroll: '📜', drill: '🪛', unique: '★' }[o.kind as string]}</span>;
}

/** the traveling merchant: rare wares for gold, new every day */
export function MerchantCard() {
  const hero = useStore((s) => s.hero);
  const buy = useStore((s) => s.buyFromMerchant);
  const now = useNow(60_000);
  const day = dayKey(now);
  const stock = merchantStock(day, hero.level);
  const bought = new Set(hero.merchant?.day === day ? hero.merchant.bought : []);
  const left = startOfDay(now) + DAY - now;
  return (
    <div className="card">
      <div className="row between">
        <h3>🐪 Traveling Merchant</h3>
        <span className="small muted">new wares in {Math.floor(left / 3600e3)}h {Math.floor((left % 3600e3) / 60e3)}m</span>
      </div>
      <p className="small muted">Rare goods for gold. Each one once a day; tomorrow brings different wares.</p>
      <div className="shop-list">
        {stock.map((o) => {
          const got = bought.has(o.id);
          return (
            <div key={o.id} className={`shop-item ${got ? 'locked' : ''}`}>
              <span className="codex-icon">
                <OfferArt o={o} />
              </span>
              <div className="grow">
                <b className={o.kind === 'unique' ? 'gold-text' : undefined}>{o.name}</b>
                <div className="small muted">{o.desc}</div>
              </div>
              {got ? (
                <span className="pill">Sold</span>
              ) : (
                <button className="btn tiny primary" disabled={hero.gold < o.gold} onClick={() => (haptic.good(), buy(o.id))}>
                  {o.gold.toLocaleString()} 🪙
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** always-open supply stall: timber and building materials, pricier with each bundle bought today */
export function StallCard() {
  const hero = useStore((s) => s.hero);
  const buy = useStore((s) => s.buyStall);
  const day = dayKey(useNow(60_000));
  const bought = hero.stall?.day === day ? hero.stall.n : {};
  const home = homeOf(hero);
  return (
    <div className="card">
      <h3>🪵 Supply Stall</h3>
      <p className="small muted">Always open, never cheap. Each bundle costs 15% more than the last one you bought today; prices reset at midnight.</p>
      <div className="shop-list">
        {STALL.map((it) => {
          const price = stallPrice(it, bought[it.id] ?? 0, hero.level);
          const have = it.id === 'timber' ? home.timber : (hero.mats?.[it.id] ?? 0);
          return (
            <div key={it.id} className="shop-item">
              <span className="codex-icon">{it.id === 'timber' ? <span style={{ fontSize: 24 }}>🪵</span> : <MatArt id={it.id} size={30} />}</span>
              <div className="grow">
                <b>
                  {it.n} {it.id === 'timber' ? 'Timber' : MATS[it.id].name}
                </b>
                <div className="small muted">
                  You have {have}
                  {bought[it.id] ? ` · bought ${bought[it.id]} today` : ''}
                </div>
              </div>
              <button className="btn tiny primary" disabled={hero.gold < price} onClick={() => (haptic.good(), buy(it.id))}>
                🪙 {price}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
