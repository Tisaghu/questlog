// In-app feedback: a rolling diagnostics log (errors + recent taps), a screenshot, and sending it all
// to the private Tisaghu/questlog-feedback repo as a GitHub issue.
import { Capacitor, registerPlugin } from '@capacitor/core';
import { useSyncExternalStore } from 'react';
import { useStore } from './store';

const REPO = 'Tisaghu/questlog-feedback';
const TOKEN = import.meta.env.VITE_FEEDBACK_TOKEN as string | undefined;
const LOG_KEY = 'ql-diag';

interface FeedbackPlugin {
  screenshot(): Promise<{ base64: string; width: number; height: number }>;
  deviceInfo(): Promise<Record<string, string | number>>;
}
const Native = registerPlugin<FeedbackPlugin>('Feedback');

// ---------------- diagnostics log ----------------
export interface LogLine {
  t: number;
  kind: 'error' | 'warn' | 'tap' | 'page';
  msg: string;
}
const log: { errors: LogLine[]; actions: LogLine[] } = (() => {
  try {
    const v = JSON.parse(localStorage.getItem(LOG_KEY) ?? '');
    return { errors: v.errors ?? [], actions: v.actions ?? [] };
  } catch {
    return { errors: [], actions: [] };
  }
})();
let saveTimer: ReturnType<typeof setTimeout> | undefined;
function save() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    try {
      localStorage.setItem(LOG_KEY, JSON.stringify(log));
    } catch {}
  }, 500);
}
function push(list: LogLine[], line: LogLine, max: number) {
  list.push(line);
  if (list.length > max) list.splice(0, list.length - max);
  save();
}
const str = (a: unknown): string => {
  if (a instanceof Error) return `${a.name}: ${a.message}${a.stack ? `\n${a.stack.split('\n').slice(1, 6).join('\n')}` : ''}`;
  if (typeof a === 'string') return a;
  try {
    return JSON.stringify(a);
  } catch {
    return String(a);
  }
};
const note = (kind: 'error' | 'warn', args: unknown[]) => push(log.errors, { t: Date.now(), kind, msg: args.map(str).join(' ').slice(0, 1500) }, 50);

/** a short label for what was tapped: its aria-label, or its visible text */
function labelOf(el: Element | null): string | null {
  const target = el?.closest('button, a, [role=button], input, select, textarea, label, .card, .app-icon, .widget');
  if (!target) return null;
  const aria = target.getAttribute('aria-label');
  const text = (aria || (target as HTMLElement).innerText || (target as HTMLInputElement).placeholder || target.className || target.tagName).replace(/\s+/g, ' ').trim();
  return `${target.tagName.toLowerCase()} "${text.slice(0, 60)}"`;
}

let installed = false;
/** start recording errors, warnings, taps and page changes (call once at startup) */
export function installDiagnostics() {
  if (installed) return;
  installed = true;
  const err = console.error.bind(console);
  const warn = console.warn.bind(console);
  console.error = (...a: unknown[]) => (note('error', a), err(...a));
  console.warn = (...a: unknown[]) => (note('warn', a), warn(...a));
  window.addEventListener('error', (e) => note('error', [e.error ?? e.message, `at ${e.filename}:${e.lineno}`]));
  window.addEventListener('unhandledrejection', (e) => note('error', ['Unhandled promise rejection:', e.reason]));
  document.addEventListener(
    'click',
    (e) => {
      const l = labelOf(e.target as Element);
      if (l) push(log.actions, { t: Date.now(), kind: 'tap', msg: `${l} (on ${useStore.getState().tab})` }, 40);
    },
    true,
  );
  useStore.subscribe((s, prev) => {
    if (s.tab !== prev.tab) push(log.actions, { t: Date.now(), kind: 'page', msg: `→ ${s.tab}` }, 40);
  });
}

// ---------------- open / screenshot ----------------
export interface Draft {
  shot?: string; // base64 jpeg
  /** the page behind the menu, when both were captured (reports sent from Settings) */
  pageShot?: string;
  page: string;
  /** the menu or popup that was open on top of the page, if it was reported from there */
  menu?: string;
  at: number;
}
let draft: Draft | null = null;
let opening = false;
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());
export const useFeedbackDraft = () =>
  useSyncExternalStore(
    (f) => (subs.add(f), () => subs.delete(f)),
    () => draft,
  );
export const closeFeedback = () => ((draft = null), emit());

export async function takeScreenshot(): Promise<string | undefined> {
  if (!Capacitor.isNativePlatform()) return undefined;
  try {
    return (await Native.screenshot()).base64;
  } catch (e) {
    console.warn('screenshot failed', e);
    return undefined;
  }
}

/**
 * Open the feedback sheet. `closeFirst` closes whatever sheet the button was in, then waits for it to
 * animate away so the screenshot shows the page underneath. Without it, everything stays open and the
 * screenshot shows it as is; `menu` names what was open. With both, it captures the menu and then the page.
 */
export async function openFeedback({ closeFirst, menu }: { closeFirst?: () => void; menu?: string } = {}) {
  if (opening || draft) return;
  opening = true;
  try {
    const menuShot = closeFirst && menu ? await takeScreenshot() : undefined;
    closeFirst?.();
    if (closeFirst) await new Promise((r) => setTimeout(r, 450));
    const page = useStore.getState().tab;
    const shot = await takeScreenshot();
    draft = menuShot ? { shot: menuShot, pageShot: shot, page, menu, at: Date.now() } : { shot, page, menu, at: Date.now() };
    emit();
  } finally {
    opening = false;
  }
}

