import { z } from 'zod';

// Shapes from SPEC.md, "Data model". Cross-file references (art.json, points.json,
// other muscles) are checked in validate.ts.

const httpsUrl = z
  .string()
  .url()
  .refine((u) => u.startsWith('https://'), 'source URL must use https');

export const SourceSchema = z.object({
  title: z.string().trim().min(1, 'source needs a title'),
  url: httpsUrl,
});

const text = z.string().trim().min(1);

export const MuscleSchema = z.object({
  id: z.string().regex(/^[a-z]+(-[a-z]+)*$/, 'id must be kebab-case'),
  name: text,
  plainName: text,
  findIt: text,
  massage: z.object({
    tool: z.enum(['fingers', 'ball', 'roller']),
    cue: text,
    duration: text,
  }),
  stretch: z.object({ name: text, cue: text, hold: text }),
  /** Where to press and what a positive feels like (SPEC D22). Required from milestone 5. */
  pressTest: text.optional(),
  gentleOnly: z.boolean(),
  refersTo: z
    .array(z.object({ regionId: text, strength: z.enum(['main', 'spillover']) }))
    .min(1, 'a muscle must refer to at least one region'),
  /** Tension carried to a region through a band or tendon (SPEC D20). */
  pullsOn: z.array(z.object({ regionId: text, via: text })),
  /** Neighbouring or complementary muscles, shown as "worth checking" (SPEC D20). */
  worksWith: z.array(z.object({ muscleId: text, note: text })),
  sources: z.array(SourceSchema).min(1, 'a muscle needs at least one source'),
});

export const MusclesFileSchema = z.array(MuscleSchema);

export type Source = z.infer<typeof SourceSchema>;
export type Muscle = z.infer<typeof MuscleSchema>;
