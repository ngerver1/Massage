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
  gentleOnly: z.boolean(),
  refersTo: z
    .array(z.object({ pointId: text, strength: z.enum(['main', 'spillover']) }))
    .min(1, 'a muscle must refer to at least one pain point'),
  related: z.array(
    z.object({ muscleId: text, kind: z.enum(['synergist', 'satellite']), note: text }),
  ),
  sources: z.array(SourceSchema).min(1, 'a muscle needs at least one source'),
});

export const MusclesFileSchema = z.array(MuscleSchema);

export type Source = z.infer<typeof SourceSchema>;
export type Muscle = z.infer<typeof MuscleSchema>;
