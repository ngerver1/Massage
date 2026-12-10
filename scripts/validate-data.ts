// Fails the build when src/data/muscles.json has a missing source or a bad reference.
// Run with tsx before `vite build` (see package.json).
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { validateMuscles } from '../src/data/validate';
import { validateSystems } from '../src/data/systems';

const read = (rel: string) => JSON.parse(readFileSync(fileURLToPath(new URL(rel, import.meta.url)), 'utf8'));

const file = process.argv[2] ?? '../src/data/muscles.json';
const muscles = process.argv[2] ? JSON.parse(readFileSync(process.argv[2], 'utf8')) : read(file);
const art = read('../src/body/art.json') as { muscles: Record<string, unknown> };
const regions = read('../src/body/regions.json') as { id: string }[];

const errors = validateMuscles(muscles, {
  artMuscleIds: Object.keys(art.muscles),
  regionIds: [...new Set(regions.map((r) => r.id))],
});

type M = { id: string; worksWith: { muscleId: string }[] };
const byId = new Map((muscles as M[]).map((m) => [m.id, m]));
const linked = (a: string, b: string) =>
  Boolean(byId.get(a)?.worksWith.some((w) => w.muscleId === b) || byId.get(b)?.worksWith.some((w) => w.muscleId === a));
errors.push(...validateSystems(read('../src/data/systems.json'), new Set(byId.keys()), linked).map((e) => `systems.json ${e}`));

if (errors.length) {
  console.error(`muscles.json is invalid (${errors.length} problem${errors.length === 1 ? '' : 's'}):`);
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}
console.log(`muscles.json OK: ${(muscles as unknown[]).length} muscles.`);
