import { describe, expect, it } from 'vitest';
import { ART, POINTS, muscleBadgeSpots } from '../body/art';
import { AREAS, MUSCLE_NAMES, areaForPoint } from './areas';

describe('pain areas', () => {
  it('covers the 10 spec areas', () => {
    expect(AREAS).toHaveLength(10);
  });

  it('references only real points, each in at most one area', () => {
    const ids = new Set(POINTS.map((p) => p.id));
    const seen = new Set<string>();
    for (const area of AREAS) {
      for (const id of area.pointIds) {
        expect(ids.has(id), `${area.id}: ${id}`).toBe(true);
        expect(seen.has(id), id).toBe(false);
        seen.add(id);
      }
    }
  });

  it('ranks 2–4 drawn, named muscles per area, 1..n with no gaps', () => {
    for (const area of AREAS) {
      expect(area.targets.length, area.id).toBeGreaterThanOrEqual(2);
      expect(area.targets.length, area.id).toBeLessThanOrEqual(4);
      expect(area.targets.map((t) => t.rank)).toEqual(area.targets.map((_, i) => i + 1));
      for (const t of area.targets) {
        expect(ART.muscles[t.muscleId], t.muscleId).toBeDefined();
        expect(MUSCLE_NAMES[t.muscleId], t.muscleId).toBeDefined();
        expect(muscleBadgeSpots(t.muscleId).length, t.muscleId).toBeGreaterThanOrEqual(1);
      }
    }
  });

  it('maps a tapped point to its area', () => {
    expect(areaForPoint('between-blades')?.targets[0].muscleId).toBe('scalenes');
    expect(areaForPoint('shin')).toBeNull();
  });
});
