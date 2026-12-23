import { townOf } from '../town';
import { ZONES } from '../world';
import { ZoneScene } from '../art/ZoneScene';
import { CreatureIcon } from '../art/CreatureIcon';
import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useStore } from '../store';
import type { Difficulty } from '../types';
import { haptic, silenceBreak } from '../native';
import { fmtClock, fmtTime, MIN } from '../time';
import { instItem, maxHp, titleFor, xpToNext } from '../game';
import { Bar, Sheet, useNow } from './ui';
import { DeedEditorSheet, Stepper } from './DeedEditor';
import { parseDeed } from '../deeds';
import { TopActions } from './Hub';
import { GearIcon } from '../art/ItemArt';

// ---------- count-up number ----------
function CountUp({ to, prefix = '' }: { to: number; prefix?: string }) {
  const [v, setV] = useState(0);
  useEffect(() => {
    const start = performance.now();
    const dur = 700;
    let raf = 0;
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / dur);
      setV(Math.round(to * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [to]);
  return (
    <>
      {prefix}
      {v}
    </>
  );
}

function Confetti({ count = 36 }: { count?: number }) {
  const bits = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        left: Math.random() * 100,
        delay: Math.random() * 0.25,
        dur: 0.9 + Math.random() * 0.9,
        color: ['#fde047', '#a78bfa', '#34d399', '#f472b6', '#60a5fa', '#fb923c'][i % 6],
        rot: Math.random() * 360,
        size: 6 + Math.random() * 6,
      })),
    [count],
  );
  return (
    <div className="confetti">
      {bits.map((b, i) => (
        <span
          key={i}
          style={{
            left: `${b.left}%`,
            background: b.color,
            animationDelay: `${b.delay}s`,
            animationDuration: `${b.dur}s`,
            width: b.size,
            height: b.size * 0.5,
            transform: `rotate(${b.rot}deg)`,
          }}
        />
      ))}
    </div>
  );
}

