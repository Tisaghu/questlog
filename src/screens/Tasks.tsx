import { useOpenItem } from '../components/Hub';
import { useMemo, useState } from 'react';
import { useStore } from '../store';
import type { Difficulty, Repeat, Task } from '../types';
import { SHOW_BEFORE_DEFAULT, firstOccurrence, nextOccurrence, parseRepeat, repeatLabel, tuckedAway } from '../recur';
import { Calendar } from './Calendar';
import { DIFFICULTY_XP, guessStat } from '../game';
import { haptic } from '../native';
import { DAY, HOUR, MIN, addDays, fmtDate, fmtDateTime, fmtTime, startOfDay } from '../time';
import { DateTimeField } from '../components/Pickers';
import { Bar, Chips, Empty, Sheet, StatPick } from '../components/ui';
import { EPIC_MIN_SUBTASKS, epicReward } from '../homestead';
import { subtreeIds } from '../store';

type Filter = 'active' | 'today' | 'upcoming' | 'done';

const DIFF_LABEL: Record<Difficulty, string> = { trivial: '· Trivial', easy: '★ Easy', medium: '★★ Medium', hard: '★★★ Hard' };

/** quick-add parsing: "call mom tomorrow 5pm !hard" */
function parseQuick(raw: string): { title: string; due?: number; difficulty?: Difficulty; repeat?: Repeat } {
  const rp = parseRepeat(raw);
  const repeat = rp.repeat;
  let title = rp.text;
  let difficulty: Difficulty | undefined;
  let day: number | undefined;
  let mins: number | undefined;
  title = title.replace(/\s!(trivial|easy|medium|med|hard|h|m|e|t)\b/i, (_, d: string) => {
    const k = d.toLowerCase();
    difficulty = k.startsWith('h') ? 'hard' : k.startsWith('m') ? 'medium' : k.startsWith('t') ? 'trivial' : 'easy';
    return '';
  });
  title = title.replace(/\s(today|tonight|tomorrow|tmr)\b/i, (_, d: string) => {
    day = d.toLowerCase().startsWith('to') && d.toLowerCase() !== 'tomorrow' ? startOfDay() : addDays(startOfDay(), 1);
    if (d.toLowerCase() === 'tonight') mins = 20 * 60;
    return '';
  });
  title = title.replace(/\s(?:at\s)?(\d{1,2})(?::(\d{2}))?\s?(am|pm)\b/i, (_, h: string, m: string, ap: string) => {
    let hh = Number(h) % 12;
    if (ap.toLowerCase() === 'pm') hh += 12;
    mins = hh * 60 + Number(m || 0);
    return '';
  });
  let due: number | undefined;
  if (repeat && day === undefined) {
    due = firstOccurrence(repeat, mins ?? 23 * 60 + 59);
  } else if (day !== undefined || mins !== undefined) {
    const base = day ?? startOfDay();
    due = base + (mins ?? 23 * 60 + 59) * MIN;
    if (day === undefined && due < Date.now()) due += DAY;
  }
  return { title: title.trim().replace(/\s+/g, ' '), due, difficulty, repeat };
}

