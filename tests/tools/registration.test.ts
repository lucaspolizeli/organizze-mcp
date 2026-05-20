import { describe, it, expect } from 'vitest';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { OrganizzeClient } from '../../src/client/organizze-client.js';
import { registerTools, buildAllTools } from '../../src/tools/register.js';

function makeClient(): OrganizzeClient {
  return new OrganizzeClient({
    email: 'user@example.com',
    apiToken: 'token',
    userAgent: 'organizze-mcp (user@example.com)',
    fetchImpl: async () => new Response('null', { status: 200 }),
  });
}

describe('Tool registration catalog', () => {
  it('registers every documented tool with snake_case names, descriptions, and inputSchema', () => {
    const client = makeClient();
    const server = new McpServer(
      { name: 'organizze-mcp', version: '0.1.0' },
      { capabilities: { tools: {} } },
    );
    const tools = registerTools(server, client);

    const expected = [
      'get_user',
      'list_accounts',
      'get_account',
      'create_account',
      'update_account',
      'delete_account',
      'list_budgets',
      'list_categories',
      'get_category',
      'create_category',
      'update_category',
      'delete_category',
      'list_credit_cards',
      'get_credit_card',
      'create_credit_card',
      'update_credit_card',
      'delete_credit_card',
      'list_credit_card_invoices',
      'get_credit_card_invoice',
      'pay_credit_card_invoice',
      'list_transactions',
      'get_transaction',
      'create_transaction',
      'update_transaction',
      'delete_transaction',
      'list_transfers',
      'get_transfer',
      'create_transfer',
      'update_transfer',
      'delete_transfer',
    ];

    expect(tools.map((t) => t.name).sort()).toEqual(expected.slice().sort());

    for (const tool of tools) {
      expect(tool.name).toMatch(/^[a-z][a-z0-9_]*$/);
      expect(tool.description.length).toBeGreaterThan(0);
      expect(tool.inputShape).toBeDefined();
      expect(tool.inputSchema).toBeDefined();
    }
  });

  it('update_transaction and delete_transaction descriptions warn about update_all', () => {
    const tools = buildAllTools(makeClient());
    const updateTx = tools.find((t) => t.name === 'update_transaction');
    const deleteTx = tools.find((t) => t.name === 'delete_transaction');
    expect(updateTx?.description).toMatch(/update_all/);
    expect(updateTx?.description).toMatch(/balance/i);
    expect(deleteTx?.description).toMatch(/update_all/);
    expect(deleteTx?.description).toMatch(/balance/i);
  });

  it('create_transfer description forbids credit-card accounts', () => {
    const tools = buildAllTools(makeClient());
    const transfer = tools.find((t) => t.name === 'create_transfer');
    expect(transfer?.description).toMatch(/credit[- ]card/i);
    expect(transfer?.description).toMatch(/(not accept|reject|bank account)/i);
  });
});
