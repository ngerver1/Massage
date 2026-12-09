import artJson from './art.json';
import pointsJson from './points.json';

export type ViewId = 'front' | 'back' | 'sole';

export type ViewArt = { width: number; height: number; src: string };

export type MuscleShape = { view: ViewId; d: string; source: 'BodyParts3D' | 'drawn' };

export type PainPoint = {
  id: string;
  label: string;
  group: string;
  view: ViewId;
  /** Positions in the view's image pixels; two for points on both sides of the body. */
  spots: [number, number][];
};

export const ART = artJson as unknown as {
  credit: string;
  views: Record<ViewId, ViewArt>;
  muscles: Record<string, MuscleShape>;
};

export const POINTS = pointsJson as unknown as PainPoint[];

export const MUSCLE_IDS = Object.keys(ART.muscles);

export function pointById(id: string): PainPoint {
  const point = POINTS.find((p) => p.id === id);
  if (!point) throw new Error(`Unknown point: ${id}`);
  return point;
}

/** Readable name from a muscle id until muscles.json arrives in milestone 2. */
export function muscleTitle(id: string): string {
  const text = id.replace(/-/g, ' ');
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** Point groups in body order, each with its points. */
export function groupedPoints(): { group: string; points: PainPoint[] }[] {
  const groups: { group: string; points: PainPoint[] }[] = [];
  for (const point of POINTS) {
    let g = groups.find((x) => x.group === point.group);
    if (!g) groups.push((g = { group: point.group, points: [] }));
    g.points.push(point);
  }
  return groups;
}

/** The nearest point on a view to an image position, if within maxDistance image pixels. */
export function nearestPoint(view: ViewId, x: number, y: number, maxDistance: number): PainPoint | null {
  let best: PainPoint | null = null;
  let bestD = maxDistance;
  for (const point of POINTS) {
    if (point.view !== view) continue;
    for (const [sx, sy] of point.spots) {
      const d = Math.hypot(sx - x, sy - y);
      if (d < bestD) {
        bestD = d;
        best = point;
      }
    }
  }
  return best;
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
