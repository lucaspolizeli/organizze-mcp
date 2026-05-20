import { z } from 'zod';

export const IdSchema = z.number().int().positive();

export const IsoDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be formatted as YYYY-MM-DD');

export const TagSchema = z.object({ name: z.string().min(1) }).strict();
export const TagsSchema = z.array(TagSchema);

export const PeriodicitySchema = z.enum([
  'monthly',
  'yearly',
  'weekly',
  'biweekly',
  'bimonthly',
  'trimonthly',
]);

export type Periodicity = z.infer<typeof PeriodicitySchema>;
export type Tag = z.infer<typeof TagSchema>;
