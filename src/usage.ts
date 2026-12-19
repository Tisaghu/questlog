import { registerPlugin } from '@capacitor/core';
import { DEFAULT_NUDGES, todayLimit, useStore } from './store';
import { DAY, fmtTime, minutesIn, startOfDay } from './time';
import { isNative } from './native';

export interface InstalledApp {
  pkg: string;
  label: string;
  icon?: string;
}

interface AppUsagePlugin {
  hasAccess(): Promise<{ granted: boolean }>;
  openSettings(): Promise<void>;
  listApps(): Promise<{ apps: InstalledApp[] }>;
  getSessions(o: { packages: string[]; from: number; to: number }): Promise<{ sessions: { pkg: string; start: number; end: number; ongoing: boolean }[] }>;
  configureWatcher(cfg: object): Promise<void>;
  getScreenEvents(o: { from: number; to: number }): Promise<{ events: { on: boolean; at: number }[] }>;
}
const AppUsage = registerPlugin<AppUsagePlugin>('AppUsage');

export async function usageAccess(): Promise<boolean | null> {
  if (!isNative) return null;
  try {
    return (await AppUsage.hasAccess()).granted;
  } catch {
    return false;
  }
}

/** screen on/off events (for sleep) */
export const getScreenEvents = (from: number, to: number) => AppUsage.getScreenEvents({ from, to });

export const openUsageSettings = () => AppUsage.openSettings().catch(() => {});

let appCache: InstalledApp[] | null = null;
export async function installedApps(): Promise<InstalledApp[]> {
  if (!appCache) appCache = (await AppUsage.listApps()).apps;
  return appCache;
}

const MERGE_GAP = 90_000;
let busy = false;

/** read foreground time of linked apps since the last sync and log it as sessions */
export async function syncAppUsage() {
  if (!isNative || busy) return;
  const s = useStore.getState();
  const watched = s.activities.filter((a) => !a.archived && a.autoApps?.length);
  if (!watched.length) return;
  busy = true;
  try {
    if (!(await AppUsage.hasAccess()).granted) return;
    const now = Date.now();
    const from = Math.max(s.usageCursor ?? startOfDay(), now - 7 * DAY);
    const pkgMap = new Map<string, { activityId: string; label: string; since: number }>();
    for (const a of watched) for (const app of a.autoApps!) pkgMap.set(app.pkg, { activityId: a.id, label: app.label, since: app.since ?? startOfDay() });
    const { sessions } = await AppUsage.getSessions({ packages: [...pkgMap.keys()], from, to: now });
    // merge quick re-opens of the same app
    const byPkg = new Map<string, { start: number; end: number; ongoing: boolean }[]>();
    for (const x of [...sessions].sort((a, b) => a.start - b.start)) {
      const list = byPkg.get(x.pkg) ?? [];
      const last = list[list.length - 1];
      if (last && x.start - last.end <= MERGE_GAP) {
        last.end = Math.max(last.end, x.end);
        last.ongoing = last.ongoing || x.ongoing;
      } else list.push({ ...x });
      byPkg.set(x.pkg, list);
    }
    let cursor = now;
    const items: { activityId: string; app: string; start: number; end: number }[] = [];
    for (const [pkg, list] of byPkg) {
      const info = pkgMap.get(pkg)!;
      for (const x of list) {
        if (x.ongoing) {
          cursor = Math.min(cursor, x.start); // re-read it next time, once it has finished
          continue;
        }
        const start = Math.max(x.start, info.since); // never log time from before the app was linked
        if (x.end - start >= 30_000) items.push({ activityId: info.activityId, app: info.label, start, end: x.end });
      }
    }
    useStore.getState().addAutoSessions(items, cursor);
  } catch (e) {
    console.warn('usage sync failed', e);
  } finally {
    busy = false;
  }
}

/**
 * Good timers set to "stop when I open a time-sink app": if one of those apps was opened after the timer
 * started, stop the timer at that moment (runs when Questlog opens; the background watcher already told you).
 */
