import { Capacitor, registerPlugin, type PluginListenerHandle } from '@capacitor/core';
import { LocalNotifications, type LocalNotificationSchema } from '@capacitor/local-notifications';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';
import { App } from '@capacitor/app';
import { useStore, isScheduled, todayLimit, reviewMin } from './store';
import { backStack } from './components/ui';
import { MIN, addDays, dayKey, fmtDur, fmtTime, hashId, minutesIn, startOfDay } from './time';

export const isNative = Capacitor.isNativePlatform();

interface TimerNotificationPlugin {
  update(opts: { timers: { id: string; title: string; text: string; start: number; color: string }[] }): Promise<void>;
  getLaunchAction(): Promise<{ action?: string; activityId?: string }>;
  promotionStatus(): Promise<{ supported: boolean; allowed: boolean }>;
  openPromotionSettings(): Promise<void>;
  setBreakAlarms(o: { alerts: { nid: number; at: number; title: string; body: string; ongoing: boolean; insistent: boolean; breakId: string }[] }): Promise<void>;
  cancelBreakAlarms(o: { nids: number[] }): Promise<void>;
  silenceBreak(o: { breakId: string }): Promise<void>;
  getAlarmSound(): Promise<{ name: string }>;
  pickAlarmSound(): Promise<{ name: string; changed: boolean }>;
  updateBreakCountdowns(o: { breaks: { id: string; endsAt: number; title: string; text: string }[] }): Promise<void>;
  addListener(event: 'launchAction', cb: (d: { action?: string; activityId?: string }) => void): Promise<PluginListenerHandle>;
}
const TimerNotification = registerPlugin<TimerNotificationPlugin>('TimerNotification');

// ---------------- haptics ----------------
export const haptic = {
  tap: () => isNative && useStore.getState().settings.haptics && Haptics.impact({ style: ImpactStyle.Light }).catch(() => {}),
  good: () => isNative && useStore.getState().settings.haptics && Haptics.notification({ type: NotificationType.Success }).catch(() => {}),
  bad: () => isNative && useStore.getState().settings.haptics && Haptics.notification({ type: NotificationType.Error }).catch(() => {}),
  heavy: () => isNative && useStore.getState().settings.haptics && Haptics.impact({ style: ImpactStyle.Heavy }).catch(() => {}),
  /** long buzz for alarms (ignores the haptics setting) */
  alarm: () => isNative && Haptics.vibrate({ duration: 900 }).catch(() => {}),
};

// ---------------- scheduled notifications ----------------
// v2: a channel's importance can't be raised once Android (or the user) demotes it to silent, so reminders moved to a fresh one
const CH_REMIND = 'reminders_v2';
const CH_TIMER = 'timer_alerts';

async function setupChannels() {
  await LocalNotifications.createChannel({ id: CH_REMIND, name: 'Reminders', description: 'Task and habit reminders', importance: 4, visibility: 1, vibration: true });
  for (const old of ['breaks', 'reminders'])
    try {
      await LocalNotifications.deleteChannel({ id: old });
    } catch {}
  await LocalNotifications.createChannel({ id: CH_TIMER, name: 'Timer alerts', description: 'Still going? warnings', importance: 4, vibration: true });
}

