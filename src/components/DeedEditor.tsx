import { useState } from 'react';
import { useStore } from '../store';
import type { Deed } from '../types';
import { fmtDuration, parseDeed, parseDuration } from '../deeds';
import { uid } from '../time';
import { Sheet } from './ui';

const compose = (count: number | null, name: string) => (count ? `${count} ${name.trim()}` : name.trim());

export function Stepper({ value, onChange, step = 1 }: { value: number; onChange: (v: number) => void; step?: number }) {
  return (
    <div className="stepper" onClick={(e) => e.stopPropagation()}>
      <button onClick={() => onChange(Math.max(1, value - step))}>−</button>
      <input type="number" inputMode="numeric" value={value} onChange={(e) => onChange(Math.max(1, Number(e.target.value) || 1))} />
      <button onClick={() => onChange(value + step)}>+</button>
    </div>
  );
}

const TIMER_PRESETS = [30, 60, 120, 300, 600, 900];

/** off, a quick preset, or a custom minutes + seconds length */
export function TimerPicker({ value, onChange }: { value?: number; onChange: (secs: number | undefined) => void }) {
  const [custom, setCustom] = useState(() => !!value && !TIMER_PRESETS.includes(value));
  const m = Math.floor((value ?? 0) / 60);
  const s = (value ?? 0) % 60;
  const set = (mm: number, ss: number) => onChange(Math.min(3 * 3600, Math.max(5, mm * 60 + ss)));
  return (
    <div className="timer-pick" onClick={(e) => e.stopPropagation()}>
      <div className="chips">
        <button className={`chip ${!value ? 'on' : ''}`} onClick={() => (setCustom(false), onChange(undefined))}>
          Off
        </button>
        {TIMER_PRESETS.map((p) => (
          <button key={p} className={`chip ${value === p && !custom ? 'on' : ''}`} onClick={() => (setCustom(false), onChange(p))}>
            {p < 60 ? `${p}s` : `${p / 60}m`}
          </button>
        ))}
        <button className={`chip ${custom ? 'on' : ''}`} onClick={() => (setCustom(true), onChange(value || 180))}>
          Custom
        </button>
      </div>
      {custom && (
        <div className="row gap timer-custom">
          <input type="number" inputMode="numeric" min={0} value={m} onChange={(e) => set(Math.max(0, Number(e.target.value) || 0), s)} />
          <span className="small muted">min</span>
          <input type="number" inputMode="numeric" min={0} max={59} value={s} onChange={(e) => set(m, Math.min(59, Math.max(0, Number(e.target.value) || 0)))} />
          <span className="small muted">sec</span>
        </div>
      )}
    </div>
  );
}

function DeedRow({ d, onChange, onDelete }: { d: Deed; onChange: (d: Deed) => void; onDelete: () => void }) {
  const p = parseDeed(d.text);
  // local draft: saving trims the text, so typing straight into the saved value would eat spaces
  const [name, setName] = useState(p.unit);
  const [focused, setFocused] = useState(false);
  const [timing, setTiming] = useState(false);
  const shown = focused ? name : p.unit;
  const raw = (count: number | null, n: string) => (count ? `${count} ${n.replace(/^\s+/, '')}` : n.replace(/^\s+/, ''));
  return (
    <div className="deed-edit-row">
      <input className="deed-emoji" value={d.emoji} onChange={(e) => onChange({ ...d, emoji: e.target.value.slice(0, 4) })} />
      <div className="grow deed-edit-main">
        <input
          value={shown}
          onFocus={() => (setName(p.unit), setFocused(true))}
          onBlur={() => {
            setFocused(false);
            if (name.trim()) onChange({ ...d, text: compose(p.counted ? p.count : null, name) });
          }}
          onChange={(e) => {
            setName(e.target.value);
            if (e.target.value.trim()) onChange({ ...d, text: raw(p.counted ? p.count : null, e.target.value) });
          }}
        />
        <div className="row gap">
          {p.counted ? (
            <>
              <Stepper value={p.count} step={p.count >= 20 ? 5 : 1} onChange={(n) => onChange({ ...d, text: compose(n, p.unit) })} />
              <button className="btn tiny ghost" onClick={() => onChange({ ...d, text: p.unit })}>
                no count
              </button>
            </>
          ) : (
            <button className="btn tiny ghost" onClick={() => onChange({ ...d, text: compose(10, p.unit) })}>
              + count reps
            </button>
          )}
          <button className={`btn tiny ${d.timer ? '' : 'ghost'}`} onClick={() => setTiming(!timing)}>
            ⏱ {d.timer ? fmtDuration(d.timer) : 'add timer'}
          </button>
        </div>
        {timing && <TimerPicker value={d.timer} onChange={(t) => onChange({ ...d, timer: t })} />}
      </div>
      <button className="btn tiny ghost" onClick={onDelete} aria-label="delete">
        ✕
      </button>
    </div>
  );
}