// ---------- celebration modal ----------
export function Celebration() {
  const ev = useStore((s) => s.events[0]);
  const shift = useStore((s) => s.shiftEvent);
  const hero = useStore((s) => s.hero);

  useEffect(() => {
    if (!ev) return;
    if (ev.kind === 'reward' && ev.tone === 'bad') haptic.bad();
    else if (ev.kind === 'knockout') haptic.heavy();
    else if (ev.kind === 'loot' && ev.big) {
      // a big drop: a heavy thud, then a success buzz as the card flips in
      haptic.heavy();
      const t = setTimeout(() => haptic.good(), 650);
      return () => clearTimeout(t);
    } else haptic.good();
  }, [ev]);

  if (!ev) return null;

  if (ev.kind === 'reward') {
    const good = ev.tone === 'good';
    return (
      <div className={`celebrate-backdrop ${good ? '' : 'bad'}`} onClick={shift}>
        {good && <Confetti count={ev.xp && ev.xp >= 40 ? 60 : 30} />}
        <div className={`celebrate ${good ? 'pop' : 'shake'}`} onClick={(e) => e.stopPropagation()}>
          <div className="celebrate-title">{ev.title}</div>
          {ev.subtitle && <div className="celebrate-sub">{ev.subtitle}</div>}
          <div className="celebrate-gains">
            {!!ev.xp && (
              <div className="gain xp">
                <CountUp to={ev.xp} prefix="+" /> <small>XP</small>
              </div>
            )}
            {!!ev.gold && (
              <div className="gain gold">
                <CountUp to={ev.gold} prefix="+" /> <small>🪙</small>
              </div>
            )}
            {!!ev.hp && (
              <div className="gain hp">
                {ev.hp} <small>HP</small>
              </div>
            )}
          </div>
          {ev.progress && (
            <div className="celebrate-progress">
              <div className="small">{ev.progress.label}</div>
              <Bar value={ev.progress.value} max={ev.progress.max} color={ev.progress.color} height={12} />
            </div>
          )}
          {ev.lines?.map((l, i) => (
            <div key={i} className="celebrate-line" style={{ animationDelay: `${0.15 + i * 0.12}s` }}>
              {l}
            </div>
          ))}
          <div className="celebrate-level">
            <span>
              Lv {hero.level} · {hero.xp}/{xpToNext(hero.level)} XP
            </span>
            <Bar value={hero.xp} max={xpToNext(hero.level)} color="linear-gradient(90deg,#8b5cf6,#ec4899)" />
            <span className="small">
              ❤️ {hero.hp}/{maxHp(hero)} · 🪙 {hero.gold}
            </span>
          </div>
          <button className={`btn big ${good ? 'primary' : 'danger'}`} onClick={shift}>
            {good ? 'Nice!' : 'I’ll do better'}
          </button>
        </div>
      </div>
    );
  }

  if (ev.kind === 'levelup')
    return (
      <div className="celebrate-backdrop levelup" onClick={shift}>
        <Confetti count={80} />
        <div className="celebrate pop" onClick={(e) => e.stopPropagation()}>
          <div className="levelup-burst">⬆️</div>
          <div className="celebrate-title big">LEVEL {ev.level}!</div>
          {titleFor(ev.level) !== titleFor(ev.level - 1) && <div className="celebrate-sub">🏅 New title: {ev.title}</div>}
          <div className="celebrate-line">❤️ HP fully restored</div>
          <div className="celebrate-line">✨ +1 stat point to spend</div>
          {ev.skills?.map((x) => (
            <div key={x} className="celebrate-line skill-line">
              {x}
            </div>
          ))}
          <button className="btn big primary" onClick={shift}>
            Onward!
          </button>
        </div>
      </div>
    );

  if (ev.kind === 'achievement')
    return (
      <div className="celebrate-backdrop" onClick={shift}>
        <Confetti count={40} />
        <div className="celebrate pop" onClick={(e) => e.stopPropagation()}>
          <div className="small upper">Achievement unlocked</div>
          <div className="ach-icon">{ev.icon}</div>
          <div className="celebrate-title">{ev.name}</div>
          <div className="celebrate-sub">{ev.desc}</div>
          <button className="btn big primary" onClick={shift}>
            Awesome
          </button>
        </div>
      </div>
    );

  if (ev.kind === 'boss')
    return (
      <div className="celebrate-backdrop levelup" onClick={shift}>
        <Confetti count={90} />
        <div className="celebrate pop" onClick={(e) => e.stopPropagation()}>
          <div className="small upper">{ev.refight ? 'Re-fight won' : 'Boss defeated'}</div>
          <div className="ach-icon">{ev.icon}</div>
          <div className="celebrate-title">{ev.name} has fallen!</div>
          <div className="celebrate-gains">
            <div className="gain xp">
              <CountUp to={ev.xp} prefix="+" /> <small>XP</small>
            </div>
            <div className="gain gold">
              <CountUp to={ev.gold} prefix="+" /> <small>🪙</small>
            </div>
          </div>
          {ev.drop && <div className="celebrate-line legendary">🌟 Legendary drop: {ev.drop}</div>}
          {ev.lines?.map((l, i) => (
            <div key={i} className="celebrate-line">
              {l}
            </div>
          ))}
          <button className="btn big primary" onClick={shift}>
            Claim
          </button>
        </div>
      </div>
    );

  if (ev.kind === 'report')
    return (
      <div className="celebrate-backdrop" onClick={shift}>
        {ev.wins > ev.slips && <Confetti count={40} />}
        <div className="celebrate pop report" onClick={(e) => e.stopPropagation()}>
          <div className="celebrate-title">{ev.title}</div>
          <div className="celebrate-sub">{ev.subtitle}</div>
          {ev.recap && (
            <div className="recap">
              <div className="recap-bars">
                {ev.recap.bars.map((v, i) => (
                  <div key={i} className={`recap-bar ${i === ev.recap!.best && v > 0 ? 'best' : ''}`}>
                    <i style={{ height: `${Math.max(4, (v / Math.max(1, ...ev.recap!.bars)) * 100)}%`, animationDelay: `${0.1 + i * 0.05}s` }} />
                    <small>{'MTWTFSS'[i]}</small>
                  </div>
                ))}
              </div>
              <div className="recap-lines">
                {ev.recap.lines.map((l) => (
                  <span key={l}>{l}</span>
                ))}
              </div>
            </div>
          )}
          {ev.rows.length > 0 && (
            <div className="report-score">
              <span className="good">✓ {ev.wins} better</span>
              <span className="bad">✗ {ev.slips} worse</span>
            </div>
          )}
          <div className="report-rows">
            {ev.rows.map((r, i) => (
              <div key={i} className={`report-row ${r.tone}`} style={{ animationDelay: `${0.1 + i * 0.06}s` }}>
                <span className="report-icon">{r.icon}</span>
                <div className="grow">
                  <b>
                    {r.emoji} {r.name}
                  </b>
                  <div className="small">{r.text}</div>
                </div>
              </div>
            ))}
          </div>
          {ev.xp > 0 && (
            <div className="celebrate-gains">
              <div className="gain xp">
                <CountUp to={ev.xp} prefix="+" /> <small>XP</small>
              </div>
              <div className="gain gold">
                <CountUp to={ev.gold} prefix="+" /> <small>🪙</small>
              </div>
            </div>
          )}
          {ev.xp > 0 && <div className="small muted">Bonus for every activity that beat your usual</div>}
          <button className="btn big primary" onClick={shift}>
            {ev.wins >= ev.slips ? 'Keep it up!' : 'Today’s a new day'}
          </button>
        </div>
      </div>
    );

  if (ev.kind === 'loot' && ev.big)
    return (
      <div className="celebrate-backdrop fanfare-backdrop" onClick={shift} style={{ ['--rc' as string]: ev.color }}>
        <Confetti count={ev.rarity === 'legendary' ? 140 : 90} />
        <div className="fanfare-rays" />
        <div className="fanfare-card" onClick={(e) => e.stopPropagation()}>
          <div className="fanfare-back">❔</div>
          <div className="fanfare-front">
            <div className="loot-rarity" style={{ color: ev.color }}>
              {ev.uq ? '★ Unique drop!' : '👑 Legendary drop!'}
            </div>
            <div className="fanfare-icon">
              <LootArt uid={ev.uid} rim={ev.color} size={120} fallback={ev.uq ? '★' : '👑'} />
            </div>
            <div className="celebrate-title" style={{ color: ev.color }}>
              {ev.name}
            </div>
            {ev.from && <div className="small muted">from {ev.from}</div>}
            {ev.lines.map((l, i) => (
              <div key={i} className="small">
                {l}
              </div>
            ))}
            <div className="small muted">Added to your bag and your Best drops.</div>
            <button className="btn big primary" onClick={shift}>
              Incredible!
            </button>
          </div>
        </div>
      </div>
    );

  if (ev.kind === 'loot')
    return (
      <div className="celebrate-backdrop" onClick={shift}>
        {(ev.rarity === 'epic' || ev.rarity === 'legendary') && <Confetti count={60} />}
        <div className={`celebrate pop loot-pop r-${ev.rarity}`} style={{ ['--rc' as string]: ev.color }} onClick={(e) => e.stopPropagation()}>
          <div className="loot-chest">
            <LootArt uid={ev.uid} rim={ev.color} size={88} fallback="🎁" />
          </div>
          <div className="loot-rarity">{ev.rarity} loot!</div>
          <div className="celebrate-title" style={{ color: ev.color }}>
            {ev.name}
          </div>
          {ev.lines.map((l, i) => (
            <div key={i} className="small">
              {l}
            </div>
          ))}
          <div className="small muted">It’s in your bag (Hero → Gear).</div>
          <button className="btn big primary" onClick={shift}>
            Sweet!
          </button>
        </div>
      </div>
    );

  if (ev.kind === 'adventure')
    return (
      <div className="celebrate-backdrop" onClick={shift}>
        <Confetti count={50} />
        <div className="celebrate pop" onClick={(e) => e.stopPropagation()}>
          <div className="ach-icon">{ev.mob ? <CreatureIcon name={ev.mob} size={84} fallback={ev.emoji} /> : ev.emoji}</div>
          <div className="small upper muted">Adventure complete</div>
          <div className="celebrate-title">{ev.title}</div>
          <div className="celebrate-gains">
            <div className="gain xp">
              <CountUp to={ev.xp} prefix="+" /> <small>XP</small>
            </div>
            <div className="gain gold">
              <CountUp to={ev.gold} prefix="+" /> <small>🪙</small>
            </div>
          </div>
          {ev.loot && (
            <div className="celebrate-sub">
              🎁 Loot: <b style={{ color: ev.lootColor }}>{ev.loot}</b>
            </div>
          )}
          {ev.elite && (
            <div className="elite-box">
              {ev.mob && <CreatureIcon name={ev.mob} size={64} fallback="💀" />}
              <div>
                <div className="small upper" style={{ color: '#f59e0b' }}>
                  ⚠️ A rare elite appeared, and fell!
                </div>
                <b>{ev.elite}</b>
                <div className="small">
                  🎁 <b style={{ color: ev.eliteColor }}>{ev.eliteLoot}</b>
                </div>
              </div>
            </div>
          )}
          <button className="btn big primary" onClick={shift}>
            Onward!
          </button>
        </div>
      </div>
    );

  if (ev.kind === 'zone') return <ZoneDiscovered zone={ev.zone} onDone={shift} />;

  if (ev.kind === 'ascend')
    return (
      <div className="celebrate-backdrop" onClick={shift}>
        <Confetti count={120} />
        <div className="celebrate pop" onClick={(e) => e.stopPropagation()}>
          <div className="ach-icon">🌟</div>
          <div className="celebrate-title">Ascended{ev.n > 1 ? ` ×${ev.n}` : ''}!</div>
          <div className="celebrate-sub">
            You’re level 1 again, but forever stronger: +{10 * ev.n}% XP, +{5 * ev.n}% gold and +{3 * ev.n} talent points. Your gear, gold and skills’ history stay with you.
          </div>
          <button className="btn big primary" onClick={shift}>
            Begin anew
          </button>
        </div>
      </div>
    );

  return (
    <div className="celebrate-backdrop bad" onClick={shift}>
      <div className="celebrate shake" onClick={(e) => e.stopPropagation()}>
        <div className="ach-icon">😵</div>
        <div className="celebrate-title">Knocked out!</div>
        <div className="celebrate-sub">Your HP hit zero. You dropped {ev.goldLost} gold while recovering.</div>
        <button className="btn big danger" onClick={shift}>
          Get back up
        </button>
      </div>
    </div>
  );
}

