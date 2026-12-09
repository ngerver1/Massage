import { describe, expect, it } from 'vitest';
import { POINTS } from '../body/art';
import { formatHash, parseHash } from '../hashState';
import { MUSCLES } from './muscles';
import { MAX_TARGETS, coveredPointIds, rankMusclesForPoint } from './ranking';

describe('rankMusclesForPoint', () => {
  it('ranks main referrers before spillover, numbered 1..n, at most four', () => {
    for (const p of POINTS) {
      const ranked = rankMusclesForPoint(p.id);
      expect(ranked.length).toBeLessThanOrEqual(MAX_TARGETS);
      expect(ranked.map((r) => r.rank)).toEqual(ranked.map((_, i) => i + 1));
      const firstSpill = ranked.findIndex((r) => r.strength === 'spillover');
      if (firstSpill >= 0) expect(ranked.slice(firstSpill).every((r) => r.strength === 'spillover')).toBe(true);
    }
  });

  it('only returns muscles that list the point in refersTo', () => {
    for (const p of POINTS) {
      for (const r of rankMusclesForPoint(p.id)) {
        expect(r.muscle.refersTo.some((x) => x.pointId === p.id), `${p.id} ${r.muscle.id}`).toBe(true);
      }
    }
  });

  it('puts scalenes among the muscles for pain between the shoulder blades', () => {
    expect(rankMusclesForPoint('between-blades').map((r) => r.muscle.id)).toContain('scalenes');
  });

  it('covers every point some muscle refers to, and nothing else', () => {
    const covered = coveredPointIds();
    const expected = new Set(MUSCLES.flatMap((m) => m.refersTo.map((r) => r.pointId)));
    expect([...covered].sort()).toEqual([...expected].sort());
    for (const id of covered) expect(rankMusclesForPoint(id).length).toBeGreaterThan(0);
  });
});

describe('URL hash', () => {
  it('round-trips a point and a muscle', () => {
    const sel = { pointId: 'lower-back-spine', muscleId: 'quadratus-lumborum' };
    expect(formatHash(sel)).toBe('#/point/lower-back-spine/muscle/quadratus-lumborum');
    expect(parseHash(formatHash(sel))).toEqual(sel);
  });

  it('handles empty and partial hashes', () => {
    expect(parseHash('')).toEqual({ pointId: null, muscleId: null });
    expect(parseHash('#/muscle/scalenes')).toEqual({ pointId: null, muscleId: 'scalenes' });
    expect(formatHash({ pointId: null, muscleId: null })).toBe('');
  });
});
