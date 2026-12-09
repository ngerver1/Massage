import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { BodyBack } from './BodyBack';
import { BodyFront } from './BodyFront';
import { AREAS, ZONES, zoneLabel } from './zones';

const noop = () => {};
const markup =
  renderToStaticMarkup(<BodyFront activeAreaId={null} onTap={noop} />) +
  renderToStaticMarkup(<BodyBack activeAreaId={null} onTap={noop} />);

/** Opening tags of every element with an id, keyed by id. */
function openingTagsById(html: string): Map<string, string[]> {
  const tags = new Map<string, string[]>();
  for (const match of html.matchAll(/<[a-z]+\b[^>]*\bid="([^"]+)"[^>]*>/g)) {
    const id = match[1];
    tags.set(id, [...(tags.get(id) ?? []), match[0]]);
  }
  return tags;
}

const tags = openingTagsById(markup);

describe('body zones', () => {
  it('renders every zone in zones.ts exactly once across both bodies', () => {
    for (const zone of ZONES) {
      expect(tags.get(zone.id)?.length ?? 0, zone.id).toBe(1);
    }
  });

  it('renders no zone that zones.ts does not list', () => {
    const known = new Set<string>(ZONES.map((z) => z.id));
    const rendered = [...tags.keys()].filter((id) => id.startsWith('zone-'));
    expect(rendered.filter((id) => !known.has(id))).toEqual([]);
  });

  it('gives every zone a button role, an aria-label and keyboard focus', () => {
    for (const zone of ZONES) {
      const tag = tags.get(zone.id)![0];
      expect(tag, zone.id).toContain('role="button"');
      expect(tag, zone.id).toContain('tabindex="0"');
      expect(tag, zone.id).toContain(`aria-label="${zoneLabel(zone.id)}"`);
    }
  });

  it('covers all 10 pain areas', () => {
    expect(AREAS).toHaveLength(10);
    for (const area of AREAS) {
      expect(ZONES.some((z) => z.areaId === area.id), area.id).toBe(true);
    }
  });

  it('names the view for areas that have more than one zone', () => {
    expect(zoneLabel('zone-outer-hip-front')).toBe('Outer hip and thigh (front view)');
    expect(zoneLabel('zone-sole-arch')).toBe('Heel and arch (sole of foot)');
    expect(zoneLabel('zone-lower-back')).toBe('Lower back');
  });
});
