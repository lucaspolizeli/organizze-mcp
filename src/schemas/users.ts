import { z } from 'zod';
import { IdSchema } from './common.js';

export const GetUserShape = { id: IdSchema } as const;
export const GetUserSchema = z.object(GetUserShape).strict();
export type GetUserInput = z.infer<typeof GetUserSchema>;
