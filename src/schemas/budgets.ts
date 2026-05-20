import { z } from 'zod';

export const ListBudgetsShape = {
  year: z.number().int().min(1900).max(9999).optional(),
  month: z.number().int().min(1).max(12).optional(),
} as const;

export const ListBudgetsSchema = z
  .object(ListBudgetsShape)
  .strict()
  .refine(
    (value) => !(value.month !== undefined && value.year === undefined),
    {
      message: 'month requires year',
      path: ['year'],
    },
  );

export type ListBudgetsInput = z.infer<typeof ListBudgetsSchema>;
