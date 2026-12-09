import { describe, expect, it } from 'vitest';
import { ART, REGIONS } from '../body/art';
import musclesJson from './muscles.json';
import { validateMuscles } from './validate';

const refs = { artMuscleIds: Object.keys(ART.muscles), regionIds: REGIONS.map((r) => r.id) };

// A minimal valid muscle; each bad fixture below breaks one rule.
const good = () => ({
  id: 'rhomboids',
  name: 'Rhomboids',
  plainName: 'Between the shoulder blades',
  findIt: 'Beside the spine.',
  massage: { tool: 'ball', cue: 'Lean on a ball.', duration: '30 seconds' },
  stretch: { name: 'Reach', cue: 'Reach forwards.', hold: '15 seconds' },
  gentleOnly: false,
  refersTo: [{ regionId: 'between-blades', strength: 'main' }],
  pullsOn: [] as { regionId: string; via: string }[],
  worksWith: [] as { muscleId: string; note: string }[],
  sources: [{ title: 'A page', url: 'https://example.org/page' }],
});

const errorsFor = (data: unknown) => validateMuscles(data, refs);

describe('muscles.json', () => {
  it('passes validation', () => {
    expect(errorsFor(musclesJson)).toEqual([]);
  });

  it('has the 11 milestone 2 muscles', () => {
    expect((musclesJson as { id: string }[]).map((m) => m.id).sort()).toEqual(
      [
        'iliopsoas', 'levator-scapulae', 'lumbar-erector-spinae', 'quadratus-lumborum', 'rhomboids',
        'scalenes', 'splenius-cervicis', 'suboccipitals', 'thoracic-erector-spinae', 'upper-trapezius',
        'gluteus-medius',
      ].sort(),
    );
  });

  it('keeps the gentle-only flag on scalenes and iliopsoas', () => {
    const gentle = (musclesJson as { id: string; gentleOnly: boolean }[]).filter((m) => m.gentleOnly).map((m) => m.id);
    expect(gentle).toEqual(expect.arrayContaining(['scalenes', 'iliopsoas']));
  });

  it('covers the three milestone 2 areas', () => {
    const referred = new Set((musclesJson as { refersTo: { regionId: string }[] }[]).flatMap((m) => m.refersTo.map((r) => r.regionId)));
    for (const id of ['lower-back-spine', 'between-blades', 'back-neck']) expect(referred.has(id), id).toBe(true);
  });
});

describe('validateMuscles rejects bad data', () => {
  it('accepts the good fixture', () => {
    expect(errorsFor([good()])).toEqual([]);
  });

  const cases: [string, () => unknown[], RegExp][] = [
    ['no sources', () => [{ ...good(), sources: [] }], /at least one source/],
    ['source without a title', () => [{ ...good(), sources: [{ title: ' ', url: 'https://example.org' }] }], /title/],
    ['source without https', () => [{ ...good(), sources: [{ title: 'A', url: 'http://example.org' }] }], /https/],
    ['source with no URL', () => [{ ...good(), sources: [{ title: 'A', url: '' }] }], /sources/],
    ['muscle not in art.json', () => [{ ...good(), id: 'made-up-muscle' }], /no shape in art\.json/],
    ['unknown region', () => [{ ...good(), refersTo: [{ regionId: 'elbow-nowhere', strength: 'main' }] }], /unknown region/],
    ['unknown pullsOn region', () => [{ ...good(), pullsOn: [{ regionId: 'nowhere', via: 'a band' }] }], /pullsOn unknown region/],
    ['unknown worksWith muscle', () => [{ ...good(), worksWith: [{ muscleId: 'scalenes', note: 'n' }] }], /does not exist/],
    ['duplicate ids', () => [good(), good()], /duplicate muscle id/],
    ['bad massage tool', () => [{ ...good(), massage: { tool: 'elbow', cue: 'c', duration: 'd' } }], /massage\.tool/],
    ['missing field', () => [{ ...good(), findIt: undefined }], /findIt/],
  ];

  for (const [label, make, pattern] of cases) {
    it(label, () => {
      const errors = errorsFor(make());
      expect(errors.length, label).toBeGreaterThan(0);
      expect(errors.join('\n')).toMatch(pattern);
    });
  }
});
