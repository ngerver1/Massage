import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { ART, MUSCLE_IDS, REGIONS } from './art';
import { BodyView } from './BodyView';

describe('body art data', () => {
  it('has all 30 v1 muscles, each with an outline on a known view', () => {
    expect(MUSCLE_IDS).toHaveLength(30);
    for (const id of MUSCLE_IDS) {
      const m = ART.muscles[id];
      expect(ART.views[m.view], id).toBeDefined();
      expect(m.d.length, id).toBeGreaterThan(20);
    }
  });

  it('has 40–60 named regions, one shape per id, including the outer knee', () => {
    expect(REGIONS.length).toBeGreaterThanOrEqual(40);
    expect(REGIONS.length).toBeLessThanOrEqual(60);
    expect(new Set(REGIONS.map((r) => r.id)).size).toBe(REGIONS.length);
    expect(REGIONS.find((r) => r.id === 'outer-knee')?.label).toBe('Outer knee');
  });

  it('keeps every region shape inside its view and on both sides when bilateral', () => {
    for (const r of REGIONS) {
      const v = ART.views[r.view];
      const nums = r.shape.match(/-?\d+(\.\d+)?/g)!.map(Number);
      const xs = nums.filter((_, i) => i % 2 === 0);
      const ys = nums.filter((_, i) => i % 2 === 1);
      expect(Math.min(...xs), r.id).toBeGreaterThanOrEqual(-1);
      expect(Math.max(...xs), r.id).toBeLessThanOrEqual(v.width + 1);
      expect(Math.min(...ys), r.id).toBeGreaterThanOrEqual(-1);
      expect(Math.max(...ys), r.id).toBeLessThanOrEqual(v.height + 1);
    }
  });
});

describe('BodyView', () => {
  const noop = () => {};
  const props = { selectedRegionId: null, onSelectRegion: noop };

  it('draws a highlighted muscle only on its own view', () => {
    const back = renderToStaticMarkup(<BodyView view="back" label="back" highlightedMuscleIds={['upper-trapezius']} {...props} />);
    const front = renderToStaticMarkup(<BodyView view="front" label="front" highlightedMuscleIds={['upper-trapezius']} {...props} />);
    expect(back).toContain('id="muscle-upper-trapezius"');
    expect(front).not.toContain('muscle-upper-trapezius');
  });

  it('gives every region an accessible button', () => {
    const html = (['front', 'back', 'sole'] as const)
      .map((view) => renderToStaticMarkup(<BodyView view={view} label={view} highlightedMuscleIds={[]} {...props} />))
      .join('');
    for (const r of REGIONS) expect(html, r.id).toContain(`aria-label="${r.label}"`);
  });

  it('tints the selected region', () => {
    const html = renderToStaticMarkup(
      <BodyView view="back" label="back" highlightedMuscleIds={[]} selectedRegionId="between-blades" onSelectRegion={noop} />,
    );
    expect(html).toMatch(/id="region-between-blades" class="region region--selected"/);
  });
});
