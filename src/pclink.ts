// Computer and game time from the Questlog PC helper (pc-helper/), fetched over home Wi-Fi and logged automatically.
import { registerPlugin, type PluginListenerHandle } from '@capacitor/core';
import { useEffect, useSyncExternalStore } from 'react';
import { isNative } from './native';
import { useStore } from './store';
import { DAY, MIN, fmtTime } from './time';

interface PcLinkPlugin {
  fetch(o: { code: string; from: string; host?: string }): Promise<{ host: string; json: string }>;
  /** keep listening for the PC on home Wi-Fi; an empty code stops it */
  watch(o: { code: string; host: string }): Promise<void>;
  setBreakState(o: { usual: number; ends: string }): Promise<void>;
  takeBreaks(): Promise<{ json: string }>;
  addListener(event: 'pcBreak', cb: () => void): Promise<PluginListenerHandle>;
}
const Native = registerPlugin<PcLinkPlugin>('PcLink');

export interface PcSpan {
  kind: 'game' | 'computer';
  name: string;
  start: number;
  end: number;
}
export interface PcReport {
  pc: string;
  paused: boolean;
  /** still going; logged once it has ended */
  current: PcSpan | null;
  sessions: PcSpan[];
}

/** letters and digits only, the way the PC shows it */
export const cleanCode = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, '');

const MESSAGES: Record<string, string> = {
  NO_WIFI: 'Your phone isn’t on Wi-Fi.',
  WRONG_CODE: 'Found your PC, but the code didn’t match. Check it against the one on your PC.',
  NOT_FOUND: 'Couldn’t find your PC. Check that Questlog PC is running, both are on the same Wi-Fi, and Windows was allowed to let it through.',
};

async function ask(code: string, from: number, host?: string): Promise<{ host: string; report: PcReport }> {
  if (!isNative) throw new Error('Only available in the phone app.');
  try {
    const r = await Native.fetch({ code, from: String(from), host });
    return { host: r.host, report: JSON.parse(r.json) as PcReport };
  } catch (e) {
    const c = (e as { code?: string }).code;
    throw new Error((c && MESSAGES[c]) || (e instanceof Error ? e.message : String(e)));
  }
}

/** try the code; on success, start logging from now on */
export async function linkPc(typed: string, gameId?: string, computerId?: string) {
  const code = cleanCode(typed);
  const now = Date.now();
  const { host, report } = await ask(code, now);
  useStore.setState({ pcLink: { code, host, pc: report.pc, cursor: now, lastOk: now, gameId, computerId } });
  return report;
}

// ---------------- break timers started from the PC ----------------
/** the phone listens for the PC (PcWatchService) while linked; it tells the PC whether a break timer is running */
export function initPcBreaks() {
  if (!isNative) return;
  let sig = '';
  const tell = () => {
    const s = useStore.getState();
    const ends = Math.max(0, ...s.breaks.filter((b) => !b.fired).map((b) => b.endsAt));
    const next = `${s.lastBreakMin} ${ends}`;
    if (next === sig) return;
    sig = next;
    Native.setBreakState({ usual: s.lastBreakMin, ends: String(ends) }).catch(() => {});
  };
  const watch = () => {
    const l = useStore.getState().pcLink;
    Native.watch({ code: l?.code ?? '', host: l?.host ?? '' }).catch(() => {});
  };
  Native.addListener('pcBreak', () => void takePcBreaks());
  useStore.subscribe((s, prev) => {
    if (s.breaks !== prev.breaks || s.lastBreakMin !== prev.lastBreakMin) tell();
    if (s.pcLink?.code !== prev.pcLink?.code || s.pcLink?.host !== prev.pcLink?.host) watch();
  });
  tell();
  watch();
}

/** on open and resume too: Android may have stopped the listener */
export const rewatchPc = () => {
  const l = useStore.getState().pcLink;
  if (isNative && l) Native.watch({ code: l.code, host: l.host }).catch(() => {});
};