export function Tasks() {
  const tasks = useStore((s) => s.tasks);
  const addTask = useStore((s) => s.addTask);
  const [text, setText] = useState('');
  const [filter, setFilter] = useState<Filter>('active');
  const [editing, setEditing] = useState<string | null>(null);
  useOpenItem((id) => (setView('list'), setEditing(id)));
  const [view, setView] = useState<'list' | 'calendar'>(() => (import.meta.env.DEV && location.hash.includes('cal') ? 'calendar' : 'list'));

  const roots = useMemo(() => {
    const eod = startOfDay() + DAY;
    const r = tasks.filter((t) => !t.parentId);
    const f = r.filter((t) => {
      if (filter === 'done') return t.done;
      if (t.done) return false;
      if (filter === 'today') return t.due !== undefined && t.due < eod;
      if (filter === 'upcoming') return t.due !== undefined && t.due >= eod;
      return !tuckedAway(t);
    });
    // newest quests always come first, so what you just added is right there at the top
    return f.sort((a, b) => (filter === 'done' ? (b.doneAt ?? 0) - (a.doneAt ?? 0) : b.createdAt - a.createdAt));
  }, [tasks, filter]);

  const tucked = useMemo(() => tasks.filter((t) => tuckedAway(t)).length, [tasks]);
  const [qDiff, setQDiff] = useState<Difficulty>('easy');
  const submit = () => {
    if (!text.trim()) return;
    const p = parseQuick(' ' + text);
    addTask(p.title || text.trim(), null, { due: p.due, difficulty: p.difficulty ?? qDiff, repeat: p.repeat });
    haptic.tap();
    setText('');
  };

  const counts = useMemo(() => {
    const eod = startOfDay() + DAY;
    const open = tasks.filter((t) => !t.parentId && !t.done);
    return { today: open.filter((t) => t.due !== undefined && t.due < eod).length, overdue: open.filter((t) => t.due !== undefined && t.due < Date.now()).length };
  }, [tasks]);

  if (view === 'calendar')
    return (
      <div className="screen">
        <Chips options={[{ value: 'list' as const, label: '📋 List' }, { value: 'calendar' as const, label: '📅 Calendar' }]} value={view} onChange={setView} />
        <Calendar onEdit={setEditing} />
        {editing && <TaskEditor id={editing} onClose={() => setEditing(null)} onOpen={setEditing} />}
      </div>
    );

  return (
    <div className="screen">
      <Chips options={[{ value: 'list' as const, label: '📋 List' }, { value: 'calendar' as const, label: '📅 Calendar' }]} value={view} onChange={setView} />
      <div className="quick-add">
        <input
          value={text}
          placeholder="Add a quest… (try “gym every mon wed 6pm !hard”)"
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && submit()}
          enterKeyHint="done"
        />
        <button className="btn primary" onClick={submit}>
          +
        </button>
      </div>
      {text.trim() && (
        <div className="quick-diff">
          {(Object.keys(DIFF_LABEL) as Difficulty[]).map((d) => (
            <button
              key={d}
              className={`chip ${qDiff === d ? 'on' : ''} ${d}`}
              // keep the keyboard open while picking
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => setQDiff(d)}
            >
              {DIFF_LABEL[d]} <small>{DIFFICULTY_XP[d]}xp</small>
            </button>
          ))}
        </div>
      )}
      <Chips
        options={[
          { value: 'active', label: 'Active' },
          { value: 'today', label: `Today${counts.today ? ` (${counts.today})` : ''}` },
          { value: 'upcoming', label: 'Upcoming' },
          { value: 'done', label: 'Done' },
        ]}
        value={filter}
        onChange={setFilter}
      />
      {counts.overdue > 0 && filter !== 'done' && <div className="overdue-banner">⚠️ {counts.overdue} overdue</div>}
      <div className="task-list">
        {roots.length === 0 && <Empty icon={filter === 'done' ? '🏁' : '🗺️'} text={filter === 'done' ? 'Nothing finished yet.' : 'No quests here. Add one above!'} />}
        {roots.map((t) => (
          <TaskNode key={t.id} task={t} depth={0} onEdit={setEditing} />
        ))}
        {filter === 'active' && tucked > 0 && (
          <button className="tucked-hint" onClick={() => setFilter('upcoming')}>
            🔁 {tucked} repeating {tucked === 1 ? 'quest' : 'quests'} tucked away until {tucked === 1 ? "it's" : "they're"} close · see Upcoming
          </button>
        )}
      </div>
      {editing && <TaskEditor id={editing} onClose={() => setEditing(null)} onOpen={setEditing} />}
    </div>
  );
}

