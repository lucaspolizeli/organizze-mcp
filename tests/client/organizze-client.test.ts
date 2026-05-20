import { describe, it, expect } from 'vitest';
import { OrganizzeClient } from '../../src/client/organizze-client.js';
import { OrganizzeApiError, OrganizzeNetworkError, redactAuthHeaders } from '../../src/client/errors.js';

interface CapturedRequest {
  url: string;
  method: string;
  headers: Record<string, string>;
  body: string | undefined;
}

function createFetchSpy(
  handler: (req: CapturedRequest) => Response | Promise<Response>,
): { fetchImpl: typeof fetch; calls: CapturedRequest[] } {
  const calls: CapturedRequest[] = [];
  const fetchImpl: typeof fetch = async (input, init = {}) => {
    const url = typeof input === 'string' || input instanceof URL ? input.toString() : input.url;
    const headers: Record<string, string> = {};
    const initHeaders = init.headers;
    const setHeader = (k: string, v: string): void => {
      headers[k.toLowerCase()] = v;
    };
    if (initHeaders instanceof Headers) {
      initHeaders.forEach((v, k) => setHeader(k, v));
    } else if (Array.isArray(initHeaders)) {
      for (const [k, v] of initHeaders) setHeader(k, v);
    } else if (initHeaders) {
      for (const [k, v] of Object.entries(initHeaders as Record<string, string>)) {
        setHeader(k, v);
      }
    }
    const captured: CapturedRequest = {
      url,
      method: (init.method ?? 'GET').toUpperCase(),
      headers,
      body: typeof init.body === 'string' ? init.body : undefined,
    };
    calls.push(captured);
    return handler(captured);
  };
  return { fetchImpl, calls };
}

const baseOptions = {
  email: 'user@example.com',
  apiToken: 'abc123',
  userAgent: 'organizze-mcp (user@example.com)',
};

