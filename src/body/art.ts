import artJson from './art.json';
import regionsJson from './regions.json';

export type ViewId = 'front' | 'back' | 'sole';

export type ViewArt = { width: number; height: number; src: string };

export type MuscleShape = { view: ViewId; d: string; source: 'BodyParts3D' | 'drawn' };

export type Region = {
  id: string;
  label: string;
  /** Body area, for grouping the list. */
  group: string;
  view: ViewId;
  /** SVG path data in the view's image pixels; covers both sides of the body. */
  shape: string;
};

export const ART = artJson as unknown as {
  credit: string;
  views: Record<ViewId, ViewArt>;
  muscles: Record<string, MuscleShape>;
};

export const REGIONS = regionsJson as unknown as Region[];

export const MUSCLE_IDS = Object.keys(ART.muscles);

export function regionById(id: string): Region | undefined {
  return REGIONS.find((r) => r.id === id);
}

/** Readable name from a muscle id until muscles.json arrives in milestone 2. */
export function muscleTitle(id: string): string {
  const text = id.replace(/-/g, ' ');
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** Region groups in body order, each with its regions. */
export function groupedRegions(): { group: string; regions: Region[] }[] {
  const groups: { group: string; regions: Region[] }[] = [];
  for (const region of REGIONS) {
    let g = groups.find((x) => x.group === region.group);
    if (!g) groups.push((g = { group: region.group, regions: [] }));
    g.regions.push(region);
  }
  return groups;
}

const badgeCache = new Map<string, [number, number][]>();

/** Where to put a muscle's rank badge: the centre of its largest outline on each side of the body. */
export function muscleBadgeSpots(id: string): [number, number][] {
  const cached = badgeCache.get(id);
  if (cached) return cached;
  const subpaths = ART.muscles[id].d.split('M').filter(Boolean);
  const boxes = subpaths.map((sp) => {
    const nums = sp.match(/-?\d+(\.\d+)?/g)!.map(Number);
    const xs = nums.filter((_, i) => i % 2 === 0);
    const ys = nums.filter((_, i) => i % 2 === 1);
    const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    return { cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, area: (x1 - x0) * (y1 - y0) };
  });
  const view = ART.views[ART.muscles[id].view];
  const mid = view.width / 2;
  const pick = (side: (b: { cx: number }) => boolean) =>
    boxes.filter(side).sort((a, b) => b.area - a.area)[0];
  const spots = [pick((b) => b.cx < mid), pick((b) => b.cx >= mid)]
    .filter(Boolean)
    .map((b) => [b!.cx, b!.cy] as [number, number]);
  badgeCache.set(id, spots);
  return spots;
}
