import { DateTimeSheet, TimeField, Top } from './Pickers';
import { useEffect, useState } from 'react';
import { useStore } from '../store';
import { haptic } from '../native';
import { DEFAULT_SLEEP_GOAL, findLastNight, learnedLag, shouldAsk, sleptMin, type SleepEstimate, type SleepNight } from '../sleep';
import { HOUR, MIN, addDays, dayKey, fmtDate, fmtDur, fmtTime, startOfDay } from '../time';
import { Chips, Sheet, useNow } from './ui';

const NONE: SleepNight[] = [];
const tone = (mins: number, goal: number) => (mins >= goal - 15 ? 'good' : mins >= goal - 90 ? 'ok' : 'short');

/** a plain guess when the phone has nothing to go on */
function fallback(bedAt?: number): SleepEstimate {
  const now = Date.now();
  const start = bedAt ?? addDays(startOfDay(), -1) + 23 * HOUR;
  const end = bedAt ? now : Math.min(now, startOfDay() + 7 * HOUR);
  return { start, end: Math.max(end, start + HOUR), awakeMin: 0, bedAt, blips: 0, lagMin: 0, fromPhone: false };
}

/** opens the morning check when there's a night to confirm (on launch and whenever the app comes back) */
export function useSleepCheck() {
  useEffect(() => {
    let busy = false;
    const check = async () => {
      const s = useStore.getState();
      if (busy || s.sleepReview || document.hidden || !shouldAsk(s)) return;
      busy = true;
      try {
        const est = await findLastNight(s.bedAt, s.sleepLags);
        const now = useStore.getState();
        if (est && !now.sleepReview && shouldAsk(now)) now.setSleepReview(est);
      } finally {
        busy = false;
      }
    };
    check();
    document.addEventListener('visibilitychange', check);
    return () => document.removeEventListener('visibilitychange', check);
  }, []);
}

export function SleepCard() {
  const bedAt = useStore((s) => s.bedAt);
  const nights = useStore((s) => s.nights) ?? NONE;
  const goal = useStore((s) => s.sleepGoal ?? DEFAULT_SLEEP_GOAL);
  const { goToBed, cancelBed, setSleepReview } = useStore.getState();
  const [open, setOpen] = useState(() => import.meta.env.DEV && location.hash.includes('sleephist'));
  const now = useNow(30_000);
  const today = dayKey(now);
  const last = nights.find((n) => n.day === today);
  const week = Array.from({ length: 7 }, (_, i) => dayKey(addDays(startOfDay(now), i - 6)));
  const recent = nights.filter((n) => week.includes(n.day));
  const avg = recent.length ? recent.reduce((m, n) => m + sleptMin(n), 0) / recent.length : 0;
  const hour = new Date(now).getHours();
  const bedtime = useStore((s) => s.bedtime);
  const [bh, bm] = (bedtime ?? '').split(':').map(Number);
  const nearBed = bedtime ? (() => {
    const d = new Date(now);
    const mins = d.getHours() * 60 + d.getMinutes();
    const diff = (mins - (bh * 60 + bm) + 1440) % 1440; // minutes since bedtime, wrapping midnight
    return diff >= 1440 - 60 || diff < 6 * 60;
  })() : hour >= 19 || hour < 4;

  const wakeUp = async () => {
    haptic.tap();
    const s = useStore.getState();
    setSleepReview((await findLastNight(s.bedAt, s.sleepLags)) ?? fallback(s.bedAt));
  };
  const logLast = async () => {
    const s = useStore.getState();
    setSleepReview((await findLastNight(undefined, s.sleepLags)) ?? fallback());
  };

  if (bedAt)
    return (
      <div className="card sleep-card in-bed">
        <span className="sleep-moon">😴</span>
        <div className="grow">
          <b>In bed since {fmtTime(bedAt)}</b>
          <div className="small muted">{fmtDur((now - bedAt) / MIN)} ago · tap when you’re up, or just open Questlog in the morning</div>
        </div>
        <div className="sleep-actions">
          <button className="btn primary" onClick={wakeUp}>
            ☀️ I’m up
          </button>
          <button className="btn tiny ghost" onClick={() => (cancelBed(), haptic.tap())}>
            Cancel
          </button>
        </div>
      </div>
    );

  return (
    <>
      <div className="card sleep-card" onClick={() => setOpen(true)}>
        <span className="sleep-moon">🌙</span>
        <div className="grow">
          <b>{last ? `${fmtDur(sleptMin(last))} last night` : 'Sleep'}</b>
          <div className="small muted">
            {recent.length ? `Avg ${fmtDur(avg)} · goal ${fmtDur(goal)}` : `Goal ${fmtDur(goal)} · tap “Bed” when you lie down`}
            {bedtime && ` · 🌙 ${fmtTime(new Date(2000, 0, 1, bh, bm).getTime())}`}
          </div>
          {recent.length > 0 && <SleepBars nights={nights} days={week} goal={goal} />}
        </div>
        <div className="sleep-actions" onClick={(e) => e.stopPropagation()}>
          <button className={`btn ${nearBed ? 'primary' : 'ghost'}`} onClick={() => (goToBed(), haptic.tap())}>
            🛏️ Bed
          </button>
          {!last && hour >= 4 && hour < 16 && (
            <button className="btn tiny ghost" onClick={logLast}>
              Log last night
            </button>
          )}
        </div>
      </div>
      {open && <SleepHistory onClose={() => setOpen(false)} />}
    </>
  );
}

