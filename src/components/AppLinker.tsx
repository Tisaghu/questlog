import { useEffect, useMemo, useState } from 'react';
import type { Activity } from '../types';
import { DEFAULT_NUDGES, bogusAutoSessions, useStore } from '../store';
import { checkUsage, installedApps, openUsageSettings, syncAppUsage, usageAccess, type InstalledApp, type UsageCheck } from '../usage';
import { fmtDateTime, fmtDur } from '../time';
import { isNative } from '../native';
import { Sheet } from './ui';
import { startOfDay } from '../time';

const TIME_SINKS = [
  'com.zhiliaoapp.musically', // TikTok
  'com.ss.android.ugc.trill',
  'com.reddit.frontpage',
  'com.instagram.android',
  'com.google.android.youtube',
  'com.twitter.android',
  'com.facebook.katana',
  'com.snapchat.android',
  'com.pinterest',
  'tv.twitch.android.app',
  'com.netflix.mediaclient',
  'com.discord',
];

const DEV_APPS: InstalledApp[] = [
  { pkg: 'com.zhiliaoapp.musically', label: 'TikTok' },
  { pkg: 'com.reddit.frontpage', label: 'Reddit' },
  { pkg: 'com.instagram.android', label: 'Instagram' },
  { pkg: 'com.google.android.youtube', label: 'YouTube' },
  { pkg: 'com.android.chrome', label: 'Chrome' },
  { pkg: 'com.amazon.kindle', label: 'Kindle' },
  { pkg: 'com.duolingo', label: 'Duolingo' },
];

/** usage-access status; re-checks while visible (user may come back from system settings) */
export function useUsageAccess() {
  const [ok, setOk] = useState<boolean | null>(isNative ? null : true);
  useEffect(() => {
    if (!isNative) return;
    const check = () => usageAccess().then(setOk);
    check();
    const t = setInterval(check, 1500);
    return () => clearInterval(t);
  }, []);
  return ok;
}

export function AccessBox() {
  const ok = useUsageAccess();
  if (ok !== false) return null;
  return (
    <div className="warn-box">
      <b>📱 Allow usage access</b>
      <div className="small">
        Android needs you to switch this on once so Questlog can see how long you spend in your linked apps. Find <b>Questlog</b> in the list and turn it on, then come back.
      </div>
      <button className="btn tiny primary" style={{ marginTop: 8 }} onClick={openUsageSettings}>
        Open usage access settings
      </button>
    </div>
  );
}

/** Track-tab warning: apps are linked but usage access is off (checked on open and when returning to the app) */
export function UsageAccessWarning() {
  const linked = useStore((s) => s.activities.some((a) => !a.archived && a.autoApps?.length));
  const [ok, setOk] = useState<boolean | null>(null);
  useEffect(() => {
    if (!isNative || !linked) return;
    const check = () => document.visibilityState === 'visible' && usageAccess().then(setOk);
    check();
    document.addEventListener('visibilitychange', check);
    return () => document.removeEventListener('visibilitychange', check);
  }, [linked]);
  if (!linked || ok !== false) return null;
  return (
    <div className="warn-box">
      <b>📱 App tracking is paused</b>
      <div className="small">
        Questlog lost <b>usage access</b>, so time in your linked apps isn’t being tracked and you won’t get scrolling nudges. Switch Questlog back on in the list.
      </div>
      <button className="btn tiny primary" style={{ marginTop: 8 }} onClick={openUsageSettings}>
        Turn usage access back on
      </button>
    </div>
  );
}

function AppIcon({ app }: { app: { label: string; icon?: string } }) {
  return app.icon ? <img className="app-icon" src={app.icon} alt="" /> : <span className="app-icon fallback">{app.label.charAt(0)}</span>;
}

/** section inside the activity editor */
/** good timers: stop when a time-sink app is opened */
export function StopOnAppsField({ a, onChange }: { a: Activity; onChange: (on: boolean) => void }) {
  const acts = useStore((s) => s.activities);
  const apps = acts.filter((x) => !x.archived && x.kind === 'bad').flatMap((x) => (x.autoApps ?? []).map((p) => p.label));
  return (
    <div className="field">
      <label className="check-row">
        <input type="checkbox" checked={!!a.stopOnApps} disabled={!apps.length && !a.stopOnApps} onChange={(e) => onChange(e.target.checked)} />
        📵 Stop this timer when I open a time-sink app
      </label>
      <small className="muted">
        {apps.length
          ? `If you open ${apps.length > 3 ? `${apps.slice(0, 3).join(', ')} or another tracked app` : apps.join(' or ')} while this runs, the timer stops at that moment. Time before it still counts.`
          : 'Link apps to a time sink (like Scrolling) first, then this can stop when you open one.'}
      </small>
    </div>
  );
}

