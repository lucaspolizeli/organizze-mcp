import { z } from 'zod';
import { IdSchema, IsoDateSchema, TagsSchema } from './common.js';

export const ListTransfersShape = {} as const;
export const ListTransfersSchema = z.object(ListTransfersShape).strict();

export const GetTransferShape = { id: IdSchema } as const;
export const GetTransferSchema = z.object(GetTransferShape).strict();

export const CreateTransferShape = {
  credit_account_id: IdSchema,
  debit_account_id: IdSchema,
  amount_cents: z.number().int().positive(),
  date: IsoDateSchema,
  paid: z.boolean().optional(),
  notes: z.string().optional(),
  tags: TagsSchema.optional(),
} as const;

export const CreateTransferSchema = z
  .object(CreateTransferShape)
  .strict()
  .refine((value) => value.credit_account_id !== value.debit_account_id, {
    message: 'credit_account_id and debit_account_id must differ',
    path: ['debit_account_id'],
  });

export const UpdateTransferShape = {
  id: IdSchema,
  description: z.string().min(1).optional(),
  notes: z.string().optional(),
  tags: TagsSchema.optional(),
} as const;
export const UpdateTransferSchema = z.object(UpdateTransferShape).strict();

export const DeleteTransferShape = { id: IdSchema } as const;
export const DeleteTransferSchema = z.object(DeleteTransferShape).strict();
