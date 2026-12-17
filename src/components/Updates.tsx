// "New version available" card, the update sheet, and the Settings row.
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { haptic } from '../native';
import { canInstall, checkForUpdate, installUpdate, openInstallSettings, useUpdate, type Release } from '../update';
import { Bar, Sheet } from './ui';

/** GitHub release notes are simple markdown: **Heading** lines and "- " bullets */
function Notes({ text }: { text: string }) {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const clean = (s: string) => s.replace(/\*\*(.+?)\*\*/g, '$1').replace(/`/g, '');
  return (
    <div className="update-notes">
      {lines.map((l, i) =>
        /^[-*] /.test(l) ? (
          <div key={i} className="update-bullet">
            {clean(l.slice(2))}
          </div>
        ) : /^\*\*.+\*\*$/.test(l) || /^#+ /.test(l) ? (
          <b key={i} className="update-head">
            {clean(l.replace(/^#+ /, ''))}
          </b>
        ) : (
          <p key={i}>{clean(l)}</p>
        ),
      )}
    </div>
  );
}

export function UpdateSheet({ onClose }: { onClose: () => void }) {
  const st = useUpdate();
  const rel: Release | undefined = st.kind === 'available' || st.kind === 'downloading' ? st.rel : st.kind === 'error' ? st.rel : undefined;
  const [allowed, setAllowed] = useState<boolean | null>(null);
  // re-check the permission when coming back from the system switch
  useEffect(() => {
    const look = () => canInstall().then(setAllowed);
    look();
    const onVis = () => document.visibilityState === 'visible' && look();
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);
  if (!rel) {
    return (
      <Sheet open onClose={onClose} title="⬆️ Updates">
        {st.kind === 'checking' && <p className="muted center">Checking GitHub…</p>}
        {st.kind === 'current' && <p className="center">You’re on the newest version (v{__APP_VERSION__}).</p>}
        {st.kind === 'error' && <p className="center bad">Couldn’t check: {st.msg}</p>}
        <button className="btn big" onClick={() => checkForUpdate(true)}>
          Check again
        </button>
      </Sheet>
    );
  }
  const mb = rel.size ? ` · ${(rel.size / 1e6).toFixed(1)} MB` : '';
  return (
    <Sheet open onClose={onClose} title={`⬆️ Questlog v${rel.version}`}>
      <div className="small muted">
        You have v{__APP_VERSION__}
        {mb}
      </div>
      <Notes text={rel.notes} />
      {st.kind === 'downloading' ? (
        <div className="update-progress">
          <Bar value={Math.max(st.pct, 0)} max={100} color="linear-gradient(90deg,#8b5cf6,#22c55e)" height={10} />
          <span className="small muted">{st.pct >= 0 ? `Downloading… ${st.pct}%` : 'Downloading…'}</span>
        </div>
      ) : allowed === false ? (
        <>
          <p className="small">
            Android needs a one-time OK to let Questlog install its own updates. Turn on <b>Allow from this source</b>, then come back here.
          </p>
          <button className="btn big primary" onClick={() => openInstallSettings()}>
            Open the setting
          </button>
        </>
      ) : !rel.apkUrl ? (
        <p className="small muted">This release has no APK attached yet.</p>
      ) : (
        <>
          {st.kind === 'error' && <p className="small bad">Didn’t work: {st.msg}. Try again?</p>}
          <button className="btn big primary" onClick={() => (haptic.tap(), installUpdate(rel))}>
            Download and install
          </button>
          <div className="small muted center">Android will ask you to confirm. Your progress is kept.</div>
        </>
      )}
    </Sheet>
  );
}

/** on the home screen, only when there's something newer */
export function UpdateCard() {
  const st = useUpdate();
  const [open, setOpen] = useState(false);
  const rel = st.kind === 'available' || st.kind === 'downloading' ? st.rel : null;
  if (!rel && !open) return null;
  return (
    <>
      {rel && (
        <button className="widget update-card" onClick={() => (haptic.tap(), setOpen(true))}>
          <span className="update-card-icon">⬆️</span>
          <span className="grow">
            <b>Update available: v{rel.version}</b>
            <span className="small muted block">{st.kind === 'downloading' ? `Downloading… ${Math.max(st.pct, 0)}%` : 'Tap to see what’s new and install'}</span>
          </span>
        </button>
      )}
      {open && createPortal(<UpdateSheet onClose={() => setOpen(false)} />, document.body)}
    </>
  );
}

/** in Settings: the version and a manual check */
export function UpdateRow() {
  const st = useUpdate();
  const [open, setOpen] = useState(false);
  const label =
    st.kind === 'available' || st.kind === 'downloading'
      ? `Update to v${st.rel.version}`
      : st.kind === 'checking'
        ? 'Checking…'
        : st.kind === 'current'
          ? 'Up to date ✓'
          : 'Check for updates';
  return (
    <div className="row between update-row">
      <span className="small muted">Questlog v{__APP_VERSION__}</span>
      <button
        className={`btn tiny ${st.kind === 'available' ? 'primary' : ''}`}
        onClick={() => {
          if (st.kind !== 'available' && st.kind !== 'downloading') checkForUpdate(true);
          setOpen(true);
        }}
      >
        {label}
      </button>
      {open && createPortal(<UpdateSheet onClose={() => setOpen(false)} />, document.body)}
    </div>
  );
}
