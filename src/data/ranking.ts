import { MUSCLES } from './muscles';
import type { Muscle } from './schema';

export type RankedMuscle = { muscle: Muscle; rank: number; strength: 'main' | 'spillover' };

export const MAX_TARGETS = 4;

/**
 * Muscles that refer pain to a point, most likely first: main referrers before
 * spillover, then in muscles.json order (which follows the SPEC content table).
 */
export function rankMusclesForPoint(pointId: string): RankedMuscle[] {
  const hits: { muscle: Muscle; strength: 'main' | 'spillover'; order: number }[] = [];
  MUSCLES.forEach((muscle, order) => {
    const ref = muscle.refersTo.find((r) => r.pointId === pointId);
    if (ref) hits.push({ muscle, strength: ref.strength, order });
  });
  hits.sort((a, b) => (a.strength === b.strength ? a.order - b.order : a.strength === 'main' ? -1 : 1));
  return hits.slice(0, MAX_TARGETS).map((h, i) => ({ muscle: h.muscle, strength: h.strength, rank: i + 1 }));
}

/** Points with at least one muscle that refers pain there. */
export function coveredPointIds(): Set<string> {
  return new Set(MUSCLES.flatMap((m) => m.refersTo.map((r) => r.pointId)));
}