function desiredNotifications(): LocalNotificationSchema[] {
  const s = useStore.getState();
  const now = Date.now();
  const out: LocalNotificationSchema[] = [];
  // NOTE: past-due items are still returned, so the sync never cancels a notification that is firing right now
  const add = (key: string, at: number, title: string, body: string, channelId: string, extra: Record<string, string>, ongoing = false, actionTypeId?: string) => {
    if (at < now - DAY_MS) return;
    out.push({ id: hashId(key), title, body, channelId, schedule: { at: new Date(at), allowWhileIdle: true }, extra, smallIcon: 'ic_stat_quest', ongoing, autoCancel: !ongoing, actionTypeId });
  };

  // bedtime: a reminder at the set time and one nudge 30 min later, until 🛏️ Bed is tapped
  if (s.bedtime) {
    const [hh, mm] = s.bedtime.split(':').map(Number);
    for (let i = 0; i < 7; i++) {
      const day = addDays(startOfDay(), i);
      const at = day + (hh * 60 + mm) * MIN;
      const inBed = (t?: number) => t !== undefined && t > at - 4 * HOUR_MS && t < at + 8 * HOUR_MS;
      if (inBed(s.bedAt) || s.nights?.some((n) => inBed(n.bedAt ?? n.start))) continue;
      const k = `bedtime-${dayKey(day)}`;
      add(k, at, `🌙 It's ${fmtTime(at)}, bedtime`, 'Tap 🛏️ in the next 30 min for an on-time bonus', CH_REMIND, { route: 'sleep' }, false, 'bedtime');
      add(`${k}-2`, at + 30 * MIN, '🌙 Still up?', `Bedtime was ${fmtTime(at)}. Tap 🛏️ when you head to bed`, CH_REMIND, { route: 'sleep' }, false, 'bedtime');
    }
  }

  for (const t of s.tasks) {
    if (t.done) continue;
    if (t.remindAt) add(`task-r-${t.id}`, t.remindAt, `⏰ ${t.title}`, t.due ? `Due ${fmtTime(t.due)}` : 'Reminder', CH_REMIND, { route: 'tasks' });
    if (t.due) add(`task-d-${t.id}`, t.due, `📌 Due now: ${t.title}`, 'Finish it on time for x1.5 XP', CH_REMIND, { route: 'tasks' });
  }

  for (const h of s.habits) {
    if (h.archived || !h.remindTime) continue;
    const [hh, mm] = h.remindTime.split(':').map(Number);
    for (let i = 0; i < 7; i++) {
      const day = addDays(startOfDay(), i);
      if (!isScheduled(h, day) || h.completions[dayKey(day)]) continue;
      const at = day + (hh * 60 + mm) * MIN;
      add(`habit-${h.id}-${dayKey(day)}`, at, `${h.emoji} ${h.name}`, 'Keep your streak alive 🔥', CH_REMIND, { route: 'habits' });
    }
  }

  if (s.deedTimer) {
    const t = s.deedTimer;
    add(`deedtimer-${t.startedAt}`, t.endsAt, `✅ ${t.deed.emoji} Time! ${t.deed.text}`, 'Done! Tap to collect your XP', CH_TIMER, { route: 'good' });
  }

  for (const r of s.running) {
    const a = s.activities.find((x) => x.id === r.activityId);
    if (!a || r.stopAt) continue;
    // time-sink limit warnings while the timer runs: approaching, reached, then every 15m over
    const limit = todayLimit(s, a);
    if (limit && (s.settings.nudges?.dailyAlerts ?? true)) {
      const t0 = Math.max(startOfDay(), r.start);
      const used = minutesIn(s.sessions.filter((x) => x.activityId === a.id), startOfDay(), startOfDay() + DAY_MS);
      const at = (mins: number) => t0 + (mins - used) * MIN; // when today's total reaches `mins`
      const key = `limit-${a.id}-${dayKey()}`;
      const r1 = { route: 'track' };
      const bank = Math.floor(s.timeBank ?? 0);
      const bankTip = bank >= 15 ? ` You have ${fmtDur(bank)} banked if you need it.` : '';
      if (limit >= 30) add(`${key}-50`, at(limit / 2), `${a.emoji} ${a.name}: halfway`, `${fmtDur(limit / 2)} of your ${fmtDur(limit)} daily allowance used.`, CH_TIMER, r1);
      if (limit * 0.25 > 7) add(`${key}-75`, at(limit * 0.75), `${a.emoji} ${a.name}: ${fmtDur(limit * 0.25)} left`, `You're at 75% of your ${fmtDur(limit)} daily allowance.`, CH_TIMER, r1);
      if (limit >= 20) add(`${key}-5`, at(limit - 5), `⚠️ 5 minutes of ${a.name} left`, `Start wrapping up. After ${fmtDur(limit)} your hero starts taking damage.${bankTip}`, CH_TIMER, r1);
      add(`${key}-100`, at(limit), `🚨 ${a.name} limit reached`, `That's your ${fmtDur(limit)} for today. Every minute from now costs HP.${bankTip || ' Tap to stop.'}`, CH_TIMER, r1);
      for (let o = 15; o <= 240; o += 15)
        add(`${key}-o${o}`, at(limit + o), `🚨 ${fmtDur(o)} over your ${a.name} limit`, `${fmtDur(limit + o)} today. Your hero is taking damage. Time to stop?`, CH_TIMER, r1);
    }
    // an early nudge at about twice your usual session, so a forgotten timer gets caught sooner
    const usual = reviewMin(s.sessions, a);
    if (usual < a.maxMin)
      add(`still0-${r.activityId}-${r.start}`, r.start + usual * MIN, `${a.emoji} Still doing ${a.name}?`, `That's ${usual} min, longer than usual. Tap if you forgot to stop it.`, CH_TIMER, {
        route: 'track',
      });
    add(`still-${r.activityId}-${r.start}`, r.start + a.maxMin * MIN, `${a.emoji} Still doing ${a.name}?`, `Timer has been running ${a.maxMin} min. Tap to stop or keep going.`, CH_TIMER, {
      route: 'track',
    });
    add(`still2-${r.activityId}-${r.start}`, r.start + a.maxMin * 2 * MIN, `${a.emoji} ${a.name} timer still running!`, `It's been ${a.maxMin * 2} min. Did you forget it?`, CH_TIMER, {
      route: 'track',
    });
  }
  return out.slice(0, 400);
}

