import { describe, it, expect, beforeEach } from 'vitest';
import { OrganizzeClient } from '../../src/client/organizze-client.js';
import { OrganizzeApiError } from '../../src/client/errors.js';
import { buildAllTools, executeTool } from '../../src/tools/register.js';
import type { AnyToolDefinition } from '../../src/tools/types.js';

interface CapturedRequest {
  url: string;
  method: string;
  body: unknown;
}

let capturedRequests: CapturedRequest[];
let nextResponse: () => Response;

function buildClient(): OrganizzeClient {
  return new OrganizzeClient({
    email: 'user@example.com',
    apiToken: 'token',
    userAgent: 'organizze-mcp (user@example.com)',
    fetchImpl: async (input, init = {}) => {
      capturedRequests.push({
        url: input.toString(),
        method: (init.method ?? 'GET').toUpperCase(),
        body: typeof init.body === 'string' ? JSON.parse(init.body) : undefined,
      });
      return nextResponse();
    },
  });
}

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function getTool(tools: AnyToolDefinition[], name: string): AnyToolDefinition {
  const tool = tools.find((t) => t.name === name);
  if (!tool) throw new Error(`Tool not found: ${name}`);
  return tool;
}

beforeEach(() => {
  capturedRequests = [];
  nextResponse = () => jsonResponse(200, { ok: true });
});

