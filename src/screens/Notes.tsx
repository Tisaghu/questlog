import { useOpenItem } from '../components/Hub';
import { useMemo, useState } from 'react';
import { useStore } from '../store';
import { fmtDateTime } from '../time';
import { Empty, Sheet } from '../components/ui';

export function Notes() {
  const notes = useStore((s) => s.notes);
  const { setQuickNote, updateNote, deleteNote, addTask, toast } = useStore.getState();
  const [q, setQ] = useState('');
  const [editing, setEditing] = useState<string | null>(null);
  useOpenItem(setEditing);
  const list = useMemo(() => {
    const f = q.trim().toLowerCase();
    return notes.filter((n) => !f || n.text.toLowerCase().includes(f)).sort((a, b) => Number(!!b.pinned) - Number(!!a.pinned) || b.createdAt - a.createdAt);
  }, [notes, q]);
  const ed = notes.find((n) => n.id === editing);

  return (
    <div className="screen">
      <div className="row gap">
        <input className="grow" placeholder="🔍 Search notes" value={q} onChange={(e) => setQ(e.target.value)} />
        <button className="btn primary" onClick={() => setQuickNote(true)}>
          + Note
        </button>
      </div>
      {list.length === 0 && (
        <Empty icon="💡" text={q ? 'No matches.' : 'Jot down ideas, thoughts and things to remember.'}>
          {!q && (
            <button className="btn primary" onClick={() => useStore.getState().setQuickNote(true)}>
              + Write your first note
            </button>
          )}
        </Empty>
      )}
      <div className="notes">
        {list.map((n) => (
          <div key={n.id} className={`note ${n.pinned ? 'pinned' : ''}`} onClick={() => setEditing(n.id)}>
            <div className="note-text">{n.text}</div>
            <div className="note-meta">
              {n.pinned && '📌 '}
              {fmtDateTime(n.createdAt)}
            </div>
          </div>
        ))}
      </div>
      {ed && (
        <Sheet open onClose={() => setEditing(null)} title="Note">
          <textarea className="quick-text" value={ed.text} onChange={(e) => updateNote(ed.id, { text: e.target.value })} />
          <div className="small muted">{fmtDateTime(ed.createdAt)}</div>
          <div className="row gap wrap">
            <button className="btn ghost" onClick={() => updateNote(ed.id, { pinned: !ed.pinned })}>
              {ed.pinned ? 'Unpin' : '📌 Pin'}
            </button>
            <button
              className="btn ghost"
              onClick={() => {
                addTask(ed.text.split('\n')[0].slice(0, 120), null, { notes: ed.text.includes('\n') ? ed.text : undefined });
                toast('Converted to a task', 'good');
                deleteNote(ed.id);
                setEditing(null);
              }}
            >
              ➜ Make task
            </button>
            <button className="btn ghost danger-text" onClick={() => confirm('Delete this note?') && (deleteNote(ed.id), setEditing(null))}>
              Delete
            </button>
            <button className="btn primary grow" onClick={() => setEditing(null)}>
              Done
            </button>
          </div>
        </Sheet>
      )}
    </div>
  );
}
