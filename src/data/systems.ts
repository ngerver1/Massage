import { z } from 'zod';
import systemsJson from './systems.json';
import { MUSCLES, muscleById } from './muscles';

// A system is a group of muscles that share a job (SPEC D25). Membership is only
// allowed where a sourced "works with" link joins the muscles (checked in validate),
// so systems carry the sources of their members' cards.

export const SystemSchema = z.object({
  id: z.string().regex(/^[a-z]+(-[a-z]+)*$/),
  name: z.string().trim().min(1),
  job: z.string().trim().min(1),
  members: z.array(z.string()).min(2, 'a system needs at least two muscles'),
});

export type MuscleSystem = z.infer<typeof SystemSchema>;

export const SYSTEMS = systemsJson as MuscleSystem[];

/** Problems with systems.json, as readable lines; empty means valid. */
export function validateSystems(data: unknown, muscleIds: Set<string>, linked: (a: string, b: string) => boolean): string[] {
  if (!Array.isArray(data)) return ['systems.json must be an array'];
  const errors: string[] = [];
  const ids = new Set<string>();
  data.forEach((s, i) => {
    const parsed = SystemSchema.safeParse(s);
    const name = (s as { id?: string })?.id ?? `#${i}`;
    if (!parsed.success) {
      for (const issue of parsed.error.issues) errors.push(`${name}.${issue.path.join('.')}: ${issue.message}`);
      return;
    }
    const sys = parsed.data;
    if (ids.has(sys.id)) errors.push(`${sys.id}: duplicate system id`);
    ids.add(sys.id);
    for (const m of sys.members) {
      if (!muscleIds.has(m)) errors.push(`${sys.id}: member "${m}" is not in muscles.json`);
      else if (!sys.members.some((o) => o !== m && linked(m, o)))
        errors.push(`${sys.id}: "${m}" has no sourced works-with link to another member`);
    }
  });
  return errors;
}

/** True if either muscle lists the other under worksWith. */
export function worksWithLinked(a: string, b: string): boolean {
  return Boolean(
    muscleById(a)?.worksWith.some((w) => w.muscleId === b) || muscleById(b)?.worksWith.some((w) => w.muscleId === a),
  );
}

export function systemsFor(muscleId: string): MuscleSystem[] {
  return SYSTEMS.filter((s) => s.members.includes(muscleId));
}

export const MUSCLE_IDS_WITH_DATA = new Set(MUSCLES.map((m) => m.id));