// ---------- toasts ----------
export function Toasts() {
  const toasts = useStore((s) => s.toasts);
  const drop = useStore((s) => s.dropToast);
  useEffect(() => {
    if (!toasts.length) return;
    const t = setTimeout(() => drop(toasts[0].id), toasts[0].undoDeedId ? 3500 : 2200);
    return () => clearTimeout(t);
  }, [toasts, drop]);
  return (
    <div className="toasts">
      {toasts.slice(0, 3).map((t) => (
        <div key={t.id} className={`toast ${t.tone}`} onClick={() => drop(t.id)}>
          {t.text}
          {t.undoDeedId && (
            <button
              className="toast-undo"
              onClick={(e) => {
                e.stopPropagation();
                useStore.getState().undoDeed(t.undoDeedId!);
              }}
            >
              Undo
            </button>
          )}
        </div>
      ))}
    </div>
  );
}

// ---------- running timers banner ----------
export function RunningBanner() {
  const running = useStore((s) => s.running);
  const activities = useStore((s) => s.activities);
  const breaks = useStore((s) => s.breaks);
  const stop = useStore((s) => s.stopTimer);
  const now = useNow(1000);
  const [trimFor, setTrimFor] = useState<string | null>(null);
  const [reviewFor, setReviewFor] = useState<string | null>(null);
  // a held stop opens its review by itself; closing it leaves a Review button in the banner
  const pending = running.find((r) => r.stopAt)?.activityId ?? null;
  const [seen, setSeen] = useState<string | null>(null);
  useEffect(() => {
    if (pending && pending !== seen) {
      setSeen(pending);
      setReviewFor(pending);
    }
  }, [pending, seen]);
  if (!running.length && !breaks.length) return null;
  return (
    <div className="running-banner">
      {running.map((r) => {
        const a = activities.find((x) => x.id === r.activityId);
        if (!a) return null;
        const elapsed = (r.stopAt ?? now) - r.start;
        const long = !r.stopAt && elapsed > a.maxMin * MIN;
        return (
          <div key={r.activityId} className={`running-row ${a.kind} ${long ? 'long' : ''}`} style={{ ['--c' as string]: a.color }}>
            <span className="pulse-dot" />
            <span className="running-name">
              {a.emoji} {a.name}
            </span>
            <span className="running-clock">{fmtClock(elapsed)}</span>
            {long && (
              <button className="btn tiny ghost" onClick={() => setTrimFor(a.id)}>
                Trim
              </button>
            )}
            {r.stopAt ? (
              <button className="btn tiny primary" onClick={() => setReviewFor(a.id)}>
                Review
              </button>
            ) : (
              <button
                className="btn tiny stop"
                onClick={() => {
                  haptic.tap();
                  stop(a.id);
                }}
              >
                ■ Stop
              </button>
            )}
          </div>
        );
      })}
      {breaks
        .filter((b) => !b.fired)
        .map((b) => (
          <div key={b.id} className="running-row break">
            <span>⏰</span>
            <span className="running-name">Break timer</span>
            <span className="running-clock">{fmtClock(b.endsAt - now)}</span>
          </div>
        ))}
      {/* to the page root: inside the sticky header these would sit under the bottom tab bar */}
      {createPortal(
        <>
          <TrimSheet activityId={trimFor} onClose={() => setTrimFor(null)} />
          <StopReview activityId={reviewFor} onClose={() => setReviewFor(null)} />
        </>,
        document.body,
      )}
    </div>
  );
}

