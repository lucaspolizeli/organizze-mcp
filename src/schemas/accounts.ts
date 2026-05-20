import { z } from 'zod';
import { IdSchema } from './common.js';

export const AccountTypeSchema = z.enum(['checking', 'savings', 'other']);

export const ListAccountsShape = {} as const;
export const ListAccountsSchema = z.object(ListAccountsShape).strict();

export const GetAccountShape = { id: IdSchema } as const;
export const GetAccountSchema = z.object(GetAccountShape).strict();

export const CreateAccountShape = {
  name: z.string().min(1),
  type: AccountTypeSchema,
  description: z.string().optional(),
  default: z.boolean().optional(),
} as const;
export const CreateAccountSchema = z.object(CreateAccountShape).strict();

export const UpdateAccountShape = {
  id: IdSchema,
  name: z.string().min(1).optional(),
  type: AccountTypeSchema.optional(),
  description: z.string().optional(),
  default: z.boolean().optional(),
  archived: z.boolean().optional(),
} as const;
export const UpdateAccountSchema = z.object(UpdateAccountShape).strict();

export const DeleteAccountShape = { id: IdSchema } as const;
export const DeleteAccountSchema = z.object(DeleteAccountShape).strict();

export type CreateAccountInput = z.infer<typeof CreateAccountSchema>;
export type UpdateAccountInput = z.infer<typeof UpdateAccountSchema>;
