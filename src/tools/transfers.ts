import type { OrganizzeClient } from '../client/organizze-client.js';
import {
  CreateTransferSchema,
  CreateTransferShape,
  DeleteTransferSchema,
  DeleteTransferShape,
  GetTransferSchema,
  GetTransferShape,
  ListTransfersSchema,
  ListTransfersShape,
  UpdateTransferSchema,
  UpdateTransferShape,
} from '../schemas/transfers.js';
import type { AnyToolDefinition } from './types.js';

export function buildTransfersTools(client: OrganizzeClient): AnyToolDefinition[] {
  return [
    {
      name: 'list_transfers',
      description: 'List transfers between bank accounts. Calls GET /transfers.',
      inputShape: ListTransfersShape,
      inputSchema: ListTransfersSchema,
      handler: async () => client.get('/transfers'),
    },
    {
      name: 'get_transfer',
      description: 'Get a single transfer by id. Calls GET /transfers/{id}.',
      inputShape: GetTransferShape,
      inputSchema: GetTransferSchema,
      handler: async ({ id }) => client.get(`/transfers/${id}`),
    },
    {
      name: 'create_transfer',
      description:
        'Create a transfer between two BANK accounts. Credit-card accounts are not accepted as ' +
        'source or destination -- the API will reject them. Calls POST /transfers.',
      inputShape: CreateTransferShape,
      inputSchema: CreateTransferSchema,
      handler: async (input) => client.post('/transfers', input),
    },
    {
      name: 'update_transfer',
      description: 'Update a transfer (description, notes, tags). Calls PUT /transfers/{id}.',
      inputShape: UpdateTransferShape,
      inputSchema: UpdateTransferSchema,
      handler: async ({ id, ...rest }) => client.put(`/transfers/${id}`, rest),
    },
    {
      name: 'delete_transfer',
      description: 'Delete a transfer by id. Calls DELETE /transfers/{id}.',
      inputShape: DeleteTransferShape,
      inputSchema: DeleteTransferSchema,
      handler: async ({ id }) => client.delete(`/transfers/${id}`),
    },
  ];
}
