import { useState } from 'react';
import { useStore } from '../store';
import type { Deed, Difficulty } from '../types';
import { DEED_REWARD, deedReward } from '../game';
import { fmtDuration, parseDeed, parseDuration } from '../deeds';
import { uid } from '../time';
import { haptic } from '../native';
import { EmojiPick } from './EmojiPicker';
import { Top } from './Pickers';
import { Chips, Sheet } from './ui';

const DIFF_LABEL: Record<Difficulty, string> = { trivial: '· Trivial', easy: '★ Easy', medium: '★★ Medium', hard: '★★★ Hard' };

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

/** the deeds as a plain list; nothing changes until you open one, edit it and save */
export function DeedListEditor() {
  const deeds = useStore((s) => s.deeds);
  const [open, setOpen] = useState<Deed | 'new' | null>(null);
  return (
    <div className="deed-editor">
      <div className="small muted">Tap a deed to edit it.</div>
      {deeds.map((d) => (
        <button key={d.id} className="deed-row" onClick={() => (haptic.tap(), setOpen(d))}>
          <span className="deed-row-emoji">{d.emoji}</span>
          <span className="grow">
            {d.text}
            <span className="small muted block">
              {DIFF_LABEL[d.difficulty ?? 'easy']} · {deedReward(d).xp} XP{d.timer ? ` · ⏱ ${fmtDuration(d.timer)}` : ''}
            </span>
          </span>
          <span className="muted">›</span>
        </button>
      ))}
      <button className="btn" onClick={() => setOpen('new')}>
        ＋ New deed
      </button>
      {open && (
        <Top>
          <DeedSheet deed={open === 'new' ? undefined : open} onClose={() => setOpen(null)} />
        </Top>
      )}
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

/** form for a new deed, or for one existing deed when `deed` is given; nothing is kept until Add / Save */
export function DeedSheet({ deed, onClose }: { deed?: Deed; onClose: () => void }) {
  const deeds = useStore((s) => s.deeds);
  const saveDeeds = useStore((s) => s.saveDeeds);
  const toast = useStore((s) => s.toast);
  const was = deed && parseDeed(deed.text);
  const [emoji, setEmoji] = useState(deed?.emoji ?? '✨');
  const [count, setCount] = useState(was?.counted ? String(was.count) : '');
  const [name, setName] = useState(was?.unit ?? '');
  // the timer follows a time written in the name ("stretch for 2 min") until it's set by hand
  const [timerSet, setTimerSet] = useState<{ v: number | undefined } | null>(deed ? { v: deed.timer } : null);
  const [difficulty, setDifficulty] = useState<Difficulty>(deed?.difficulty ?? 'easy');
  const text = compose(Number(count) || null, name);
  const timer = timerSet ? timerSet.v : parseDuration(text);
  const p = name.trim() ? parseDeed(text) : null;
  const changed = !!deed && (emoji !== deed.emoji || text !== compose(was!.counted ? was!.count : null, was!.unit) || timer !== deed.timer || difficulty !== (deed.difficulty ?? 'easy'));
  const save = () => {
    if (!name.trim()) return;
    if (deed) {
      if (changed) saveDeeds(deeds.map((x) => (x.id === deed.id ? { ...x, emoji, text, timer, difficulty } : x)));
    } else saveDeeds([...deeds, { id: uid(), emoji: emoji || '✨', text, timer, difficulty }]);
    if (!deed || changed) toast(`${emoji || '✨'} ${deed ? 'Saved' : 'Added'} “${text}”`);
    onClose();
  };
  const close = () => {
    if (!changed || confirm('Close without saving your changes?')) onClose();
  };
  const remove = () => {
    if (!deed || !confirm(`Delete “${deed.text}” from your deeds?\n\nTimes you already logged are kept.`)) return;
    saveDeeds(deeds.filter((x) => x.id !== deed.id));
    onClose();
  };
  return (
    <Sheet open onClose={close} title={deed ? '✏️ Edit deed' : '✨ New deed'}>
      <div className="add-deed">
        <label className="small muted">What is it?</label>
        <input autoFocus={!deed} className="big-input" placeholder="e.g. lunges, floss, call a friend" value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && save()} />
        <label className="small muted">How many each time? (optional)</label>
        <input type="number" inputMode="numeric" placeholder="Leave blank to just count times" value={count} onChange={(e) => setCount(e.target.value)} />
        <label className="small muted">How hard is it?</label>
        <Chips options={(Object.keys(DEED_REWARD) as Difficulty[]).map((d) => ({ value: d, label: `${DIFF_LABEL[d]} ${DEED_REWARD[d].xp}xp` }))} value={difficulty} onChange={setDifficulty} />
        <label className="small muted">Countdown timer (optional)</label>
        <TimerPicker value={timer} onChange={(v) => setTimerSet({ v })} />
        <label className="small muted">Icon</label>
        <EmojiPick quick={QUICK_EMOJI} value={emoji} onChange={setEmoji} />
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
                {` · ${DEED_REWARD[difficulty].xp} XP, ${DEED_REWARD[difficulty].gold} 🪙 before bonuses`}
              </div>
            </div>
          </div>
        )}
        <button className="btn big primary" disabled={!name.trim()} onClick={save}>
          {deed ? 'Save' : 'Add'}
        </button>
        {deed && (
          <button className="btn ghost danger-text" onClick={remove}>
            Delete deed
          </button>
        )}
      </div>
    </Sheet>
  );
}
