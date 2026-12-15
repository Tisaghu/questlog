import { recipeById } from '../crafting';
import { useState } from 'react';
import { useStore } from '../store';
import {
  CLASSES, CLASS_CHANGE_COST, MAX_RANK, ROMAN, classInfo, classSkills, describe, liveBuffs, nextRankAt, skillById, skillIcon, skillName, skillRank,
  type ClassId, type Skill,
} from '../classes';
import type { Hero } from '../types';
import { haptic } from '../native';
import { useNow, Sheet } from './ui';
import { Avatar } from '../art/Avatar';

function fmtLeft(ms: number) {
  const m = Math.ceil(ms / 60000);
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  return h < 24 ? `${h}h ${m % 60}m` : `${Math.floor(h / 24)}d ${h % 24}h`;
}

export function ClassSkillsCard() {
  const hero = useStore((s) => s.hero);
  const [picking, setPicking] = useState(() => import.meta.env.DEV && location.hash.includes('classpick'));
  const [all, setAll] = useState(false);
  const c = classInfo(hero.cls);
  useNow(30_000);
  if (!c)
    return (
      <>
      <div className="card class-cta" onClick={() => setPicking(true)}>
        <div className="class-cta-icons">
          {CLASSES.map((x) => (
            <span key={x.id} className="class-mini">
              <Avatar hero={{ ...hero, cls: x.id }} size={44} />
            </span>
          ))}
        </div>
        <div className="grow">
          <b>Choose your class</b>
          <div className="small muted">Unlock skills that grow stronger and evolve as you level up.</div>
        </div>
        <button className="btn primary">Choose</button>
      </div>
      {picking && <ClassPicker onClose={() => setPicking(false)} />}
      </>
    );
  const buffs = liveBuffs(hero);
  // unlocked skills plus the next one to unlock; the rest wait behind a toggle
  const skills = classSkills(hero.cls);
  const firstLocked = skills.findIndex((sk) => skillRank(sk, hero.level) === 0);
  const cut = firstLocked < 0 ? skills.length : firstLocked + 1;
  const shown = all ? skills : skills.slice(0, cut);
  const later = skills.slice(cut);
  return (
    <div className="card class-card" style={{ ['--c' as string]: c.color }}>
      <div className="row between">
        <div className="row gap">
          <span className="class-icon">{c.icon}</span>
          <div>
            <h3 className="class-name">{c.name}</h3>
            <div className="small muted">
              {c.tagline} · +{1 + Math.floor(hero.level / 10)} {c.stat}
            </div>
          </div>
        </div>
        <button className="btn tiny ghost" onClick={() => setPicking(true)}>
          Change
        </button>
      </div>
      {buffs.length > 0 && (
        <div className="buff-row">
          {buffs.map((b) => {
            const sk = skillById(b.skill);
            const icon = sk ? skillIcon(sk, skillRank(sk, hero.level)) : (recipeById(b.skill.replace('item:', ''))?.emoji ?? '🧪');
            return (
              <span key={b.skill} className="buff-pill">
                {icon} +{b.pct}% {b.stat === 'crit' ? 'crit' : b.stat.toUpperCase()} ·{' '}
                {b.until ? fmtLeft(b.until - Date.now()) + ' left' : `${b.charges} left`}
              </span>
            );
          })}
        </div>
      )}
      <div className="skill-list">
        {shown.map((sk) => (
          <SkillRow key={sk.id} sk={sk} hero={hero} />
        ))}
      </div>
      {later.length > 0 && (
        <button className="info-toggle" onClick={() => setAll(!all)}>
          {all ? '▴ Hide locked skills' : `🔒 ${later.length} more skill${later.length > 1 ? 's' : ''} unlock at level ${later.map((x) => x.unlock).join(', ')} ▾`}
        </button>
      )}
      {picking && <ClassPicker onClose={() => setPicking(false)} />}
    </div>
  );
}