export function AppLinkField({ a, onChange }: { a: Activity; onChange: (apps: Activity['autoApps']) => void }) {
  const [picking, setPicking] = useState(() => import.meta.env.DEV && location.hash.includes('apppick'));
  const linked = a.autoApps ?? [];
  const others = useStore((s) => s.activities);
  const takenBy = useMemo(() => {
    const m = new Map<string, string>();
    for (const x of others) if (x.id !== a.id && !x.archived) for (const app of x.autoApps ?? []) m.set(app.pkg, `${x.emoji} ${x.name}`);
    return m;
  }, [others, a.id]);
  return (
    <div className="field">
      <span>📱 Auto-track apps</span>
      {linked.length > 0 && (
        <div className="linked-apps">
          {linked.map((app) => (
            <span key={app.pkg} className="pill">
              {app.label}
              <button onClick={() => onChange(linked.filter((x) => x.pkg !== app.pkg))}>✕</button>
            </span>
          ))}
        </div>
      )}
      <button className="btn ghost" onClick={() => setPicking(true)}>
        {linked.length ? '＋ Link more apps' : '＋ Link apps (e.g. TikTok, Reddit)'}
      </button>
      <small className="muted">
        {a.kind === 'bad'
          ? 'Time in these apps is logged here automatically, and you get gentle nudges while scrolling.'
          : 'Time in these apps is logged here automatically and earns XP.'}
      </small>
      {picking && (
        <AppPicker
          selected={linked.map((x) => x.pkg)}
          takenBy={takenBy}
          suggest={a.kind === 'bad'}
          onClose={() => setPicking(false)}
          onToggle={(app) =>
            onChange(
              linked.some((x) => x.pkg === app.pkg)
                ? linked.filter((x) => x.pkg !== app.pkg)
                : [...linked, { pkg: app.pkg, label: app.label, since: startOfDay() }],
            )
          }
        />
      )}
    </div>
  );
}

function AppPicker({
  selected,
  takenBy,
  suggest,
  onToggle,
  onClose,
}: {
  selected: string[];
  takenBy: Map<string, string>;
  suggest: boolean;
  onToggle: (a: InstalledApp) => void;
  onClose: () => void;
}) {
  const [apps, setApps] = useState<InstalledApp[] | null>(isNative ? null : DEV_APPS);
  const [err, setErr] = useState('');
  const [q, setQ] = useState('');
  useEffect(() => {
    if (isNative) installedApps().then(setApps, () => setErr('Couldn’t load your apps.'));
  }, []);
  const list = useMemo(() => {
    if (!apps) return [];
    const f = apps.filter((x) => x.label.toLowerCase().includes(q.toLowerCase()));
    if (!suggest || q) return f;
    const top = TIME_SINKS.map((p) => f.find((x) => x.pkg === p)).filter((x): x is InstalledApp => !!x);
    return [...top, ...f.filter((x) => !TIME_SINKS.includes(x.pkg))];
  }, [apps, q, suggest]);
  const nSug = suggest && !q ? list.filter((x) => TIME_SINKS.includes(x.pkg)).length : 0;
  return (
    <Sheet open onClose={onClose} title="Link apps">
      <AccessBox />
      <input placeholder="Search apps…" value={q} onChange={(e) => setQ(e.target.value)} />
      {err && <div className="muted">{err}</div>}
      {!apps && !err && <div className="muted">Loading your apps…</div>}
      <div className="app-list">
        {list.map((app, i) => {
          const on = selected.includes(app.pkg);
          const taken = takenBy.get(app.pkg);
          return (
            <div key={app.pkg}>
              {i === 0 && nSug > 0 && <div className="app-sec">Common time sinks</div>}
              {i === nSug && nSug > 0 && <div className="app-sec">All apps</div>}
              <button className={`app-row ${on ? 'on' : ''}`} disabled={!!taken} onClick={() => onToggle(app)}>
                <AppIcon app={app} />
                <span className="grow">
                  {app.label}
                  {taken && <small className="muted"> · linked to {taken}</small>}
                </span>
                <span className="app-check">{on ? '✓' : ''}</span>
              </button>
            </div>
          );
        })}
      </div>
      <button className="btn big primary" onClick={onClose}>
        Done ({selected.length})
      </button>
    </Sheet>
  );
}