// ---------------- the report ----------------
export const feedbackReady = () => !!TOKEN;

async function device(): Promise<Record<string, string | number>> {
  const base: Record<string, string | number> = {
    app: `v${__APP_VERSION__}`,
    platform: Capacitor.getPlatform(),
    viewport: `${innerWidth}x${innerHeight} @${devicePixelRatio}x`,
    userAgent: navigator.userAgent,
    language: navigator.language,
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
  };
  if (Capacitor.isNativePlatform())
    try {
      Object.assign(base, await Native.deviceInfo());
    } catch {}
  return base;
}

/** the app's data, with long lists cut to their newest entries so the file stays small */
function snapshot() {
  const trim = (v: unknown, depth: number): unknown => {
    if (typeof v === 'function') return undefined;
    if (Array.isArray(v)) {
      const items = v.length > 60 ? v.slice(-60) : v;
      const out = items.map((x) => trim(x, depth + 1));
      return v.length > 60 ? [{ _trimmed: `${v.length - 60} older of ${v.length} not included` }, ...out] : out;
    }
    if (v && typeof v === 'object') {
      if (depth > 8) return '…';
      const o: Record<string, unknown> = {};
      for (const [k, x] of Object.entries(v)) {
        const t = trim(x, depth + 1);
        if (t !== undefined) o[k] = t;
      }
      return o;
    }
    return v;
  };
  const { events: _e, toasts: _t, pcLink, ...rest } = useStore.getState() as unknown as Record<string, unknown>;
  return trim({ ...rest, pcLink: pcLink && { ...(pcLink as object), code: '(hidden)' } }, 0);
}

const b64 = (s: string) => {
  const bytes = new TextEncoder().encode(s);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
};

async function gh(path: string, method: string, body: unknown) {
  const r = await fetch(`https://api.github.com/repos/${REPO}/${path}`, {
    method,
    headers: { Authorization: `Bearer ${TOKEN}`, Accept: 'application/vnd.github+json', 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!r.ok) throw new Error(`GitHub ${r.status}: ${(await r.text()).slice(0, 200)}`);
  return r.json();
}

const when = (t: number) => new Date(t).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', second: '2-digit' });
const lines = (l: LogLine[]) => l.map((x) => `${when(x.t)}  ${x.kind === 'page' ? '' : `[${x.kind}] `}${x.msg}`).join('\n');

export type FeedbackKind = 'bug' | 'idea' | 'other';
export async function sendFeedback(o: { kind: FeedbackKind; text: string; shot?: string; page: string; menu?: string; at: number; includeData: boolean }) {
  if (!TOKEN) throw new Error('Feedback isn’t set up in this build.');
  const id = `${new Date(o.at).toISOString().slice(0, 19).replace(/[:T]/g, '-')}-${Math.random().toString(36).slice(2, 6)}`;
  const dev = await device();
  const report = { id, kind: o.kind, text: o.text, page: o.page, menu: o.menu, at: new Date(o.at).toISOString(), device: dev, errors: log.errors, actions: log.actions, state: o.includeData ? snapshot() : undefined };

  if (o.shot) await gh(`contents/shots/${id}.jpg`, 'PUT', { message: `Screenshot ${id}`, content: o.shot });
  await gh(`contents/reports/${id}.json`, 'PUT', { message: `Report ${id}`, content: b64(JSON.stringify(report, null, 1)) });

  const first = o.text.split('\n')[0].trim();
  const title = `${o.kind === 'bug' ? '🐞' : o.kind === 'idea' ? '💡' : '💬'} ${first.length > 70 ? first.slice(0, 67) + '…' : first || '(no description)'}`;
  const devLine = [dev.manufacturer && `${dev.manufacturer} ${dev.model}`, dev.android && `Android ${dev.android} (SDK ${dev.sdk})`, dev.screen ?? dev.viewport].filter(Boolean).join(' · ');
  const body = [
    o.text || '_(no description)_',
    '',
    `**Questlog ${dev.app}** · page \`${o.page}\`${o.menu ? ` · menu “${o.menu}”` : ''} · ${when(o.at)} (${dev.timezone})`,
    devLine,
    '',
    o.shot ? `<img src="https://github.com/${REPO}/blob/main/shots/${id}.jpg?raw=true" width="320">` : '_No screenshot_',
    '',
    `<details><summary>Recent actions (${log.actions.length})</summary>\n\n\`\`\`\n${lines(log.actions.slice(-30))}\n\`\`\`\n</details>`,
    '',
    `<details><summary>Recent errors and warnings (${log.errors.length})</summary>\n\n\`\`\`\n${lines(log.errors.slice(-30)).slice(-20000) || 'none'}\n\`\`\`\n</details>`,
    '',
    `Full report${o.includeData ? ' with app data' : ''}: [reports/${id}.json](https://github.com/${REPO}/blob/main/reports/${id}.json)`,
  ].join('\n');
  const issue = await gh('issues', 'POST', { title, body, labels: [o.kind === 'bug' ? 'bug' : o.kind === 'idea' ? 'idea' : 'feedback', 'from-app'] });
  return issue.number as number;
}

export const diagCounts = () => ({ errors: log.errors.length, actions: log.actions.length });
