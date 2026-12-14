import { useEffect, useRef, useState } from 'react';
import { useStore } from '../store';
import { haptic } from '../native';
import { Ring, useBackHandler, useNow } from './ui';

/** short rising chime (Web Audio, no files needed) */
function chime() {
  try {
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctx();
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sine';
      o.frequency.value = f;
      const t = ctx.currentTime + i * 0.14;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.35, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.6);
      o.connect(g).connect(ctx.destination);
      o.start(t);
      o.stop(t + 0.65);
    });
    setTimeout(() => ctx.close(), 1500);
  } catch {}
}

const fmt = (ms: number) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

export function DeedTimerOverlay() {
  const t = useStore((s) => s.deedTimer);
  return t ? <Countdown key={t.startedAt} /> : null;
}

function Countdown() {
  const t = useStore((s) => s.deedTimer)!;
  const { cancelDeedTimer, finishDeedTimer } = useStore.getState();
  const now = useNow(200);
  const [done, setDone] = useState(false);
  const lock = useRef<{ release: () => Promise<void> } | null>(null);
  useBackHandler(true, () => cancelDeedTimer());

  // keep the screen on while counting down
  useEffect(() => {
    const nav = navigator as unknown as { wakeLock?: { request: (k: 'screen') => Promise<{ release: () => Promise<void> }> } };
    nav.wakeLock?.request('screen').then((l) => (lock.current = l)).catch(() => {});
    return () => {
      lock.current?.release().catch(() => {});
      lock.current = null;
    };
  }, []);

  const left = t.endsAt - now;
  if (!done && left <= 0) setDone(true);
  useEffect(() => {
    if (!done) return;
    chime();
    haptic.alarm();
    const x = setTimeout(() => useStore.getState().finishDeedTimer(), 1400);
    return () => clearTimeout(x);
  }, [done]);

  const total = t.endsAt - t.startedAt;
  const lookAway = /look away|eyes|screen/i.test(t.deed.text);
  return (
    <div className={`deed-timer ${done ? 'done' : ''}`}>
      <div className="small upper muted">{t.brk ? 'Break time' : 'Good thing in progress'}</div>
      <div className="deed-timer-title">
        {t.deed.emoji} {t.deed.text}
      </div>
      <Ring value={done ? total : total - Math.max(0, left)} max={total} size={240} stroke={14} color={done ? '#34d399' : '#8b5cf6'}>
        <div className="deed-timer-clock">{done ? '✅' : fmt(left)}</div>
      </Ring>
      <div className="deed-timer-hint">
        {done ? 'Nice! Logging it…' : lookAway ? 'Look at something far away. We’ll chime when it’s done.' : 'We’ll chime when it’s done.'}
      </div>
      {!done && (
        <div className="row gap">
          <button className="btn ghost grow" onClick={cancelDeedTimer}>
            Cancel
          </button>
          <button className="btn primary grow" onClick={finishDeedTimer}>
            Done early
          </button>
        </div>
      )}
    </div>
  );
}
