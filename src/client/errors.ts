export type OrganizzeFieldErrors = Record<string, string[]>;

export interface OrganizzeApiErrorOptions {
  status: number;
  message: string;
  errors?: OrganizzeFieldErrors;
  body?: unknown;
}

export class OrganizzeApiError extends Error {
  readonly status: number;
  readonly errors: OrganizzeFieldErrors | undefined;
  readonly body: unknown;

  constructor(options: OrganizzeApiErrorOptions) {
    super(options.message);
    this.name = 'OrganizzeApiError';
    this.status = options.status;
    this.errors = options.errors;
    this.body = options.body;
  }

  toJSON(): {
    name: string;
    status: number;
    message: string;
    errors?: OrganizzeFieldErrors;
    body?: unknown;
  } {
    return {
      name: this.name,
      status: this.status,
      message: this.message,
      ...(this.errors ? { errors: this.errors } : {}),
      ...(this.body !== undefined ? { body: this.body } : {}),
    };
  }
}

export class OrganizzeNetworkError extends Error {
  override readonly cause: unknown;

  constructor(message: string, cause: unknown) {
    super(message);
    this.name = 'OrganizzeNetworkError';
    this.cause = cause;
  }

  toJSON(): { name: string; message: string; cause: string } {
    return {
      name: this.name,
      message: this.message,
      cause: this.cause instanceof Error ? this.cause.message : String(this.cause),
    };
  }
}

export function redactAuthHeaders<T extends Record<string, string>>(headers: T): T {
  const clone = { ...headers } as Record<string, string>;
  for (const key of Object.keys(clone)) {
    if (key.toLowerCase() === 'authorization') {
      clone[key] = '[REDACTED]';
    }
  }
  return clone as T;
}
