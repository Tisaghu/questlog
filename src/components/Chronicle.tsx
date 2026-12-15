// The Chronicle: a book of the world's history, filled in as you explore and win.
import { useState } from 'react';
import { useStore } from '../store';
import { Sheet } from './ui';
import { CHRONICLE_TOTAL, chronicle, chronicleCount } from '../chronicle';
import { ZONES } from '../world';
import { ZoneScene } from '../art/ZoneScene';
import { CreatureIcon } from '../art/CreatureIcon';

export function ChronicleCard() {
  const hero = useStore((s) => s.hero);
  const [open, setOpen] = useState(() => import.meta.env.DEV && location.hash.includes('chronicle'));
  const n = chronicleCount(hero);
  return (
    <>
      <button className="card chronicle-card" onClick={() => setOpen(true)}>
        <span className="chronicle-book">📜</span>
        <div className="grow">
          <b>The Chronicle</b>
          <div className="small muted">The history of the world, written as you uncover it. Reach new lands and defeat bosses to fill its pages.</div>
        </div>
        <span className="pill">
          {n}/{CHRONICLE_TOTAL}
        </span>
      </button>
      {open && <ChronicleSheet onClose={() => setOpen(false)} />}
    </>
  );
}

function ChronicleSheet({ onClose }: { onClose: () => void }) {
  const hero = useStore((s) => s.hero);
  const pages = chronicle(hero);
  const cur = Math.max(0, pages.filter((p) => p.open).length - 1);
  const [at, setAt] = useState(cur);
  const p = pages[at];
  const z = ZONES[at];
  return (
    <Sheet open onClose={onClose} title="📜 The Chronicle">
      <div className="chron-nav">
        <button className="btn tiny" disabled={at === 0} onClick={() => setAt(at - 1)}>
          ◀
        </button>
        <span className="small muted">
          Chapter {at + 1} of {pages.length}
        </span>
        <button className="btn tiny" disabled={at === pages.length - 1} onClick={() => setAt(at + 1)}>
          ▶
        </button>
      </div>
      <div className="chron-page" style={{ ['--zc' as string]: z.color }}>
        {p.open ? (
          <>
            <div className="chron-vista">
              <ZoneScene zone={z.id} color={z.color} height={110} />
            </div>
            <h3 className="chron-title">{z.name}</h3>
            <p className="chron-text">{p.history}</p>
            {p.tales.map((t) => (
              <div key={t.name} className={`chron-tale ${t.text ? '' : 'locked'}`}>
                <span className="chron-ico">{t.text ? <CreatureIcon name={t.name} size={48} fallback={t.icon} /> : '❔'}</span>
                <div>
                  <b>{t.text ? t.name : '???'}</b>
                  <div className="small">{t.text ?? 'Defeat this boss to learn its tale.'}</div>
                </div>
              </div>
            ))}
          </>
        ) : (
          <div className="chron-locked">
            <div style={{ fontSize: 40 }}>🔒</div>
            <b>An unwritten chapter</b>
            <div className="small muted">Reach level {z.level} to discover what lies here.</div>
          </div>
        )}
      </div>
    </Sheet>
  );
}