function SleepBars({ nights, days, goal }: { nights: SleepNight[]; days: string[]; goal: number }) {
  const max = goal * 1.3;
  return (
    <div className="sleep-bars">
      {days.map((d) => {
        const n = nights.find((x) => x.day === d);
        const m = n ? sleptMin(n) : 0;
        return (
          <div key={d} className="sleep-bar-col" title={n ? fmtDur(m) : 'no data'}>
            <div className={`sleep-bar ${n ? tone(m, goal) : 'none'}`} style={{ height: `${Math.max(n ? 12 : 4, Math.min(100, (m / max) * 100))}%` }} />
          </div>
        );
      })}
      <div className="sleep-goal-line" style={{ bottom: `${(goal / max) * 100}%` }} />
    </div>
  );
}

function SleepHistory({ onClose }: { onClose: () => void }) {
  const nights = useStore((s) => s.nights) ?? NONE;
  const goal = useStore((s) => s.sleepGoal ?? DEFAULT_SLEEP_GOAL);
  const lags = useStore((s) => s.sleepLags);
  const bedtime = useStore((s) => s.bedtime);
  const { setSleepGoal, setBedtime, deleteNight, setSleepReview } = useStore.getState();
  const list = [...nights].reverse().slice(0, 30);
  const lag = learnedLag(lags);
  return (
    <Sheet open onClose={onClose} title="🌙 Sleep">
      <div className="sleep-label">Nightly goal</div>
      <Chips options={[360, 420, 450, 480, 510, 540].map((m) => ({ value: m, label: fmtDur(m) }))} value={goal} onChange={(m) => setSleepGoal(m)} />
      <p className="small muted">
        Hit your goal: bonus XP, gold, VIT training and +25% HP. Within 1½ hours of it: a smaller XP bonus. Short nights are just logged, with no penalty.
      </p>
      <div className="sleep-label">Bedtime reminder</div>
      <TimeField value={bedtime} onChange={(t) => setBedtime(t)} placeholder="Off" title="🌙 Bedtime" initial="22:00" clearable />
      <p className="small muted">
        {bedtime
          ? 'Tap 🛏️ Bed before bedtime, or up to 30 min after, for bonus XP, gold and VIT. A notification at bedtime (and one more 30 min later) reminds you, and you can tap “Going to bed” right on it. It skips nights you’ve already tapped Bed.'
          : 'Pick a time to get a nightly reminder, plus a bonus for getting to bed on time.'}
      </p>
      <div className="sleep-label">How it works</div>
      <p className="small muted">
        Tap 🛏️ Bed when you lie down. Questlog uses your phone’s screen time to see when you actually stopped scrolling and when you first picked it up in the morning.
        Quick glances at night (under 3 min) don’t count as waking up. In the morning you confirm or nudge the times.
        {lag > 0 && ` When you put the phone down and fall asleep later (TV, reading), it adds your usual ${fmtDur(lag)} wind-down.`}
      </p>
      <div className="sleep-label">Recent nights</div>
      {!list.length && <div className="muted small">No nights logged yet.</div>}
      {list.map((n) => {
        const m = sleptMin(n);
        return (
          <div key={n.id} className="sleep-row">
            <span className={`sleep-dot ${tone(m, goal)}`} />
            <div className="grow">
              <b>{fmtDur(m)}</b> <span className="small muted">· {fmtDate(n.end)}</span>
              <div className="small muted">
                {fmtTime(n.start)} → {fmtTime(n.end)}
                {n.awakeMin ? ` · ${fmtDur(n.awakeMin)} awake` : ''}
              </div>
            </div>
            <button className="btn tiny ghost" onClick={() => setSleepReview({ start: n.start, end: n.end, awakeMin: n.awakeMin, bedAt: n.bedAt, blips: 0, lagMin: 0, fromPhone: false })}>
              Edit
            </button>
            <button className="btn tiny ghost danger-text" onClick={() => confirm(`Delete the night of ${fmtDate(n.end)}?`) && deleteNight(n.id)}>
              ✕
            </button>
          </div>
        );
      })}
    </Sheet>
  );
}

