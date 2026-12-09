import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { ART, MUSCLE_IDS, POINTS, nearestPoint } from './art';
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

  it('has about 50 named pain points with unique ids', () => {
    expect(POINTS.length).toBeGreaterThanOrEqual(50);
    expect(new Set(POINTS.map((p) => p.id)).size).toBe(POINTS.length);
  });

  it('places every point spot inside its view', () => {
    for (const p of POINTS) {
      const v = ART.views[p.view];
      expect(p.spots.length, p.id).toBeGreaterThanOrEqual(1);
      for (const [x, y] of p.spots) {
        expect(x, p.id).toBeGreaterThan(0);
        expect(x, p.id).toBeLessThan(v.width);
        expect(y, p.id).toBeGreaterThan(0);
        expect(y, p.id).toBeLessThan(v.height);
      }
    }
  });

  it('finds the nearest point to a tap, on either side of the body', () => {
    const elbow = POINTS.find((p) => p.id === 'outer-elbow')!;
    for (const [x, y] of elbow.spots) {
      expect(nearestPoint('back', x + 3, y - 3, 40)?.id).toBe('outer-elbow');
    }
    expect(nearestPoint('back', -500, -500, 40)).toBeNull();
  });
});

describe('BodyView', () => {
  const noop = () => {};

  it('draws a highlighted muscle only on its own view', () => {
    const back = renderToStaticMarkup(
      <BodyView view="back" label="back" selectedPointId={null} highlightedMuscleIds={['upper-trapezius']} onSelectPoint={noop} />,
    );
    const front = renderToStaticMarkup(
      <BodyView view="front" label="front" selectedPointId={null} highlightedMuscleIds={['upper-trapezius']} onSelectPoint={noop} />,
    );
    expect(back).toContain('id="muscle-upper-trapezius"');
    expect(front).not.toContain('muscle-upper-trapezius');
  });

  it('gives every point an accessible button on its first spot', () => {
    const html = ['front', 'back', 'sole']
      .map((view) =>
        renderToStaticMarkup(
          <BodyView view={view as 'front'} label={view} selectedPointId={null} highlightedMuscleIds={[]} onSelectPoint={noop} />,
        ),
      )
      .join('');
    for (const p of POINTS) {
      expect(html, p.id).toContain(`aria-label="${p.label}"`);
    }
  });
});
