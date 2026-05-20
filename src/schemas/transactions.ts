import { z } from 'zod';
import { IdSchema, IsoDateSchema, PeriodicitySchema, TagsSchema } from './common.js';

export const RecurrenceAttributesSchema = z
  .object({ periodicity: PeriodicitySchema })
  .strict();

export const InstallmentsAttributesSchema = z
  .object({
    periodicity: PeriodicitySchema,
    total: z.number().int().min(2),
  })
  .strict();

export const ListTransactionsShape = {
  start_date: IsoDateSchema.optional(),
  end_date: IsoDateSchema.optional(),
  account_id: IdSchema.optional(),
} as const;
export const ListTransactionsSchema = z.object(ListTransactionsShape).strict();

export const GetTransactionShape = { id: IdSchema } as const;
export const GetTransactionSchema = z.object(GetTransactionShape).strict();

export const CreateTransactionShape = {
  description: z.string().min(1),
  date: IsoDateSchema,
  amount_cents: z.number().int().optional(),
  paid: z.boolean().optional(),
  account_id: IdSchema.optional(),
  category_id: IdSchema.optional(),
  contact_id: IdSchema.optional(),
  credit_card_id: IdSchema.optional(),
  credit_card_invoice_id: IdSchema.optional(),
  notes: z.string().optional(),
  tags: TagsSchema.optional(),
  recurrence_attributes: RecurrenceAttributesSchema.optional(),
  installments_attributes: InstallmentsAttributesSchema.optional(),
} as const;

export const CreateTransactionSchema = z
  .object(CreateTransactionShape)
  .strict()
  .refine(
    (value) =>
      !(value.recurrence_attributes !== undefined && value.installments_attributes !== undefined),
    {
      message: 'recurrence_attributes and installments_attributes are mutually exclusive',
      path: ['installments_attributes'],
    },
  );

export const UpdateTransactionShape = {
  id: IdSchema,
  description: z.string().min(1).optional(),
  date: IsoDateSchema.optional(),
  amount_cents: z.number().int().optional(),
  paid: z.boolean().optional(),
  account_id: IdSchema.optional(),
  category_id: IdSchema.optional(),
  contact_id: IdSchema.optional(),
  credit_card_id: IdSchema.optional(),
  credit_card_invoice_id: IdSchema.optional(),
  notes: z.string().optional(),
  tags: TagsSchema.optional(),
  update_future: z.boolean().optional(),
  update_all: z.boolean().optional(),
} as const;

export const UpdateTransactionSchema = z
  .object(UpdateTransactionShape)
  .strict()
  .refine((value) => !(value.update_future === true && value.update_all === true), {
    message: 'update_future and update_all are mutually exclusive',
    path: ['update_all'],
  });

export const DeleteTransactionShape = {
  id: IdSchema,
  update_future: z.boolean().optional(),
  update_all: z.boolean().optional(),
} as const;

export const DeleteTransactionSchema = z
  .object(DeleteTransactionShape)
  .strict()
  .refine((value) => !(value.update_future === true && value.update_all === true), {
    message: 'update_future and update_all are mutually exclusive',
    path: ['update_all'],
  });
