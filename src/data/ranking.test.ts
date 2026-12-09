import { describe, expect, it } from 'vitest';
import { REGIONS } from '../body/art';
import { formatHash, parseHash } from '../hashState';
import { MUSCLES } from './muscles';
import { MAX_MUSCLES, coveredRegionIds, rankMuscles } from './ranking';


describe('rankMuscles (SPEC D21)', () => {
  it('numbers likely muscles 1..n, at most five, each muscle once', () => {
    for (const r of REGIONS) {
      const list = rankMuscles(r.id);
      expect(list.length).toBeLessThanOrEqual(MAX_MUSCLES);
      expect(list.map((s) => s.rank)).toEqual(list.map((_, i) => i + 1));
      expect(new Set(list.map((s) => s.muscle.id)).size).toBe(list.length);
    }
  });

  it('puts direct likely muscles (refers, pulls) first, and only shared neighbours before spillover', () => {
    for (const r of REGIONS) {
      const list = rankMuscles(r.id);
      let seenLater = false;
      for (const s of list) {
        if (s.reason === 'refers' || s.reason === 'pulls') expect(seenLater, `${r.id}: ${s.muscle.id}`).toBe(false);
        else seenLater = true;
      }
      const lastSpill = list.map((s) => s.reason).lastIndexOf('spillover');
      list.forEach((s, i) => {
        if (s.reason === 'worksWith' && i < lastSpill) expect(s.worksWithIds!.length, `${r.id}: ${s.muscle.id}`).toBeGreaterThan(1);
      });
    }
  });

  it('justifies every likely muscle from the data', () => {
    for (const r of REGIONS) {
      const list = rankMuscles(r.id);
      for (const s of list) {
        if (s.reason === 'worksWith') {
          for (const by of s.worksWithIds!) {
            const source = MUSCLES.find((m) => m.id === by)!;
            expect(source.worksWith.some((w) => w.muscleId === s.muscle.id)).toBe(true);
          }
        } else {
          expect(
            s.muscle.refersTo.some((x) => x.regionId === r.id) || s.muscle.pullsOn.some((x) => x.regionId === r.id),
          ).toBe(true);
        }
      }
    }
  });

  it('puts scalenes first for pain between the shoulder blades', () => {
    expect(rankMuscles('between-blades')[0].muscle.id).toBe('scalenes');
  });

  it('gives every covered region at least one likely muscle', () => {
    for (const id of coveredRegionIds()) expect(rankMuscles(id).length, id).toBeGreaterThan(0);
  });
});

describe('URL hash', () => {
  it('round-trips a region and a muscle', () => {
    const sel = { regionId: 'lower-back-spine', muscleId: 'quadratus-lumborum' };
    expect(formatHash(sel)).toBe('#/region/lower-back-spine/muscle/quadratus-lumborum');
    expect(parseHash(formatHash(sel))).toEqual(sel);
  });

  it('handles empty and partial hashes', () => {
    expect(parseHash('')).toEqual({ regionId: null, muscleId: null });
    expect(parseHash('#/muscle/scalenes')).toEqual({ regionId: null, muscleId: 'scalenes' });
    expect(formatHash({ regionId: null, muscleId: null })).toBe('');
  });
});
