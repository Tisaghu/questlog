// Your Journey: how much of the world you have seen and collected, all in one place.
import { useStore } from '../store';
import { ACHIEVEMENTS, BOSSES } from '../game';
import { ZONES, unlocked } from '../world';
import { TOWNS } from '../town';
import { CHRONICLE_TOTAL, chronicleCount } from '../chronicle';
import { UNIQUE_COUNT, LOOT_COUNT, lootFound, uniquesFound } from '../codex';
import { SPECIES, ZONE_PETS } from '../pets';
import { BEASTS, BEAST_STEPS } from '../bestiary';
import { Bar } from './ui';

export function JourneyCard() {
  const s = useStore();
  const h = s.hero;
  const petKinds = new Set((h.pets ?? []).map((p) => p.sp)).size;
  const seen = BEASTS.filter((b) => (h.bestiary?.[b.name] ?? 0) >= BEAST_STEPS[0]).length;
  const towns = TOWNS.reduce((n, t) => n + Math.min(h.story?.[t.zone] ?? 0, t.story.length), 0);
  const townsMax = TOWNS.reduce((n, t) => n + t.story.length, 0);
  const rows: [string, string, number, number][] = [
    ['🗺️', 'Lands discovered', unlocked(h.level).length, ZONES.length],
    ['👹', 'Story bosses defeated', Math.min(h.bossIndex, BOSSES.length), BOSSES.length],
    ['📜', 'Chronicle pages', chronicleCount(h), CHRONICLE_TOTAL],
    ['🏘️', 'Town story quests', towns, townsMax],
    ['★', 'Uniques found', uniquesFound(h), UNIQUE_COUNT],
    ['🎁', 'Boss loot found', lootFound(h), LOOT_COUNT],
    ['🐾', 'Pet species', petKinds, SPECIES.length + ZONE_PETS.length],
    ['📖', 'Monsters in the bestiary', seen, BEASTS.length],
    ['🏆', 'Achievements', Object.keys(s.achievements).length, ACHIEVEMENTS.length],
  ];
  const pct = Math.round((rows.reduce((a, r) => a + Math.min(1, r[2] / r[3]), 0) / rows.length) * 100);
  return (
    <div className="card journey-card">
      <div className="row between">
        <h3>🧭 Your Journey</h3>
        <span className="pill">{pct}% explored</span>
      </div>
      <div className="journey-rows">
        {rows.map(([icon, label, have, need]) => (
          <div key={label} className="journey-row">
            <span className="journey-ico">{icon}</span>
            <div className="grow">
              <div className="row between small">
                <span>{label}</span>
                <b>
                  {have}/{need}
                </b>
              </div>
              <Bar value={have} max={need} color={have >= need ? 'linear-gradient(90deg,#fbbf24,#fde68a)' : 'linear-gradient(90deg,#8b5cf6,#38bdf8)'} height={5} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
