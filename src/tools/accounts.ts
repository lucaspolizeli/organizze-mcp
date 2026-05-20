import type { OrganizzeClient } from '../client/organizze-client.js';
import {
  CreateAccountSchema,
  CreateAccountShape,
  DeleteAccountSchema,
  DeleteAccountShape,
  GetAccountSchema,
  GetAccountShape,
  ListAccountsSchema,
  ListAccountsShape,
  UpdateAccountSchema,
  UpdateAccountShape,
} from '../schemas/accounts.js';
import type { AnyToolDefinition } from './types.js';

export function buildAccountsTools(client: OrganizzeClient): AnyToolDefinition[] {
  return [
    {
      name: 'list_accounts',
      description: 'List all bank accounts. Calls GET /accounts.',
      inputShape: ListAccountsShape,
      inputSchema: ListAccountsSchema,
      handler: async () => client.get('/accounts'),
    },
    {
      name: 'get_account',
      description: 'Get a single bank account by id. Calls GET /accounts/{id}.',
      inputShape: GetAccountShape,
      inputSchema: GetAccountSchema,
      handler: async ({ id }) => client.get(`/accounts/${id}`),
    },
    {
      name: 'create_account',
      description:
        'Create a new bank account. type must be one of "checking", "savings", "other". Calls POST /accounts.',
      inputShape: CreateAccountShape,
      inputSchema: CreateAccountSchema,
      handler: async (input) => client.post('/accounts', input),
    },
    {
      name: 'update_account',
      description: 'Update a bank account. Calls PUT /accounts/{id} with the supplied fields.',
      inputShape: UpdateAccountShape,
      inputSchema: UpdateAccountSchema,
      handler: async ({ id, ...rest }) => client.put(`/accounts/${id}`, rest),
    },
    {
      name: 'delete_account',
      description: 'Delete a bank account by id. Calls DELETE /accounts/{id}.',
      inputShape: DeleteAccountShape,
      inputSchema: DeleteAccountSchema,
      handler: async ({ id }) => client.delete(`/accounts/${id}`),
    },
  ];
}
