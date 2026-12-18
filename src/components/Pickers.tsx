// Visual date/time pickers: a month calendar for the day and a clock face with a draggable hand for the time.
import { useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { haptic } from '../native';
import { fmtDate, fmtDateTime, fmtTime } from '../time';
import { Sheet } from './ui';

const pad = (n: number) => String(n).padStart(2, '0');

// ---------------- calendar ----------------
export function Calendar({ value, onPick }: { value: Date; onPick: (d: Date) => void }) {
  const [month, setMonth] = useState(() => new Date(value.getFullYear(), value.getMonth(), 1));
  const first = (month.getDay() + 6) % 7; // weeks start Monday
  const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const today = new Date();
  const same = (a: Date, y: number, m: number, d: number) => a.getFullYear() === y && a.getMonth() === m && a.getDate() === d;
  const cells: (number | null)[] = [...Array(first).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)];
  const shift = (n: number) => (haptic.tap(), setMonth(new Date(month.getFullYear(), month.getMonth() + n, 1)));
  return (
    <div className="cal">
      <div className="cal-head">
        <button className="cal-nav" onClick={() => shift(-1)} aria-label="Previous month">
          ‹
        </button>
        <b>{month.toLocaleDateString([], { month: 'long', year: 'numeric' })}</b>
        <button className="cal-nav" onClick={() => shift(1)} aria-label="Next month">
          ›
        </button>
      </div>
      <div className="cal-grid">
        {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => (
          <span key={i} className="cal-dow">
            {d}
          </span>
        ))}
        {cells.map((d, i) =>
          d === null ? (
            <span key={i} />
          ) : (
            <button
              key={i}
              className={`cal-day ${same(value, month.getFullYear(), month.getMonth(), d) ? 'on' : ''} ${same(today, month.getFullYear(), month.getMonth(), d) ? 'today' : ''}`}
              onClick={() => {
                haptic.tap();
                const n = new Date(value);
                n.setFullYear(month.getFullYear(), month.getMonth(), d);
                onPick(n);
              }}
            >
              {d}
            </button>
          ),
        )}
      </div>
    </div>
  );
}

// ---------------- clock ----------------
/** a clock face: drag (or tap) the hand to set the hour, then the minutes. `h` is 0-23. */
export function Clock({ h, m, onChange }: { h: number; m: number; onChange: (h: number, m: number) => void }) {
  const [step, setStep] = useState<'hour' | 'min'>('hour');
  const ref = useRef<SVGSVGElement>(null);
  const dragging = useRef(false);
  const pm = h >= 12;
  const R = 100;
  const angleAt = (e: React.PointerEvent) => {
    const r = ref.current!.getBoundingClientRect();
    const x = e.clientX - (r.left + r.width / 2);
    const y = e.clientY - (r.top + r.height / 2);
    return (Math.atan2(x, -y) * 180) / Math.PI + 360;
  };
  const apply = (e: React.PointerEvent) => {
    const a = angleAt(e) % 360;
    if (step === 'hour') {
      let hr = Math.round(a / 30) % 12; // 0..11, 0 = 12 o'clock
      hr = hr + (pm ? 12 : 0);
      if (hr !== h) haptic.tap();
      onChange(hr, m);
    } else {
      const mn = Math.round(a / 6) % 60;
      if (mn !== m && mn % 5 === 0) haptic.tap();
      onChange(h, mn);
    }
  };
  const handA = step === 'hour' ? ((h % 12) / 12) * 360 : (m / 60) * 360;
  const len = step === 'hour' ? 62 : 82;
  const rad = (handA * Math.PI) / 180;
  const hx = R + len * Math.sin(rad);
  const hy = R - len * Math.cos(rad);
  const labels = step === 'hour' ? Array.from({ length: 12 }, (_, i) => (i === 0 ? 12 : i)) : Array.from({ length: 12 }, (_, i) => pad(i * 5));
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return (
    <div className="clock">
      <div className="clock-read">
        <button className={step === 'hour' ? 'on' : ''} onClick={() => setStep('hour')}>
          {h12}
        </button>
        <span>:</span>
        <button className={step === 'min' ? 'on' : ''} onClick={() => setStep('min')}>
          {pad(m)}
        </button>
        <div className="ampm">
          <button className={!pm ? 'on' : ''} onClick={() => pm && (haptic.tap(), onChange(h - 12, m))}>
            AM
          </button>
          <button className={pm ? 'on' : ''} onClick={() => !pm && (haptic.tap(), onChange(h + 12, m))}>
            PM
          </button>
        </div>
      </div>
      <svg
        ref={ref}
        viewBox="0 0 200 200"
        className="clock-face"
        onPointerDown={(e) => {
          dragging.current = true;
          (e.target as Element).setPointerCapture?.(e.pointerId);
          apply(e);
        }}
        onPointerMove={(e) => dragging.current && apply(e)}
        onPointerUp={() => {
          dragging.current = false;
          // after choosing the hour, move on to minutes like a phone alarm clock
          if (step === 'hour') setTimeout(() => setStep('min'), 180);
        }}
      >
        <circle cx={R} cy={R} r={96} className="clock-bg" />
        {step === 'min' &&
          Array.from({ length: 60 }, (_, i) => {
            const a = (i * 6 * Math.PI) / 180;
            const big = i % 5 === 0;
            return big ? null : <circle key={i} cx={R + 80 * Math.sin(a)} cy={R - 80 * Math.cos(a)} r={1} className="clock-tick" />;
          })}
        <line x1={R} y1={R} x2={hx} y2={hy} className="clock-hand" />
        <circle cx={R} cy={R} r={4} className="clock-pin" />
        <circle cx={hx} cy={hy} r={step === 'hour' ? 16 : 14} className="clock-knob" />
        {labels.map((t, i) => {
          const a = (i * 30 * Math.PI) / 180;
          const x = R + 78 * Math.sin(a);
          const y = R - 78 * Math.cos(a);
          const on = step === 'hour' ? i === h % 12 : i * 5 === m;
          return (
            <text key={i} x={x} y={y + 5} textAnchor="middle" className={`clock-num ${on ? 'on' : ''}`}>
              {t}
            </text>
          );
        })}
      </svg>
      <div className="small muted center">{step === 'hour' ? 'Drag the hand to the hour' : 'Now drag to the minutes'}</div>
    </div>
  );
}

