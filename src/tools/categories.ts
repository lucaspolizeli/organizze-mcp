import type { OrganizzeClient } from '../client/organizze-client.js';
import {
  CreateCategorySchema,
  CreateCategoryShape,
  DeleteCategorySchema,
  DeleteCategoryShape,
  GetCategorySchema,
  GetCategoryShape,
  ListCategoriesSchema,
  ListCategoriesShape,
  UpdateCategorySchema,
  UpdateCategoryShape,
} from '../schemas/categories.js';
import type { AnyToolDefinition } from './types.js';

export function buildCategoriesTools(client: OrganizzeClient): AnyToolDefinition[] {
  return [
    {
      name: 'list_categories',
      description: 'List all categories. Calls GET /categories.',
      inputShape: ListCategoriesShape,
      inputSchema: ListCategoriesSchema,
      handler: async () => client.get('/categories'),
    },
    {
      name: 'get_category',
      description: 'Get a single category by id. Calls GET /categories/{id}.',
      inputShape: GetCategoryShape,
      inputSchema: GetCategorySchema,
      handler: async ({ id }) => client.get(`/categories/${id}`),
    },
    {
      name: 'create_category',
      description:
        'Create a category. The Organizze server picks a color automatically when not supplied. Calls POST /categories.',
      inputShape: CreateCategoryShape,
      inputSchema: CreateCategorySchema,
      handler: async (input) => client.post('/categories', input),
    },
    {
      name: 'update_category',
      description: 'Update a category. Calls PUT /categories/{id} with the supplied fields.',
      inputShape: UpdateCategoryShape,
      inputSchema: UpdateCategorySchema,
      handler: async ({ id, ...rest }) => client.put(`/categories/${id}`, rest),
    },
    {
      name: 'delete_category',
      description:
        'Delete a category by id. If replacement_id is provided, the deleted ' +
        "category's transactions are reassigned to it; otherwise the API uses its default replacement. " +
        'Calls DELETE /categories/{id}.',
      inputShape: DeleteCategoryShape,
      inputSchema: DeleteCategorySchema,
      handler: async ({ id, replacement_id }) =>
        client.delete(`/categories/${id}`, {
          body: replacement_id !== undefined ? { replacement_id } : undefined,
        }),
    },
  ];
}
