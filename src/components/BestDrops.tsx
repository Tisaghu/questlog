// Best drops: every legendary and unique you've found, newest first.
import { useState } from 'react';
import { useStore } from '../store';
import { RARITY } from '../gear';
import { fmtDate } from '../time';

export function BestDrops() {
  const best = useStore((s) => s.hero.best);
  const [all, setAll] = useState(false);
  if (!best?.length) return null;
  const list = [...best].reverse();
  const shown = all ? list : list.slice(0, 5);
  return (
    <div className="card">
      <h3>🏆 Best drops ({best.length})</h3>
      <div className="shop-list">
        {shown.map((b, i) => (
          <div key={i} className="shop-item">
            <span className="codex-icon">{b.uq ? '★' : '👑'}</span>
            <div className="grow">
              <b style={{ color: RARITY[b.rarity].color }}>{b.name}</b>
              <div className="small muted">
                {b.from ? `${b.from} · ` : ''}
                {fmtDate(b.at)}
              </div>
            </div>
          </div>
        ))}
      </div>
      {list.length > 5 && (
        <button className="btn tiny ghost" onClick={() => setAll(!all)}>
          {all ? 'Show less' : `Show all ${list.length}`}
        </button>
      )}
    </div>
  );
}
