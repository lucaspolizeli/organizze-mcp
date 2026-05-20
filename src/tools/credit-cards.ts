import type { OrganizzeClient } from '../client/organizze-client.js';
import {
  CreateCreditCardSchema,
  CreateCreditCardShape,
  DeleteCreditCardSchema,
  DeleteCreditCardShape,
  GetCreditCardSchema,
  GetCreditCardShape,
  ListCreditCardsSchema,
  ListCreditCardsShape,
  UpdateCreditCardSchema,
  UpdateCreditCardShape,
} from '../schemas/credit-cards.js';
import type { AnyToolDefinition } from './types.js';

export function buildCreditCardsTools(client: OrganizzeClient): AnyToolDefinition[] {
  return [
    {
      name: 'list_credit_cards',
      description: 'List all credit cards. Calls GET /credit_cards.',
      inputShape: ListCreditCardsShape,
      inputSchema: ListCreditCardsSchema,
      handler: async () => client.get('/credit_cards'),
    },
    {
      name: 'get_credit_card',
      description: 'Get a single credit card by id. Calls GET /credit_cards/{id}.',
      inputShape: GetCreditCardShape,
      inputSchema: GetCreditCardSchema,
      handler: async ({ id }) => client.get(`/credit_cards/${id}`),
    },
    {
      name: 'create_credit_card',
      description:
        'Create a credit card. due_day and closing_day are integers between 1 and 31; ' +
        'limit_cents is a non-negative integer. Calls POST /credit_cards.',
      inputShape: CreateCreditCardShape,
      inputSchema: CreateCreditCardSchema,
      handler: async (input) => client.post('/credit_cards', input),
    },
    {
      name: 'update_credit_card',
      description:
        'Update a credit card. Optionally pass update_invoices_since (YYYY-MM-DD) to ' +
        'recompute invoices from that date forward. Calls PUT /credit_cards/{id}.',
      inputShape: UpdateCreditCardShape,
      inputSchema: UpdateCreditCardSchema,
      handler: async ({ id, ...rest }) => client.put(`/credit_cards/${id}`, rest),
    },
    {
      name: 'delete_credit_card',
      description: 'Delete a credit card by id. Calls DELETE /credit_cards/{id}.',
      inputShape: DeleteCreditCardShape,
      inputSchema: DeleteCreditCardSchema,
      handler: async ({ id }) => client.delete(`/credit_cards/${id}`),
    },
  ];
}