export function TrimSheet({ activityId, onClose }: { activityId: string | null; onClose: () => void }) {
  const r = useStore((s) => s.running.find((x) => x.activityId === activityId));
  const a = useStore((s) => s.activities.find((x) => x.id === activityId));
  const stop = useStore((s) => s.stopTimer);
  const [mins, setMins] = useState(0);
  if (!r || !a) return null;
  const elapsedMin = Math.floor((Date.now() - r.start) / MIN);
  const stopAgo = (ago: number) => {
    stop(a.id, Date.now() - ago * MIN);
    onClose();
  };
  return (
    <Sheet open onClose={onClose} title={`Stop ${a.name} earlier?`}>
      <p className="muted">
        Started {fmtTime(r.start)} · running {elapsedMin} min. When did you actually stop?
      </p>
      <div className="chips">
        {[10, 20, 30, 60, 90].filter((m) => m < elapsedMin).map((m) => (
          <button key={m} className="chip" onClick={() => stopAgo(m)}>
            {m}m ago
          </button>
        ))}
      </div>
      <label className="field">
        <span>Actual duration (minutes)</span>
        <input type="number" inputMode="numeric" value={mins || ''} placeholder={String(a.maxMin)} onChange={(e) => setMins(Number(e.target.value))} />
      </label>
      <button className="btn big primary" disabled={!mins || mins > elapsedMin} onClick={() => (stop(a.id, r.start + mins * MIN), onClose())}>
        Stop with {mins || '…'} min
      </button>
    </Sheet>
  );
}

