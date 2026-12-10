import { muscleById } from './muscles';
import { rankMuscles } from './ranking';
import type { Muscle } from './schema';
import { SYSTEMS, type MuscleSystem } from './systems';

export type Role = 'refers' | 'pulls' | 'spillover' | 'sharesLoad';

export type GroupEntry = { muscle: Muscle; role: Role; via?: string };

/** A system behind the pain, or a likely muscle with no system mapped yet. */
export type Group =
  | { kind: 'system'; id: string; system: MuscleSystem; entries: GroupEntry[] }
  | { kind: 'single'; id: string; entries: [GroupEntry] };

/**
 * What to check for a region, most likely first (SPEC D25). A system counts when at
 * least one member refers pain to (or pulls on) the region; inside it, those members
 * come first in rank order, then the rest "share the load". A likely muscle in no
 * system yet stands on its own. Groups are ordered by their best-ranked muscle, so a
 * strong referrer is never pushed down for lacking a system.
 */
export function groupsForRegion(regionId: string): Group[] {
  const direct = rankMuscles(regionId).filter((r) => r.reason !== 'worksWith');
  const scored: { group: Group; score: number }[] = [];

  for (const system of SYSTEMS) {
    const hits = direct.filter((r) => system.members.includes(r.muscle.id));
    if (!hits.length) continue;
    const entries: GroupEntry[] = hits.map((h) => ({ muscle: h.muscle, role: h.reason as Role, via: h.via }));
    for (const id of system.members) {
      const muscle = muscleById(id);
      if (muscle && !hits.some((h) => h.muscle.id === id)) entries.push({ muscle, role: 'sharesLoad' });
    }
    scored.push({ group: { kind: 'system', id: system.id, system, entries }, score: Math.min(...hits.map((h) => h.rank)) });
  }

  const inSystem = new Set(SYSTEMS.flatMap((s) => s.members));
  for (const r of direct) {
    if (inSystem.has(r.muscle.id)) continue;
    scored.push({
      group: { kind: 'single', id: r.muscle.id, entries: [{ muscle: r.muscle, role: r.reason as Role, via: r.via }] },
      score: r.rank,
    });
  }

  return scored
    .sort((a, b) => a.score - b.score || b.group.entries.length - a.group.entries.length)
    .map((s) => s.group);
}