function Nudge({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="sleep-nudge">
      <span className="small muted">{label}</span>
      <div className="row gap">
        <button className="btn tiny ghost" onClick={() => onChange(value - 15 * MIN)}>
          −15
        </button>
        <button className="btn tiny ghost" onClick={() => onChange(value - 5 * MIN)}>
          −5
        </button>
        <button className="sleep-time picker-inline" onClick={() => setOpen(true)}>
          {fmtTime(value)}
        </button>
        {open && (
          <Top>
            <DateTimeSheet title={label} value={value} start="time" onDone={onChange} onClose={() => setOpen(false)} />
          </Top>
        )}
        <button className="btn tiny ghost" onClick={() => onChange(value + 5 * MIN)}>
          +5
        </button>
        <button className="btn tiny ghost" onClick={() => onChange(value + 15 * MIN)}>
          +15
        </button>
      </div>
    </div>
  );
}

/** the morning check: confirm or nudge what the phone worked out */
export function SleepReview() {
  const est = useStore((s) => s.sleepReview);
  const goal = useStore((s) => s.sleepGoal ?? DEFAULT_SLEEP_GOAL);
  const { logSleep, skipSleep, setSleepReview } = useStore.getState();
  const [start, setStart] = useState(0);
  const [end, setEnd] = useState(0);
  useEffect(() => {
    if (est) (setStart(est.start), setEnd(est.end));
  }, [est]);
  if (!est || !start) return null;
  const awake = est.awakeMin;
  const mins = sleptMin({ start, end, awakeMin: awake });
  const evidence: string[] = [];
  if (est.bedAt) evidence.push(`🛏️ In bed at ${fmtTime(est.bedAt)}`);
  if (est.lastUse) evidence.push(`📱 Last phone use ${fmtTime(est.lastUse)}`);
  else if (est.fromPhone && est.bedAt) evidence.push('📱 No phone use after lying down');
  if (est.lagMin) evidence.push(`📺 +${fmtDur(est.lagMin)} your usual wind-down`);
  if (awake) evidence.push(`🌗 Up for ${fmtDur(awake)} in the night`);
  if (est.blips) evidence.push(`👀 ${est.blips} quick glance${est.blips === 1 ? '' : 's'} at the phone (ignored)`);
  if (est.firstUse) evidence.push(`☀️ First real phone use ${fmtTime(est.firstUse)}`);
  if (!est.fromPhone) evidence.push('Turn on usage access (Track tab) so Questlog can read your phone use. For now these are guesses.');
  const valid = end - start >= 30 * MIN;
  return (
    <Sheet open onClose={() => setSleepReview(null)} title={new Date().getHours() < 14 ? '☀️ Good morning' : '🌙 Log sleep'}>
      <div className="sleep-review-top">
        <div className={`sleep-big ${tone(mins, goal)}`}>{fmtDur(mins)}</div>
        <div className="muted">
          asleep · {fmtTime(start)} → {fmtTime(end)}
        </div>
        <div className="small muted">{mins >= goal - 15 ? `🎯 Goal of ${fmtDur(goal)} reached` : `${fmtDur(goal - mins)} under your ${fmtDur(goal)} goal`}</div>
      </div>
      {evidence.length > 0 && (
        <ul className="sleep-evidence">
          {evidence.map((e) => (
            <li key={e}>{e}</li>
          ))}
        </ul>
      )}
      <div className="sleep-label">Look right? Nudge it if you were awake longer (TV, lying awake…)</div>
      <Nudge label="Fell asleep" value={start} onChange={(v) => setStart(Math.min(v, end - 30 * MIN))} />
      <Nudge label="Woke up" value={end} onChange={(v) => setEnd(Math.min(Math.max(v, start + 30 * MIN), Date.now()))} />
      <div className="row gap" style={{ marginTop: 14 }}>
        <button className="btn ghost" onClick={() => (skipSleep(), haptic.tap())}>
          Skip
        </button>
        <button
          className="btn primary grow"
          disabled={!valid}
          onClick={() => {
            haptic.good();
            logSleep({ start, end, awakeMin: awake, bedAt: est.bedAt }, est);
          }}
        >
          ✓ Looks right
        </button>
      </div>
    </Sheet>
  );
}