describe('Per-tool happy-path requests', () => {
  it('get_user → GET /users/{id}', async () => {
    const tools = buildAllTools(buildClient());
    nextResponse = () => jsonResponse(200, { id: 3, name: 'Esdras' });
    const result = await executeTool(getTool(tools, 'get_user'), { id: 3 });
    expect(capturedRequests[0]).toMatchObject({
      url: 'https://api.organizze.com.br/rest/v2/users/3',
      method: 'GET',
    });
    expect(JSON.parse(result.content[0]!.text)).toEqual({ id: 3, name: 'Esdras' });
    expect(result.isError).toBeUndefined();
  });

  it('list_accounts → GET /accounts', async () => {
    const tools = buildAllTools(buildClient());
    nextResponse = () => jsonResponse(200, []);
    await executeTool(getTool(tools, 'list_accounts'), {});
    expect(capturedRequests[0]).toMatchObject({
      url: 'https://api.organizze.com.br/rest/v2/accounts',
      method: 'GET',
    });
  });

  it('create_account → POST /accounts with body', async () => {
    const tools = buildAllTools(buildClient());
    nextResponse = () => jsonResponse(200, { id: 18 });
    await executeTool(getTool(tools, 'create_account'), {
      name: 'Itaú CC',
      type: 'checking',
      description: 'cc',
      default: true,
    });
    expect(capturedRequests[0]).toMatchObject({
      url: 'https://api.organizze.com.br/rest/v2/accounts',
      method: 'POST',
      body: { name: 'Itaú CC', type: 'checking', description: 'cc', default: true },
    });
  });

  it('update_account → PUT /accounts/{id} stripping id from body', async () => {
    const tools = buildAllTools(buildClient());
    nextResponse = () => jsonResponse(200, { id: 18 });
    await executeTool(getTool(tools, 'update_account'), { id: 18, name: 'Itaú Poupança' });
    expect(capturedRequests[0]).toMatchObject({
      url: 'https://api.organizze.com.br/rest/v2/accounts/18',
      method: 'PUT',
      body: { name: 'Itaú Poupança' },
    });
  });

  it('delete_account → DELETE /accounts/{id}', async () => {
    const tools = buildAllTools(buildClient());
    nextResponse = () => jsonResponse(200, { id: 18 });
    await executeTool(getTool(tools, 'delete_account'), { id: 18 });
    expect(capturedRequests[0]).toMatchObject({
      url: 'https://api.organizze.com.br/rest/v2/accounts/18',
      method: 'DELETE',
      body: undefined,
    });
  });

  it('list_budgets → GET /budgets, /budgets/{year}, /budgets/{year}/{month}', async () => {
    const tools = buildAllTools(buildClient());
    nextResponse = () => jsonResponse(200, []);
    await executeTool(getTool(tools, 'list_budgets'), {});
    await executeTool(getTool(tools, 'list_budgets'), { year: 2026 });
    await executeTool(getTool(tools, 'list_budgets'), { year: 2026, month: 4 });
    expect(capturedRequests.map((r) => r.url)).toEqual([
      'https://api.organizze.com.br/rest/v2/budgets',
      'https://api.organizze.com.br/rest/v2/budgets/2026',
      'https://api.organizze.com.br/rest/v2/budgets/2026/4',
    ]);
  });

  it('list_categories / get_category / create / update / delete', async () => {
    const tools = buildAllTools(buildClient());
    nextResponse = () => jsonResponse(200, []);
    await executeTool(getTool(tools, 'list_categories'), {});
    await executeTool(getTool(tools, 'get_category'), { id: 1 });
    await executeTool(getTool(tools, 'create_category'), { name: 'SEO' });
    await executeTool(getTool(tools, 'update_category'), { id: 6, name: 'Marketing' });
    await executeTool(getTool(tools, 'delete_category'), { id: 6, replacement_id: 18 });

    expect(capturedRequests.map((r) => `${r.method} ${r.url}`)).toEqual([
      'GET https://api.organizze.com.br/rest/v2/categories',
      'GET https://api.organizze.com.br/rest/v2/categories/1',
      'POST https://api.organizze.com.br/rest/v2/categories',
      'PUT https://api.organizze.com.br/rest/v2/categories/6',
      'DELETE https://api.organizze.com.br/rest/v2/categories/6',
    ]);
    expect(capturedRequests[2]!.body).toEqual({ name: 'SEO' });
    expect(capturedRequests[3]!.body).toEqual({ name: 'Marketing' });
    expect(capturedRequests[4]!.body).toEqual({ replacement_id: 18 });
  });

  it('delete_category without replacement_id sends no body', async () => {
    const tools = buildAllTools(buildClient());
    await executeTool(getTool(tools, 'delete_category'), { id: 6 });
    expect(capturedRequests[0]).toMatchObject({
      method: 'DELETE',
      url: 'https://api.organizze.com.br/rest/v2/categories/6',
      body: undefined,
    });
  });

  it('credit cards: full CRUD', async () => {
    const tools = buildAllTools(buildClient());
    await executeTool(getTool(tools, 'list_credit_cards'), {});
    await executeTool(getTool(tools, 'get_credit_card'), { id: 3 });
    await executeTool(getTool(tools, 'create_credit_card'), {
      name: 'Hipercard',
      card_network: 'hipercard',
      due_day: 15,
      closing_day: 2,
      limit_cents: 500000,
    });
    await executeTool(getTool(tools, 'update_credit_card'), {
      id: 3,
      due_day: 17,
      closing_day: 4,
      update_invoices_since: '2026-04-01',
    });
    await executeTool(getTool(tools, 'delete_credit_card'), { id: 3 });

    expect(capturedRequests.map((r) => `${r.method} ${r.url}`)).toEqual([
      'GET https://api.organizze.com.br/rest/v2/credit_cards',
      'GET https://api.organizze.com.br/rest/v2/credit_cards/3',
      'POST https://api.organizze.com.br/rest/v2/credit_cards',
      'PUT https://api.organizze.com.br/rest/v2/credit_cards/3',
      'DELETE https://api.organizze.com.br/rest/v2/credit_cards/3',
    ]);
    expect(capturedRequests[3]!.body).toEqual({
      due_day: 17,
      closing_day: 4,
      update_invoices_since: '2026-04-01',
    });
  });

  it('credit card invoices: list with period, detail, payment', async () => {
    const tools = buildAllTools(buildClient());
    await executeTool(getTool(tools, 'list_credit_card_invoices'), {
      credit_card_id: 3,
      start_date: '2026-01-01',
      end_date: '2026-12-31',
    });
    await executeTool(getTool(tools, 'list_credit_card_invoices'), { credit_card_id: 3 });
    await executeTool(getTool(tools, 'get_credit_card_invoice'), {
      credit_card_id: 3,
      invoice_id: 186,
    });
    await executeTool(getTool(tools, 'pay_credit_card_invoice'), {
      credit_card_id: 3,
      invoice_id: 186,
    });

    expect(capturedRequests.map((r) => r.url)).toEqual([
      'https://api.organizze.com.br/rest/v2/credit_cards/3/invoices?start_date=2026-01-01&end_date=2026-12-31',
      'https://api.organizze.com.br/rest/v2/credit_cards/3/invoices',
      'https://api.organizze.com.br/rest/v2/credit_cards/3/invoices/186',
      'https://api.organizze.com.br/rest/v2/credit_cards/3/invoices/186/payments',
    ]);
  });

  it('transactions: list with period+account, detail, simple/recurring/installment create, update, delete', async () => {
    const tools = buildAllTools(buildClient());
    await executeTool(getTool(tools, 'list_transactions'), {
      start_date: '2026-04-01',
      end_date: '2026-04-30',
      account_id: 3,
    });
    await executeTool(getTool(tools, 'get_transaction'), { id: 15 });
    await executeTool(getTool(tools, 'create_transaction'), {
      description: 'Computador',
      date: '2026-04-16',
      tags: [{ name: 'homeoffice' }],
    });
    await executeTool(getTool(tools, 'create_transaction'), {
      description: 'Despesa fixa',
      date: '2026-04-16',
      recurrence_attributes: { periodicity: 'monthly' },
    });
    await executeTool(getTool(tools, 'create_transaction'), {
      description: 'Despesa parcelada',
      date: '2026-04-16',
      installments_attributes: { periodicity: 'monthly', total: 12 },
    });
    await executeTool(getTool(tools, 'update_transaction'), {
      id: 101,
      amount_cents: 20050,
      update_future: true,
    });
    await executeTool(getTool(tools, 'delete_transaction'), { id: 101, update_future: true });
    await executeTool(getTool(tools, 'delete_transaction'), { id: 102 });

    expect(capturedRequests[0]!.url).toBe(
      'https://api.organizze.com.br/rest/v2/transactions?start_date=2026-04-01&end_date=2026-04-30&account_id=3',
    );
    expect(capturedRequests[1]).toMatchObject({
      method: 'GET',
      url: 'https://api.organizze.com.br/rest/v2/transactions/15',
    });
    expect(capturedRequests[2]!.body).toMatchObject({
      description: 'Computador',
      tags: [{ name: 'homeoffice' }],
    });
    expect(capturedRequests[3]!.body).toMatchObject({
      recurrence_attributes: { periodicity: 'monthly' },
    });
    expect(capturedRequests[4]!.body).toMatchObject({
      installments_attributes: { periodicity: 'monthly', total: 12 },
    });
    expect(capturedRequests[5]).toMatchObject({
      method: 'PUT',
      url: 'https://api.organizze.com.br/rest/v2/transactions/101',
      body: { amount_cents: 20050, update_future: true },
    });
    expect(capturedRequests[6]).toMatchObject({
      method: 'DELETE',
      url: 'https://api.organizze.com.br/rest/v2/transactions/101',
      body: { update_future: true },
    });
    expect(capturedRequests[7]).toMatchObject({
      method: 'DELETE',
      url: 'https://api.organizze.com.br/rest/v2/transactions/102',
      body: undefined,
    });
  });

  it('transfers: list, detail, create, update, delete', async () => {
    const tools = buildAllTools(buildClient());
    await executeTool(getTool(tools, 'list_transfers'), {});
    await executeTool(getTool(tools, 'get_transfer'), { id: 10 });
    await executeTool(getTool(tools, 'create_transfer'), {
      credit_account_id: 3,
      debit_account_id: 4,
      amount_cents: 10000,
      date: '2026-04-01',
      paid: true,
    });
    await executeTool(getTool(tools, 'update_transfer'), {
      id: 10,
      description: 'Transferência ajustada',
      notes: 'Ajuste manual',
    });
    await executeTool(getTool(tools, 'delete_transfer'), { id: 10 });

    expect(capturedRequests.map((r) => `${r.method} ${r.url}`)).toEqual([
      'GET https://api.organizze.com.br/rest/v2/transfers',
      'GET https://api.organizze.com.br/rest/v2/transfers/10',
      'POST https://api.organizze.com.br/rest/v2/transfers',
      'PUT https://api.organizze.com.br/rest/v2/transfers/10',
      'DELETE https://api.organizze.com.br/rest/v2/transfers/10',
    ]);
    expect(capturedRequests[2]!.body).toMatchObject({
      credit_account_id: 3,
      debit_account_id: 4,
      amount_cents: 10000,
    });
  });
});

