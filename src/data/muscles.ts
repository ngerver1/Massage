import musclesJson from './muscles.json';
import type { Muscle } from './schema';

// Validated at build time by scripts/validate-data.ts and in muscles.test.ts.
export const MUSCLES = musclesJson as Muscle[];

export function muscleById(id: string): Muscle | undefined {
  return MUSCLES.find((m) => m.id === id);
}