/** a timer stopped after running much longer than usual: keep it, trim it, or drop it before any rewards */
function StopReview({ activityId, onClose }: { activityId: string | null; onClose: () => void }) {
  const r = useStore((s) => s.running.find((x) => x.activityId === activityId));
  const a = useStore((s) => s.activities.find((x) => x.id === activityId));
  const { stopTimer, discardTimer, resumeTimer } = useStore.getState();
  const [mins, setMins] = useState(0);
  if (!r?.stopAt || !a) return null;
  const total = Math.floor((r.stopAt - r.start) / MIN);
  const end = (m: number) => {
    haptic.tap();
    stopTimer(a.id, r.start + m * MIN);
    setMins(0);
    onClose();
  };
  const chips = [5, 10, 15, 20, 30, 45, 60, 90].filter((m) => m < total).slice(-5);
  return (
    <Sheet open onClose={onClose} title={`${a.emoji} ${total} min of ${a.name}?`}>
      <p className="muted">
        Started {fmtTime(r.start)}. That's a lot longer than your usual {a.name} session. Did the timer keep running after you'd finished?
      </p>
      <button className="btn big primary" onClick={() => end(total)}>
        ✓ Keep all {total} min
      </button>
      {chips.length > 0 && (
        <>
          <p className="muted small">I actually did about:</p>
          <div className="chips">
            {chips.map((m) => (
              <button key={m} className="chip" onClick={() => end(m)}>
                {m} min
              </button>
            ))}
          </div>
        </>
      )}
      <label className="field">
        <span>Or type the minutes</span>
        <input type="number" inputMode="numeric" value={mins || ''} onChange={(e) => setMins(Number(e.target.value))} />
      </label>
      {mins > 0 && (
        <button className="btn" disabled={mins > total} onClick={() => end(mins)}>
          Log {mins} min
        </button>
      )}
      <div className="row gap">
        <button className="btn ghost" onClick={() => (resumeTimer(a.id), onClose())}>
          ▶ Oops, keep it running
        </button>
        <button className="btn ghost danger-text" onClick={() => confirm(`Don't log this ${a.name} session at all?`) && (discardTimer(a.id), onClose())}>
          🗑 Don't log it
        </button>
      </div>
    </Sheet>
  );
}

