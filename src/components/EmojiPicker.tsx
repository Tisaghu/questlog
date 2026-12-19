import { useEffect, useMemo, useState } from 'react';
import { haptic } from '../native';
import { Top } from './Pickers';
import { Sheet } from './ui';

type Emo = { e: string; name: string; words: string[] };
type Group = { name: string; icon: string; list: Emo[] };

/** handy ones for deeds, habits and activities, shown first */
const POPULAR =
  '✨ ⭐ 🔥 🎯 ✅ 💪 🏋️ 🏃 🚶 🚴 🏊 🧘 🤸 🧗 🥊 ⚽ 🏀 🎾 ⛳ 🛹 💃 🥾 💧 🥤 ☕ 🍵 🍎 🥗 🥦 🍳 🍽️ 🥪 🍌 💊 🦷 🪥 🚿 🛁 🧴 🪒 💇 🧼 🛏️ 😴 🌙 🌞 ⏰ 🧹 🧺 🧽 🗑️ 🧦 👕 🍴 🛒 🔧 🔨 🚗 ⛽ 📦 📚 📖 ✍️ 📝 🎓 🧠 💡 ♟️ 🧩 🗣️ 🌍 💻 ⌨️ 📧 📞 💬 📅 💼 💰 💳 🧾 🎸 🎹 🎤 🎧 🎵 🎨 🖌️ 📷 🎬 🧶 🪡 🎮 🕹️ 🎲 🃏 📱 📵 📺 🍿 🛋️ 🍺 🍷 🚭 🐕 🐈 🐾 🌱 🪴 🌳 🌸 🌬️ 🧍 🙏 ❤️ 🤗 👨‍👩‍👧 👶 🎁 🏡 🏖️ ✈️'.split(' ');
const ICONS: Record<string, string> = { Popular: '⭐', 'Smileys & Emotion': '😀', 'People & Body': '🧑', 'Animals & Nature': '🐻', 'Food & Drink': '🍎', 'Travel & Places': '✈️', Activities: '⚽', Objects: '💡', Symbols: '❤️', Flags: '🏁' };

const FONT = '24px sans-serif';
/** phones with older emoji fonts draw newer emojis as a box or as several pictures side by side */
function makeCanDraw() {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 32;
  const c = cv.getContext('2d', { willReadFrequently: true });
  if (!c) return () => true;
  c.font = FONT;
  c.textBaseline = 'top';
  const one = c.measureText('😀').width;
  const pixels = (s: string) => {
    c.clearRect(0, 0, 32, 32);
    c.fillText(s, 0, 2);
    return c.getImageData(0, 0, 32, 32).data.join();
  };
  const box = pixels('\u{10FFFD}');
  return (s: string) => c.measureText(s).width < one * 1.5 && pixels(s) !== box;
}

let cache: Promise<Group[]> | undefined;
const load = () =>
  (cache ??= import('../emojis').then(({ EMOJI_GROUPS }) => {
    const canDraw = makeCanDraw();
    const groups = EMOJI_GROUPS.map(([name, rows]) => ({
      name,
      icon: ICONS[name] ?? '•',
      list: rows
        .trim()
        .split('\n')
        .map((r) => r.split('|'))
        .filter(([e, v]) => Number(v) < 12 || canDraw(e))
        .map(([e, , n, w]) => ({ e, name: n, words: `${n} ${w}`.split(/[^a-z0-9]+/) })),
    }));
    const byEmoji = new Map(groups.flatMap((g) => g.list.map((x) => [x.e, x] as const)));
    return [{ name: 'Popular', icon: ICONS.Popular, list: POPULAR.flatMap((e) => byEmoji.get(e) ?? []) }, ...groups];
  }));

/** every typed word must start one of the emoji's words; matches in its own name come first */
function search(groups: Group[], q: string): Emo[] {
  const typed = q.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
  if (!typed.length) return [];
  const score = (x: Emo) => {
    const name = x.name.split(/[^a-z0-9]+/);
    return typed.reduce((n, t) => n + (name.includes(t) ? 0 : name.some((w) => w.startsWith(t)) ? 1 : x.words.includes(t) ? 2 : 3), 0);
  };
  return groups
    .slice(1)
    .flatMap((g) => g.list)
    .filter((x) => typed.every((t) => x.words.some((w) => w.startsWith(t))))
    .map((x) => ({ x, s: score(x) }))
    .sort((a, b) => a.s - b.s)
    .slice(0, 150)
    .map(({ x }) => x);
}

/** an emoji typed or pasted from the keyboard (this is how to get skin tones) */
const typedEmoji = (q: string) => {
  const parts = 'Segmenter' in Intl ? [...new Intl.Segmenter().segment(q.trim())].map((x) => x.segment) : [q.trim()];
  return parts.find((p) => /\p{Extended_Pictographic}|\p{Regional_Indicator}|\u20e3/u.test(p));
};

function EmojiSheet({ value, onPick, onClose }: { value: string; onPick: (e: string) => void; onClose: () => void }) {
  const [groups, setGroups] = useState<Group[]>([]);
  const [tab, setTab] = useState(0);
  const [q, setQ] = useState('');
  useEffect(() => {
    let on = true;
    load().then((g) => on && setGroups(g));
    return () => void (on = false);
  }, []);
  const own = typedEmoji(q);
  const found = useMemo(() => search(groups, q), [groups, q]);
  const list: Emo[] = own ? [{ e: own, name: 'the one you typed', words: [] }] : q.trim() ? found : (groups[tab]?.list ?? []);
  return (
    <Sheet open onClose={onClose} title="Pick a picture">
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="🔍 Search: chess, water, guitar…" aria-label="Search pictures" />
      {!q.trim() && (
        <div className="emoji-tabs">
          {groups.map((g, i) => (
            <button key={g.name} className={i === tab ? 'on' : ''} aria-label={g.name} onClick={() => setTab(i)}>
              {g.icon}
            </button>
          ))}
        </div>
      )}
      <div className="small muted">{q.trim() ? (list.length ? 'Tap one to use it' : groups.length ? 'Nothing found. Try another word.' : '') : groups[tab]?.name}</div>
      <div className="emoji-grid" key={q.trim() ? 'search' : tab}>
        {list.map((x) => (
          <button key={x.e} className={x.e === value ? 'on' : ''} aria-label={x.name} onClick={() => (haptic.tap(), onPick(x.e), onClose())}>
            {x.e}
          </button>
        ))}
      </div>
    </Sheet>
  );
}

/** shows the current emoji; tap to choose from all of them */
export function EmojiButton({ value, onChange }: { value: string; onChange: (e: string) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className="emoji-btn" aria-label="Change picture" onClick={() => (haptic.tap(), setOpen(true))}>
        {value}
      </button>
      {open && (
        <Top>
          <EmojiSheet value={value} onPick={onChange} onClose={() => setOpen(false)} />
        </Top>
      )}
    </>
  );
}

/** a few quick choices, plus a button for all the others */
export function EmojiPick({ quick, value, onChange }: { quick: string[]; value: string; onChange: (e: string) => void }) {
  const [open, setOpen] = useState(false);
  const shown = quick.includes(value) ? quick : [value, ...quick];
  return (
    <div className="emoji-pick">
      {shown.map((e) => (
        <button key={e} className={value === e ? 'on' : ''} onClick={() => onChange(e)}>
          {e}
        </button>
      ))}
      <button className="more" onClick={() => (haptic.tap(), setOpen(true))}>
        🔍 More
      </button>
      {open && (
        <Top>
          <EmojiSheet value={value} onPick={onChange} onClose={() => setOpen(false)} />
        </Top>
      )}
    </div>
  );
}
