import { useState } from 'react';
import { useStore } from '../store';
import type { Deed } from '../types';
import { parseDeed } from '../deeds';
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

function DeedRow({ d, onChange, onDelete }: { d: Deed; onChange: (d: Deed) => void; onDelete: () => void }) {
  const p = parseDeed(d.text);
  // local draft: saving trims the text, so typing straight into the saved value would eat spaces
  const [name, setName] = useState(p.unit);
  const [focused, setFocused] = useState(false);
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
        </div>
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
    saveDeeds([...deeds, { id: uid(), emoji: emoji || '✨', text: compose(Number(count) || null, name) }]);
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
      <div className="small muted">Put a number (like 10) to count reps. Leave it blank to count how many times you did it.</div>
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
  const text = compose(Number(count) || null, name);
  const p = name.trim() ? parseDeed(text) : null;
  const add = () => {
    if (!name.trim()) return;
    saveDeeds([...deeds, { id: uid(), emoji: emoji || '✨', text }]);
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
              <div className="small muted">{p.counted ? `Adds ${p.count} ${p.unit} each tap` : 'Counts each time you tap it'}</div>
            </div>
          </div>
        )}
        <button className="btn big primary" disabled={!name.trim()} onClick={add}>
          Add
        </button>
        <div className="small muted">Tip: write a time like “stretch for 2 min” and it gets a countdown timer.</div>
      </div>
    </Sheet>
  );
}