// ---------- quick note ----------
export function QuickNote() {
  const open = useStore((s) => s.quickNoteOpen);
  const setOpen = useStore((s) => s.setQuickNote);
  const add = useStore((s) => s.addNote);
  const [text, setText] = useState('');
  const ref = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    if (open) setTimeout(() => ref.current?.focus(), 50);
  }, [open]);
  const save = () => {
    if (text.trim()) {
      add(text);
      haptic.tap();
    }
    setText('');
    setOpen(false);
  };
  return (
    <>
      <Sheet open={open} onClose={save} title="Quick thought">
        <textarea
          ref={ref}
          className="quick-text"
          value={text}
          placeholder="Idea, thought, anything…"
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              save();
            }
          }}
        />
        <div className="row gap">
          <button className="btn ghost" onClick={() => (setText(''), setOpen(false))}>
            Discard
          </button>
          <button className="btn primary grow" onClick={save}>
            Save
          </button>
        </div>
      </Sheet>
    </>
  );
}

// ---------- break prompt ----------
export function BreakPrompt() {
  const id = useStore((s) => s.breakPromptId);
  const b = useStore((s) => s.breaks.find((x) => x.id === s.breakPromptId));
  const deeds = useStore((s) => s.deeds);
  const activities = useStore((s) => s.activities);
  const running = useStore((s) => s.running);
  const { completeBreak, snoozeBreak, cancelBreak } = useStore.getState();
  const [stopLinked, setStopLinked] = useState(false);
  const [custom, setCustom] = useState('');
  const pickIdx = useMemo(() => Math.random(), [id]);
  const suggestion = deeds.length ? deeds[Math.floor(pickIdx * deeds.length) % deeds.length] : undefined;
  const sp = suggestion ? parseDeed(suggestion.text) : null;
  const [count, setCount] = useState<number | null>(null);
  const [editing, setEditing] = useState(false);
  useEffect(() => {
    setCount(null);
    if (id) {
      silenceBreak(id);
      haptic.alarm();
      const t = setTimeout(() => haptic.alarm(), 1300);
      return () => clearTimeout(t);
    }
  }, [id]);
  if (!id || !b) return null;
  const linked = activities.find((a) => a.id === b.linkedActivityId);
  const linkedRunning = linked && running.some((r) => r.activityId === linked.id);
  const done = (d: { text: string; emoji: string; timer?: number; difficulty?: Difficulty }, again: boolean) => {
    if (d.timer) useStore.getState().startDeedTimer(d, d.timer, { id: b.id, again, stopLinked });
    else completeBreak(b.id, d, stopLinked, again);
  };
  return (
    <div className="celebrate-backdrop">
      <div className="celebrate pop break-prompt">
        <div className="ach-icon ring-bell">⏰</div>
        <div className="celebrate-title">Time’s up!</div>
        <div className="celebrate-sub">Stop and do a deed.</div>
        {suggestion && sp && (
          <div className="suggestion-wrap">
            <button
              className="suggestion"
              onClick={() => done({ emoji: suggestion.emoji, timer: suggestion.timer, difficulty: suggestion.difficulty, text: sp.counted ? `${count ?? sp.count} ${sp.unit}` : suggestion.text }, !!b.repeat)}
            >
              <span className="big-emoji">{suggestion.emoji}</span>
              <span>{sp.counted ? `${count ?? sp.count} ${sp.unit}` : suggestion.text}</span>
              <small>{suggestion.timer ? 'Tap to start the timer' : 'Tap when done'}</small>
            </button>
            {sp.counted && (
              <div className="row gap center small muted">
                Did a different amount? <Stepper value={count ?? sp.count} onChange={setCount} />
              </div>
            )}
          </div>
        )}
        <div className="deed-grid">
          {deeds
            .filter((d) => d.id !== suggestion?.id)
            .map((d) => (
              <button key={d.id} className="deed" onClick={() => done(d, !!b.repeat)}>
                {d.emoji} {d.text}
              </button>
            ))}
        </div>
        <div className="row gap">
          <input className="grow" placeholder="Something else…" value={custom} onChange={(e) => setCustom(e.target.value)} />
          <button className="btn" disabled={!custom.trim()} onClick={() => (done({ text: custom.trim(), emoji: '✨' }, !!b.repeat), setCustom(''))}>
            Log
          </button>
        </div>
        {linkedRunning && (
          <label className="check-row">
            <input type="checkbox" checked={stopLinked} onChange={(e) => setStopLinked(e.target.checked)} />
            Also stop my {linked!.emoji} {linked!.name} timer
          </label>
        )}
        <button className="btn tiny ghost" onClick={() => setEditing(true)}>
          ✏️ Edit list
        </button>
        {editing && <DeedEditorSheet onClose={() => setEditing(false)} />}
        <div className="row gap">
          <button className="btn ghost grow" onClick={() => snoozeBreak(b.id, 5)}>
            Snooze 5m
          </button>
          <button className="btn ghost grow" onClick={() => cancelBreak(b.id)}>
            Skip
          </button>
        </div>
      </div>
    </div>
  );
}

