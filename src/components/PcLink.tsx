import { useState } from 'react';
import { haptic } from '../native';
import { cleanCode, linkPc, syncPc, usePcLive, type PcReport } from '../pclink';
import { useStore } from '../store';
import { fmtDateTime, fmtDur } from '../time';
import { Sheet } from './ui';

/** settings section: computer and game time from the PC helper */
export function PcLinkBox() {
  const link = useStore((s) => s.pcLink);
  const [open, setOpen] = useState(() => import.meta.env.DEV && location.hash.includes('pclink'));
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const set = (p: Partial<NonNullable<typeof link>>) => link && useStore.setState({ pcLink: { ...link, ...p } });

  const sync = async () => {
    haptic.tap();
    setBusy(true);
    try {
      const r = await syncPc();
      setMsg(r ? nowText(r) : '');
    } catch (e) {
      setMsg(`❌ ${(e as Error).message}`);
    }
    setBusy(false);
  };

  return (
    <>
      <h3>🖥️ Computer & game tracking</h3>
      {link ? (
        <>
          <div className="small muted">
            Linked to {link.pc}. Last reached {fmtDateTime(link.lastOk)}. Questlog checks each time you open it on your home Wi-Fi. While you’re on it, your PC can remind you to set a break timer and start one here (that’s the silent “Linked to your PC” notification).
          </div>
          <Targets game={link.gameId} computer={link.computerId} onGame={(gameId) => set({ gameId })} onComputer={(computerId) => set({ computerId })} />
          <div className="row gap">
            <button className="btn ghost grow" disabled={busy} onClick={sync}>
              {busy ? 'Checking…' : '🔄 Sync now'}
            </button>
            <button className="btn ghost grow" onClick={() => confirm('Unlink this PC? Time already logged stays.') && useStore.setState({ pcLink: undefined })}>
              Unlink
            </button>
          </div>
          {msg && <div className="small muted">{msg}</div>}
        </>
      ) : (
        <>
          <div className="small muted">Log games and computer time from your Windows PC by itself, even when you forget the timer.</div>
          <button className="btn ghost" onClick={() => (haptic.tap(), setOpen(true))}>
            🖥️ Link my PC
          </button>
        </>
      )}
      {open && <LinkSheet onClose={() => setOpen(false)} />}
    </>
  );
}

/** Timers page: what the linked PC is being used for right now. Nothing when there's no PC or it can't be reached. */
export function PcLiveRow() {
  const link = useStore((s) => s.pcLink);
  const acts = useStore((s) => s.activities);
  const timed = useStore((s) => s.running.some((r) => !r.stopAt));
  const r = usePcLive();
  if (!link || !r) return null;
  const c = r.current;
  if (!c) return <div className="pc-idle small muted">🖥️ {r.paused ? 'PC tracking is paused' : 'PC connected, not in use'}</div>;
  const id = c.kind === 'game' ? link.gameId : link.computerId;
  const a = acts.find((x) => x.id === id && !x.archived);
  return (
    <div className="running-row pc-live" style={{ ['--c' as string]: a?.color ?? '#8b5cf6' }}>
      <span>{c.kind === 'game' ? '🎮' : '🖥️'}</span>
      <span className="running-name">
        On your PC: {c.kind === 'game' ? c.name : 'computer use'}
        <span className="small muted block">{!a ? 'Not logged (see Settings)' : timed ? 'Your running timer counts instead' : `Goes to ${a.emoji} ${a.name} when you stop`}</span>
      </span>
      <span className="running-clock">{fmtDur((c.end - c.start) / 60000)}</span>
    </div>
  );
}

function nowText(r: PcReport) {
  if (r.paused) return '✅ Connected. Tracking is paused on your PC.';
  const c = r.current;
  if (!c) return '✅ Up to date. Your PC isn’t in use right now.';
  return `✅ Up to date. Right now: ${c.kind === 'game' ? c.name : 'computer'}, ${fmtDur((c.end - c.start) / 60000)} so far. It’s logged once you stop.`;
}

function Targets({ game, computer, onGame, onComputer }: { game?: string; computer?: string; onGame: (id?: string) => void; onComputer: (id?: string) => void }) {
  const all = useStore((s) => s.activities);
  const acts = all.filter((a) => !a.archived);
  const pick = (label: string, value: string | undefined, onChange: (id?: string) => void) => (
    <label className="field">
      <span>{label}</span>
      <select value={acts.some((a) => a.id === value) ? value : ''} onChange={(e) => onChange(e.target.value || undefined)}>
        <option value="">Don’t log</option>
        {acts.map((a) => (
          <option key={a.id} value={a.id}>
            {a.emoji} {a.name}
          </option>
        ))}
      </select>
    </label>
  );
  return (
    <>
      {pick('Games count as', game, onGame)}
      {pick('Other computer use counts as', computer, onComputer)}
    </>
  );
}

function LinkSheet({ onClose }: { onClose: () => void }) {
  const acts = useStore((s) => s.activities);
  const find = (re: RegExp) => acts.find((a) => !a.archived && re.test(a.name))?.id;
  const [game, setGame] = useState(() => find(/gam(e|ing)/i));
  const [computer, setComputer] = useState(() => find(/computer|\bpc\b/i));
  const [code, setCode] = useState('');
  const [state, setState] = useState<{ busy?: boolean; err?: string }>({});
  const clean = cleanCode(code);

  const link = async () => {
    setState({ busy: true });
    try {
      const r = await linkPc(code, game, computer);
      haptic.good();
      useStore.getState().toast(`🖥️ Linked to ${r.pc}`, 'good');
      onClose();
    } catch (e) {
      haptic.bad();
      setState({ err: (e as Error).message });
    }
  };

  return (
    <Sheet open onClose={onClose} title="🖥️ Link my PC">
      <div className="small muted">
        Run QuestlogPC.exe on your Windows PC (it’s on Questlog’s GitHub releases page). It shows a 12-letter code. Type it here while your phone is on the same Wi-Fi.
      </div>
      <label className="field">
        <span>Code from your PC</span>
        <input type="text" autoCapitalize="characters" autoComplete="off" autoCorrect="off" spellCheck={false} placeholder="ABCD EFGH JKLM" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} />
      </label>
      <Targets game={game} computer={computer} onGame={setGame} onComputer={setComputer} />
      <div className="small muted">
        Only time you’re actually using the PC counts. It stops when the screen locks, the PC sleeps, or there’s no input for 5 minutes (10 in a game). Time you already timed isn’t counted twice. Tracking starts now, so nothing earlier is added.
      </div>
      {state.err && <div className="feedback-err small">{state.err}</div>}
      <button className="btn big primary" disabled={state.busy || clean.length !== 12} onClick={link}>
        {state.busy ? 'Looking for your PC…' : 'Link'}
      </button>
    </Sheet>
  );
}