function TaskNode({ task, depth, onEdit }: { task: Task; depth: number; onEdit: (id: string) => void }) {
  const all = useStore((s) => s.tasks);
  const { toggleTask, updateTask, addTask } = useStore.getState();
  const kids = all.filter((t) => t.parentId === task.id).sort((a, b) => a.createdAt - b.createdAt);
  const [adding, setAdding] = useState(false);
  const [sub, setSub] = useState('');
  const [pop, setPop] = useState(false);
  const overdue = !task.done && task.due !== undefined && task.due < Date.now();
  const doneKids = kids.filter((k) => k.done).length;

  const check = () => {
    if (!task.done) {
      setPop(true);
      haptic.good();
      setTimeout(() => setPop(false), 600);
    }
    toggleTask(task.id);
  };
  const addSub = () => {
    if (sub.trim()) {
      addTask(sub, task.id);
      setSub('');
      haptic.tap();
    } else setAdding(false);
  };

  return (
    <div className={`task-node depth-${Math.min(depth, 3)}`}>
      <div className={`task-row ${task.done ? 'done' : ''} ${overdue ? 'overdue' : ''}`}>
        <button className={`check ${task.done ? 'on' : ''} ${pop ? 'pop' : ''} ${task.difficulty}`} onClick={check} aria-label="complete">
          {task.done ? '✓' : ''}
        </button>
        <div className="task-main" onClick={() => onEdit(task.id)}>
          <div className="task-title">{task.title}</div>
          <div className="task-meta">
            {task.due !== undefined && <span className={`pill ${overdue ? 'red' : ''}`}>📅 {fmtDate(task.due)} {fmtTime(task.due)}</span>}
            {task.repeat && !task.parentId && <span className="pill purple">🔁 {repeatLabel(task.repeat)}</span>}
            {task.remindAt !== undefined && !task.done && <span className="pill">🔔</span>}
            {!task.parentId && <span className="pill dim">{DIFF_LABEL[task.difficulty]}</span>}
            {kids.length > 0 && (
              <span className="pill dim">
                {doneKids}/{kids.length} subtasks
              </span>
            )}
            {task.notes && <span className="pill dim">📝</span>}
          </div>
          {task.epic && !task.parentId && <EpicBar task={task} all={all} />}
        </div>
        {kids.length > 0 && (
          <button className="btn tiny ghost" onClick={() => updateTask(task.id, { collapsed: !task.collapsed })}>
            {task.collapsed ? '▸' : '▾'}
          </button>
        )}
        {!task.done && (
          <button className="btn tiny ghost" onClick={() => (setAdding(true), task.collapsed && updateTask(task.id, { collapsed: false }))} aria-label="add subtask">
            +sub
          </button>
        )}
      </div>
      {!task.collapsed && (
        <div className="task-children">
          {kids.map((k) => (
            <TaskNode key={k.id} task={k} depth={depth + 1} onEdit={onEdit} />
          ))}
          {adding && (
            <div className="sub-add">
              <input
                autoFocus
                value={sub}
                placeholder="Subtask… (enter to add another)"
                onChange={(e) => setSub(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') addSub();
                  if (e.key === 'Escape') setAdding(false);
                }}
                onBlur={() => !sub.trim() && setAdding(false)}
                enterKeyHint="next"
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function EpicBar({ task, all }: { task: Task; all: Task[] }) {
  const ids = subtreeIds(all, task.id);
  ids.delete(task.id);
  const kids = all.filter((x) => ids.has(x.id));
  const done = kids.filter((x) => x.done).length;
  const won = task.epic!.won;
  return (
    <div className="epic-bar">
      <span>{won ? '🏆' : task.epic!.icon}</span>
      <Bar value={won ? 0 : kids.length - done} max={Math.max(1, kids.length)} color="#ef4444" height={6} />
      <span className="muted">{won ? 'Defeated' : `${done}/${kids.length}`}</span>
    </div>
  );
}

function TaskEditor({ id, onClose, onOpen }: { id: string; onClose: () => void; onOpen: (id: string) => void }) {
  const t = useStore((s) => s.tasks.find((x) => x.id === id));
  const all = useStore((s) => s.tasks);
  const { updateTask, deleteTask, addTask, toggleTask, skipOccurrence, makeEpic } = useStore.getState();
  const [sub, setSub] = useState('');
  if (!t) return null;
  const kids = all.filter((x) => x.parentId === t.id);
  const parent = all.find((x) => x.id === t.parentId);
  const remindOpts: { label: string; v: number | undefined }[] = t.due
    ? [
        { label: 'None', v: undefined },
        { label: 'At due', v: t.due },
        { label: '15m before', v: t.due - 15 * MIN },
        { label: '1h before', v: t.due - HOUR },
        { label: '1 day before', v: t.due - DAY },
      ]
    : [{ label: 'None', v: undefined }];
  const setDue = (due: number | undefined) => {
    const shift = t.due && t.remindAt && due ? due - t.due : 0;
    updateTask(t.id, { due, remindAt: due ? (t.remindAt ? t.remindAt + shift : due - 15 * MIN) : t.remindAt });
  };
  const quickDue = [
    { label: 'Today', v: startOfDay() + (18 * 60) * MIN },
    { label: 'Tonight', v: startOfDay() + 21 * HOUR },
    { label: 'Tomorrow', v: addDays(startOfDay(), 1) + 9 * HOUR },
    { label: 'Next week', v: addDays(startOfDay(), 7) + 9 * HOUR },
  ];

  return (
    <Sheet open onClose={onClose} title={parent ? `Subtask of “${parent.title}”` : 'Quest details'}>
      <textarea className="title-input" value={t.title} onChange={(e) => updateTask(t.id, { title: e.target.value })} rows={2} />
      {!t.parentId && (
        <Chips
          options={(Object.keys(DIFF_LABEL) as Difficulty[]).map((d) => ({ value: d, label: `${DIFF_LABEL[d]} ${DIFFICULTY_XP[d]}xp` }))}
          value={t.difficulty}
          onChange={(difficulty) => updateTask(t.id, { difficulty })}
        />
      )}
      {!t.parentId && <StatPick value={t.stat} auto={guessStat(t.title, 'INT')} onChange={(stat) => updateTask(t.id, { stat })} />}
      <h3>Deadline</h3>
      <div className="chips">
        {quickDue.map((q) => (
          <button key={q.label} className="chip" onClick={() => setDue(q.v)}>
            {q.label}
          </button>
        ))}
        {t.due && (
          <button className="chip" onClick={() => updateTask(t.id, { due: undefined, remindAt: undefined })}>
            ✕ Clear
          </button>
        )}
      </div>
      <DateTimeField value={t.due} onChange={setDue} placeholder="Pick a deadline" title="⏳ Deadline" />
      <h3>Reminder</h3>
      <div className="chips">
        {remindOpts.map((o) => (
          <button key={o.label} className={`chip ${t.remindAt === o.v ? 'on' : ''}`} onClick={() => updateTask(t.id, { remindAt: o.v })}>
            {o.label}
          </button>
        ))}
      </div>
      <DateTimeField value={t.remindAt} onChange={(remindAt) => updateTask(t.id, { remindAt })} placeholder="Pick a reminder time" title="🔔 Reminder" />
      {t.remindAt && <div className="small muted">🔔 {fmtDateTime(t.remindAt)}</div>}
      {!t.parentId && (
        <RepeatEditor
          task={t}
          onChange={(repeat) => updateTask(t.id, repeat && !t.due ? { repeat, due: firstOccurrence(repeat, 23 * 60 + 59) } : { repeat })}
          onSkip={() => skipOccurrence(t.id)}
          onShow={(showBefore) => updateTask(t.id, { showBefore })}
        />
      )}
      <h3>Notes</h3>
      <textarea value={t.notes ?? ''} placeholder="Details…" onChange={(e) => updateTask(t.id, { notes: e.target.value })} rows={3} />
      <h3>Subtasks</h3>
      {kids.map((k) => (
        <div key={k.id} className="history-row">
          <button className={`check small ${k.done ? 'on' : ''}`} onClick={() => toggleTask(k.id)}>
            {k.done ? '✓' : ''}
          </button>
          <span className={`grow ${k.done ? 'strike' : ''}`} onClick={() => onOpen(k.id)}>
            {k.title}
          </span>
          <button className="btn tiny ghost" onClick={() => confirm(`Delete “${k.title}”?`) && deleteTask(k.id)}>
            ✕
          </button>
        </div>
      ))}
      <div className="row gap">
        <input
          className="grow"
          value={sub}
          placeholder="Add subtask"
          onChange={(e) => setSub(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && sub.trim() && (addTask(sub, t.id), setSub(''))}
        />
        <button className="btn" disabled={!sub.trim()} onClick={() => (addTask(sub, t.id), setSub(''))}>
          Add
        </button>
      </div>
      {!t.parentId && !t.repeat && (
        <div className="npc-offer" style={t.epic ? { borderColor: '#ef444488' } : undefined}>
          {t.epic ? (
            <>
              <b>
                {t.epic.icon} {t.epic.name}
              </b>
              <div className="small muted">
                {t.epic.won
                  ? 'Defeated! Its trophy is in your homestead.'
                  : `Every subtask you finish is a hit. Finish this quest to defeat it: a guaranteed Epic item (${Math.round(epicReward(Math.max(EPIC_MIN_SUBTASKS, kids.length), t.difficulty, 1).jackpot * 100)}% chance of a unique or legendary instead), 🪵 ${epicReward(Math.max(EPIC_MIN_SUBTASKS, kids.length), t.difficulty, 1).timber} Timber and a trophy. More subtasks and higher difficulty = bigger rewards.`}
              </div>
              {!t.epic.won && (
                <button className="btn tiny ghost" onClick={() => makeEpic(t.id, false)}>
                  Make it a normal quest again
                </button>
              )}
            </>
          ) : (
            <>
              <div className="small">
                <b>⚔️ Epic Quest</b>: turn this into a boss fight. Each subtask is a hit, and beating it gives a good item, 🪵 Timber for your homestead and a trophy.
              </div>
              <button className="btn" disabled={kids.length < EPIC_MIN_SUBTASKS} onClick={() => (haptic.good(), makeEpic(t.id, true))}>
                {kids.length < EPIC_MIN_SUBTASKS ? `Needs ${EPIC_MIN_SUBTASKS}+ subtasks (${kids.length} so far)` : '⚔️ Make it an Epic Quest'}
              </button>
            </>
          )}
        </div>
      )}
      <div className="row gap" style={{ marginTop: 16 }}>
        {parent && (
          <button className="btn ghost" onClick={() => onOpen(parent.id)}>
            ↑ Parent
          </button>
        )}
        <button
          className="btn ghost danger-text grow"
          onClick={() => {
            if (confirm('Delete this task and its subtasks?')) {
              deleteTask(t.id);
              onClose();
            }
          }}
        >
          Delete
        </button>
        <button className="btn primary grow" onClick={onClose}>
          Done
        </button>
      </div>
    </Sheet>
  );
}

const UNITS: { value: Repeat['unit']; label: string }[] = [
  { value: 'day', label: 'days' },
  { value: 'week', label: 'weeks' },
  { value: 'month', label: 'months' },
  { value: 'year', label: 'years' },
];
const PRESETS: { label: string; r: Repeat | undefined }[] = [
  { label: 'Never', r: undefined },
  { label: 'Daily', r: { unit: 'day', every: 1 } },
  { label: 'Weekdays', r: { unit: 'week', every: 1, weekdays: [1, 2, 3, 4, 5] } },
  { label: 'Weekly', r: { unit: 'week', every: 1 } },
  { label: 'Monthly', r: { unit: 'month', every: 1 } },
  { label: 'Yearly', r: { unit: 'year', every: 1 } },
];
const WD = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

const SHOW_OPTS = [
  { label: 'On the day', v: 0 },
  { label: '1 day before', v: 1 },
  { label: '3 days before', v: 3 },
  { label: '1 week before', v: 7 },
  { label: 'Always', v: -1 },
];

function RepeatEditor({ task, onChange, onSkip, onShow }: { task: Task; onChange: (r: Repeat | undefined) => void; onSkip: () => void; onShow: (v: number) => void }) {
  const r = task.repeat;
  const same = (a?: Repeat, b?: Repeat) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
  const isPreset = PRESETS.some((p) => same(p.r, r));
  const toggleWd = (d: number) => {
    const cur = r?.weekdays ?? (task.due ? [new Date(task.due).getDay()] : []);
    const next = cur.includes(d) ? cur.filter((x) => x !== d) : [...cur, d].sort();
    onChange(next.length ? { unit: 'week', every: 1, weekdays: next } : { unit: 'week', every: r?.every ?? 1 });
  };
  return (
    <>
      <h3>Repeat</h3>
      <div className="chips">
        {PRESETS.map((p) => (
          <button key={p.label} className={`chip ${same(p.r, r) ? 'on' : ''}`} onClick={() => onChange(p.r)}>
            {p.label}
          </button>
        ))}
        <button className={`chip ${r && !isPreset ? 'on' : ''}`} onClick={() => onChange(r && !isPreset ? r : { unit: 'day', every: 2 })}>
          Custom
        </button>
      </div>
      {r && (
        <>
          <div className="row gap">
            <span className="muted">Every</span>
            <input
              type="number"
              inputMode="numeric"
              style={{ width: 70 }}
              value={r.weekdays?.length ? 1 : r.every}
              disabled={!!r.weekdays?.length}
              onChange={(e) => onChange({ ...r, every: Math.max(1, Number(e.target.value) || 1) })}
            />
            <select value={r.unit} onChange={(e) => onChange({ unit: e.target.value as Repeat['unit'], every: r.every })}>
              {UNITS.map((u) => (
                <option key={u.value} value={u.value}>
                  {u.label}
                </option>
              ))}
            </select>
          </div>
          {r.unit === 'week' && (
            <div className="chips">
              {WD.map((d, i) => (
                <button key={i} className={`chip round ${r.weekdays?.includes(i) ? 'on' : ''}`} onClick={() => toggleWd(i)}>
                  {d}
                </button>
              ))}
            </div>
          )}
          <div className="row between">
            <span className="small muted">
              🔁 {repeatLabel(r)}
              {task.due ? ` · after this: ${fmtDate(nextOccurrence(r, task.due))}` : ''}
            </span>
            {task.due && (
              <button className="btn tiny ghost" onClick={onSkip}>
                ⏭ Skip this one
              </button>
            )}
          </div>
          <div className="small muted">Checking it off creates the next one automatically, including its subtasks.</div>
          <h3>Show in Active list</h3>
          <div className="chips">
            {SHOW_OPTS.map((o) => (
              <button key={o.v} className={`chip ${(task.showBefore ?? SHOW_BEFORE_DEFAULT) === o.v ? 'on' : ''}`} onClick={() => onShow(o.v)}>
                {o.label}
              </button>
            ))}
          </div>
          <div className="small muted">Until then it waits in Upcoming and on the calendar.</div>
        </>
      )}
    </>
  );
}