export async function autoStopTimers() {
  if (!isNative) return;
  const s = useStore.getState();
  const targets = s.running.filter((r) => !r.stopAt && s.activities.find((a) => a.id === r.activityId)?.stopOnApps);
  if (!targets.length) return;
  const labels = new Map<string, string>();
  for (const a of s.activities) if (!a.archived && a.kind === 'bad') for (const app of a.autoApps ?? []) labels.set(app.pkg, app.label);
  if (!labels.size) return;
  try {
    if (!(await AppUsage.hasAccess()).granted) return;
    const from = Math.min(...targets.map((r) => r.start));
    const { sessions } = await AppUsage.getSessions({ packages: [...labels.keys()], from, to: Date.now() });
    const opens = sessions.filter((x) => x.ongoing || x.end - x.start >= 15_000).sort((a, b) => a.start - b.start);
    for (const r of targets) {
      const hit = opens.find((x) => x.start >= r.start);
      if (!hit) continue;
      const st = useStore.getState();
      const a = st.activities.find((x) => x.id === r.activityId)!;
      if (!st.running.some((x) => x.activityId === r.activityId && x.start === r.start)) continue;
      st.stopTimer(r.activityId, hit.start);
      st.toast(`📵 ${a.emoji} ${a.name} stopped at ${fmtTime(hit.start)}, when you opened ${labels.get(hit.pkg)}`, 'info');
    }
  } catch (e) {
    console.warn('auto-stop failed', e);
  }
}

export interface UsageCheck {
  access: boolean;
  lastSync?: number;
  apps: { pkg: string; label: string; activity: string; phoneMin: number; loggedMin: number; sessions: number }[];
}

/** what Android reports for linked apps today vs what Questlog has logged */
export async function checkUsage(): Promise<UsageCheck> {
  const s = useStore.getState();
  const access = !!(await usageAccess());
  const out: UsageCheck = { access, lastSync: s.usageCursor, apps: [] };
  const t0 = startOfDay();
  const linked = s.activities.filter((a) => !a.archived && a.autoApps?.length).flatMap((a) => a.autoApps!.map((app) => ({ a, app })));
  let phone: { pkg: string; start: number; end: number }[] = [];
  if (access && isNative && linked.length) {
    try {
      phone = (await AppUsage.getSessions({ packages: linked.map((x) => x.app.pkg), from: t0, to: Date.now() })).sessions;
    } catch {}
  }
  for (const { a, app } of linked) {
    const mine = phone.filter((x) => x.pkg === app.pkg);
    out.apps.push({
      pkg: app.pkg,
      label: app.label,
      activity: `${a.emoji} ${a.name}`,
      phoneMin: mine.reduce((m, x) => m + (x.end - x.start) / 60000, 0),
      sessions: mine.length,
      loggedMin: minutesIn(s.sessions.filter((x) => x.auto && !x.pc && x.app === app.label && x.activityId === a.id), t0, t0 + DAY),
    });
  }
  return out;
}

/** push nudge settings + watched time-sink apps to the native background watcher */
let cfgTimer: ReturnType<typeof setTimeout> | undefined;
let lastCfg = '';
export function configureWatcher() {
  if (!isNative) return;
  clearTimeout(cfgTimer);
  cfgTimer = setTimeout(() => {
    const s = useStore.getState();
    const n = s.settings.nudges ?? DEFAULT_NUDGES;
    const t0 = startOfDay();
    const apps = s.activities
      .filter((a) => !a.archived && a.kind === 'bad' && a.autoApps?.length)
      .flatMap((a) => {
        const manual = minutesIn(s.sessions.filter((x) => x.activityId === a.id && (!x.auto || x.pc)), t0, t0 + DAY);
        return a.autoApps!.map((app) => ({
          pkg: app.pkg,
          label: app.label,
          activityId: a.id,
          activityName: a.name,
          emoji: a.emoji,
          limitMin: todayLimit(s, a),
          extraTodayMin: Math.round(manual),
        }));
      });
    // good timers that should stop when one of these apps is opened
    const stopOn = s.running
      .filter((r) => !r.stopAt && s.activities.find((a) => a.id === r.activityId)?.stopOnApps)
      .map((r) => {
        const a = s.activities.find((x) => x.id === r.activityId)!;
        return { activityId: a.id, name: a.name, emoji: a.emoji, start: r.start };
      });
    const cfg = {
      enabled: apps.length > 0 && (n.enabled || stopOn.length > 0),
      nudges: n.enabled,
      stopOn,
      sessionMin: n.sessionMin,
      dailyAlerts: n.dailyAlerts,
      deeds: s.deeds.map((d) => `${d.text.charAt(0).toLowerCase()}${d.text.slice(1)} ${d.emoji}`),
      apps,
    };
    const json = JSON.stringify(cfg);
    if (json === lastCfg) return;
    lastCfg = json;
    AppUsage.configureWatcher(cfg).catch((e) => console.warn('watcher config failed', e));
  }, 800);
}