function jsonResponse(status: number, body: unknown): Response {
  return new Response(body === undefined ? '' : JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('OrganizzeClient construction', () => {
  it('rejects empty userAgent', () => {
    expect(
      () => new OrganizzeClient({ ...baseOptions, userAgent: '   ' }),
    ).toThrow(/userAgent/);
  });

  it('rejects non-https baseUrl', () => {
    expect(
      () =>
        new OrganizzeClient({
          ...baseOptions,
          baseUrl: 'http://api.organizze.com.br/rest/v2',
        }),
    ).toThrow(/https/);
  });
});

describe('OrganizzeClient.request', () => {
  it('uses the documented base URL by default and sets Basic auth + User-Agent', async () => {
    const { fetchImpl, calls } = createFetchSpy(() => jsonResponse(200, { ok: true }));
    const client = new OrganizzeClient({ ...baseOptions, fetchImpl });

    await client.get('/users/3');

    expect(calls).toHaveLength(1);
    const call = calls[0]!;
    expect(call.url).toBe('https://api.organizze.com.br/rest/v2/users/3');
    expect(call.method).toBe('GET');
    expect(call.headers['authorization']).toBe(
      `Basic ${Buffer.from('user@example.com:abc123', 'utf-8').toString('base64')}`,
    );
    expect(call.headers['user-agent']).toBe('organizze-mcp (user@example.com)');
    expect(call.headers['accept']).toBe('application/json');
    expect(call.body).toBeUndefined();
  });

  it('serializes JSON bodies and sets Content-Type', async () => {
    const { fetchImpl, calls } = createFetchSpy(() => jsonResponse(200, { id: 1 }));
    const client = new OrganizzeClient({ ...baseOptions, fetchImpl });

    await client.post('/accounts', { name: 'Itaú', type: 'checking' });

    const call = calls[0]!;
    expect(call.method).toBe('POST');
    expect(call.headers['content-type']).toBe('application/json; charset=utf-8');
    expect(call.body).toBe(JSON.stringify({ name: 'Itaú', type: 'checking' }));
  });

  it('forwards period query parameters when provided', async () => {
    const { fetchImpl, calls } = createFetchSpy(() => jsonResponse(200, []));
    const client = new OrganizzeClient({ ...baseOptions, fetchImpl });

    await client.get('/transactions', {
      query: { start_date: '2026-04-01', end_date: '2026-04-30', account_id: 3 },
    });

    const call = calls[0]!;
    expect(call.url).toBe(
      'https://api.organizze.com.br/rest/v2/transactions?start_date=2026-04-01&end_date=2026-04-30&account_id=3',
    );
  });

  it('omits undefined query parameters', async () => {
    const { fetchImpl, calls } = createFetchSpy(() => jsonResponse(200, []));
    const client = new OrganizzeClient({ ...baseOptions, fetchImpl });

    await client.get('/transactions', { query: { start_date: undefined, end_date: undefined } });

    expect(calls[0]!.url).toBe('https://api.organizze.com.br/rest/v2/transactions');
  });

  it('parses successful JSON response bodies', async () => {
    const { fetchImpl } = createFetchSpy(() => jsonResponse(200, [{ id: 3 }]));
    const client = new OrganizzeClient({ ...baseOptions, fetchImpl });

    const result = await client.get<Array<{ id: number }>>('/accounts');

    expect(result).toEqual([{ id: 3 }]);
  });

  it('returns null for empty success bodies', async () => {
    const { fetchImpl } = createFetchSpy(() => new Response('', { status: 200 }));
    const client = new OrganizzeClient({ ...baseOptions, fetchImpl });

    const result = await client.get<unknown>('/accounts/1');

    expect(result).toBeNull();
  });

  it('maps 401 with {error} body to OrganizzeApiError', async () => {
    const { fetchImpl } = createFetchSpy(() => jsonResponse(401, { error: 'Não autorizado' }));
    const client = new OrganizzeClient({ ...baseOptions, fetchImpl });

    await expect(client.get('/users/3')).rejects.toMatchObject({
      name: 'OrganizzeApiError',
      status: 401,
      message: 'Não autorizado',
    });
  });

  it('maps 422 validation responses preserving the errors map', async () => {
    const body = {
      id: null,
      name: null,
      errors: { name: ['não pode estar em branco'] },
      type: 'checking',
    };
    const { fetchImpl } = createFetchSpy(() => jsonResponse(422, body));
    const client = new OrganizzeClient({ ...baseOptions, fetchImpl });

    let caught: unknown;
    try {
      await client.post('/accounts', {});
    } catch (err) {
      caught = err;
    }
    expect(caught).toBeInstanceOf(OrganizzeApiError);
    const err = caught as OrganizzeApiError;
    expect(err.status).toBe(422);
    expect(err.errors).toEqual({ name: ['não pode estar em branco'] });
    expect(err.body).toEqual(body);
  });

  it('maps 400 missing-user-agent to OrganizzeApiError', async () => {
    const { fetchImpl } = createFetchSpy(() =>
      new Response('User-Agent header is required', { status: 400 }),
    );
    const client = new OrganizzeClient({ ...baseOptions, fetchImpl });

    await expect(client.get('/accounts')).rejects.toMatchObject({
      name: 'OrganizzeApiError',
      status: 400,
    });
  });

  it('wraps fetch rejections in OrganizzeNetworkError', async () => {
    const cause = new Error('ECONNRESET');
    const fetchImpl: typeof fetch = async () => {
      throw cause;
    };
    const client = new OrganizzeClient({ ...baseOptions, fetchImpl });

    let caught: unknown;
    try {
      await client.get('/accounts');
    } catch (err) {
      caught = err;
    }
    expect(caught).toBeInstanceOf(OrganizzeNetworkError);
    expect((caught as OrganizzeNetworkError).cause).toBe(cause);
  });

  it('wraps malformed JSON on 2xx as OrganizzeNetworkError', async () => {
    const { fetchImpl } = createFetchSpy(
      () => new Response('not json', { status: 200, headers: { 'Content-Type': 'application/json' } }),
    );
    const client = new OrganizzeClient({ ...baseOptions, fetchImpl });

    await expect(client.get('/accounts')).rejects.toBeInstanceOf(OrganizzeNetworkError);
  });

  it('delete supports an optional body', async () => {
    const { fetchImpl, calls } = createFetchSpy(() => jsonResponse(200, { id: 6 }));
    const client = new OrganizzeClient({ ...baseOptions, fetchImpl });

    await client.delete('/categories/6', { body: { replacement_id: 18 } });

    const call = calls[0]!;
    expect(call.method).toBe('DELETE');
    expect(call.body).toBe(JSON.stringify({ replacement_id: 18 }));
    expect(call.headers['content-type']).toBe('application/json; charset=utf-8');
  });
});

describe('redactAuthHeaders', () => {
  it('replaces the Authorization header value', () => {
    const redacted = redactAuthHeaders({ Authorization: 'Basic secret', 'User-Agent': 'app' });
    expect(redacted).toEqual({ Authorization: '[REDACTED]', 'User-Agent': 'app' });
  });
});
