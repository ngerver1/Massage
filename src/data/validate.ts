import { MuscleSchema } from './schema';

export type RefData = {
  /** Muscle ids that have a shape in src/body/art.json. */
  artMuscleIds: Iterable<string>;
  /** Pain point ids in src/body/points.json. */
  pointIds: Iterable<string>;
};

type Loose = {
  id?: unknown;
  refersTo?: { pointId?: unknown }[];
  related?: { muscleId?: unknown }[];
  sources?: { url?: unknown }[];
};

/**
 * Every problem with a muscles.json payload, as readable lines; empty means valid.
 * Shape errors and reference errors are both reported, so one run shows everything.
 */
export function validateMuscles(data: unknown, refs: RefData): string[] {
  if (!Array.isArray(data)) return ['muscles.json must be an array of muscles'];
  const errors: string[] = [];
  const label = (m: Loose, i: number) => (typeof m?.id === 'string' && m.id ? m.id : `#${i}`);

  data.forEach((m, i) => {
    const parsed = MuscleSchema.safeParse(m);
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        errors.push([label(m, i), ...issue.path.map(String)].join('.') + `: ${issue.message}`);
      }
    }
  });

  const muscles = data as Loose[];
  const art = new Set(refs.artMuscleIds);
  const points = new Set(refs.pointIds);
  const ids = new Set<string>();
  muscles.forEach((m, i) => {
    if (typeof m?.id !== 'string') return;
    if (ids.has(m.id)) errors.push(`${m.id}: duplicate muscle id`);
    ids.add(m.id);
    if (!art.has(m.id)) errors.push(`${label(m, i)}: no shape in art.json`);
  });

  muscles.forEach((m, i) => {
    const name = label(m, i);
    const list = <T>(x: T[] | undefined) => (Array.isArray(x) ? x : []);
    const seenPoints = new Set<unknown>();
    for (const r of list(m?.refersTo)) {
      if (typeof r?.pointId === 'string' && !points.has(r.pointId)) errors.push(`${name}: refersTo unknown point "${r.pointId}"`);
      if (seenPoints.has(r?.pointId)) errors.push(`${name}: refersTo lists "${String(r?.pointId)}" twice`);
      seenPoints.add(r?.pointId);
    }
    const seenRelated = new Set<unknown>();
    for (const r of list(m?.related)) {
      if (typeof r?.muscleId === 'string' && !ids.has(r.muscleId)) errors.push(`${name}: related muscle "${r.muscleId}" does not exist`);
      if (r?.muscleId === m?.id) errors.push(`${name}: related to itself`);
      if (seenRelated.has(r?.muscleId)) errors.push(`${name}: related lists "${String(r?.muscleId)}" twice`);
      seenRelated.add(r?.muscleId);
    }
    const seenUrls = new Set<unknown>();
    for (const s of list(m?.sources)) {
      if (seenUrls.has(s?.url)) errors.push(`${name}: source ${String(s?.url)} listed twice`);
      seenUrls.add(s?.url);
    }
  });
  return errors;
}
