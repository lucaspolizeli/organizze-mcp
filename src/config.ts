export class ConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ConfigError';
  }
}

export interface OrganizzeConfig {
  email: string;
  apiToken: string;
  userAgent: string;
}

const REQUIRED_ENV_VARS = [
  'ORGANIZZE_EMAIL',
  'ORGANIZZE_API_TOKEN',
  'ORGANIZZE_USER_AGENT',
] as const;

type RequiredEnvVar = (typeof REQUIRED_ENV_VARS)[number];

function readRequired(env: NodeJS.ProcessEnv, name: RequiredEnvVar): string {
  const raw = env[name];
  if (raw === undefined || raw === null) {
    throw new ConfigError(`Missing required environment variable: ${name}`);
  }
  const trimmed = raw.trim();
  if (trimmed.length === 0) {
    throw new ConfigError(`Required environment variable ${name} is empty`);
  }
  return trimmed;
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): OrganizzeConfig {
  return {
    email: readRequired(env, 'ORGANIZZE_EMAIL'),
    apiToken: readRequired(env, 'ORGANIZZE_API_TOKEN'),
    userAgent: readRequired(env, 'ORGANIZZE_USER_AGENT'),
  };
}
