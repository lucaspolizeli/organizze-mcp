import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import type { OrganizzeClient } from '../client/organizze-client.js';
import { OrganizzeApiError, OrganizzeNetworkError } from '../client/errors.js';
import { buildAccountsTools } from './accounts.js';
import { buildBudgetsTools } from './budgets.js';
import { buildCategoriesTools } from './categories.js';
import { buildCreditCardInvoicesTools } from './credit-card-invoices.js';
import { buildCreditCardsTools } from './credit-cards.js';
import { buildTransactionsTools } from './transactions.js';
import { buildTransfersTools } from './transfers.js';
import { buildUsersTools } from './users.js';
import type { AnyToolDefinition } from './types.js';

export function buildAllTools(client: OrganizzeClient): AnyToolDefinition[] {
  return [
    ...buildUsersTools(client),
    ...buildAccountsTools(client),
    ...buildBudgetsTools(client),
    ...buildCategoriesTools(client),
    ...buildCreditCardsTools(client),
    ...buildCreditCardInvoicesTools(client),
    ...buildTransactionsTools(client),
    ...buildTransfersTools(client),
  ];
}

export function registerTools(server: McpServer, client: OrganizzeClient): AnyToolDefinition[] {
  const tools = buildAllTools(client);

  for (const tool of tools) {
    server.registerTool(
      tool.name,
      {
        description: tool.description,
        inputSchema: tool.inputShape,
      },
      async (rawInput: unknown) => executeTool(tool, rawInput),
    );
  }

  return tools;
}

export async function executeTool(
  tool: AnyToolDefinition,
  rawInput: unknown,
): Promise<{
  content: Array<{ type: 'text'; text: string }>;
  isError?: boolean;
}> {
  process.stderr.write(`organizze-mcp: invoking tool ${tool.name}\n`);

  let parsed: Record<string, unknown>;
  try {
    parsed = tool.inputSchema.parse(rawInput ?? {}) as Record<string, unknown>;
  } catch (err) {
    return errorResponse({
      kind: 'validation_error',
      tool: tool.name,
      message: err instanceof Error ? err.message : String(err),
    });
  }

  try {
    const result = await tool.handler(parsed as never);
    return {
      content: [
        {
          type: 'text',
          text: result === undefined ? 'null' : JSON.stringify(result, null, 2),
        },
      ],
    };
  } catch (err) {
    if (err instanceof OrganizzeApiError) {
      return errorResponse({
        kind: 'organizze_api_error',
        tool: tool.name,
        ...err.toJSON(),
      });
    }
    if (err instanceof OrganizzeNetworkError) {
      return errorResponse({
        kind: 'organizze_network_error',
        tool: tool.name,
        ...err.toJSON(),
      });
    }
    return errorResponse({
      kind: 'internal_error',
      tool: tool.name,
      message: err instanceof Error ? err.message : String(err),
    });
  }
}

function errorResponse(payload: Record<string, unknown>): {
  content: Array<{ type: 'text'; text: string }>;
  isError: true;
} {
  return {
    isError: true,
    content: [{ type: 'text', text: JSON.stringify(payload, null, 2) }],
  };
}