function SkillRow({ sk, hero }: { sk: Skill; hero: Hero }) {
  const r = skillRank(sk, hero.level);
  const locked = r === 0;
  const shownRank = Math.max(1, r);
  const e = sk.effect(shownRank, Math.max(hero.level, sk.unlock));
  const next = nextRankAt(sk, hero.level);
  const ready = hero.cooldowns?.[sk.id] ?? 0;
  const cooling = ready > Date.now();
  const nextForm = r < 4 ? 4 : r < 8 ? 8 : 0;
  return (
    <div className={`skill-row ${locked ? 'locked' : ''} ${sk.kind}`}>
      <div className="skill-icon">{locked ? '🔒' : skillIcon(sk, r)}</div>
      <div className="grow">
        <div className="skill-name">
          {skillName(sk, shownRank)}
          {!locked && <span className="skill-rank">{ROMAN[r]}</span>}
          <span className="skill-kind">{sk.kind === 'active' ? 'ACTIVE' : 'PASSIVE'}</span>
        </div>
        <div className="small">{describe(e)}</div>
        <div className="small muted">
          {locked
            ? `Unlocks at level ${sk.unlock}`
            : r >= MAX_RANK
              ? '★ Max rank'
              : `Rank ${r + 1} at level ${next}${nextForm ? ` · evolves into ${sk.names[nextForm === 4 ? 1 : 2]} at rank ${nextForm}` : ''}`}
          {sk.kind === 'active' && !locked && ` · ${sk.cooldownH}h cooldown`}
        </div>
      </div>
      {sk.kind === 'active' && !locked && (
        <button
          className={`btn tiny ${cooling ? 'ghost' : 'primary'} skill-use`}
          disabled={cooling}
          onClick={() => {
            haptic.heavy();
            useStore.getState().useSkill(sk.id);
          }}
        >
          {cooling ? fmtLeft(ready - Date.now()) : 'Use'}
        </button>
      )}
    </div>
  );
}

function ClassPicker({ onClose }: { onClose: () => void }) {
  const hero = useStore((s) => s.hero);
  const [sel, setSel] = useState<ClassId>(hero.cls ?? 'warrior');
  const c = classInfo(sel)!;
  const cost = hero.cls ? CLASS_CHANGE_COST : 0;
  return (
    <Sheet open onClose={onClose} title={hero.cls ? 'Change class' : 'Choose your class'}>
      <div className="class-grid">
        {CLASSES.map((x) => (
          <button key={x.id} className={`class-opt ${sel === x.id ? 'on' : ''}`} style={{ ['--c' as string]: x.color }} onClick={() => setSel(x.id)}>
            <span className="class-icon">
              <Avatar hero={{ ...hero, cls: x.id }} size={72} />
            </span>
            <b>{x.name}</b>
            <span className="small muted">{x.stat}</span>
          </button>
        ))}
      </div>
      <div className="card" style={{ ['--c' as string]: c.color }}>
        <b>
          {c.icon} {c.name}: {c.tagline}
        </b>
        <div className="small muted" style={{ margin: '4px 0 8px' }}>
          {c.playstyle}
        </div>
        {classSkills(sel).map((sk) => {
          const r = skillRank(sk, hero.level);
          return (
            <div key={sk.id} className="skill-preview">
              <span>{skillIcon(sk, Math.max(1, r))}</span>
              <span className="grow">
                <b>{skillName(sk, Math.max(1, r))}</b> <span className="small muted">· lvl {sk.unlock}</span>
                <div className="small">{describe(sk.effect(Math.max(1, r), Math.max(hero.level, sk.unlock)))}</div>
              </span>
            </div>
          );
        })}
      </div>
      <button
        className="btn big primary"
        disabled={hero.cls === sel || hero.gold < cost}
        onClick={() => {
          haptic.good();
          useStore.getState().chooseClass(sel);
          onClose();
        }}
      >
        {hero.cls === sel ? 'Your current class' : `Become a ${c.name}${cost ? ` (${cost} 🪙)` : ''}`}
      </button>
      {hero.cls && <div className="small muted center">Changing class resets skill cooldowns and buffs. Your level and gear stay.</div>}
    </Sheet>
  );
}