const DAY_MS = 24 * 60 * MIN;
const HOUR_MS = 60 * MIN;

/** the main break alarm plus two nags if it's ignored (fired natively via AlarmManager.setAlarmClock) */
function breakAlerts(id: string, endsAt: number) {
  return [
    { key: `nbreak-main-${id}`, at: endsAt, title: '⏰ Time’s up! Do a deed', body: 'Tap to log your deed for XP', ongoing: false, insistent: true },
    { key: `nbreak-nag1-${id}`, at: endsAt + 2 * MIN, title: '⏰ Still waiting on your deed!', body: 'Do a deed, then log it', ongoing: false, insistent: false },
    { key: `nbreak-nag2-${id}`, at: endsAt + 5 * MIN, title: '⏰ Break timer went off 5 min ago', body: 'Log a deed or snooze it', ongoing: false, insistent: false },
  ].map((a) => ({ ...a, nid: hashId(a.key), breakId: id }));
}
/** stop a break alarm ringing (prompt is open, so the user has noticed) */
/** name of the break alarm sound (null on web) */
export async function alarmSoundName(): Promise<string | null> {
  if (!isNative) return null;
  try {
    return (await TimerNotification.getAlarmSound()).name;
  } catch {
    return null;
  }
}
/** open Android's sound picker for the break alarm; resolves to the new sound name */
export async function pickAlarmSound(): Promise<string | null> {
  if (!isNative) return null;
  try {
    return (await TimerNotification.pickAlarmSound()).name;
  } catch {
    return null;
  }
}

export function silenceBreak(breakId: string) {
  if (isNative) TimerNotification.silenceBreak({ breakId }).catch(() => {});
}
const breakNids = (id: string) => breakAlerts(id, 0).map((a) => a.nid);

/** break id -> endsAt we armed natively (this app session) */
const armed = new Map<string, number>();
function syncBreakAlarms() {
  if (!isNative) return;
  const s = useStore.getState();
  const now = Date.now();
  const cancel: number[] = [];
  const arm: ReturnType<typeof breakAlerts> = [];
  for (const [id] of armed) if (!s.breaks.some((b) => b.id === id)) (cancel.push(...breakNids(id)), armed.delete(id));
  for (const b of s.breaks) {
    const prev = armed.get(b.id);
    if (prev === b.endsAt) continue;
    if (prev !== undefined) cancel.push(...breakNids(b.id)); // snoozed / restarted
    arm.push(...breakAlerts(b.id, b.endsAt).filter((a) => a.at > now + 500));
    armed.set(b.id, b.endsAt);
  }
  const counting = s.breaks
    .filter((b) => !b.fired && b.endsAt > now)
    .map((b) => {
      const a = s.activities.find((x) => x.id === b.linkedActivityId);
      return {
        id: b.id,
        endsAt: b.endsAt,
        title: `⏰ Break timer · ${b.durationMin}m`,
        text: `Then do a deed${a ? ` · tracking ${a.emoji} ${a.name}` : ''}${b.repeat ? ' · 🔁 repeats' : ''}`,
      };
    });
  TimerNotification.updateBreakCountdowns({ breaks: counting }).catch(() => {});
  const go = async () => {
    if (cancel.length) await TimerNotification.cancelBreakAlarms({ nids: cancel });
    if (arm.length) await TimerNotification.setBreakAlarms({ alerts: arm.map(({ key: _k, ...a }) => a) });
  };
  go().catch((e) => console.warn('break alarm sync failed', e));
}

let syncTimer: ReturnType<typeof setTimeout> | undefined;
export function scheduleSync() {
  if (!isNative) return;
  clearTimeout(syncTimer);
  syncTimer = setTimeout(syncNotifications, 400);
}

/** id -> time we scheduled it for (this app session) */
const scheduledAt = new Map<number, number>();

/**
 * Diff-based sync: cancel only notifications that are no longer wanted (or whose time changed),
 * schedule only new/changed future ones, and never touch one that's due right now.
 */
