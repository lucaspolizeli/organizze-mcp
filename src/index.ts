#!/usr/bin/env node
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { ConfigError, loadConfig } from './config.js';
import { OrganizzeClient } from './client/organizze-client.js';
import { registerTools } from './tools/register.js';

async function main(): Promise<void> {
  const config = loadConfig();

  const client = new OrganizzeClient({
    email: config.email,
    apiToken: config.apiToken,
    userAgent: config.userAgent,
  });

  const server = new McpServer(
    { name: 'organizze-mcp', version: '0.1.0' },
    { capabilities: { tools: {} } },
  );

  const tools = registerTools(server, client);
  process.stderr.write(`organizze-mcp: registered ${tools.length} tools\n`);

  const transport = new StdioServerTransport();
  await server.connect(transport);
  process.stderr.write('organizze-mcp: connected on stdio\n');
}

main().catch((err) => {
  if (err instanceof ConfigError) {
    process.stderr.write(`organizze-mcp: configuration error: ${err.message}\n`);
  } else {
    process.stderr.write(
      `organizze-mcp: fatal error: ${err instanceof Error ? err.message : String(err)}\n`,
    );
  }
  process.exit(1);
});