/** settings section */
export function NudgeSettingsBox() {
  const settings = useStore((s) => s.settings);
  const acts = useStore((s) => s.activities);
  const n = settings.nudges ?? DEFAULT_NUDGES;
  const set = (p: Partial<typeof n>) => useStore.setState({ settings: { ...settings, nudges: { ...n, ...p } } });
  const watched = acts.filter((a) => !a.archived && a.autoApps?.length);
  return (
    <>
      <h3>📱 App auto-tracking & nudges</h3>
      <AccessBox />
      <div className="small muted">
        {watched.length
          ? `Watching: ${watched.map((a) => `${a.emoji} ${a.name} (${a.autoApps!.map((x) => x.label).join(', ')})`).join(' · ')}`
          : 'No apps linked yet. Open an activity (⋯ → Edit) and tap “Link apps”.'}
      </div>
      {watched.length > 0 && <UsageCheckButton />}
      <label className="check-row">
        <input type="checkbox" checked={n.enabled} onChange={(e) => set({ enabled: e.target.checked })} />
        Nudge me while I'm in time-sink apps
      </label>
      {n.enabled && (
        <>
          <label className="field">
            <span>Check in after every … of continuous scrolling</span>
            <div className="chips">
              {[0, 10, 15, 20, 30].map((m) => (
                <button key={m} className={`chip ${n.sessionMin === m ? 'on' : ''}`} onClick={() => set({ sessionMin: m })}>
                  {m ? `${m}m` : 'Off'}
                </button>
              ))}
            </div>
          </label>
          <label className="check-row">
            <input type="checkbox" checked={n.dailyAlerts} onChange={(e) => set({ dailyAlerts: e.target.checked })} />
            Warn me at 50% / 75% / 100% of my daily limit, then every 15m over
          </label>
        </>
      )}
    </>
  );
}

function UsageCheckButton() {
  const [open, setOpen] = useState(() => import.meta.env.DEV && location.hash.includes('usagecheck'));
  return (
    <>
      <button className="btn ghost" onClick={() => setOpen(true)}>
        🔍 Check auto-tracking
      </button>
      {open && <UsageCheckSheet onClose={() => setOpen(false)} />}
    </>
  );
}

function UsageCheckSheet({ onClose }: { onClose: () => void }) {
  const [r, setR] = useState<UsageCheck | null>(null);
  const [busy, setBusy] = useState(false);
  const sessions = useStore((s) => s.sessions);
  const activities = useStore((s) => s.activities);
  const bogus = useMemo(() => bogusAutoSessions({ sessions, activities }), [sessions, activities]);
  const bogusMin = bogus.reduce((a, x) => a + (x.end - x.start) / 60000, 0);
  const refresh = () => checkUsage().then(setR);
  useEffect(() => {
    refresh();
  }, [sessions]);
  return (
    <Sheet open onClose={onClose} title="🔍 Auto-tracking check">
      {!r ? (
        <div className="muted">Checking…</div>
      ) : (
        <>
          <div className={r.access ? 'ok-box' : 'warn-box'}>
            <b>{r.access ? '✅ Usage access is on' : '❌ Usage access is off'}</b>
            <div className="small">{r.access ? 'Questlog can see how long you use your linked apps.' : 'Questlog can’t see any app usage until you allow it.'}</div>
            {!r.access && (
              <button className="btn tiny primary" style={{ marginTop: 8 }} onClick={openUsageSettings}>
                Open usage access settings
              </button>
            )}
          </div>
          <div className="small muted">Last synced: {r.lastSync ? fmtDateTime(r.lastSync) : 'never'}</div>
          <div className="card">
            <div className="row between small muted">
              <span>Today</span>
              <span>Phone says → Logged</span>
            </div>
            {r.apps.map((a) => (
              <div key={a.pkg} className="row between gt-log">
                <span>
                  {a.label} <small className="muted">· {a.activity}</small>
                </span>
                <span>
                  {fmtDur(a.phoneMin)} → <b>{fmtDur(a.loggedMin)}</b>
                </span>
              </div>
            ))}
            <div className="small muted" style={{ marginTop: 6 }}>
              “Logged” can be a bit lower: opens under 30 seconds are skipped, and time you also timed by hand isn’t counted twice.
              It catches up each time you open Questlog.
            </div>
          </div>
          <button
            className="btn primary"
            disabled={busy || !r.access}
            onClick={async () => {
              setBusy(true);
              await syncAppUsage();
              await refresh();
              setBusy(false);
            }}
          >
            {busy ? 'Syncing…' : '🔄 Sync now'}
          </button>
          {bogus.length > 0 && (
            <div className="warn-box">
              <b>🧹 Fix old wrong data</b>
              <div className="small">
                An earlier version read too far back into your phone’s app history, so the {fmtDur(bogusMin)} of auto-tracked time from before
                today is probably wrong. Remove it and restore your hero’s HP? (Time you tracked by hand isn’t touched.)
              </div>
              <button
                className="btn tiny primary"
                style={{ marginTop: 8 }}
                onClick={() => {
                  const m = useStore.getState().cleanBogusAuto();
                  useStore.getState().toast(`🧹 Removed ${fmtDur(m)} of wrong app time · ❤️ HP restored`, 'good');
                }}
              >
                Remove {fmtDur(bogusMin)} &amp; heal
              </button>
            </div>
          )}
        </>
      )}
    </Sheet>
  );
}