async function syncNotifications() {
  try {
    const now = Date.now();
    const want = desiredNotifications();
    const wantMap = new Map(want.map((n) => [n.id, n]));
    const pending = new Set((await LocalNotifications.getPending()).notifications.map((n) => n.id));
    const cancel = new Set<number>();
    const schedule: LocalNotificationSchema[] = [];
    for (const id of pending) if (!wantMap.has(id)) cancel.add(id);
    // fired earlier this session and no longer wanted (e.g. break handled) -> dismiss from the shade
    for (const id of scheduledAt.keys()) if (!wantMap.has(id)) cancel.add(id);
    for (const n of want) {
      const at = (n.schedule!.at as Date).getTime();
      if (at <= now + 1500) continue; // due now or past: leave it alone
      const known = scheduledAt.get(n.id);
      if (pending.has(n.id) && known === at) continue;
      if (pending.has(n.id) || known !== undefined) cancel.add(n.id); // time changed (e.g. snooze)
      schedule.push(n);
    }
    if (cancel.size) await LocalNotifications.cancel({ notifications: [...cancel].map((id) => ({ id })) });
    for (const id of cancel) scheduledAt.delete(id);
    if (schedule.length) {
      await LocalNotifications.schedule({ notifications: schedule });
      for (const n of schedule) scheduledAt.set(n.id, (n.schedule!.at as Date).getTime());
    }
  } catch (e) {
    console.warn('notification sync failed', e);
  }
}

/** dismiss notifications immediately (shown or pending) */
export function dismissNotifications(ids: number[]) {
  if (!isNative || !ids.length) return;
  for (const id of ids) scheduledAt.delete(id);
  LocalNotifications.cancel({ notifications: ids.map((id) => ({ id })) }).catch(() => {});
}

// ---------------- ongoing timer notification ----------------
let lastTimerSig = '';
export function syncTimerNotification() {
  if (!isNative) return;
  const s = useStore.getState();
  const timers = s.running
    .map((r) => {
      const a = s.activities.find((x) => x.id === r.activityId);
      if (!a || r.stopAt) return null;
      return {
        id: a.id,
        title: `${a.emoji} ${a.name}`,
        text: a.kind === 'good' ? `Earning XP · started ${fmtTime(r.start)}` : `Bad habit timer · started ${fmtTime(r.start)}`,
        start: r.start,
        color: a.color,
      };
    })
    .filter(Boolean) as { id: string; title: string; text: string; start: number; color: string }[];
  const sig = JSON.stringify(timers);
  if (sig === lastTimerSig) return;
  lastTimerSig = sig;
  TimerNotification.update({ timers }).catch((e) => console.warn('timer notif', e));
}

// ---------------- launch actions (shortcuts, notification buttons) ----------------
function handleAction(d: { action?: string; activityId?: string; route?: string; id?: string }) {
  const id = d.id ?? d.activityId;
  // a break timer the PC started may not be in the app yet
  if (id?.startsWith('pc') && ['break', 'cancelbreak', 'extendbreak'].includes(d.action ?? d.route ?? '') && !useStore.getState().breaks.some((b) => b.id === id)) {
    import('./pclink')
      .then((p) => p.takePcBreaks())
      .finally(() => runAction(d));
    return;
  }
  runAction(d);
}

function runAction(d: { action?: string; activityId?: string; route?: string; id?: string }) {
  const s = useStore.getState();
  switch (d.action ?? d.route) {
    case 'stop':
      if (d.activityId) s.stopTimer(d.activityId);
      s.setTab('track');
      break;
    case 'note':
      s.setQuickNote(true);
      break;
    case 'break':
      s.setTab('track');
      {
        const id = d.id ?? d.activityId;
        if (id) {
          s.fireDueBreaks();
          if (useStore.getState().breaks.some((b) => b.id === id)) s.setBreakPrompt(id);
        }
      }
      break;
    case 'track':
      s.setTab('track');
      break;
    case 'cancelbreak': {
      const id = d.id ?? d.activityId;
      if (id) s.cancelBreak(id);
      s.setTab('track');
      s.toast('⏰ Break timer cancelled', 'info');
      break;
    }
    case 'extendbreak': {
      const id = d.id ?? d.activityId;
      if (id) s.extendBreak(id, 5);
      s.setTab('track');
      s.toast('⏰ +5 minutes', 'info');
      break;
    }
    case 'good':
      if (s.deedTimer && s.deedTimer.endsAt <= Date.now()) s.finishDeedTimer();
      else if (!s.deedTimer) s.setTab('good');
      break;
    case 'tasks':
      s.setTab('tasks');
      break;
    case 'habits':
      s.setTab('habits');
      break;
    case 'sleep':
      s.setTab('track');
      break;
    case 'bed':
      if (!s.bedAt) s.goToBed();
      s.setTab('track');
      break;
  }
}

