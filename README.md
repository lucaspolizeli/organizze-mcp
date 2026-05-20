# organizze-mcp

Servidor [Model Context Protocol](https://modelcontextprotocol.io) que expõe a API REST do [Organizze](https://www.organizze.com.br) para clientes compatíveis com MCP (Claude Desktop, Claude Code, Cursor, etc.), permitindo ler e gerenciar suas finanças pessoais via conversa.

[![Node.js](https://img.shields.io/badge/node-%3E=20-339933?logo=node.js&logoColor=white)](https://nodejs.org)
[![TypeScript](https://img.shields.io/badge/typescript-5.5-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![MCP](https://img.shields.io/badge/MCP-1.0-blueviolet)](https://modelcontextprotocol.io)
[![License: MIT](https://img.shields.io/badge/license-MIT-yellow.svg)](#licença)

---

## Sumário

- [Visão geral](#visão-geral)
- [Recursos](#recursos)
- [Catálogo de ferramentas](#catálogo-de-ferramentas)
- [Pré-requisitos](#pré-requisitos)
- [Instalação](#instalação)
- [Configuração](#configuração)
- [Como habilitar no seu cliente MCP](#como-habilitar-no-seu-cliente-mcp)
  - [Claude Desktop](#claude-desktop)
  - [Claude Code](#claude-code)
  - [Cursor](#cursor)
- [Uso e exemplos de prompts](#uso-e-exemplos-de-prompts)
- [Notas de segurança](#notas-de-segurança)
- [Desenvolvimento](#desenvolvimento)
- [Estrutura do projeto](#estrutura-do-projeto)
- [Licença](#licença)

---

## Visão geral

O servidor fala MCP via **stdio** e expõe **uma ferramenta por endpoint documentado** da API do Organizze, agrupadas por recurso: usuários, contas, orçamentos (metas), categorias, cartões de crédito, faturas de cartão, transações (incluindo recorrências e parceladas) e transferências.

Com ele, o seu LLM consegue, por exemplo:

- Listar transações de um período e classificar gastos.
- Conferir saldo das contas e fechamento de faturas.
- Criar transações, transferências e ajustes de orçamento.
- Reconciliar extratos bancários conversando com o assistente.

## Recursos

- ✅ Cobertura completa da API REST v2 do Organizze.
- ✅ Validação de entrada com [Zod](https://zod.dev) — erros claros antes de bater na API.
- ✅ Tratamento explícito de erros HTTP, validação de campos e falhas de rede.
- ✅ Configuração via variáveis de ambiente — sem segredo hardcoded.
- ✅ TypeScript estrito, ESM nativo, Node.js 20+.
- ✅ Suíte de testes com [Vitest](https://vitest.dev) e [nock](https://github.com/nock/nock).

## Catálogo de ferramentas

| Recurso              | Ferramentas                                                                                                  |
| -------------------- | ------------------------------------------------------------------------------------------------------------ |
| Usuários             | `get_user`                                                                                                   |
| Contas               | `list_accounts`, `get_account`, `create_account`, `update_account`, `delete_account`                         |
| Orçamentos (metas)   | `list_budgets` (mês atual, por ano, ou por ano+mês)                                                          |
| Categorias           | `list_categories`, `get_category`, `create_category`, `update_category`, `delete_category`                   |
| Cartões de crédito   | `list_credit_cards`, `get_credit_card`, `create_credit_card`, `update_credit_card`, `delete_credit_card`     |
| Faturas de cartão    | `list_credit_card_invoices`, `get_credit_card_invoice`, `pay_credit_card_invoice`                            |
| Transações           | `list_transactions`, `get_transaction`, `create_transaction`, `update_transaction`, `delete_transaction`     |
| Transferências       | `list_transfers`, `get_transfer`, `create_transfer`, `update_transfer`, `delete_transfer`                    |

**Observações sobre comportamento da API:**

- Listagens por período (transações e faturas) aceitam `start_date` e `end_date` opcionais no formato `YYYY-MM-DD`. Quando omitidos, valem os defaults da API (mês atual para transações, ano atual para faturas).
- `update_transaction` e `delete_transaction` aceitam `update_future` **ou** `update_all` (mutuamente exclusivos). ⚠️ **`update_all` pode reescrever ocorrências históricas já pagas** — revise saldos antes de usar.
- `create_transfer` funciona apenas entre contas bancárias; contas de cartão de crédito são rejeitadas pela API.

## Pré-requisitos

- **Node.js 20 LTS** ou superior (há um `.nvmrc` no repositório).
- Uma conta no **Organizze** e um **token de API** gerado em [app.organizze.com.br/configuracoes/api-keys](https://app.organizze.com.br/configuracoes/api-keys).

## Instalação

```bash
git clone https://github.com/<seu-usuario>/organizze-mcp.git
cd organizze-mcp

nvm use         # respeita o .nvmrc (Node 20+)
npm install
npm run build   # gera dist/index.js
```

## Configuração

O servidor lê três variáveis de ambiente e encerra com status diferente de zero se alguma estiver ausente ou em branco.

| Variável               | Descrição                                                                                                                                                  |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ORGANIZZE_EMAIL`      | E-mail da sua conta no Organizze. Usado como _username_ do HTTP Basic.                                                                                     |
| `ORGANIZZE_API_TOKEN`  | Token pessoal de API. Usado como _password_ do HTTP Basic. **Trate como segredo.**                                                                         |
| `ORGANIZZE_USER_AGENT` | String que identifica seu cliente. Deve incluir nome do app e e-mail de contato — a API retorna `400 Bad Request` sem `User-Agent`.                        |

Há um `.env.example` pronto no repositório. **Nunca** faça commit de um `.env` real.

## Como habilitar no seu cliente MCP

> Em todos os exemplos, troque `/caminho/absoluto/para/organizze-mcp` pelo caminho real do clone e preencha suas credenciais.

### Claude Desktop

1. Abra o arquivo de configuração:
   - **macOS:** `~/Library/Application Support/Claude/claude_desktop_config.json`
   - **Windows:** `%APPDATA%\Claude\claude_desktop_config.json`
2. Adicione o servidor abaixo (mescle com outros `mcpServers` se já existirem):

```json
{
  "mcpServers": {
    "organizze": {
      "command": "node",
      "args": ["/caminho/absoluto/para/organizze-mcp/dist/index.js"],
      "env": {
        "ORGANIZZE_EMAIL": "voce@exemplo.com",
        "ORGANIZZE_API_TOKEN": "seu-token-de-api",
        "ORGANIZZE_USER_AGENT": "organizze-mcp (voce@exemplo.com)"
      }
    }
  }
}
```

3. Reinicie o Claude Desktop. O servidor aparece na lista de MCPs disponíveis.

### Claude Code

Opção rápida via CLI:

```bash
claude mcp add organizze -- node /caminho/absoluto/para/organizze-mcp/dist/index.js
```

Depois, ajuste as variáveis de ambiente no `.mcp.json` gerado (no projeto ou no escopo do usuário):

```json
{
  "mcpServers": {
    "organizze": {
      "command": "node",
      "args": ["/caminho/absoluto/para/organizze-mcp/dist/index.js"],
      "env": {
        "ORGANIZZE_EMAIL": "voce@exemplo.com",
        "ORGANIZZE_API_TOKEN": "seu-token-de-api",
        "ORGANIZZE_USER_AGENT": "organizze-mcp (voce@exemplo.com)"
      }
    }
  }
}
```

### Cursor

Em **Settings → MCP**, adicione um novo servidor com o mesmo bloco JSON usado no Claude Desktop. Reinicie o Cursor após salvar.

## Uso e exemplos de prompts

Depois de habilitado, basta conversar com o assistente. Alguns exemplos:

- _"Liste minhas contas e o saldo atual de cada uma."_
- _"Quanto gastei em 'Alimentação' no mês passado?"_
- _"Crie uma transação de R$ 120,00 na categoria 'Mercado', conta 'Nubank', com data de hoje."_
- _"Mostre a fatura aberta do cartão 'Itaú Click' e some o total por categoria."_
- _"Transfira R$ 500,00 da conta 'Inter' para a 'Nubank' hoje."_

Para executar manualmente sem cliente MCP (debug):

```bash
ORGANIZZE_EMAIL=voce@exemplo.com \
ORGANIZZE_API_TOKEN=... \
ORGANIZZE_USER_AGENT='organizze-mcp (voce@exemplo.com)' \
node dist/index.js
```

## Notas de segurança

- O token da API tem **acesso total** à sua conta no Organizze. Trate-o como senha.
- Nunca faça commit de `.env` ou de credenciais reais — o `.gitignore` já cobre os padrões usuais.
- Se o token vazar, revogue imediatamente em [app.organizze.com.br/configuracoes/api-keys](https://app.organizze.com.br/configuracoes/api-keys) e gere um novo.
- Ferramentas de escrita (`create_*`, `update_*`, `delete_*`, `pay_credit_card_invoice`) **alteram dados reais**. Reveja sugestões do LLM antes de confirmar operações destrutivas.

## Desenvolvimento

```bash
npm run dev        # roda com reload via tsx
npm run typecheck  # checagem de tipos sem emitir
npm run lint       # ESLint
npm run format     # Prettier (write)
npm test           # Vitest
npm run build      # gera dist/
```

## Estrutura do projeto

```
src/
├── client/            # Cliente HTTP + erros tipados da API do Organizze
├── schemas/           # Schemas Zod por recurso (input e response)
├── tools/             # Definição das tools MCP, agrupadas por recurso
├── config.ts          # Carregamento e validação das envs
└── index.ts           # Bootstrap do servidor MCP (stdio)

tests/                 # Testes Vitest com nock
```

## Licença

[MIT](LICENSE) — uso livre. Este projeto não tem vínculo oficial com o Organizze.