export function HeroStrip() {
  const hero = useStore((s) => s.hero);
  const setTab = useStore((s) => s.setTab);
  return (
    <div className="hero-strip" onClick={() => setTab('hero')}>
      <div className="lvl-badge">{hero.level}</div>
      <div className="grow">
        <div className="hero-strip-top">
          <b>{hero.name}</b> <span className="muted">· {titleFor(hero.level)}</span>
          <span className="gold-pill">🪙 {hero.gold}</span>
        </div>
        <div className="hero-bars">
          <Bar value={hero.xp} max={xpToNext(hero.level)} color="linear-gradient(90deg,#8b5cf6,#ec4899)" height={7} />
          <Bar value={hero.hp} max={maxHp(hero)} color="linear-gradient(90deg,#ef4444,#f87171)" height={5} />
        </div>
      </div>
      <TopActions />
    </div>
  );
}

/** the art for a dropped item, looked up in the bag by its id */
function LootArt({ uid, rim, size, fallback }: { uid?: string; rim: string; size: number; fallback: string }) {
  const hero = useStore((s) => s.hero);
  const g = uid ? hero.inventory?.find((x) => x.uid === uid) : undefined;
  if (!g) return <>{fallback}</>;
  return <GearIcon it={instItem(g, hero.cls)} cls={hero.cls} rim={rim} size={size} fallback={fallback} />;
}

function ZoneDiscovered({ zone, onDone }: { zone: number; onDone: () => void }) {
  const travel = useStore((s) => s.travel);
  const z = ZONES[zone];
  return (
    <div className="celebrate-backdrop" onClick={onDone}>
      <div className="celebrate pop zone-found" style={{ ['--zc' as string]: z.color }} onClick={(e) => e.stopPropagation()}>
        <div className="zone-found-vista">
          <ZoneScene zone={z.id} color={z.color} height={150} />
        </div>
        <div className="small upper" style={{ color: z.color }}>
          A new land is open
        </div>
        <div className="celebrate-title">{z.name}</div>
        <div className="celebrate-sub">{z.blurb}</div>
        <div className="zone-found-mobs">
          {z.mobs.map(([n, e]) => (
            <span key={n} title={n}>
              <CreatureIcon name={n} size={44} fallback={e} />
            </span>
          ))}
        </div>
        <div className="small muted">Its history has been added to the Chronicle (World → Town), and {townOf(z.id).name} awaits.</div>
        <div className="row gap" style={{ justifyContent: 'center', marginTop: 10 }}>
          <button className="btn big" onClick={onDone}>
            Later
          </button>
          <button className="btn big primary" onClick={() => (travel(z.id), onDone())}>
            Travel there
          </button>
        </div>
      </div>
    </div>
  );
}
