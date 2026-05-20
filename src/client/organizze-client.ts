import {
  OrganizzeApiError,
  OrganizzeNetworkError,
  type OrganizzeFieldErrors,
} from './errors.js';

const DEFAULT_BASE_URL = 'https://api.organizze.com.br/rest/v2';

export interface OrganizzeClientOptions {
  email: string;
  apiToken: string;
  userAgent: string;
  baseUrl?: string;
  fetchImpl?: typeof fetch;
}

export type QueryParams = Record<string, string | number | boolean | null | undefined>;

interface RequestOptions {
  query?: QueryParams;
  body?: unknown;
}

export class OrganizzeClient {
  private readonly baseUrl: string;
  private readonly userAgent: string;
  private readonly authHeader: string;
  private readonly fetchImpl: typeof fetch;

  constructor(options: OrganizzeClientOptions) {
    const userAgent = options.userAgent?.trim() ?? '';
    if (userAgent.length === 0) {
      throw new Error('OrganizzeClient: userAgent must be a non-empty string');
    }

    const baseUrl = (options.baseUrl ?? DEFAULT_BASE_URL).replace(/\/+$/, '');
    let parsed: URL;
    try {
      parsed = new URL(`${baseUrl}/`);
    } catch {
      throw new Error(`OrganizzeClient: invalid baseUrl: ${options.baseUrl}`);
    }
    if (parsed.protocol !== 'https:') {
      throw new Error(
        `OrganizzeClient: baseUrl must use https (got ${parsed.protocol}//${parsed.host})`,
      );
    }

    this.baseUrl = baseUrl;
    this.userAgent = userAgent;
    this.authHeader = `Basic ${encodeBasicCredentials(options.email, options.apiToken)}`;
    this.fetchImpl = options.fetchImpl ?? fetch;
  }

  get<T>(path: string, options: { query?: QueryParams } = {}): Promise<T> {
    return this.request<T>('GET', path, { query: options.query });
  }

  post<T, B = unknown>(path: string, body: B, options: { query?: QueryParams } = {}): Promise<T> {
    return this.request<T>('POST', path, { query: options.query, body });
  }

  put<T, B = unknown>(path: string, body: B, options: { query?: QueryParams } = {}): Promise<T> {
    return this.request<T>('PUT', path, { query: options.query, body });
  }

  delete<T, B = unknown>(
    path: string,
    options: { query?: QueryParams; body?: B } = {},
  ): Promise<T> {
    return this.request<T>('DELETE', path, { query: options.query, body: options.body });
  }

  private async request<T>(method: string, path: string, options: RequestOptions): Promise<T> {
    const url = this.buildUrl(path, options.query);
    const headers: Record<string, string> = {
      Authorization: this.authHeader,
      'User-Agent': this.userAgent,
      Accept: 'application/json',
    };

    let body: string | undefined;
    if (options.body !== undefined && options.body !== null) {
      headers['Content-Type'] = 'application/json; charset=utf-8';
      body = JSON.stringify(options.body);
    }

    let response: Response;
    try {
      response = await this.fetchImpl(url, { method, headers, body });
    } catch (cause) {
      throw new OrganizzeNetworkError(
        `Network error while calling ${method} ${path}`,
        cause,
      );
    }

    return parseResponse<T>(response, method, path);
  }

  private buildUrl(path: string, query?: QueryParams): string {
    const cleanedPath = path.startsWith('/') ? path : `/${path}`;
    const url = new URL(`${this.baseUrl}${cleanedPath}`);
    if (query) {
      for (const [key, value] of Object.entries(query)) {
        if (value === undefined || value === null) continue;
        url.searchParams.append(key, String(value));
      }
    }
    return url.toString();
  }
}

function encodeBasicCredentials(email: string, token: string): string {
  return Buffer.from(`${email}:${token}`, 'utf-8').toString('base64');
}

async function parseResponse<T>(
  response: Response,
  method: string,
  path: string,
): Promise<T> {
  const rawText = await response.text();
  const parsed = parseJsonOrUndefined(rawText);

  if (!response.ok) {
    throw mapHttpError(response.status, rawText, parsed);
  }

  if (rawText.length === 0) {
    return null as T;
  }

  if (parsed === undefined) {
    throw new OrganizzeNetworkError(
      `Failed to parse JSON response from ${method} ${path}`,
      new Error('Response body was not valid JSON'),
    );
  }

  return parsed as T;
}

function parseJsonOrUndefined(text: string): unknown {
  if (text.length === 0) return undefined;
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

function mapHttpError(status: number, rawText: string, parsed: unknown): OrganizzeApiError {
  let message = `Organizze API responded with HTTP ${status}`;
  let errors: OrganizzeFieldErrors | undefined;
  let body: unknown = parsed ?? rawText;

  if (parsed && typeof parsed === 'object') {
    const obj = parsed as Record<string, unknown>;
    const errorField = obj['error'];
    if (typeof errorField === 'string' && errorField.trim().length > 0) {
      message = errorField;
    }
    const errorsField = obj['errors'];
    if (errorsField && typeof errorsField === 'object' && !Array.isArray(errorsField)) {
      errors = normalizeFieldErrors(errorsField as Record<string, unknown>);
      if (message === `Organizze API responded with HTTP ${status}` && errors) {
        message = summarizeFieldErrors(errors) ?? message;
      }
    }
    body = parsed;
  } else if (rawText.length > 0 && message === `Organizze API responded with HTTP ${status}`) {
    message = `${message}: ${rawText}`;
  }

  return new OrganizzeApiError({ status, message, errors, body });
}

function normalizeFieldErrors(input: Record<string, unknown>): OrganizzeFieldErrors {
  const out: OrganizzeFieldErrors = {};
  for (const [field, value] of Object.entries(input)) {
    if (Array.isArray(value)) {
      out[field] = value.map((item) => String(item));
    } else if (typeof value === 'string') {
      out[field] = [value];
    }
  }
  return out;
}

function summarizeFieldErrors(errors: OrganizzeFieldErrors): string | undefined {
  const parts: string[] = [];
  for (const [field, messages] of Object.entries(errors)) {
    if (messages.length === 0) continue;
    parts.push(`${field}: ${messages.join(', ')}`);
  }
  return parts.length > 0 ? parts.join('; ') : undefined;
}
