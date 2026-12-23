import { useState } from 'react';
import { createPortal } from 'react-dom';
import { haptic } from '../native';
import { closeFeedback, diagCounts, feedbackReady, openFeedback, sendFeedback, useFeedbackDraft, type FeedbackKind } from '../feedback';
import { Chips, ReportButton, Sheet } from './ui';

/**
 * mounted once in App: shows the feedback sheet whenever openFeedback() has been called, above everything
 * else, plus the 🐞 button for full-screen popups (sheets carry their own; CSS shows this one only over a popup)
 */
export function FeedbackHost() {
  const draft = useFeedbackDraft();
  return createPortal(
    <>
      <ReportButton floating />
      {draft && (
        <div className="feedback-layer">
          <FeedbackSheet key={draft.at} />
        </div>
      )}
    </>,
    document.body,
  );
}

function FeedbackSheet() {
  const draft = useFeedbackDraft()!;
  const [kind, setKind] = useState<FeedbackKind>('bug');
  const [text, setText] = useState('');
  // opened from Settings: the page behind it is what the report is usually about
  const [ofPage, setOfPage] = useState(!!draft.pageShot);
  const shot = ofPage ? draft.pageShot : draft.shot;
  const menu = ofPage ? undefined : draft.menu;
  const [withShot, setWithShot] = useState(!!shot);
  const [withData, setWithData] = useState(true);
  const [state, setState] = useState<{ k: 'edit' } | { k: 'sending' } | { k: 'sent'; n: number } | { k: 'error'; msg: string }>({ k: 'edit' });
  const counts = diagCounts();

  const send = async () => {
    setState({ k: 'sending' });
    try {
      const n = await sendFeedback({ kind, text: text.trim(), shot: withShot ? shot : undefined, page: draft.page, menu, at: draft.at, includeData: withData });
      haptic.good();
      setState({ k: 'sent', n });
    } catch (e) {
      haptic.bad();
      setState({ k: 'error', msg: e instanceof Error ? e.message : String(e) });
    }
  };

  if (state.k === 'sent')
    return (
      <Sheet open noReport onClose={closeFeedback} title="✅ Sent, thank you!">
        <p className="muted">Report #{state.n} is in. It has everything needed to look into it.</p>
        <button className="btn big primary" onClick={closeFeedback}>
          Done
        </button>
      </Sheet>
    );

  return (
    <Sheet open noReport onClose={closeFeedback} title="🐞 Send feedback">
      <Chips
        options={[
          { value: 'bug', label: '🐞 Something’s wrong' },
          { value: 'idea', label: '💡 Idea' },
          { value: 'other', label: '💬 Other' },
        ]}
        value={kind}
        onChange={setKind}
      />
      <textarea
        className="feedback-text"
        rows={5}
        autoFocus
        placeholder={kind === 'bug' ? 'What happened? What did you expect instead?' : kind === 'idea' ? 'What would you like Questlog to do?' : 'What’s on your mind?'}
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
      {draft.pageShot && draft.menu && (
        <Chips
          options={[
            { value: 'page', label: '📱 The page I was on' },
            { value: 'menu', label: draft.menu },
          ]}
          value={ofPage ? 'page' : 'menu'}
          onChange={(v) => setOfPage(v === 'page')}
        />
      )}
      {shot ? (
        <label className="feedback-shot">
          <img src={`data:image/jpeg;base64,${shot}`} alt="Screenshot" className={withShot ? '' : 'off'} />
          <span className="grow">
            <input type="checkbox" checked={withShot} onChange={(e) => setWithShot(e.target.checked)} /> Include this screenshot
            <span className="small muted block">{menu ? `of “${menu}” on the ${draft.page} page` : `of the ${draft.page} page`}</span>
          </span>
        </label>
      ) : (
        <div className="small muted">No screenshot (only available in the phone app).</div>
      )}
      <label className="row gap feedback-opt">
        <input type="checkbox" checked={withData} onChange={(e) => setWithData(e.target.checked)} />
        <span className="grow">
          Include my app data
          <span className="small muted block">Your hero, tasks, habits and settings, so the problem can be reproduced exactly.</span>
        </span>
      </label>
      <div className="small muted">
        Also sent: app version, phone model, the page you were on, your last {counts.actions} taps and {counts.errors} logged errors. Reports go to a private place only the developer can see.
      </div>
      {state.k === 'error' && <div className="feedback-err small">Couldn’t send: {state.msg}</div>}
      <button className="btn big primary" disabled={state.k === 'sending' || (!text.trim() && !withShot) || !feedbackReady()} onClick={send}>
        {state.k === 'sending' ? 'Sending…' : state.k === 'error' ? 'Try again' : 'Send'}
      </button>
      {!feedbackReady() && <div className="small muted">Feedback isn’t set up in this build.</div>}
    </Sheet>
  );
}

/** a Settings row: closes the settings sheet so the screenshot shows the page behind it */
export function FeedbackRow({ onClose }: { onClose: () => void }) {
  return (
    <button className="btn feedback-row" onClick={() => (haptic.tap(), openFeedback({ closeFirst: onClose }))}>
      🐞 Report a bug or send an idea
    </button>
  );
}
