import type { OrganizzeClient } from '../client/organizze-client.js';
import { GetUserSchema, GetUserShape } from '../schemas/users.js';
import type { AnyToolDefinition } from './types.js';

export function buildUsersTools(client: OrganizzeClient): AnyToolDefinition[] {
  return [
    {
      name: 'get_user',
      description: 'Get a single Organizze user by id. Calls GET /users/{id}.',
      inputShape: GetUserShape,
      inputSchema: GetUserSchema,
      handler: async ({ id }) => client.get(`/users/${id}`),
    },
  ];
}