/** inline editor for the "do one good thing" list */
export function DeedListEditor() {
  const deeds = useStore((s) => s.deeds);
  const saveDeeds = useStore((s) => s.saveDeeds);
  const [emoji, setEmoji] = useState('✨');
  const [count, setCount] = useState('');
  const [name, setName] = useState('');
  const add = () => {
    if (!name.trim()) return;
    const text = compose(Number(count) || null, name);
    saveDeeds([...deeds, { id: uid(), emoji: emoji || '✨', text, timer: parseDuration(text) }]);
    setName('');
    setCount('');
    setEmoji('✨');
  };
  return (
    <div className="deed-editor">
      {deeds.map((d) => (
        <DeedRow
          key={d.id}
          d={d}
          onChange={(nd) => saveDeeds(deeds.map((x) => (x.id === d.id ? nd : x)))}
          onDelete={() => saveDeeds(deeds.filter((x) => x.id !== d.id))}
        />
      ))}
      <div className="deed-add">
        <input className="deed-emoji" value={emoji} onChange={(e) => setEmoji(e.target.value.slice(0, 4))} />
        <input style={{ width: 64 }} type="number" inputMode="numeric" placeholder="#" value={count} onChange={(e) => setCount(e.target.value)} />
        <input className="grow" placeholder="e.g. lunges" value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && add()} />
        <button className="btn primary" disabled={!name.trim()} onClick={add}>
          Add
        </button>
      </div>
      <div className="small muted">Put a number (like 10) to count reps. Leave it blank to count how many times you did it. Tap ⏱ on a deed to give it a countdown.</div>
    </div>
  );
}

export function DeedEditorSheet({ onClose }: { onClose: () => void }) {
  return (
    <Sheet open onClose={onClose} title="✏️ Your deeds">
      <DeedListEditor />
      <button className="btn big primary" onClick={onClose}>
        Done
      </button>
    </Sheet>
  );
}

const QUICK_EMOJI = ['✨', '💧', '🧹', '💪', '🧘', '🚶', '🍎', '📚', '🌱', '😴', '🦷', '🧺', '🍳', '📞', '🎸', '🧠'];

/** quick "add one new good thing" form (the full list editor stays behind the Edit button) */
export function AddDeedSheet({ onClose }: { onClose: () => void }) {
  const deeds = useStore((s) => s.deeds);
  const saveDeeds = useStore((s) => s.saveDeeds);
  const toast = useStore((s) => s.toast);
  const [emoji, setEmoji] = useState('✨');
  const [count, setCount] = useState('');
  const [name, setName] = useState('');
  // the timer follows a time written in the name ("stretch for 2 min") until it's set by hand
  const [timerSet, setTimerSet] = useState<{ v: number | undefined } | null>(null);
  const text = compose(Number(count) || null, name);
  const timer = timerSet ? timerSet.v : parseDuration(text);
  const p = name.trim() ? parseDeed(text) : null;
  const add = () => {
    if (!name.trim()) return;
    saveDeeds([...deeds, { id: uid(), emoji: emoji || '✨', text, timer }]);
    toast(`${emoji || '✨'} Added “${text}”`);
    onClose();
  };
  return (
    <Sheet open onClose={onClose} title="✨ New deed">
      <div className="add-deed">
        <label className="small muted">What is it?</label>
        <input autoFocus className="big-input" placeholder="e.g. lunges, floss, call a friend" value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && add()} />
        <label className="small muted">How many each time? (optional)</label>
        <input type="number" inputMode="numeric" placeholder="Leave blank to just count times" value={count} onChange={(e) => setCount(e.target.value)} />
        <label className="small muted">Countdown timer (optional)</label>
        <TimerPicker value={timer} onChange={(v) => setTimerSet({ v })} />
        <label className="small muted">Icon</label>
        <div className="emoji-pick">
          {QUICK_EMOJI.map((e) => (
            <button key={e} className={emoji === e ? 'on' : ''} onClick={() => setEmoji(e)}>
              {e}
            </button>
          ))}
          <input className="deed-emoji" value={emoji} onChange={(e) => setEmoji(e.target.value.slice(0, 4))} aria-label="Custom emoji" />
        </div>
        {p && (
          <div className="add-deed-preview">
            <span className="gt-emoji">{emoji}</span>
            <div className="grow">
              <b>{text}</b>
              <div className="small muted">
                {timer
                  ? `Tap to start a ${fmtDuration(timer)} timer · ${p.counted ? `adds ${p.count} ${p.unit}` : 'counts once'} when it ends`
                  : p.counted
                    ? `Adds ${p.count} ${p.unit} each tap`
                    : 'Counts each time you tap it'}
              </div>
            </div>
          </div>
        )}
        <button className="btn big primary" disabled={!name.trim()} onClick={add}>
          Add
        </button>
      </div>
    </Sheet>
  );
}