// ---------------- sheets + fields ----------------
/** render at the top of the page, above any sheet that opened the picker */
export function Top({ children }: { children: ReactNode }) {
  return createPortal(<div className="picker-layer">{children}</div>, document.body);
}

/** pick a date (calendar) and a time (clock). Returns a timestamp. */
export function DateTimeSheet({ title, value, onDone, onClose, dateOnly, start = 'date' }: { title: string; value?: number; onDone: (t: number) => void; onClose: () => void; dateOnly?: boolean; start?: 'date' | 'time' }) {
  const [d, setD] = useState(() => {
    if (value) return new Date(value);
    const n = new Date();
    n.setHours(n.getHours() + 1, 0, 0, 0);
    return n;
  });
  const [tab, setTab] = useState<'date' | 'time'>(start);
  const set = (h: number, m: number) => setD((x) => new Date(x.getFullYear(), x.getMonth(), x.getDate(), h, m));
  return (
    <Sheet open onClose={onClose} title={title}>
      {!dateOnly && (
        <div className="seg">
          <button className={tab === 'date' ? 'on' : ''} onClick={() => setTab('date')}>
            📅 {fmtDate(d.getTime())}
          </button>
          <button className={tab === 'time' ? 'on' : ''} onClick={() => setTab('time')}>
            🕐 {fmtTime(d.getTime())}
          </button>
        </div>
      )}
      {tab === 'date' ? (
        <Calendar
          value={d}
          onPick={(n) => {
            setD(n);
            if (!dateOnly) setTimeout(() => setTab('time'), 150);
          }}
        />
      ) : (
        <Clock h={d.getHours()} m={d.getMinutes()} onChange={set} />
      )}
      <button className="btn big primary" onClick={() => (haptic.good(), onDone(d.getTime()), onClose())}>
        ✓ {dateOnly ? fmtDate(d.getTime()) : fmtDateTime(d.getTime())}
      </button>
    </Sheet>
  );
}

/** pick just a time of day as "HH:MM" */
export function TimeSheet({ title, value, onDone, onClose, initial = '09:00' }: { title: string; value?: string; onDone: (v: string) => void; onClose: () => void; initial?: string }) {
  const [hm, setHm] = useState(() => {
    const [h, m] = (value ?? initial).split(':').map(Number);
    return { h: h || 0, m: m || 0 };
  });
  const label = fmtTime(new Date(2000, 0, 1, hm.h, hm.m).getTime());
  return (
    <Sheet open onClose={onClose} title={title}>
      <Clock h={hm.h} m={hm.m} onChange={(h, m) => setHm({ h, m })} />
      <button className="btn big primary" onClick={() => (haptic.good(), onDone(`${pad(hm.h)}:${pad(hm.m)}`), onClose())}>
        ✓ {label}
      </button>
    </Sheet>
  );
}

/** a button that shows the chosen date/time and opens the picker */
export function DateTimeField({ value, onChange, placeholder = 'Pick a date & time', title = 'Pick a date & time' }: { value?: number; onChange: (t: number) => void; placeholder?: string; title?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button className={`picker-field ${value ? '' : 'empty'}`} onClick={() => (haptic.tap(), setOpen(true))}>
        📅 {value ? fmtDateTime(value) : placeholder}
      </button>
      {open && <Top><DateTimeSheet title={title} value={value} onDone={onChange} onClose={() => setOpen(false)} /></Top>}
    </>
  );
}

/** a button that shows an "HH:MM" time and opens the clock */
export function TimeField({ value, onChange, placeholder = 'Pick a time', title = 'Pick a time', clearable, initial }: { value?: string; onChange: (v?: string) => void; placeholder?: string; title?: string; clearable?: boolean; initial?: string }) {
  const [open, setOpen] = useState(false);
  const [h, m] = (value ?? '').split(':').map(Number);
  return (
    <div className="row gap">
      <button className={`picker-field grow ${value ? '' : 'empty'}`} onClick={() => (haptic.tap(), setOpen(true))}>
        🕐 {value ? fmtTime(new Date(2000, 0, 1, h, m).getTime()) : placeholder}
      </button>
      {clearable && value && (
        <button className="btn tiny ghost" onClick={() => onChange(undefined)}>
          ✕
        </button>
      )}
      {open && <Top><TimeSheet title={title} value={value} initial={initial} onDone={onChange} onClose={() => setOpen(false)} /></Top>}
    </div>
  );
}