/** adopt break timers the PC started while the app was closed (their alarms are already set) */
export async function takePcBreaks() {
  if (!isNative) return;
  let list: { id: string; startedAt: number; endsAt: number; min: number }[] = [];
  try {
    list = JSON.parse((await Native.takeBreaks()).json);
  } catch {
    return;
  }
  const s = useStore.getState();
  const add = list.filter((b) => !s.breaks.some((x) => x.id === b.id));
  if (!add.length) return;
  useStore.setState((st) => ({
    breaks: [...st.breaks, ...add.map((b) => ({ id: b.id, startedAt: b.startedAt, endsAt: b.endsAt, durationMin: b.min }))],
    lastBreakMin: add[add.length - 1].min,
  }));
  const last = add[add.length - 1];
  s.toast(`🖥️ Break timer started from your PC: ${last.min} min, rings at ${fmtTime(last.endsAt)}`, 'info');
  useStore.getState().fireDueBreaks();
}

let busy: Promise<PcReport | null> | null = null;
/** fetch and log what's new. Throws when the PC can't be reached. */
export function syncPc(): Promise<PcReport | null> {
  return (busy ??= run().finally(() => (busy = null)));
}

/** on open and resume: the PC being off or out of reach is normal, so stay quiet */
export const syncPcQuietly = () => void (isNative && syncPc().catch(() => {}));

// ---------------- what the PC is doing right now ----------------
let live: PcReport | null = null;
const subs = new Set<() => void>();
/** null = the PC can't be reached (off, asleep, or the phone is elsewhere) */
export const setPcLive = (r: PcReport | null) => {
  live = r;
  subs.forEach((f) => f());
};

/** the PC's latest report, refreshed while the component using this is on screen */
export function usePcLive() {
  const code = useStore((s) => s.pcLink?.code);
  useEffect(() => {
    if (!code || !isNative) return;
    let t: ReturnType<typeof setTimeout>;
    let gone = false;
    const poll = async () => {
      if (!document.hidden) await syncPc().catch(() => {});
      if (!gone) t = setTimeout(poll, live ? 20_000 : 60_000);
    };
    poll();
    return () => {
      gone = true;
      clearTimeout(t);
    };
  }, [code]);
  return useSyncExternalStore(
    (f) => (subs.add(f), () => subs.delete(f)),
    () => live,
  );
}

async function run() {
  const l = useStore.getState().pcLink;
  if (!l) return null;
  // the helper keeps 30 days; anything older than two weeks isn't worth a surprise
  const { host, report } = await ask(l.code, Math.max(l.cursor, Date.now() - 14 * DAY), l.host).catch((e) => {
    setPcLive(null);
    throw e;
  });
  const now = useStore.getState().pcLink;
  if (!now || now.code !== l.code) return null; // unlinked meanwhile
  setPcLive(report);
  // every change saves the whole app state, so don't do it on each live refresh
  if (host !== now.host || report.pc !== now.pc || Date.now() - now.lastOk > 5 * MIN) useStore.setState({ pcLink: { ...now, host, pc: report.pc, lastOk: Date.now() } });
  applyPcReport(report);
  return report;
}

export function applyPcReport(r: PcReport) {
  const s = useStore.getState();
  const l = s.pcLink;
  if (!l) return;
  const idOf = (x: PcSpan) => {
    const id = x.kind === 'game' ? l.gameId : l.computerId;
    return s.activities.some((a) => a.id === id && !a.archived) ? id : undefined;
  };

  // good timers set to stop at a time sink: going to the PC counts too
  const sinks = [...r.sessions, ...(r.current ? [r.current] : [])].filter((x) => s.activities.find((a) => a.id === idOf(x))?.kind === 'bad');
  for (const t of s.running) {
    const a = s.activities.find((x) => x.id === t.activityId);
    const hit = a?.stopOnApps && !t.stopAt && sinks.find((x) => x.start >= t.start);
    if (!a || !hit) continue;
    s.stopTimer(t.activityId, hit.start);
    s.toast(`🖥️ ${a.emoji} ${a.name} stopped at ${fmtTime(hit.start)}, when you ${hit.kind === 'game' ? `started ${hit.name}` : 'got on your PC'}`, 'info');
  }

  if (!r.sessions.length) return;
  const items = r.sessions.flatMap((x) => {
    const activityId = idOf(x);
    const start = Math.max(x.start, l.cursor);
    return activityId && x.end - start >= 30_000 ? [{ activityId, app: x.name || 'PC', start, end: x.end }] : [];
  });
  // the PC's own clock decides where to continue, so a difference between the clocks can't lose time
  useStore.getState().addAutoSessions(items, Math.max(l.cursor, ...r.sessions.map((x) => x.end)), 'pc');
}
