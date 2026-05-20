import type { OrganizzeClient, QueryParams } from '../client/organizze-client.js';
import {
  CreateTransactionSchema,
  CreateTransactionShape,
  DeleteTransactionSchema,
  DeleteTransactionShape,
  GetTransactionSchema,
  GetTransactionShape,
  ListTransactionsSchema,
  ListTransactionsShape,
  UpdateTransactionSchema,
  UpdateTransactionShape,
} from '../schemas/transactions.js';
import type { AnyToolDefinition } from './types.js';

const UPDATE_ALL_WARNING =
  'WARNING: passing update_all rewrites every occurrence (including past, paid ones) and may change account balances. Confirm with the user before sending it.';

export function buildTransactionsTools(client: OrganizzeClient): AnyToolDefinition[] {
  return [
    {
      name: 'list_transactions',
      description:
        'List transactions, optionally narrowed by start_date / end_date (YYYY-MM-DD; default is current month) ' +
        'and filtered by account_id. The API rounds the period to whole months. Calls GET /transactions.',
      inputShape: ListTransactionsShape,
      inputSchema: ListTransactionsSchema,
      handler: async ({ start_date, end_date, account_id }) => {
        const query: QueryParams = {};
        if (start_date) query.start_date = start_date;
        if (end_date) query.end_date = end_date;
        if (account_id !== undefined) query.account_id = account_id;
        return client.get('/transactions', {
          query: Object.keys(query).length > 0 ? query : undefined,
        });
      },
    },
    {
      name: 'get_transaction',
      description: 'Get a single transaction by id. Calls GET /transactions/{id}.',
      inputShape: GetTransactionShape,
      inputSchema: GetTransactionSchema,
      handler: async ({ id }) => client.get(`/transactions/${id}`),
    },
    {
      name: 'create_transaction',
      description:
        'Create a transaction. For a bank-account entry pass account_id; for a credit-card ' +
        'purchase pass credit_card_id (the API assigns the right invoice from the date). ' +
        'Pass recurrence_attributes for a fixed recurring transaction OR installments_attributes ' +
        'for a parcelada transaction (mutually exclusive). Tags are an array of { name } objects. ' +
        'Calls POST /transactions.',
      inputShape: CreateTransactionShape,
      inputSchema: CreateTransactionSchema,
      handler: async (input) => client.post('/transactions', input),
    },
    {
      name: 'update_transaction',
      description:
        'Update a transaction. For credit-card purchases you can move them between cards or ' +
        'invoices via credit_card_id / credit_card_invoice_id (changing the date alone usually ' +
        're-buckets to the matching invoice automatically). For recurring or installment ' +
        'transactions, set update_future=true to also apply to upcoming occurrences, or ' +
        `update_all=true to apply to every occurrence. ${UPDATE_ALL_WARNING} ` +
        'Calls PUT /transactions/{id}.',
      inputShape: UpdateTransactionShape,
      inputSchema: UpdateTransactionSchema,
      handler: async ({ id, ...rest }) => client.put(`/transactions/${id}`, rest),
    },
    {
      name: 'delete_transaction',
      description:
        'Delete a transaction. For recurring or installment transactions, set update_future=true ' +
        `to also delete upcoming occurrences, or update_all=true to delete every occurrence. ${UPDATE_ALL_WARNING} ` +
        'Calls DELETE /transactions/{id}.',
      inputShape: DeleteTransactionShape,
      inputSchema: DeleteTransactionSchema,
      handler: async ({ id, ...rest }) => {
        const body = Object.keys(rest).length > 0 ? rest : undefined;
        return client.delete(`/transactions/${id}`, body !== undefined ? { body } : {});
      },
    },
  ];
}