export async function initNative() {
  if (!isNative) return;
  try {
    const perm = await LocalNotifications.checkPermissions();
    if (perm.display !== 'granted') await LocalNotifications.requestPermissions();
    await setupChannels();
    await LocalNotifications.registerActionTypes({ types: [{ id: 'bedtime', actions: [{ id: 'bed', title: '🛏️ Going to bed' }] }] });
  } catch (e) {
    console.warn(e);
  }
  LocalNotifications.addListener('localNotificationActionPerformed', (e) => handleAction(e.actionId === 'bed' ? { action: 'bed' } : ((e.notification.extra ?? {}) as Record<string, string>)));
  TimerNotification.addListener('launchAction', handleAction);
  TimerNotification.getLaunchAction()
    .then((d) => d && (d.action || d.activityId) && handleAction(d))
    .catch(() => {});
  App.addListener('appStateChange', ({ isActive }) => {
    if (isActive) {
      useStore.getState().processDays();
      useStore.getState().processReports();
      useStore.getState().processWorld();
      import('./usage').then((u) => (u.syncAppUsage(), u.autoStopTimers(), u.configureWatcher()));
      import('./pclink').then((p) => (p.syncPcQuietly(), p.rewatchPc(), p.takePcBreaks()));
      import('./update').then((u) => u.checkForUpdate());
      useStore.getState().fireDueBreaks();
      lastTimerSig = '';
      syncTimerNotification();
    }
  });
  App.addListener('backButton', ({ canGoBack }) => {
    const s = useStore.getState();
    if (s.events.length) return s.shiftEvent(); // dismiss a celebration pop-up
    if (s.breakPromptId) return useStore.setState({ breakPromptId: null });
    if (s.quickNoteOpen) return s.setQuickNote(false);
    const top = backStack[backStack.length - 1];
    if (top) return top(); // close the newest open sheet
    if (s.tab !== 'launcher') return s.setTab('launcher');
    if (!canGoBack) App.minimizeApp();
  });

  // keep native side in step with state
  useStore.subscribe((s, prev) => {
    if (s.breaks !== prev.breaks) syncBreakAlarms();
    if (s.tasks !== prev.tasks) {
      const done = s.tasks.filter((t) => t.done && !prev.tasks.find((x) => x.id === t.id)?.done);
      dismissNotifications(done.flatMap((t) => [hashId(`task-r-${t.id}`), hashId(`task-d-${t.id}`)]));
    }
    if (s.running !== prev.running || s.activities !== prev.activities) syncTimerNotification();
    if (s.tasks !== prev.tasks || s.habits !== prev.habits || s.breaks !== prev.breaks || s.running !== prev.running || s.deedTimer !== prev.deedTimer || s.limitBoosts !== prev.limitBoosts || s.bedtime !== prev.bedtime || s.bedAt !== prev.bedAt || s.nights !== prev.nights) scheduleSync();
  });
  syncTimerNotification();
  scheduleSync();
  syncBreakAlarms();
  import('./pclink').then((p) => (p.initPcBreaks(), p.syncPcQuietly(), p.takePcBreaks()));
  import('./usage').then((u) => {
    u.syncAppUsage();
    u.autoStopTimers();
    u.configureWatcher();
    useStore.subscribe((s, prev) => {
      if (s.activities !== prev.activities || s.settings !== prev.settings || s.deeds !== prev.deeds || s.sessions !== prev.sessions || s.limitBoosts !== prev.limitBoosts || s.running !== prev.running) u.configureWatcher();
      if (s.activities !== prev.activities) u.syncAppUsage();
    });
  });
}

export async function exactAlarmHint(): Promise<string | null> {
  if (!isNative) return null;
  try {
    const r = await LocalNotifications.checkExactNotificationSetting();
    return r.exact_alarm === 'granted' ? null : 'Exact alarms are off, so reminders may be a few minutes late.';
  } catch {
    return null;
  }
}

export async function openExactAlarmSettings() {
  try {
    await LocalNotifications.changeExactNotificationSetting();
  } catch {}
}

/** Android 16+ Live Updates: pins the running timer to the top of the shade + lock screen */
export async function liveUpdateStatus(): Promise<{ supported: boolean; allowed: boolean } | null> {
  if (!isNative) return null;
  try {
    return await TimerNotification.promotionStatus();
  } catch {
    return null;
  }
}

export function openLiveUpdateSettings() {
  TimerNotification.openPromotionSettings().catch(() => {});
}