describe('Error handling', () => {
  it('surfaces 422 OrganizzeApiError as a structured MCP error response', async () => {
    const tools = buildAllTools(buildClient());
    nextResponse = () =>
      jsonResponse(422, {
        id: null,
        name: null,
        errors: { name: ['não pode estar em branco'] },
        type: 'checking',
      });

    const result = await executeTool(getTool(tools, 'create_account'), {
      name: 'X',
      type: 'checking',
    });
    expect(result.isError).toBe(true);
    const payload = JSON.parse(result.content[0]!.text);
    expect(payload).toMatchObject({
      kind: 'organizze_api_error',
      tool: 'create_account',
      status: 422,
      errors: { name: ['não pode estar em branco'] },
    });
  });

  it('surfaces validation errors when input does not match schema', async () => {
    const tools = buildAllTools(buildClient());
    const result = await executeTool(getTool(tools, 'create_account'), { name: 'X', type: 'bogus' });
    expect(result.isError).toBe(true);
    const payload = JSON.parse(result.content[0]!.text);
    expect(payload.kind).toBe('validation_error');
    expect(payload.tool).toBe('create_account');
    expect(capturedRequests).toHaveLength(0);
  });

  it('surfaces network errors via OrganizzeNetworkError', async () => {
    const cause = new Error('ECONNRESET');
    const failingClient = new OrganizzeClient({
      email: 'user@example.com',
      apiToken: 'token',
      userAgent: 'organizze-mcp (user@example.com)',
      fetchImpl: async () => {
        throw cause;
      },
    });
    const tools = buildAllTools(failingClient);
    const result = await executeTool(getTool(tools, 'list_accounts'), {});
    expect(result.isError).toBe(true);
    const payload = JSON.parse(result.content[0]!.text);
    expect(payload.kind).toBe('organizze_network_error');
    expect(payload.cause).toBe('ECONNRESET');
  });

  it('OrganizzeApiError instance shape is preserved for callers', () => {
    const err = new OrganizzeApiError({
      status: 422,
      message: 'invalid',
      errors: { name: ['blank'] },
    });
    expect(err.errors).toEqual({ name: ['blank'] });
  });
});
