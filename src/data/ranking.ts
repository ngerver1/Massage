import { MUSCLES, muscleById } from './muscles';
import type { Muscle } from './schema';

export type LinkReason = 'refers' | 'pulls' | 'spillover' | 'worksWith';

export type RankedMuscle = {
  muscle: Muscle;
  rank: number;
  reason: LinkReason;
  /** For "pulls on": the band or tendon it pulls through. */
  via?: string;
  /** For "works with": the likely muscles it works with. */
  worksWithIds?: string[];
};

export const MAX_MUSCLES = 5;

/**
 * One ranked likely muscle list for a region (SPEC D21): main referrers and "pulls on"
 * first, then spillover referrers, then "works with" neighbours of those likely muscles,
 * moved up when several likely muscles share them. Ties keep muscles.json order.
 * (Muscles that helped before go first once history arrives in milestone 5.)
 */
export function rankMuscles(regionId: string): RankedMuscle[] {
  const order = new Map(MUSCLES.map((m, i) => [m.id, i]));
  const first: RankedMuscle[] = [];
  const second: RankedMuscle[] = [];
  for (const muscle of MUSCLES) {
    const ref = muscle.refersTo.find((r) => r.regionId === regionId);
    const pull = muscle.pullsOn.find((p) => p.regionId === regionId);
    if (ref?.strength === 'main') first.push({ muscle, rank: 0, reason: 'refers' });
    else if (pull) first.push({ muscle, rank: 0, reason: 'pulls', via: pull.via });
    else if (ref) second.push({ muscle, rank: 0, reason: 'spillover' });
  }
  const direct = [...first, ...second];
  const directIds = new Set(direct.map((s) => s.muscle.id));

  const neighbours = new Map<string, string[]>();
  for (const s of direct) {
    for (const w of s.muscle.worksWith) {
      if (directIds.has(w.muscleId) || !muscleById(w.muscleId)) continue;
      neighbours.set(w.muscleId, [...(neighbours.get(w.muscleId) ?? []), s.muscle.id]);
    }
  }
  const third: RankedMuscle[] = [...neighbours.entries()]
    .sort(([a, x], [b, y]) => y.length - x.length || (order.get(a)! - order.get(b)!))
    .map(([id, by]) => ({ muscle: muscleById(id)!, rank: 0, reason: 'worksWith', worksWithIds: by }));

  // A neighbour shared by several likely muscles moves up past single spillover referrers.
  const sharedNeighbours = third.filter((s) => (s.worksWithIds?.length ?? 0) > 1);
  const otherNeighbours = third.filter((s) => (s.worksWithIds?.length ?? 0) <= 1);
  const list = [...first, ...sharedNeighbours, ...second, ...otherNeighbours];
  return list.slice(0, MAX_MUSCLES).map((s, i) => ({ ...s, rank: i + 1 }));
}

/** Regions with at least one direct likely muscle (refers to or pulls on). */
export function coveredRegionIds(): Set<string> {
  return new Set(MUSCLES.flatMap((m) => [...m.refersTo, ...m.pullsOn].map((r) => r.regionId)));
}
