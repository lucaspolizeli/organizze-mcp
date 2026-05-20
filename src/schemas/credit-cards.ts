import { z } from 'zod';
import { IdSchema, IsoDateSchema } from './common.js';

const DayOfMonth = z.number().int().min(1).max(31);
const NonNegativeCents = z.number().int().min(0);

export const ListCreditCardsShape = {} as const;
export const ListCreditCardsSchema = z.object(ListCreditCardsShape).strict();

export const GetCreditCardShape = { id: IdSchema } as const;
export const GetCreditCardSchema = z.object(GetCreditCardShape).strict();

export const CreateCreditCardShape = {
  name: z.string().min(1),
  card_network: z.string().min(1),
  due_day: DayOfMonth,
  closing_day: DayOfMonth,
  limit_cents: NonNegativeCents,
  description: z.string().optional(),
  default: z.boolean().optional(),
} as const;
export const CreateCreditCardSchema = z.object(CreateCreditCardShape).strict();

export const UpdateCreditCardShape = {
  id: IdSchema,
  name: z.string().min(1).optional(),
  card_network: z.string().min(1).optional(),
  due_day: DayOfMonth.optional(),
  closing_day: DayOfMonth.optional(),
  limit_cents: NonNegativeCents.optional(),
  description: z.string().optional(),
  default: z.boolean().optional(),
  archived: z.boolean().optional(),
  update_invoices_since: IsoDateSchema.optional(),
} as const;
export const UpdateCreditCardSchema = z.object(UpdateCreditCardShape).strict();

export const DeleteCreditCardShape = { id: IdSchema } as const;
export const DeleteCreditCardSchema = z.object(DeleteCreditCardShape).strict();
