// The Pets page: your companion up close, how it evolves, what it can do, the rest of your pets and eggs.
import { useState } from 'react';
import { useStore } from '../store';
import {
  AB_ICON, EGG, EVOLVE_AT, MAX_STARS, PET_MAX, STAR_PCT, abilityText, mergedStars, petBonusText, petDuplicates, petForm, petStage, petTotalXp, petXpToNext,
  speciesAbilities, speciesById, type Pet,
} from '../pets';
import { RECIPES, canAfford, recipeCost } from '../crafting';
import { currentZone } from '../world';
import { haptic } from '../native';
import { PetArt } from '../art/pets';
import { PetIcon } from '../art/CreatureIcon';
import { EggArt } from '../art/EggArt';
import { CostView } from '../art/MatArt';
import { Bar, Empty, Info, Sheet } from './ui';

const Stars = ({ n = 0 }: { n?: number }) => (n ? <span className="pet-stars" aria-label={`${n} stars`}>{'★'.repeat(n)}</span> : null);
const mergeable = (pets: Pet[], p: Pet) => petDuplicates(pets, p).length > 0 && (p.stars ?? 0) < MAX_STARS;

export function PetsScreen() {
  const hero = useStore((s) => s.hero);
  const pets = hero.pets ?? [];
  const eggs = hero.eggs ?? [];
  const active = pets.find((p) => p.uid === hero.pet);
  const others = pets.filter((p) => p.uid !== hero.pet).sort((a, b) => b.level - a.level || (b.stars ?? 0) - (a.stars ?? 0));
  const [open, setOpen] = useState<string | null>(null);
  const shown = pets.find((p) => p.uid === open);
  if (!pets.length && !eggs.length)
    return (
      <div className="screen">
        <div className="card">
          <h3>🐾 Pets</h3>
          <Empty icon="🥚" text="No pets yet. Eggs come from 7 / 30 / 100-day habit streaks, chests and dungeons, or craft a Mystery Egg.">
            <button className="btn tiny" onClick={() => useStore.getState().setTab('gear')}>
              🧺 Go to crafting
            </button>
          </Empty>
        </div>
      </div>
    );
  return (
    <div className="screen">
      {active && (
        <div className="card">
          <h3>🐾 Your companion</h3>
          <PetDetail p={active} />
        </div>
      )}
      {others.length > 0 && (
        <div className="card">
          <h3>{active ? 'Your other pets' : 'Pick a companion'}</h3>
          {others.map((p) => (
            <button key={p.uid} className="pet-row" style={{ ['--pc' as string]: speciesById(p.sp).color }} onClick={() => (haptic.tap(), setOpen(p.uid))}>
              <span className={`pet-emoji st${petStage(p.level)}`}>
                <PetIcon sp={p.sp} stage={petStage(p.level)} size={56} />
              </span>
              <span className="grow">
                <span className="row between">
                  <b>
                    {p.name} <Stars n={p.stars} />
                  </b>
                  <span className="small muted">Lv {p.level}</span>
                </span>
                <span className="small muted block">
                  {petForm(p)} · {petBonusText(p)}
                </span>
                {mergeable(pets, p) && <span className="small pet-merge-hint block">⭐ You have another: merge them for a star</span>}
              </span>
              <span className="muted">›</span>
            </button>
          ))}
        </div>
      )}
      {eggs.length > 0 && (
        <div className="card">
          <h3>🥚 Eggs</h3>
          {eggs.map((e, i) => (
            <div key={e.uid} className="egg-row">
              <span className={`egg ${i === 0 ? 'warm' : ''}`}>
                <EggArt rarity={e.rarity} size={34} />
              </span>
              <div className="grow">
                <b>{EGG[e.rarity].name}</b>
                {i === 0 ? (
                  <>
                    <Bar value={e.prog} max={EGG[e.rarity].hatch} color={EGG[e.rarity].color} height={6} />
                    <div className="small muted">
                      Incubating: {Math.floor(e.prog)} / {EGG[e.rarity].hatch} XP. Every XP you earn warms it.
                    </div>
                  </>
                ) : (
                  <div className="small muted">Waiting its turn in the incubator</div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
      <Info label="How pets work">
        Your companion earns 30% of your XP, or double that from its favourite stat, and its bonus grows every level. It evolves at levels {EVOLVE_AT.join(', ')}: each new form looks different, strengthens its bonus and unlocks an ability. Only your companion helps you, and you
        can switch any time. Merge two pets of the same species for a star (up to {MAX_STARS}): each star makes the bonus {STAR_PCT}% stronger, and no XP is lost.
      </Info>
      {shown && (
        <Sheet open onClose={() => setOpen(null)} title={`🐾 ${shown.name}`}>
          <PetDetail p={shown} onDone={() => setOpen(null)} />
        </Sheet>
      )}
    </div>
  );
}

function PetDetail({ p, onDone }: { p: Pet; onDone?: () => void }) {
  const hero = useStore((s) => s.hero);
  const { setActivePet, renamePet, mergePet, craft } = useStore.getState();
  const sp = speciesById(p.sp);
  const stage = petStage(p.level);
  const active = hero.pet === p.uid;
  const next = EVOLVE_AT[stage];
  // the best duplicate stays yours if you'd rather keep it: the weakest one is offered first
  const dup = petDuplicates(hero.pets ?? [], p).sort((a, b) => petTotalXp(a) - petTotalXp(b))[0];
  const canMerge = dup && ((p.stars ?? 0) < MAX_STARS || p.level < PET_MAX);
  const treat = RECIPES.find((r) => r.effect.t === 'treat')!;
  const cost = recipeCost(treat, currentZone(hero).id, hero.level);
  const canFeed = canAfford(cost, { gold: hero.gold, shards: hero.shards, mats: hero.mats });
  let toEvolve = 0;
  if (next) {
    for (let l = p.level; l < next; l++) toEvolve += petXpToNext(l);
    toEvolve -= p.xp;
  }
  return (
    <div className="pet-detail" style={{ ['--pc' as string]: sp.color }}>
      <div className="pet-stage">
        <PetArt sp={p.sp} stage={stage} size={170} />
      </div>
      <div className="center">
        <button
          className="pet-name"
          onClick={() => {
            const n = prompt('Name your pet', p.name);
            if (n) renamePet(p.uid, n);
          }}
        >
          {p.name} ✏️
        </button>
        <div>
          <Stars n={p.stars} />
        </div>
        <div className="small muted">
          {petForm(p)} · loves {sp.stat}
        </div>
        <div className="pet-bonus">{petBonusText(p)}</div>
      </div>
      <div className="row between small">
        <b>
          Level {p.level}
          {p.level >= PET_MAX ? ' (max)' : ''}
        </b>
        {p.level < PET_MAX && (
          <span className="muted">
            {Math.floor(p.xp)} / {petXpToNext(p.level)} XP
          </span>
        )}
      </div>
      {p.level < PET_MAX && <Bar value={p.xp} max={petXpToNext(p.level)} color={sp.color} height={8} />}
      {next && (
        <div className="small muted">
          Evolves at level {next}: {Math.ceil(toEvolve).toLocaleString()} pet XP to go
        </div>
      )}

      <div className="pet-forms">
        {sp.stageNames.map((name, i) => (
          <div key={i} className={`pet-form ${i === stage ? 'on' : i > stage ? 'locked' : ''}`}>
            <PetIcon sp={p.sp} stage={i} size={60} />
            <b>{i > stage + 1 ? '???' : name}</b>
            <small>{i ? `Lv ${EVOLVE_AT[i - 1]}` : 'Hatched'}</small>
          </div>
        ))}
      </div>

      {speciesAbilities(p.sp).map((a) => {
        const has = p.level >= a.at;
        return (
          <div key={a.name} className={`pet-ability ${has ? '' : 'locked'}`}>
            <span className="pet-ability-icon">{has ? AB_ICON[a.k] : '🔒'}</span>
            <div className="grow">
              <b>{a.name}</b>
              <div className="small muted">{abilityText(a)}</div>
            </div>
            {!has && <span className="pill dim">Lv {a.at}</span>}
          </div>
        );
      })}

      {!active && (
        <button className="btn big primary" onClick={() => (setActivePet(p.uid), haptic.good(), onDone?.())}>
          🐾 Make {p.name} my companion
        </button>
      )}
      {active && p.level < PET_MAX && (
        <button className="btn pet-treat" disabled={!canFeed} onClick={() => (craft(treat.id), haptic.good())}>
          🍖 Feed a treat (+{treat.effect.t === 'treat' ? treat.effect.xp : 0} pet XP) · <CostView cost={cost} />
        </button>
      )}
      {canMerge && (
        <button
          className="btn"
          onClick={() => {
            const stars = mergedStars(p, dup);
            const gain = stars > (p.stars ?? 0) ? `${p.name} goes to ${stars} star${stars > 1 ? 's' : ''} and gains` : `${p.name} gains`;
            if (!confirm(`Merge ${dup.name} (level ${dup.level} ${petForm(dup)}) into ${p.name}?\n\n${gain} all of its ${Math.floor(petTotalXp(dup)).toLocaleString()} XP. ${dup.name} won't be a separate pet any more.`)) return;
            mergePet(p.uid, dup.uid);
            haptic.good();
          }}
        >
          ⭐ Merge in {dup.name} (Lv {dup.level})
        </button>
      )}
    </div>
  );
}
