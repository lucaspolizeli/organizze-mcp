import type { OrganizzeClient } from '../client/organizze-client.js';
import { ListBudgetsSchema, ListBudgetsShape } from '../schemas/budgets.js';
import type { AnyToolDefinition } from './types.js';

export function buildBudgetsTools(client: OrganizzeClient): AnyToolDefinition[] {
  return [
    {
      name: 'list_budgets',
      description:
        'List Organizze budgets (metas). With no arguments returns the current month. ' +
        'With { year } returns the year. With { year, month } returns that specific month. ' +
        'Calls GET /budgets, /budgets/{year}, or /budgets/{year}/{month}.',
      inputShape: ListBudgetsShape,
      inputSchema: ListBudgetsSchema,
      handler: async ({ year, month }) => {
        if (year !== undefined && month !== undefined) {
          return client.get(`/budgets/${year}/${month}`);
        }
        if (year !== undefined) {
          return client.get(`/budgets/${year}`);
        }
        return client.get('/budgets');
      },
    },
  ];
}
