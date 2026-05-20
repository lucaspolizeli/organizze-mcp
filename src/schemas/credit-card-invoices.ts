import { z } from 'zod';
import { IdSchema, IsoDateSchema } from './common.js';

export const ListCreditCardInvoicesShape = {
  credit_card_id: IdSchema,
  start_date: IsoDateSchema.optional(),
  end_date: IsoDateSchema.optional(),
} as const;
export const ListCreditCardInvoicesSchema = z.object(ListCreditCardInvoicesShape).strict();

export const GetCreditCardInvoiceShape = {
  credit_card_id: IdSchema,
  invoice_id: IdSchema,
} as const;
export const GetCreditCardInvoiceSchema = z.object(GetCreditCardInvoiceShape).strict();

export const PayCreditCardInvoiceShape = {
  credit_card_id: IdSchema,
  invoice_id: IdSchema,
} as const;
export const PayCreditCardInvoiceSchema = z.object(PayCreditCardInvoiceShape).strict();
