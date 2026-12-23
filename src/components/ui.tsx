import { useEffect, useRef, useState, type ReactNode } from 'react';
import { openFeedback } from '../feedback';
import { STAT_INFO } from '../game';
import { haptic } from '../native';
import type { StatKey } from '../types';

export function useNow(ms = 1000) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(t);
  }, [ms]);
  return now;
}

/** Android back button: open sheets/overlays register a close handler; back closes the newest one */
export const backStack: (() => void)[] = [];
export function useBackHandler(active: boolean, handler: () => void) {
  const ref = useRef(handler);
  ref.current = handler;
  useEffect(() => {
    if (!active) return;
    const fn = () => ref.current();
    backStack.push(fn);
    return () => {
      const i = backStack.lastIndexOf(fn);
      if (i >= 0) backStack.splice(i, 1);
    };
  }, [active]);
}

/** 🐞 reports from inside a menu or popup: it stays open, so the screenshot shows it and nothing typed is lost */
export function ReportButton({ floating, menu, closeFirst }: { floating?: boolean; menu?: string; closeFirst?: () => void }) {
  return (
    <button
      className={`report-btn ${floating ? 'floating' : ''}`}
      aria-label="Report a bug or send an idea"
      onClick={(e) => {
        e.stopPropagation();
        haptic.tap();
        const popup = floating ? document.querySelector('.deed-timer-title, .celebrate-title')?.textContent?.trim() : undefined;
        openFeedback({ menu: menu ?? popup ?? 'untitled menu', closeFirst });
      }}
    >
      🐞
    </button>
  );
}

/** `reportPage`: 🐞 closes this sheet and also captures the page behind it (Settings is the way in, rarely the subject) */
export function Sheet({ open, onClose, title, noReport, reportPage, children }: { open: boolean; onClose: () => void; title?: string; noReport?: boolean; reportPage?: boolean; children: ReactNode }) {
  useBackHandler(open, onClose);
  if (!open) return null;
  return (
    <div className="sheet-backdrop" onClick={onClose}>
      {!noReport && <ReportButton menu={title} closeFirst={reportPage ? onClose : undefined} />}
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-handle" />
        {title && <h2 className="sheet-title">{title}</h2>}
        {children}
      </div>
    </div>
  );
}

export function Ring({ value, max, size = 56, stroke = 6, color, children }: { value: number; max: number; size?: number; stroke?: number; color: string; children?: ReactNode }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = max > 0 ? Math.min(1, value / max) : 0;
  return (
    <div className="ring" style={{ width: size, height: size }}>
      <svg width={size} height={size}>
        <circle cx={size / 2} cy={size / 2} r={r} stroke="#ffffff14" strokeWidth={stroke} fill="none" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={color}
          strokeWidth={stroke}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - pct)}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
          style={{ transition: 'stroke-dashoffset .8s cubic-bezier(.2,.8,.2,1)' }}
        />
      </svg>
      <div className="ring-inner">{children}</div>
    </div>
  );
}

export function Bar({ value, max, color, height = 8 }: { value: number; max: number; color: string; height?: number }) {
  const pct = max > 0 ? Math.min(100, (value / max) * 100) : 0;
  return (
    <div className="bar" style={{ height }}>
      <div className="bar-fill" style={{ width: `${pct}%`, background: color }} />
    </div>
  );
}

export function Chips<T extends string | number>({ options, value, onChange }: { options: { value: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  return (
    <div className="chips">
      {options.map((o) => (
        <button key={String(o.value)} className={`chip ${o.value === value ? 'on' : ''}`} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Empty({ icon, text, children }: { icon: string; text: string; children?: ReactNode }) {
  return (
    <div className="empty">
      <div className="empty-icon">{icon}</div>
      <p>{text}</p>
      {children}
    </div>
  );
}

/** "Trains" stat picker with an Auto option (guessed from the text) */
export function StatPick({ value, auto, onChange }: { value?: StatKey; auto: StatKey; onChange: (v?: StatKey) => void }) {
  const keys = Object.keys(STAT_INFO) as StatKey[];
  return (
    <label className="field">
      <span>Trains stat {value ? '' : `(auto: ${STAT_INFO[auto].icon} ${auto})`}</span>
      <div className="chips">
        <button className={`chip ${!value ? 'on' : ''}`} onClick={() => onChange(undefined)}>
          Auto
        </button>
        {keys.map((k) => (
          <button key={k} className={`chip ${value === k ? 'on' : ''}`} onClick={() => onChange(k)}>
            {STAT_INFO[k].icon} {k}
          </button>
        ))}
      </div>
    </label>
  );
}

/** long explanations stay folded behind a small "how it works" toggle */
export function Info({ children, label = 'How it works' }: { children: ReactNode; label?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className={`info ${open ? 'open' : ''}`}>
      <button className="info-toggle" onClick={() => setOpen(!open)}>
        ⓘ {label} {open ? '▴' : '▾'}
      </button>
      {open && <div className="info-body small muted">{children}</div>}
    </div>
  );
}
