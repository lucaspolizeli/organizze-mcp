import { describe, it, expect } from 'vitest';
import { ConfigError, loadConfig } from '../src/config.js';

const validEnv = {
  ORGANIZZE_EMAIL: 'user@example.com',
  ORGANIZZE_API_TOKEN: 'token-123',
  ORGANIZZE_USER_AGENT: 'organizze-mcp (user@example.com)',
};

describe('loadConfig', () => {
  it('returns the trimmed values when all variables are set', () => {
    const config = loadConfig({
      ORGANIZZE_EMAIL: '  user@example.com  ',
      ORGANIZZE_API_TOKEN: 'token-123\n',
      ORGANIZZE_USER_AGENT: ' organizze-mcp (user@example.com) ',
    });

    expect(config).toEqual({
      email: 'user@example.com',
      apiToken: 'token-123',
      userAgent: 'organizze-mcp (user@example.com)',
    });
  });

  for (const variable of [
    'ORGANIZZE_EMAIL',
    'ORGANIZZE_API_TOKEN',
    'ORGANIZZE_USER_AGENT',
  ] as const) {
    it(`throws ConfigError when ${variable} is missing`, () => {
      const env = { ...validEnv } as Record<string, string>;
      delete env[variable];

      expect(() => loadConfig(env)).toThrow(ConfigError);
      expect(() => loadConfig(env)).toThrow(new RegExp(variable));
    });

    it(`throws ConfigError when ${variable} is blank`, () => {
      const env = { ...validEnv, [variable]: '   ' };

      expect(() => loadConfig(env)).toThrow(ConfigError);
      expect(() => loadConfig(env)).toThrow(new RegExp(variable));
    });
  }
});
