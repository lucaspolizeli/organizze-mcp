import type { OrganizzeClient, QueryParams } from '../client/organizze-client.js';
import {
  GetCreditCardInvoiceSchema,
  GetCreditCardInvoiceShape,
  ListCreditCardInvoicesSchema,
  ListCreditCardInvoicesShape,
  PayCreditCardInvoiceSchema,
  PayCreditCardInvoiceShape,
} from '../schemas/credit-card-invoices.js';
import type { AnyToolDefinition } from './types.js';

export function buildCreditCardInvoicesTools(client: OrganizzeClient): AnyToolDefinition[] {
  return [
    {
      name: 'list_credit_card_invoices',
      description:
        'List credit-card invoices for a card, optionally narrowed by start_date / end_date ' +
        '(YYYY-MM-DD; default is current year). Calls GET /credit_cards/{credit_card_id}/invoices.',
      inputShape: ListCreditCardInvoicesShape,
      inputSchema: ListCreditCardInvoicesSchema,
      handler: async ({ credit_card_id, start_date, end_date }) => {
        const query: QueryParams = {};
        if (start_date) query.start_date = start_date;
        if (end_date) query.end_date = end_date;
        return client.get(`/credit_cards/${credit_card_id}/invoices`, {
          query: Object.keys(query).length > 0 ? query : undefined,
        });
      },
    },
    {
      name: 'get_credit_card_invoice',
      description:
        'Get a single credit-card invoice including its transactions and payments. ' +
        'Calls GET /credit_cards/{credit_card_id}/invoices/{invoice_id}.',
      inputShape: GetCreditCardInvoiceShape,
      inputSchema: GetCreditCardInvoiceSchema,
      handler: async ({ credit_card_id, invoice_id }) =>
        client.get(`/credit_cards/${credit_card_id}/invoices/${invoice_id}`),
    },
    {
      name: 'pay_credit_card_invoice',
      description:
        'Fetch the payment record for a credit-card invoice. Calls ' +
        'GET /credit_cards/{credit_card_id}/invoices/{invoice_id}/payments.',
      inputShape: PayCreditCardInvoiceShape,
      inputSchema: PayCreditCardInvoiceSchema,
      handler: async ({ credit_card_id, invoice_id }) =>
        client.get(`/credit_cards/${credit_card_id}/invoices/${invoice_id}/payments`),
    },
  ];
}
